import { test, expect } from "vitest";

import { decode } from "../../packages/protocols";
import {
	pcap,
	pcapng,
	tcpFrame,
	handshake,
} from "../../samples/normal/synthetic";
import { indexCapture, memorySource } from "../../packages/capture";
import { FlowTracker } from "../../packages/flows";
import { analyzeTcp } from "../../packages/analyzers/tcp";
import { reassemble } from "../../packages/reassembly";
import { ProtocolTracker } from "../../packages/analyzers/protocols";
import { lessonCapture } from "../../samples/normal/lessons";

function required<T>(value: T | null | undefined): T {
	if (value == null) throw Error("Missing fixture value");
	return value;
}
async function inspect(capture: Uint8Array) {
	const idx = await indexCapture(memorySource(capture));
	const flows = new FlowTracker(),
		apps = new ProtocolTracker();
	for (const f of idx.frames) {
		const d = decode(
			capture.subarray(f.fileOffset, f.fileOffset + f.capturedLength),
			f.linkType,
		);
		flows.add(f, d);
		apps.add(f, d);
	}
	return {
		idx,
		stories: flows.flows.map(analyzeTcp),
		applications: apps.finish(),
	};
}
test("reset between SYN-ACK and final ACK", async () => {
	const b = pcap([
		...handshake().slice(0, 2),
		tcpFrame(4, true, 201),
		tcpFrame(16, false, 101, 201),
	]);
	const { stories } = await inspect(b);
	expect(stories[0]?.summary).toBe("Handshake not fully observed");
	expect(stories[0]?.steps[3]?.confidence).toBe("medium");
	expect(stories[0]?.steps[3]?.evidence.some((e) => e.packetId === 3)).toBe(
		true,
	);
});
test.each([true, false])(
	"obsolete pcapng packet block before supported EPB (%s)",
	async (little) => {
		const b = pcapng(little, handshake());
		const v = new DataView(b.buffer);
		let p = 0;
		while (v.getUint32(p, little) !== 6) p += v.getUint32(p + 4, little);
		v.setUint32(p, 2, little);
		const { idx } = await inspect(b);
		expect(idx.frames[0]?.id).toBe(1);
		expect(idx.frames.map((f) => b[f.fileOffset + 47])).toEqual([2, 18, 16]);
		expect(idx.partial).toBe(false);
	},
);
test("malformed TLS hello does not produce an observation", async () => {
	const b = tcpFrame(
		16,
		false,
		101,
		201,
		Uint8Array.of(22, 3, 3, 0, 4, 1, 0, 0, 0),
	);
	const d = decode(b, 1);
	const raw = pcap([...handshake(), b]);
	expect(d.warnings.length).toBeGreaterThan(0);
	expect(d.application).toBeUndefined();
	expect((await inspect(raw)).applications.packets).toHaveLength(0);
});
test("DHCP incomplete packet without direction validation", async () => {
	const raw = lessonCapture("dhcp"),
		idx = await indexCapture(memorySource(raw));
	const items = idx.frames.map((f) =>
		raw.slice(f.fileOffset, f.fileOffset + f.capturedLength),
	);
	// Change BOOTP replies into BOOTREQUESTs, and leave UDP direction and type inconsistent.
	if (!items[1] || !items[3]) throw Error("Missing DHCP frames");
	items[1][42] = 1;
	items[3][42] = 1;
	const capture = pcap(items);
	const out = await inspect(capture);
	expect(out.applications.findings.map((f) => f.ruleId)).toContain(
		"dhcp-incomplete",
	);
});
test("truncated ICMPv4 error cannot produce a finding", async () => {
	const b = tcpFrame(2).slice(0, 38);
	const v = new DataView(b.buffer);
	b[23] = 1;
	v.setUint16(16, 24);
	b.set([3, 1, 0, 0], 34);
	const raw = pcap([b]);
	const d = decode(b, 1),
		out = await inspect(raw);
	expect(d.warnings.length).toBeGreaterThan(0);
	expect(out.applications.findings).toHaveLength(0);
});
test("synthetic reverse frames reverse Ethernet addresses", () => {
	const b = handshake();
	expect(Array.from(required(b[0]).subarray(0, 6))).toEqual(
		Array.from(required(b[1]).subarray(6, 12)),
	);
});

async function analyze(raw: Uint8Array) {
	const index = await indexCapture(memorySource(raw));
	const t = new ProtocolTracker(),
		f = new FlowTracker();
	for (const p of index.frames) {
		const d = decode(
			raw.subarray(p.fileOffset, p.fileOffset + p.capturedLength),
			p.linkType,
		);
		t.add(p, d);
		f.add(p, d);
	}
	return { a: t.finish(), f: f.flows };
}
function clientHello() {
	const name = Buffer.from("example.com");
	const b = new Uint8Array(52 + name.length),
		v = new DataView(b.buffer);
	v.setUint16(0, 0x303);
	v.setUint16(35, 2);
	v.setUint16(37, 0x1301);
	b[39] = 1;
	v.setUint16(41, 9 + name.length);
	v.setUint16(45, 5 + name.length);
	v.setUint16(47, 3 + name.length);
	v.setUint16(50, name.length);
	b.set(name, 52);
	const h = new Uint8Array(9 + b.length),
		w = new DataView(h.buffer);
	h.set([22, 3, 3], 0);
	w.setUint16(3, b.length + 4);
	h[5] = 1;
	w.setUint16(7, b.length);
	h.set(b, 9);
	return h;
}
test("old DNS correlation expires on reset and tuple reuse", async () => {
	const dns = lessonCapture("dns"),
		idx = await indexCapture(memorySource(dns)),
		frames = idx.frames.map((f) =>
			dns.slice(f.fileOffset, f.fileOffset + f.capturedLength),
		);
	// Last DNS RR has TTL=60 at DNS offset 35; shorten to 1 second.
	new DataView(required(frames[1]).buffer).setUint32(42 + 35, 1);
	const list = [
		...frames,
		tcpFrame(2),
		tcpFrame(4, true, 0),
		tcpFrame(2, false, 300),
		tcpFrame(18, true, 400, 301),
		tcpFrame(16, false, 301, 401),
		tcpFrame(24, false, 301, 401, clientHello()),
	];
	const raw = pcap(list),
		ix = await indexCapture(memorySource(raw)),
		v = new DataView(raw.buffer);
	for (const f of ix.frames.slice(4))
		v.setUint32(f.fileOffset - 16, 1700000002, true);
	const out = await analyze(raw);
	expect(out.a.correlations.map((c) => c.id)).toEqual(["dns-tcp-3"]);
});
test("TCP data step links length and payload evidence", async () => {
	const frames = [
		...handshake(),
		tcpFrame(24, false, 101, 201, Uint8Array.of(1, 2, 3)),
	];
	const raw = pcap(frames);
	const out = await analyze(raw);
	const s = required(analyzeTcp(required(out.f[0])).steps[3]);
	expect(s.message).toBe("3 captured of 3 declared TCP payload bytes");
	expect(s.evidence.map((e) => e.field)).toEqual(
		expect.arrayContaining([
			"Total length",
			"Data offset",
			"Captured TCP payload",
		]),
	);
});
test("split DNS response preserves bit evidence", async () => {
	const b = lessonCapture("dns"),
		idx = await indexCapture(memorySource(b)),
		f = required(idx.frames[1]),
		payload = b.slice(f.fileOffset + 42, f.fileOffset + f.capturedLength);
	const response = new Uint8Array(2 + payload.length);
	new DataView(response.buffer).setUint16(0, payload.length);
	response.set(payload, 2);
	const frames = [
		...handshake(),
		tcpFrame(16, true, 201, 101, response.slice(0, 5)),
		tcpFrame(16, true, 206, 101, response.slice(5)),
	];
	for (const f of frames) {
		const v = new DataView(f.buffer);
		const port = v.getUint16(34) === 80 ? 34 : 36;
		v.setUint16(port, 53);
	}
	const raw = pcap(frames);
	const out = await analyze(raw);
	const result = await reassemble(required(out.f[0]), async (o) =>
		required(frames[o.packetId - 1]).subarray(o.tcp.payloadOffset),
	);
	const field = required(
		result[0]?.application?.fields.find((f) => f.name === "Response"),
	);
	expect(field.value).toBe("1");
	expect(field.evidence[0]?.bitLength).toBe(1);
});

test("DNS association remains valid through a matching SYN-ACK and ACK", async () => {
	const dns = lessonCapture("dns");
	const index = await indexCapture(memorySource(dns));
	const frames = index.frames.map((f) =>
		dns.slice(f.fileOffset, f.fileOffset + f.capturedLength),
	);
	const capture = pcap([
		...frames,
		...handshake(),
		tcpFrame(24, false, 101, 201, clientHello()),
	]);
	const out = await analyze(capture);
	expect(out.a.correlations.map((c) => c.id)).toEqual([
		"dns-tcp-3",
		"dns-tcp-tls-6",
	]);
});

test("compressed DNS question budget rejects expanded oversized transactions", () => {
	const name = Buffer.from([1, 97, 0]);
	const payload = Buffer.alloc(12 + name.length + 4 + 255 * 6);
	payload.writeUInt16BE(256, 4);
	name.copy(payload, 12);
	Buffer.from([0, 1, 0, 1]).copy(payload, 15);
	for (let i = 0; i < 255; i++)
		Buffer.from([0xc0, 12, 0, 1, 0, 1]).copy(payload, 19 + i * 6);
	const frame = new Uint8Array(42 + payload.length);
	frame.set(tcpFrame(2).subarray(0, 34));
	frame[23] = 17;
	const view = new DataView(frame.buffer);
	view.setUint16(16, 28 + payload.length);
	view.setUint16(34, 50000);
	view.setUint16(36, 53);
	view.setUint16(38, 8 + payload.length);
	frame.set(payload, 42);
	const decoded = decode(frame, 1);
	expect(decoded.application).toBeUndefined();
	expect(decoded.warnings).toContain("DNS record budget reached");
});

test("large matched ACK interval change links both samples", async () => {
	const raw = pcap([
		...handshake(),
		tcpFrame(24, false, 101, 201, Uint8Array.of(1)),
		tcpFrame(16, true, 201, 102),
		tcpFrame(24, false, 102, 201, Uint8Array.of(2)),
		tcpFrame(16, true, 201, 103),
	]);
	const idx = await indexCapture(memorySource(raw));
	const view = new DataView(raw.buffer);
	for (const [i, f] of idx.frames.entries())
		view.setUint32(
			f.fileOffset - 12,
			[0, 1000, 2000, 3000, 4000, 5000, 55000][i] ?? 0,
			true,
		);
	const out = await inspect(raw);
	const finding = out.stories[0]?.findings.find(
		(f) => f.ruleId === "ack-interval-increase",
	);
	expect(finding?.evidence.map((e) => e.packetId)).toEqual(
		expect.arrayContaining([4, 5, 6, 7]),
	);
});
