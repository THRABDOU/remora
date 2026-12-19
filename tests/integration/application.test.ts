import { expect, test } from "vitest";
import { decode } from "../../packages/protocols";
import { ProtocolTracker } from "../../packages/analyzers/protocols";
import { tcpFrame, pcap } from "../../samples/normal/synthetic";
import { indexCapture, memorySource } from "../../packages/capture";
function udp(payload: Uint8Array, source = 50000, dest = 53, reverse = false) {
	const b = new Uint8Array(42 + payload.length),
		v = new DataView(b.buffer);
	b.set(tcpFrame(2, reverse).subarray(0, 34));
	b[23] = 17;
	v.setUint16(16, 28 + payload.length);
	v.setUint16(34, source);
	v.setUint16(36, dest);
	v.setUint16(38, 8 + payload.length);
	b.set(payload, 42);
	return b;
}
function dns(response = false, code = 0, cycle = false) {
	const b = new Uint8Array(cycle ? 18 : 29),
		v = new DataView(b.buffer);
	v.setUint16(0, 123);
	v.setUint16(2, response ? 0x8180 | code : 0x100);
	v.setUint16(4, 1);
	if (cycle) {
		b[12] = 0xc0;
		b[13] = 12;
		v.setUint16(14, 1);
		v.setUint16(16, 1);
	} else {
		b.set([7, 101, 120, 97, 109, 112, 108, 101, 3, 99, 111, 109, 0], 12);
		v.setUint16(25, 1);
		v.setUint16(27, 1);
	}
	return b;
}
function dhcp(code: number) {
	const b = new Uint8Array(256),
		v = new DataView(b.buffer);
	b[0] = code === 2 || code === 5 || code === 6 ? 2 : 1;
	b[1] = 1;
	b[2] = 6;
	v.setUint32(4, 11);
	b.set([2, 0, 0, 0, 0, 1], 28);
	v.setUint32(236, 0x63825363);
	if (b[0] === 2) b.set([192, 0, 2, 10], 16);
	b.set(
		code === 1
			? [53, 1, code, 255]
			: code === 3
				? [53, 1, code, 54, 4, 192, 0, 2, 2, 50, 4, 192, 0, 2, 10, 255]
				: [53, 1, code, 54, 4, 192, 0, 2, 2, 255],
		240,
	);
	return b[0] === 2 ? udp(b, 67, 68, true) : udp(b, 68, 67);
}
function arp(mac: number) {
	const b = new Uint8Array(42),
		v = new DataView(b.buffer);
	v.setUint16(12, 0x806);
	v.setUint16(14, 1);
	v.setUint16(16, 0x800);
	b[18] = 6;
	b[19] = 4;
	v.setUint16(20, 2);
	b.set([2, 0, 0, 0, 0, mac, 192, 0, 2, 1], 22);
	b.set([192, 0, 2, 2], 38);
	return b;
}
async function findings(frames: Uint8Array[]) {
	const raw = pcap(frames),
		idx = await indexCapture(memorySource(raw)),
		tracker = new ProtocolTracker();
	for (const [i, f] of idx.frames.entries()) {
		const b = frames[i];
		if (b) tracker.add(f, decode(b, f.linkType));
	}
	return tracker.finish();
}
test("DNS normal, failure and cyclic or truncated name handling", async () => {
	const q = udp(dns()),
		r = udp(dns(true), 53, 50000, true);
	expect(decode(q, 1).application).toMatchObject({
		kind: "DNS",
		question: "example.com|1|1",
	});
	expect((await findings([q, r])).findings).toHaveLength(0);
	expect(
		(await findings([q, udp(dns(true, 3), 53, 50000, true)])).findings[0]
			?.ruleId,
	).toBe("dns-error");
	expect((await findings([q])).findings[0]?.ruleId).toBe("dns-unanswered");
	expect(decode(udp(dns(false, 0, true)), 1).warnings[0]).toContain("cycle");
	expect(decode(q.subarray(0, q.length - 1), 1).application).toBeUndefined();
});
test("DHCP exchange, NAK and partial capture", async () => {
	expect((await findings([1, 2, 3, 5].map(dhcp))).findings).toHaveLength(0);
	expect(
		(await findings([1, 2, 3, 6].map(dhcp))).findings.map((f) => f.ruleId),
	).toContain("dhcp-nak");
	expect((await findings([dhcp(1)])).findings[0]?.ruleId).toBe(
		"dhcp-incomplete",
	);
});
test("ARP conflict and truncated ARP", async () => {
	expect(decode(arp(1), 1).application?.kind).toBe("ARP");
	expect((await findings([arp(1), arp(1)])).findings).toHaveLength(0);
	expect((await findings([arp(1), arp(2)])).findings[0]?.ruleId).toBe(
		"arp-conflict",
	);
	expect(decode(arp(1).subarray(0, 35), 1).warnings).not.toHaveLength(0);
});
test("HTTP cleartext, TLS opaque/visible records, ICMP errors", async () => {
	const http = Uint8Array.from(
		Buffer.from("GET / HTTP/1.1\r\nHost: example.com\r\n\r\n"),
	);
	expect(decode(tcpFrame(16, false, 1, 1, http), 1).application?.kind).toBe(
		"HTTP/1.1",
	);
	expect(
		decode(tcpFrame(16, false, 1, 1, http.subarray(0, 20)), 1).application,
	).toBeUndefined();
	const tls = tcpFrame(
		16,
		false,
		1,
		1,
		new Uint8Array([21, 3, 3, 0, 2, 2, 40]),
	);
	expect((await findings([tls])).findings[0]?.ruleId).toBe(
		"tls-alert-candidate",
	);
	const opaque = tcpFrame(
		16,
		false,
		1,
		1,
		new Uint8Array([23, 3, 3, 0, 2, 2, 40]),
	);
	expect(decode(opaque, 1).application).toBeUndefined();
	const icmp = tcpFrame(2).subarray(0, 42).slice();
	icmp[23] = 1;
	new DataView(icmp.buffer).setUint16(16, 28);
	icmp[34] = 3;
	icmp[35] = 1;
	expect((await findings([icmp])).findings[0]?.ruleId).toBe("icmp-error");
});
test("correlation requires matching DNS answer, SYN and visible ClientHello", async () => {
	const response = new Uint8Array(45);
	response.set(dns(true));
	const v = new DataView(response.buffer);
	v.setUint16(6, 1);
	response.set([0xc0, 12, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4, 192, 0, 2, 2], 29);
	const host = Uint8Array.from(Buffer.from("example.com"));
	const body = new Uint8Array(
			2 + 32 + 1 + 2 + 2 + 1 + 1 + 2 + 4 + 2 + 1 + 2 + host.length,
		),
		b = new DataView(body.buffer);
	b.setUint16(0, 0x303);
	b.setUint16(35, 2);
	b.setUint16(37, 0x1301);
	body[39] = 1;
	body[40] = 0;
	b.setUint16(41, 4 + 5 + host.length);
	b.setUint16(43, 0);
	b.setUint16(45, 5 + host.length);
	b.setUint16(47, 3 + host.length);
	body[49] = 0;
	b.setUint16(50, host.length);
	body.set(host, 52);
	const hello = new Uint8Array(9 + body.length),
		h = new DataView(hello.buffer);
	hello.set([22, 3, 3], 0);
	h.setUint16(3, body.length + 4);
	hello[5] = 1;
	h.setUint16(7, body.length);
	hello.set(body, 9);
	const tcpHello = tcpFrame(16, false, 101, 201, hello);
	expect(
		decode(tcpHello, 1)
			.layers.flatMap((l) => l.fields)
			.find((f) => f.name === "Visible server name")?.value,
	).toBe("example.com");
	const result = await findings([
		udp(dns()),
		udp(response, 53, 50000, true),
		tcpFrame(2),
		tcpHello,
	]);
	expect(result.correlations.map((x) => x.id)).toEqual([
		"dns-tcp-3",
		"dns-tcp-tls-4",
	]);
	expect(
		(await findings([udp(response, 53, 50000, true), tcpFrame(2), tcpHello]))
			.correlations,
	).toHaveLength(0);
});
test("IPv6 neighbor solicitation and malformed header remain bounded", () => {
	const bytes = new Uint8Array(14 + 40 + 24),
		v = new DataView(bytes.buffer);
	v.setUint16(12, 0x86dd);
	bytes[14] = 0x60;
	v.setUint16(18, 24);
	bytes[20] = 58;
	bytes[21] = 255;
	bytes[22] = 0xfe;
	bytes[23] = 0x80;
	bytes[37] = 1;
	bytes[38] = 0xff;
	bytes[39] = 2;
	bytes[53] = 1;
	bytes[54] = 135;
	bytes[62] = 0xfe;
	bytes[63] = 0x80;
	bytes[77] = 2;
	const d = decode(bytes, 1);
	expect(d.application).toMatchObject({ kind: "ICMPv6", code: 135 });
	expect(
		d.layers.flatMap((l) => l.fields).find((f) => f.name === "Target IPv6"),
	).toMatchObject({ byteOffset: 62, byteLength: 16 });
	expect(decode(bytes.subarray(0, 70), 1).application).toBeUndefined();
});
