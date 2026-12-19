import type { Frame } from "../capture";
import type { Decoded, ApplicationObservation } from "../protocols";
import type { Evidence, Finding } from "./tcp";

export interface ProtocolPacket {
	packetId: number;
	timestampNs: bigint | null;
	protocol: ApplicationObservation["kind"];
	source: string;
	destination: string;
	summary: string;
	group: string;
	evidence: Evidence[];
}
export interface ProtocolResult {
	packets: ProtocolPacket[];
	findings: Finding[];
	limited: boolean;
	correlations: { id: string; message: string; evidence: Evidence[] }[];
}
interface Pending {
	packet: ProtocolPacket;
	code: number;
}
const LIMIT = 10000;
export class ProtocolTracker {
	private result: ProtocolResult = {
		packets: [],
		findings: [],
		limited: false,
		correlations: [],
	};
	private dns = new Map<string, Pending>();
	private dnsKeyChars = 0;
	private dnsLimited = false;
	private dhcp = new Map<
		string,
		{
			stage: number;
			first: ProtocolPacket;
			offers: Map<string, string>;
			server?: string;
			address?: string;
		}
	>();
	private arp = new Map<string, { mac: string; packet: ProtocolPacket }>();
	private resolved = new Map<
		string,
		{
			timestampNs: bigint;
			expires: bigint;
			name: string;
			evidence: Evidence[];
			ambiguous: boolean;
		}
	>();
	private synAssociations = new Map<
		string,
		{ timestampNs: bigint; name: string; evidence: Evidence[] }
	>();
	private addFinding(
		packet: ProtocolPacket,
		ruleId: string,
		message: string,
		related: Evidence[] = [],
		alternatives: string[] = [],
	) {
		if (this.result.findings.length >= LIMIT) {
			this.result.limited = true;
			return;
		}
		this.result.findings.push({
			id: `${ruleId}-${packet.packetId}`,
			ruleId,
			version: 1,
			severity: alternatives.length ? "info" : "warning",
			confidence: alternatives.length ? "medium" : "high",
			message,
			evidence: [...packet.evidence, ...related],
			alternatives,
			limitations: ["Only the indexed capture is considered."],
			filter: `frame.number == ${packet.packetId}`,
		});
	}
	add(frame: Frame, d: Decoded, flowId?: string) {
		const context = JSON.stringify([frame.interfaceId, d.vlan]);
		if (d.tcp && ((d.tcp.flags & 5) !== 0 || (d.tcp.flags & 0x17) === 2)) {
			const { sourcePort, destinationPort } = d.tcp;
			this.synAssociations.delete(
				JSON.stringify([
					context,
					d.source,
					d.destination,
					sourcePort,
					destinationPort,
				]),
			);
			this.synAssociations.delete(
				JSON.stringify([
					context,
					d.destination,
					d.source,
					destinationPort,
					sourcePort,
				]),
			);
		}
		if (d.tcp && (d.tcp.flags & 0x17) === 2 && frame.timestampNs !== null) {
			const candidate = this.resolved.get(
				JSON.stringify([context, d.source, d.destination]),
			);
			if (
				candidate &&
				!candidate.ambiguous &&
				candidate.timestampNs <= frame.timestampNs &&
				candidate.expires >= frame.timestampNs &&
				this.result.correlations.length < LIMIT
			) {
				const fields = d.layers
					.flatMap((l) => l.fields)
					.filter((f) =>
						[
							"Flags",
							"Destination port",
							"Source port",
							"Source IP",
							"Destination IP",
						].includes(f.name),
					);
				const evidence = [
					...candidate.evidence,
					...fields.map((f) => ({
						packetId: frame.id,
						field: f.name,
						byteOffset: f.byteOffset,
						byteLength: f.byteLength,
						...(f.bitOffset === undefined ? {} : { bitOffset: f.bitOffset }),
						...(f.bitLength === undefined ? {} : { bitLength: f.bitLength }),
					})),
				];
				this.result.correlations.push({
					id: `dns-tcp-${frame.id}`,
					message: `A matched DNS response for ${candidate.name} contained ${d.destination}, followed by an observed SYN from the DNS requester. Association is possible; causation is unknown.`,
					evidence,
				});
				this.synAssociations.set(
					JSON.stringify([
						context,
						d.source,
						d.destination,
						d.tcp.sourcePort,
						d.tcp.destinationPort,
					]),
					{ timestampNs: frame.timestampNs, name: candidate.name, evidence },
				);
			}
		}
		const app = d.application;
		if (!app) return;
		if (this.result.packets.length >= LIMIT) {
			this.result.limited = true;
			return;
		}
		const fields = d.layers.find((l) => l.name === app.kind)?.fields ?? [];
		const baseFields = fields
			.filter((f) => f.name !== "Compression target")
			.slice(0, 12);
		const targetFields = fields.filter((f) => f.name === "Compression target");
		const evidence = [...baseFields, ...targetFields.slice(0, 32)].map((f) => ({
			packetId: frame.id,
			field: f.name,
			byteOffset: f.byteOffset,
			byteLength: f.byteLength,
			...(f.bitOffset === undefined ? {} : { bitOffset: f.bitOffset }),
			...(f.bitLength === undefined ? {} : { bitLength: f.bitLength }),
		}));
		const p: ProtocolPacket = {
			packetId: frame.id,
			timestampNs: frame.timestampNs,
			protocol: app.kind,
			source: d.source,
			destination: d.destination,
			summary: `${app.kind} · type ${app.code}`,
			group: JSON.stringify([
				context,
				app.kind,
				[d.source, d.destination].sort(),
				app.id ?? "",
			]),
			evidence,
		};
		if (flowId && (app.kind === "TLS" || app.kind === "HTTP/1.1"))
			p.group = flowId;
		this.result.packets.push(p);
		if (app.kind === "DNS") {
			p.group = `dns-${frame.id}`;
			p.summary = `${app.response ? "Response" : "Query"} ${app.question?.split("|")[0] ?? ""}${app.response ? ` · response code ${app.code}` : ""}`;
			const transport = d.udp ?? d.tcp;
			if (!transport) return;
			const from = `${d.source}:${transport.sourcePort}`,
				to = `${d.destination}:${transport.destinationPort}`;
			const key = JSON.stringify([
				context,
				d.udp ? "UDP" : "TCP",
				app.response ? to : from,
				app.response ? from : to,
				app.id,
				app.question,
			]);
			if (app.response) {
				const request = this.dns.get(key);
				if (request) p.group = request.packet.group;
				if (request) {
					this.dns.delete(key);
					this.dnsKeyChars -= key.length;
				}
				if (
					request &&
					app.code === 0 &&
					frame.timestampNs !== null &&
					request.packet.timestampNs !== null &&
					frame.timestampNs >= request.packet.timestampNs
				) {
					for (const answer of app.answers ?? []) {
						if (
							app.question !== `${answer.name}|1|1` ||
							answer.targetOffsets.length > 32 ||
							targetFields.length > 32 ||
							!request.packet.evidence.some(
								(e) => e.field === "Question name",
							) ||
							!answer.ttl ||
							this.resolved.size >= LIMIT
						)
							continue;
						const k = JSON.stringify([context, d.destination, answer.address]),
							prior = this.resolved.get(k);
						this.resolved.set(k, {
							timestampNs: frame.timestampNs,
							expires:
								frame.timestampNs +
								BigInt(Math.min(60, answer.ttl)) * 1_000_000_000n,
							name: answer.name,
							ambiguous:
								!!prior &&
								prior.expires >= frame.timestampNs &&
								(prior.ambiguous || prior.name !== answer.name),
							evidence: [
								...request.packet.evidence,
								...p.evidence,
								...fields
									.filter(
										(f) =>
											((f.byteOffset >= answer.nameStart &&
												f.byteOffset < answer.offset) ||
												(answer.targetOffsets.includes(f.byteOffset) &&
													f.name === "Compression target")) &&
											!p.evidence.some(
												(e) =>
													e.field === f.name && e.byteOffset === f.byteOffset,
											),
									)
									.map((f) => ({
										packetId: frame.id,
										field: f.name,
										byteOffset: f.byteOffset,
										byteLength: f.byteLength,
									})),
								...(!p.evidence.some(
									(e) =>
										e.field === "IPv4 answer" && e.byteOffset === answer.offset,
								)
									? [
											{
												packetId: frame.id,
												field: "IPv4 answer",
												byteOffset: answer.offset,
												byteLength: answer.length,
											},
										]
									: []),
							],
						});
					}
				}
				if (app.code !== 0)
					this.addFinding(
						p,
						"dns-error",
						`DNS response code ${app.code}`,
						request?.packet.evidence ?? [],
					);
			} else if (this.dns.has(key)) {
				p.group = this.dns.get(key)?.packet.group ?? p.group;
			} else {
				if (this.dnsKeyChars + key.length > 2 * 1024 * 1024) {
					this.result.limited = true;
					this.dnsLimited = true;
					return;
				}
				this.dnsKeyChars += key.length;
				this.dns.set(key, { packet: p, code: app.code });
			}
		} else if (app.kind === "DHCP") {
			const names: Record<number, string> = {
				1: "Discover",
				2: "Offer",
				3: "Request",
				4: "Decline",
				5: "ACK",
				6: "NAK",
				7: "Release",
				8: "Inform",
			};
			p.summary = names[app.code] ?? `DHCP message type ${app.code}`;
			const key = JSON.stringify([context, app.id]);
			p.group = key;
			let exchange = this.dhcp.get(key);
			if (!exchange) {
				exchange = { stage: 0, first: p, offers: new Map() };
				this.dhcp.set(key, exchange);
			}
			const server = fields.find((f) => f.name === "Option 54")?.value;
			const address = fields.find((f) => f.name === "Your IP")?.value;
			const requested = fields.find((f) => f.name === "Option 50")?.value;
			if (app.code === 1 && exchange.stage !== 1) {
				exchange.stage = 1;
				exchange.first = p;
				exchange.offers.clear();
				delete exchange.server;
				delete exchange.address;
			}
			if (
				app.code === 2 &&
				(exchange.stage === 1 || exchange.stage === 2) &&
				server &&
				address &&
				address !== "0.0.0.0"
			) {
				if (exchange.offers.size < 16) exchange.offers.set(server, address);
				else this.result.limited = true;
				exchange.stage = 2;
			}
			if (
				app.code === 3 &&
				exchange.stage === 2 &&
				server &&
				requested &&
				exchange.offers.get(server) === requested
			) {
				exchange.server = server;
				exchange.address = requested;
				exchange.stage = 3;
			}
			if (
				app.code === 5 &&
				exchange.stage === 3 &&
				server === exchange.server &&
				address === exchange.address
			)
				exchange.stage = 4;
			if (app.code === 6)
				this.addFinding(
					p,
					"dhcp-nak",
					"DHCP negative acknowledgment observed",
					exchange.first.packetId === p.packetId ? [] : exchange.first.evidence,
				);
		} else if (app.kind === "ARP") {
			p.summary =
				app.code === 1
					? `Who has ${p.destination}?`
					: app.code === 2
						? `${p.source} is at ${app.mac}`
						: `ARP operation ${app.code}`;
			if (
				app.mac &&
				p.source !== "0.0.0.0" &&
				(app.code === 1 || app.code === 2)
			) {
				const key = JSON.stringify([context, p.source]),
					previous = this.arp.get(key);
				if (previous && previous.mac !== app.mac)
					this.addFinding(
						p,
						"arp-conflict",
						`Different MAC addresses claim ${p.source}`,
						previous.packet.evidence,
						[
							"Address conflict",
							"Address reassignment",
							"Proxy ARP or capture overlap",
						],
					);
				this.arp.set(key, { mac: app.mac, packet: p });
			}
		} else if (app.kind === "ICMP" || app.kind === "ICMPv6") {
			const echo = app.kind === "ICMP" ? [0, 8] : [128, 129];
			if (echo.includes(app.code)) {
				p.summary = app.code === echo[0] ? "Echo reply" : "Echo request";
				p.group = JSON.stringify([
					context,
					app.kind,
					[d.source, d.destination].sort(),
					fields.find((f) => f.name === "Identifier")?.value,
					fields.find((f) => f.name === "Sequence")?.value,
				]);
			} else if (app.kind === "ICMPv6" && [135, 136].includes(app.code))
				p.summary =
					app.code === 135 ? "Neighbor solicitation" : "Neighbor advertisement";
			if (
				app.kind === "ICMP"
					? [3, 4, 5, 11, 12].includes(app.code)
					: [1, 2, 3, 4].includes(app.code)
			)
				this.addFinding(
					p,
					"icmp-error",
					`${app.kind} error/control type ${app.code} observed`,
				);
		} else if (app.kind === "HTTP/1.1") {
			p.summary =
				fields.find((f) => f.name === "Start line")?.value.slice(0, 180) ??
				"HTTP header observed";
		} else if (app.kind === "TLS") {
			if (
				app.code === 1 &&
				!app.alert &&
				d.tcp &&
				frame.timestampNs !== null &&
				this.result.correlations.length < LIMIT
			) {
				const key = JSON.stringify([
						context,
						d.source,
						d.destination,
						d.tcp.sourcePort,
						d.tcp.destinationPort,
					]),
					syn = this.synAssociations.get(key);
				const name = fields.find((f) => f.name === "Visible server name");
				if (
					syn &&
					name?.value.toLowerCase() === syn.name &&
					frame.timestampNs >= syn.timestampNs &&
					frame.timestampNs - syn.timestampNs <= 60_000_000_000n
				) {
					this.result.correlations.push({
						id: `dns-tcp-tls-${frame.id}`,
						message: `Visible ClientHello name ${syn.name} matches the earlier DNS name and observed TCP endpoints. Association is inferred from these packets.`,
						evidence: [
							...syn.evidence,
							{
								packetId: frame.id,
								field: name.name,
								byteOffset: name.byteOffset,
								byteLength: name.byteLength,
							},
						],
					});
					this.synAssociations.delete(key);
				}
			}
			p.summary = app.alert
				? `Possible visible TLS alert ${app.code}`
				: `Visible TLS handshake type ${app.code}`;
			if (app.alert)
				this.addFinding(
					p,
					"tls-alert-candidate",
					p.summary,
					[],
					[
						"Plaintext alert",
						"Opaque record without verified encryption state",
					],
				);
		}
	}
	finish(): ProtocolResult {
		if (!this.dnsLimited)
			for (const { packet } of this.dns.values())
				this.addFinding(
					packet,
					"dns-unanswered",
					"Matching DNS response not observed",
					[],
					["Capture coverage", "Unanswered query"],
				);
		for (const exchange of this.dhcp.values())
			if (exchange.stage > 0 && exchange.stage < 4)
				this.addFinding(
					exchange.first,
					"dhcp-incomplete",
					"Complete DHCP Discover/Offer/Request/ACK sequence not observed",
					[],
					["Capture coverage", "Incomplete exchange"],
				);
		return this.result;
	}
}
