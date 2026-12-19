import type { Flow, Observation } from "../flows";
import { inspectApplication } from "../protocols/application";
import type { Decoded, Layer } from "../protocols";
import type { Evidence } from "../analyzers/tcp";
export interface ReassembledDirection {
	endpoint: string;
	observedBytes: number;
	missingBytes: number;
	conflictingBytes: number;
	limited: boolean;
	application?: {
		protocol: string;
		fields: { name: string; value: string; evidence: Evidence[] }[];
	};
	warnings?: string[];
}
const LIMIT = 8 * 1024 * 1024;
// Compute observed byte coverage using a bounded window, retaining first observed
// bytes for overlap comparison. Unobserved positions never become payload.
export async function reassemble(
	flow: Flow,
	payload: (observation: Observation) => Promise<Uint8Array>,
): Promise<ReassembledDirection[]> {
	let budget = LIMIT;
	const summaries: ReassembledDirection[] = [];
	for (const endpoint of flow.endpoints) {
		const packets = flow.packets.filter(
			(p) => p.from === endpoint && p.tcp.declaredPayloadLength > 0,
		);
		const first = packets[0];
		if (!first) continue;
		const origin = first.tcp.sequence + (first.tcp.flags & 2 ? 1 : 0);
		const ranges = packets.map((p) => ({
			p,
			start: (p.tcp.sequence + (p.tcp.flags & 2 ? 1 : 0) - origin) | 0,
		}));
		let min = 0,
			max = 0;
		for (const { p, start } of ranges) {
			min = Math.min(min, start);
			max = Math.max(max, start + p.tcp.declaredPayloadLength);
		}
		const length = Math.min(max - min, budget);
		budget -= length;
		const data = new Uint8Array(length),
			present = new Uint8Array(length),
			owner = new Uint32Array(Math.min(length, 128 * 1024));
		let observedBytes = 0,
			conflictingBytes = 0;
		for (const [rangeIndex, { p, start }] of ranges.entries()) {
			const offset = start - min;
			if (offset >= length) continue;
			const bytes = await payload(p);
			for (let i = 0; i < Math.min(bytes.length, length - offset); i++) {
				const pos = offset + i,
					b = bytes[i] ?? 0;
				if (present[pos]) {
					if (data[pos] !== b && present[pos] === 1) {
						present[pos] = 2;
						conflictingBytes++;
					}
				} else {
					data[pos] = b;
					present[pos] = 1;
					if (pos < owner.length) owner[pos] = rangeIndex + 1;
					observedBytes++;
				}
			}
		}
		const summary: ReassembledDirection = {
			endpoint,
			observedBytes,
			missingBytes: length - observedBytes,
			conflictingBytes,
			limited: max - min > length,
		};
		const syn = flow.packets.find(
			(p) =>
				p.from === endpoint &&
				(p.tcp.flags & 2) !== 0 &&
				(p.tcp.flags & 4) === 0,
		);
		if (syn && (syn.tcp.sequence + 1) >>> 0 === (origin + min) >>> 0) {
			let contiguous = 0;
			while (
				contiguous < Math.min(length, 128 * 1024) &&
				present[contiguous] === 1
			)
				contiguous++;
			const decoded: Decoded = {
				source: endpoint,
				destination: first.to,
				protocol: "TCP",
				layers: [],
				warnings: [],
				vlan: [],
			};
			const layers: Layer[] = [];
			try {
				inspectApplication(
					data.subarray(0, contiguous),
					0,
					contiguous,
					"TCP",
					[first.tcp.sourcePort, first.tcp.destinationPort],
					(name) => {
						const l: Layer = { name, fields: [] };
						layers.push(l);
						return (
							name,
							value,
							byteOffset,
							byteLength,
							bitOffset,
							bitLength,
						) =>
							l.fields.push({
								name,
								value: String(value),
								byteOffset,
								byteLength,
								...(bitOffset === undefined ? {} : { bitOffset }),
								...(bitLength === undefined ? {} : { bitLength }),
							});
					},
					decoded,
				);
				if (layers.length) {
					const fields: NonNullable<
						ReassembledDirection["application"]
					>["fields"] = [];
					for (const layer of layers) {
						for (const f of layer.fields) {
							const evidence: Evidence[] = [];
							let cursor = f.byteOffset,
								stop = cursor + f.byteLength;
							while (cursor < stop && evidence.length < 256) {
								const ownerId = owner[cursor] ?? 0;
								const range = ranges[ownerId - 1];
								if (!range) break;
								const offset = cursor - (range.start - min),
									maxSize = Math.min(
										stop - cursor,
										range.p.tcp.payloadLength - offset,
									);
								let size = 1;
								while (size < maxSize && owner[cursor + size] === ownerId)
									size++;
								evidence.push({
									packetId: range.p.packetId,
									field: f.name,
									byteOffset: range.p.tcp.payloadOffset + offset,
									byteLength: size,
									...(f.bitLength === undefined
										? {}
										: {
												bitOffset: Math.max(
													0,
													(f.bitOffset ?? 0) - (cursor - f.byteOffset) * 8,
												),
												bitLength: Math.max(
													0,
													Math.min(
														size * 8,
														(f.bitOffset ?? 0) +
															f.bitLength -
															(cursor - f.byteOffset) * 8,
													) -
														Math.max(
															0,
															(f.bitOffset ?? 0) - (cursor - f.byteOffset) * 8,
														),
												),
											}),
								});
								cursor += size;
							}
							if (cursor === stop && evidence.length)
								fields.push({ name: f.name, value: f.value, evidence });
							else if (f.byteLength > 0)
								summary.warnings = [
									"Some reassembled fields exceeded the evidence-range budget.",
								];
						}
					}
					summary.application = { protocol: layers[0]?.name ?? "TCP", fields };
				}
			} catch (e) {
				summary.warnings = [
					e instanceof Error ? e.message : "Unsupported reassembled message",
				];
			}
		} else
			summary.warnings = [
				"Stream start is not established by a matching observed SYN.",
			];
		summaries.push(summary);
	}
	return summaries;
}
