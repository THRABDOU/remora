import { expect, test } from "vitest";
import { indexCapture, memorySource } from "../../packages/capture";
import { decode } from "../../packages/protocols";
import { FlowTracker } from "../../packages/flows";
import { analyzeTcp } from "../../packages/analyzers/tcp";
import { reassemble } from "../../packages/reassembly";
import { pcap, handshake, tcpFrame } from "../../samples/normal/synthetic";
async function flowSet(frames: Uint8Array[]) {
	const bytes = pcap(frames);
	const idx = await indexCapture(memorySource(bytes)),
		tracker = new FlowTracker();
	for (const f of idx.frames)
		tracker.add(
			f,
			decode(
				bytes.subarray(f.fileOffset, f.fileOffset + f.capturedLength),
				f.linkType,
			),
		);
	return tracker.flows;
}
test("observed handshake with linked evidence, deterministic output", async () => {
	const [flow] = await flowSet(handshake());
	if (!flow) throw Error("No flow");
	const story = analyzeTcp(flow);
	expect(story.summary).toContain("Three-way handshake observed");
	expect(story.steps.map((s) => s.stateAfter)).toEqual([
		"SYN observed",
		"SYN acknowledged",
		"Handshake observed",
	]);
	expect(story.steps[2]?.packetIds).toEqual([3, 1, 2]);
	expect(story.steps[1]?.evidence).toContainEqual({
		packetId: 2,
		field: "Flags",
		byteOffset: 46,
		byteLength: 2,
		bitOffset: 7,
		bitLength: 9,
	});
	expect(story.findings).toHaveLength(0);
	expect(analyzeTcp(flow)).toEqual(story);
});
test("midstream and wrong ACK cannot establish handshake", async () => {
	for (const frames of [
		handshake().slice(1),
		[tcpFrame(2), tcpFrame(18, true, 200, 999), tcpFrame(16, false, 101, 201)],
	]) {
		const [flow] = await flowSet(frames);
		if (!flow) throw Error("Missing flow");
		expect(analyzeTcp(flow).summary).toBe("Handshake not fully observed");
	}
});
test("zero window, reset, repeated range, reordered range, duplicate ACK", async () => {
	const payload = new Uint8Array([1, 2, 3]);
	const [flow] = await flowSet([
		...handshake(),
		tcpFrame(16, false, 108, 201, payload),
		tcpFrame(16, false, 101, 201, payload),
		tcpFrame(16, false, 101, 201, payload),
		tcpFrame(16, true, 201, 104, new Uint8Array(), 0),
		tcpFrame(16, true, 201, 104, new Uint8Array(), 0),
		tcpFrame(4, true, 201, 104),
	]);
	if (!flow) throw Error("Missing flow");
	const story = analyzeTcp(flow);
	expect(story.findings.map((f) => f.ruleId)).toEqual(
		expect.arrayContaining([
			"zero-window",
			"reset",
			"retransmission-candidate",
			"out-of-order-candidate",
			"duplicate-ack-candidate",
		]),
	);
	expect(
		story.findings.find((f) => f.ruleId === "retransmission-candidate")
			?.alternatives,
	).toContain("Duplicate capture");
});
test("sequence wrap, FIN acknowledgment and reused tuple", async () => {
	const flows = await flowSet([
		tcpFrame(2, false, 0xffffffff),
		tcpFrame(18, true, 200, 0),
		tcpFrame(16, false, 0, 201),
		tcpFrame(17, false, 0, 201),
		tcpFrame(17, true, 201, 1),
		tcpFrame(16, false, 1, 202),
		tcpFrame(2, false, 50),
	]);
	const flow = flows[0];
	if (!flow) throw Error("Missing flow");
	expect(analyzeTcp(flow).steps.at(-1)?.stateAfter).toBe(
		"Both FINs acknowledged",
	);
	expect(flows).toHaveLength(2);
	expect(flows[1]?.epoch).toBe(2);
});
test("reassembly preserves missing and conflicting positions", async () => {
	const frames = [
		...handshake(),
		tcpFrame(16, false, 101, 201, new Uint8Array([1, 2])),
		tcpFrame(16, false, 105, 201, new Uint8Array([5, 6])),
		tcpFrame(16, false, 102, 201, new Uint8Array([9])),
	];
	const [flow] = await flowSet(frames);
	if (!flow) throw Error("Missing flow");
	const result = await reassemble(
		flow,
		async (p) => frames[p.packetId - 1]?.subarray(54) ?? new Uint8Array(),
	);
	expect(result[0]).toMatchObject({
		observedBytes: 4,
		missingBytes: 2,
		conflictingBytes: 1,
		limited: false,
	});
});
test("truncated payload preserves declared size and suppresses RTT inference", async () => {
	const data = tcpFrame(
		16,
		false,
		101,
		201,
		new Uint8Array([1, 2, 3, 4]),
	).subarray(0, 55);
	const [flow] = await flowSet([
		...handshake(),
		data,
		tcpFrame(16, true, 201, 105),
	]);
	if (!flow) throw Error("Missing flow");
	const story = analyzeTcp(flow);
	expect(story.steps[3]?.message).toContain("1 captured of 4 declared");
	expect(story.steps[3]?.confidence).toBe("medium");
	expect(story.rttSamples.some((s) => s.sentPacket === 4)).toBe(false);
});
test("split HTTP header is reassembled only across known contiguous bytes", async () => {
	const a = Uint8Array.from(Buffer.from("GET / HTTP/1."));
	const b = Uint8Array.from(Buffer.from("1\r\nHost: example.com\r\n\r\n"));
	const frames = [
		...handshake(),
		tcpFrame(16, false, 101, 201, a),
		tcpFrame(16, false, 101 + a.length, 201, b),
	];
	const [flow] = await flowSet(frames);
	if (!flow) throw Error("Missing flow");
	const result = await reassemble(
		flow,
		async (p) => frames[p.packetId - 1]?.subarray(54) ?? new Uint8Array(),
	);
	const field = result[0]?.application?.fields.find(
		(f) => f.name === "Start line",
	);
	expect(field?.value).toBe("GET / HTTP/1.1");
	expect(field?.evidence.map((e) => e.packetId)).toEqual([4, 5]);
	const [gapFlow] = await flowSet([
		...handshake(),
		tcpFrame(16, false, 101, 201, a),
		tcpFrame(16, false, 102 + a.length, 201, b),
	]);
	if (!gapFlow) throw Error("Missing flow");
	const gap = await reassemble(
		gapFlow,
		async (p) => frames[p.packetId - 1]?.subarray(54) ?? new Uint8Array(),
	);
	expect(gap[0]?.application).toBeUndefined();
});
