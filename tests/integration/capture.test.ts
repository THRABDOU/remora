import { test, expect } from "vitest";
import fc from "fast-check";
import { indexCapture, memorySource } from "../../packages/capture";
import { decode } from "../../packages/protocols";
import { handshake, pcap, pcapng, tcpFrame } from "../../samples/normal/synthetic";

test.each([true, false])(
	"pcap endian %s with both resolutions",
	async (little) => {
		for (const nano of [true, false]) {
			const bytes = pcap(handshake(), little, nano),
				idx = await indexCapture(memorySource(bytes));
			expect(idx.frames).toHaveLength(3);
			expect(idx.partial).toBe(false);
			expect(idx.frames[1]?.timestampNs).toBe(
				1700000000000000000n + (nano ? 1n : 1000n),
			);
			const f = idx.frames[1];
			if (!f) throw new Error("Missing frame");
			const d = decode(
				bytes.subarray(f.fileOffset, f.fileOffset + f.capturedLength),
				f.linkType,
			);
			expect(d.tcp).toMatchObject({
				flags: 18,
				sequence: 200,
				acknowledgment: 101,
				sourcePort: 80,
				destinationPort: 50000,
			});
			expect(
				d.layers.flatMap((l) => l.fields).find((f) => f.name === "Flags"),
			).toMatchObject({
				byteOffset: 46,
				byteLength: 2,
				bitOffset: 7,
				bitLength: 9,
			});
		}
	},
);
test("pcapng mixed sections, signed offset, simple packet", async () => {
	const a = pcapng(true, handshake()),
		b = pcapng(false, handshake(), true);
	const bytes = new Uint8Array(a.length + b.length);
	bytes.set(a);
	bytes.set(b, a.length);
	const idx = await indexCapture(memorySource(bytes));
	expect(idx.frames).toHaveLength(6);
	expect(idx.frames[0]?.timestampNs).toBe(-1999999999n);
	expect(idx.frames[3]).toMatchObject({
		interfaceId: "1:0",
		timestampNs: null,
		capturedLength: 54,
	});
});
test("partial truncated capture and unsupported link type", async () => {
	const bytes = pcap(handshake());
	const idx = await indexCapture(
		memorySource(bytes.subarray(0, bytes.length - 1)),
	);
	expect(idx.frames).toHaveLength(2);
	expect(idx.partial).toBe(true);
	expect(decode(tcpFrame(2), 147).warnings).toContain(
		"Unsupported link type 147",
	);
});
test("hostile frame bytes never create out-of-bounds evidence", () => {
	fc.assert(
		fc.property(fc.uint8Array({ maxLength: 512 }), (bytes) => {
			const d = decode(bytes, 1);
			for (const f of d.layers.flatMap((l) => l.fields)) {
				expect(f.byteOffset).toBeGreaterThanOrEqual(0);
				expect(f.byteOffset + f.byteLength).toBeLessThanOrEqual(bytes.length);
			}
		}),
		{ numRuns: 1000 },
	);
});
test("arbitrary or truncated capture data is bounded", async () => {
	await fc.assert(
		fc.asyncProperty(fc.uint8Array({ maxLength: 512 }), async (bytes) => {
			try {
				const result = await indexCapture(memorySource(bytes));
				expect(result.stoppedAt).toBeLessThanOrEqual(bytes.length);
			} catch (e) {
				expect(e).toBeInstanceOf(Error);
			}
		}),
		{ numRuns: 500 },
	);
});
