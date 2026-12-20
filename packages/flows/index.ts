import type { Frame } from "../capture";
import type { Decoded, Field, Tcp } from "../protocols";

export interface Observation {
	packetId: number;
	timestampNs: bigint | null;
	from: string;
	to: string;
	tcp: Tcp;
	evidence: readonly Omit<Field, "value">[];
	truncated: boolean;
}
export interface Flow {
	id: string;
	endpoints: [string, string];
	interfaceId: string;
	epoch: number;
	packets: Observation[];
	closed: boolean;
	started: boolean;
	limited: boolean;
}
const MAX_FLOWS = 10000,
	MAX_OBSERVATIONS = 100000,
	MAX_PER_FLOW = 20000;
const endpoint = (ip: string, port: number) => `[${ip}]:${port}`;

export class FlowTracker {
	readonly flows: Flow[] = [];
	private active = new Map<string, Flow>();
	private count = 0;
	private lastLayout: Observation["evidence"] = [];
	limited = false;
	add(frame: Frame, decoded: Decoded) {
		const tcp = decoded.tcp;
		if (!tcp) return;
		const from = endpoint(decoded.source, tcp.sourcePort),
			to = endpoint(decoded.destination, tcp.destinationPort);
		const endpoints: [string, string] = from < to ? [from, to] : [to, from];
		const key = JSON.stringify([frame.interfaceId, decoded.vlan, endpoints]);
		let flow = this.active.get(key);
		const syn = (tcp.flags & 0x12) === 2 && !(tcp.flags & 4);
		const initial = flow?.packets[0];
		if (
			!flow ||
			(syn &&
				(flow.closed ||
					flow.started ||
					initial?.from !== from ||
					initial.tcp.sequence !== tcp.sequence ||
					!(initial.tcp.flags & 2)))
		) {
			if (this.flows.length >= MAX_FLOWS) {
				this.limited = true;
				return;
			}
			flow = {
				id: `tcp-${frame.id}`,
				endpoints,
				interfaceId: frame.interfaceId,
				epoch: (flow?.epoch ?? 0) + 1,
				packets: [],
				closed: false,
				started: false,
				limited: false,
			};
			this.flows.push(flow);
			this.active.set(key, flow);
		}
		if (this.count >= MAX_OBSERVATIONS || flow.packets.length >= MAX_PER_FLOW) {
			flow.limited = true;
			this.limited = true;
			return;
		}
		const fields = decoded.layers
			.filter((l) => ["TCP", "IPv4", "IPv6"].includes(l.name))
			.flatMap((l) => l.fields)
			.filter((f) =>
				[
					"Flags",
					"Sequence",
					"Acknowledgment",
					"Window",
					"Source port",
					"Destination port",
					"Total length",
					"Header length",
					"Payload length",
					"Data offset",
					"Captured TCP payload",
				].includes(f.name),
			);
		// Evidence stores locations only. Share identical layouts without retaining packet values.
		const previous = this.lastLayout;
		if (
			fields.length !== previous.length ||
			!fields.every((f, i) => {
				const old = previous[i];
				return (
					old &&
					old.name === f.name &&
					old.byteOffset === f.byteOffset &&
					old.byteLength === f.byteLength &&
					old.bitOffset === f.bitOffset &&
					old.bitLength === f.bitLength
				);
			})
		)
			this.lastLayout = fields.map(({ value: _, ...span }) => span);
		flow.packets.push({
			packetId: frame.id,
			timestampNs: frame.timestampNs,
			from: flow.endpoints[from === flow.endpoints[0] ? 0 : 1],
			to: flow.endpoints[to === flow.endpoints[0] ? 0 : 1],
			tcp,
			evidence: this.lastLayout,
			truncated:
				tcp.payloadLength !== tcp.declaredPayloadLength ||
				frame.capturedLength < frame.originalLength,
		});
		this.count++;
		if (!(tcp.flags & 2)) flow.started = true;
		if (tcp.flags & 4) flow.closed = true;
		return flow.id;
	}
}
export function summarize(flow: Flow) {
	const { packets, ...rest } = flow;
	const first = packets[0]?.timestampNs,
		last = packets.at(-1)?.timestampNs;
	return {
		...rest,
		count: packets.length,
		firstPacket: packets[0]?.packetId ?? 0,
		durationNs:
			first != null && last != null && last >= first ? last - first : null,
	};
}
