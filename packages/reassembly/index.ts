import type { Flow, Observation } from "../flows";
export interface ReassembledDirection {
	endpoint: string;
	observedBytes: number;
	missingBytes: number;
	conflictingBytes: number;
	limited: boolean;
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
			present = new Uint8Array(length);
		let observedBytes = 0,
			conflictingBytes = 0;
		for (const { p, start } of ranges) {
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
					observedBytes++;
				}
			}
		}
		summaries.push({
			endpoint,
			observedBytes,
			missingBytes: length - observedBytes,
			conflictingBytes,
			limited: max - min > length,
		});
	}
	return summaries;
}
