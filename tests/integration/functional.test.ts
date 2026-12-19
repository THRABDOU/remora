import { expect, test } from "vitest";
import { parseFilter } from "../../packages/capture/filter";
import { TopologyTracker } from "../../packages/visualization/topology";
import { indexCapture, memorySource } from "../../packages/capture";
import { decode } from "../../packages/protocols";
import { pcap, handshake } from "../../samples/normal/synthetic";
test("allowlisted display filter is bounded and rejects unsupported syntax", () => {
	expect(parseFilter("tcp")(1, ["Ethernet", "IPv4", "TCP", "TLS"])).toBe(true);
	expect(parseFilter("frame.number == 2")(1, ["TCP"])).toBe(false);
	expect(parseFilter("frame.number == 2")(2, ["TCP"])).toBe(true);
	for (const bad of [
		"tcp || udp",
		"constructor",
		"__proto__",
		"frame.number == 999999999999999999999",
	])
		expect(() => parseFilter(bad)).toThrow();
});
test("topology contains only directional observed endpoint pairs", async () => {
	const raw = pcap(handshake()),
		index = await indexCapture(memorySource(raw)),
		topology = new TopologyTracker();
	for (const f of index.frames)
		topology.add(
			f,
			decode(
				raw.subarray(f.fileOffset, f.fileOffset + f.capturedLength),
				f.linkType,
			),
		);
	expect(topology.list()).toHaveLength(2);
	expect(
		topology
			.list()
			.map((e) => [e.source, e.destination, e.count, e.firstPacket]),
	).toEqual([
		["192.0.2.1", "192.0.2.2", 2, 1],
		["192.0.2.2", "192.0.2.1", 1, 2],
	]);
});
