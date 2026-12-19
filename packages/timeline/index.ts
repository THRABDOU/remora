import type { Step } from "../analyzers/tcp";
// Capture order is authoritative. A minimum presentation duration keeps short
// observed intervals readable; original timestamps remain on every step.
export function makeTimeline(
	steps: Pick<Step, "timestampNs">[],
	compressIdle: boolean,
): number[] {
	const starts: number[] = [];
	let elapsed = 0;
	for (let i = 0; i < steps.length; i++) {
		starts.push(elapsed);
		const current = steps[i]?.timestampNs,
			next = steps[i + 1]?.timestampNs;
		if (
			current === null ||
			next === null ||
			current === undefined ||
			next === undefined ||
			next < current
		) {
			elapsed += 400;
			continue;
		}
		const delta = Number(next - current) / 1e6;
		elapsed += Math.max(250, compressIdle ? Math.min(2000, delta) : delta);
	}
	return starts;
}
export function positionAt(starts: number[], elapsed: number): number {
	let low = 0,
		high = starts.length;
	while (low < high) {
		const mid = (low + high) >>> 1;
		if ((starts[mid] ?? Infinity) <= elapsed) low = mid + 1;
		else high = mid;
	}
	return Math.max(0, low - 1);
}
