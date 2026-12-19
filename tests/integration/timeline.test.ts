import { expect, test } from "vitest";
import { makeTimeline, positionAt } from "../../packages/timeline";
import type { Step } from "../../packages/analyzers/tcp";
function s(timestampNs: bigint | null): Step {
	return {
		id: String(timestampNs),
		timestampNs,
		packetIds: [],
		source: "a",
		destination: "b",
		message: "",
		messageKey: "tcp.segment",
		messageParams: {},
		flags: "",
		stateBefore: "",
		stateAfter: "",
		evidence: [],
		confidence: "high",
	};
}
test("timeline preserves order and presents ties, idle and untimed steps deterministically", () => {
	const steps = [s(0n), s(0n), s(10_000_000_000n), s(null), s(5n)];
	const compressed = makeTimeline(steps, true);
	expect(compressed).toEqual([0, 250, 2250, 2650, 3050]);
	expect(makeTimeline(steps, false)).toEqual([0, 250, 10250, 10650, 11050]);
	expect(positionAt(compressed, 2300)).toBe(2);
	expect(positionAt(compressed, 100)).toBe(0);
	expect(positionAt(compressed, 2300)).toBe(2);
});
