import type { Flow, Observation } from "../flows";
import type { ReassembledDirection } from "../reassembly";

export interface Evidence {
	packetId: number;
	field: string;
	byteOffset: number;
	byteLength: number;
	bitOffset?: number;
	bitLength?: number;
}
export interface Finding {
	id: string;
	ruleId: string;
	version: 1;
	severity: "info" | "warning";
	confidence: "high" | "medium";
	message: string;
	evidence: Evidence[];
	alternatives: string[];
	limitations: string[];
	filter: string;
}
export interface Step {
	id: string;
	timestampNs: bigint | null;
	packetIds: number[];
	source: string;
	destination: string;
	message: string;
	flags: string;
	stateBefore: string;
	stateAfter: string;
	evidence: Evidence[];
	confidence: "high" | "medium";
}
export interface Story {
	id: string;
	protocol: "TCP";
	actors: [string, string];
	steps: Step[];
	findings: Finding[];
	limitations: string[];
	summary: string;
	reassembly?: ReassembledDirection[];
	rttSamples: { sentPacket: number; ackPacket: number; intervalNs: bigint }[];
}
export const nextSequence = (n: number, length: number) => (n + length) >>> 0;
const relative = (n: number, base: number) => (n - base) | 0;
function evidence(p: Observation, names: string[]): Evidence[] {
	return p.evidence
		.filter((f) => names.includes(f.name))
		.map((f) => ({
			packetId: p.packetId,
			field: f.name,
			byteOffset: f.byteOffset,
			byteLength: f.byteLength,
			...(f.bitOffset === undefined ? {} : { bitOffset: f.bitOffset }),
			...(f.bitLength === undefined ? {} : { bitLength: f.bitLength }),
		}));
}
function flags(n: number) {
	return (
		[
			[1, "FIN"],
			[2, "SYN"],
			[4, "RST"],
			[8, "PSH"],
			[16, "ACK"],
			[32, "URG"],
			[64, "ECE"],
			[128, "CWR"],
			[256, "NS"],
		]
			.filter(([b]) => typeof b === "number" && n & b)
			.map(([, s]) => s)
			.join(" ") || "None"
	);
}
export function analyzeTcp(flow: Flow): Story {
	const story: Story = {
		id: flow.id,
		protocol: "TCP",
		actors: flow.endpoints,
		steps: [],
		findings: [],
		rttSamples: [],
		limitations: [
			"Endpoint state is inferred from captured packets. Missing packets may reflect capture loss or capture position.",
			"Sequence comparisons assume observed ranges are within half the TCP sequence space. New SYNs after established traffic begin a new inferred epoch.",
		],
		summary: "Handshake not fully observed",
	};
	let syn: Observation | undefined,
		synAck: Observation | undefined,
		handshake = false,
		state = "Unknown",
		handshakeAmbiguous = false;
	const seen = new Map<
		string,
		{
			base: number;
			high: number;
			ranges: Map<string, Observation>;
			ack?: number;
			window?: number;
			fin?: number;
			finAck?: boolean;
			pending: Map<number, Observation | null>;
			lastAck?: number;
		}
	>();
	function finding(
		p: Observation,
		ruleId: string,
		message: string,
		names: string[],
		alternatives: string[] = [],
		extra: Evidence[] = [],
	) {
		story.findings.push({
			id: `${flow.id}-${ruleId}-${p.packetId}`,
			ruleId,
			version: 1,
			severity: ruleId === "reset" ? "warning" : "info",
			confidence: alternatives.length ? "medium" : "high",
			message,
			evidence: [...evidence(p, names), ...extra],
			alternatives,
			limitations: ["Based on captured headers only."],
			filter: `frame.number == ${p.packetId}`,
		});
	}
	for (const p of flow.packets) {
		const t = p.tcp,
			before = state;
		let message = "TCP segment observed",
			confidence: "high" | "medium" = "high";
		const related: Evidence[] = [];
		const synOnly = (t.flags & 0x17) === 2;
		const synReply = (t.flags & 0x17) === 18;
		const ack = !!(t.flags & 16),
			reset = !!(t.flags & 4),
			fin = !!(t.flags & 1);
		if (reset) {
			state = "Reset observed";
			message = "Reset flag observed";
			finding(p, "reset", message, ["Flags"]);
		} else if (synOnly) {
			if (!syn) {
				syn = p;
				state = "SYN observed";
				message = "Connection request observed";
			} else {
				handshakeAmbiguous = true;
				message = "Repeated or competing SYN observed";
				confidence = "medium";
			}
		} else if (synReply) {
			if (
				syn &&
				syn.from === p.to &&
				t.acknowledgment ===
					nextSequence(syn.tcp.sequence, 1 + syn.tcp.declaredPayloadLength)
			) {
				if (synAck) handshakeAmbiguous = true;
				synAck = p;
				state = "SYN acknowledged";
				message = "SYN-ACK acknowledges the observed SYN";
				related.push(...evidence(syn, ["Flags", "Sequence"]));
			} else {
				message = "SYN-ACK observed without a matching SYN";
				confidence = "medium";
			}
		} else if (
			!handshake &&
			syn &&
			synAck &&
			ack &&
			!fin &&
			p.from === syn.from &&
			t.acknowledgment ===
				nextSequence(
					synAck.tcp.sequence,
					1 + synAck.tcp.declaredPayloadLength,
				) &&
			t.sequence ===
				nextSequence(syn.tcp.sequence, 1 + syn.tcp.declaredPayloadLength)
		) {
			handshake = true;
			state = "Handshake observed";
			message = "ACK completes the observed handshake";
			story.summary = "Three-way handshake observed";
			related.push(
				...evidence(syn, ["Flags", "Sequence"]),
				...evidence(synAck, ["Flags", "Sequence", "Acknowledgment"]),
			);
		} else if (fin) {
			message = "FIN requests closure in this direction";
			state = "Closing observed";
		} else if (t.declaredPayloadLength) {
			message = `${t.payloadLength} captured of ${t.declaredPayloadLength} declared TCP payload bytes`;
		} else if (ack) {
			message = "Acknowledgment observed";
		}
		if (p.truncated) {
			message += " (truncated capture)";
			confidence = "medium";
		}
		if (t.window === 0 && !reset)
			finding(p, "zero-window", "Advertised receive window is zero", [
				"Window",
			]);
		let direction = seen.get(p.from);
		if (!direction) {
			direction = {
				base: t.sequence,
				high: 0,
				ranges: new Map(),
				pending: new Map(),
			};
			seen.set(p.from, direction);
		}
		const start = relative(t.sequence, direction.base),
			length =
				t.declaredPayloadLength + (synOnly || synReply ? 1 : 0) + (fin ? 1 : 0),
			end = start + length;
		if (length > 0 && !reset) {
			const key = `${start}:${end}`,
				prior = direction.ranges.get(key);
			if (prior)
				finding(
					p,
					"retransmission-candidate",
					"Repeated sequence range observed",
					["Sequence", "Flags"],
					["Retransmission", "Duplicate capture"],
					evidence(prior, ["Sequence", "Flags"]),
				);
			else if (start < direction.high)
				finding(
					p,
					"out-of-order-candidate",
					"Sequence range starts before a previously observed range ended",
					["Sequence"],
					["Reordering", "Overlap", "Retransmission"],
				);
			direction.ranges.set(key, p);
			const endSeq = nextSequence(t.sequence, length);
			if (start < direction.high) {
				// Conservative Karn-style exclusion for retransmitted or overlapping observations.
				direction.pending.clear();
			} else if (!p.truncated && direction.pending.size < 1024)
				direction.pending.set(endSeq, p);
			direction.high = Math.max(direction.high, end);
		}
		if (
			ack &&
			!synOnly &&
			!synReply &&
			!reset &&
			!fin &&
			t.declaredPayloadLength === 0 &&
			direction.ack === t.acknowledgment &&
			direction.window === t.window
		)
			finding(
				p,
				"duplicate-ack-candidate",
				"Repeated ACK number and window",
				["Acknowledgment", "Window", "Flags"],
				["Duplicate ACK", "Duplicate capture"],
			);
		if (ack) {
			direction.ack = t.acknowledgment;
			direction.window = t.window;
			const other = seen.get(p.to);
			if (
				other &&
				!reset &&
				(other.lastAck === undefined ||
					relative(t.acknowledgment, other.lastAck) > 0)
			) {
				const sent = other.pending.get(t.acknowledgment);
				if (
					sent &&
					!p.truncated &&
					sent.timestampNs !== null &&
					p.timestampNs !== null &&
					p.timestampNs >= sent.timestampNs
				) {
					story.rttSamples.push({
						sentPacket: sent.packetId,
						ackPacket: p.packetId,
						intervalNs: p.timestampNs - sent.timestampNs,
					});
				}
				other.lastAck = t.acknowledgment;
				for (const seq of other.pending.keys())
					if (relative(t.acknowledgment, seq) >= 0) other.pending.delete(seq);
			}
			if (
				other?.fin !== undefined &&
				relative(t.acknowledgment, other.fin) >= 0
			)
				other.finAck = true;
		}
		if (fin)
			direction.fin = nextSequence(t.sequence, t.declaredPayloadLength + 1);
		if (
			!reset &&
			seen.size === 2 &&
			Array.from(seen.values()).every((d) => d.finAck)
		)
			state = "Both FINs acknowledged";
		story.steps.push({
			id: `${flow.id}-${p.packetId}`,
			timestampNs: p.timestampNs,
			packetIds: [...new Set([p.packetId, ...related.map((e) => e.packetId)])],
			source: p.from,
			destination: p.to,
			message,
			flags: flags(t.flags),
			stateBefore: before,
			stateAfter: state,
			confidence,
			evidence: [
				...evidence(p, ["Flags", "Sequence", "Acknowledgment", "Window"]),
				...related,
			],
		});
	}
	if (syn && !handshake) {
		finding(
			syn,
			"incomplete-handshake",
			"Capture does not show a complete matching handshake",
			["Flags", "Sequence"],
			[
				"Capture started or ended mid-conversation",
				"Packet loss or connection failure",
			],
		);
	}
	if (
		handshake &&
		syn &&
		synAck &&
		!handshakeAmbiguous &&
		syn.timestampNs !== null &&
		synAck.timestampNs !== null &&
		synAck.timestampNs >= syn.timestampNs &&
		!syn.truncated &&
		!synAck.truncated
	) {
		story.summary += `; observed SYN to SYN-ACK interval ${synAck.timestampNs - syn.timestampNs} ns`;
	}
	if (flow.limited)
		story.limitations.push(
			"Flow observation budget reached; story covers only indexed observations.",
		);
	return story;
}
