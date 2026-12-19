import { handshake, pcap, tcpFrame } from "./synthetic";
export type LessonId = "tcp" | "dns" | "dhcp" | "arp" | "icmp";
function checksum(data: Uint8Array) {
	let sum = 0;
	for (let i = 0; i < data.length; i += 2)
		sum += ((data[i] ?? 0) << 8) + (data[i + 1] ?? 0);
	while (sum > 65535) sum = (sum & 65535) + (sum >>> 16);
	return ~sum & 65535;
}
function ipv4(
	payload: Uint8Array,
	protocol: number,
	reverse = false,
	src?: number[],
	dst?: number[],
) {
	const b = new Uint8Array(34 + payload.length);
	b.set(tcpFrame(2, reverse).subarray(0, 34));
	if (reverse) b.set([2, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 2], 0);
	const v = new DataView(b.buffer);
	b[23] = protocol;
	v.setUint16(16, 20 + payload.length);
	v.setUint16(24, 0);
	if (src) b.set(src, 26);
	if (dst) b.set(dst, 30);
	v.setUint16(24, checksum(b.subarray(14, 34)));
	b.set(payload, 34);
	return b;
}
function udp(
	payload: Uint8Array,
	source: number,
	dest: number,
	reverse = false,
	src?: number[],
	dst?: number[],
) {
	const b = new Uint8Array(8 + payload.length),
		v = new DataView(b.buffer);
	v.setUint16(0, source);
	v.setUint16(2, dest);
	v.setUint16(4, b.length);
	b.set(payload, 8);
	return ipv4(b, 17, reverse, src, dst);
}
function dns(response: boolean) {
	const data = new Uint8Array(response ? 45 : 29),
		v = new DataView(data.buffer);
	v.setUint16(0, 0x1234);
	v.setUint16(2, response ? 0x8180 : 0x0100);
	v.setUint16(4, 1);
	data.set([7, 101, 120, 97, 109, 112, 108, 101, 3, 99, 111, 109, 0], 12);
	v.setUint16(25, 1);
	v.setUint16(27, 1);
	if (response) {
		v.setUint16(6, 1);
		data.set([0xc0, 12, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4, 192, 0, 2, 2], 29);
	}
	return udp(data, response ? 53 : 50000, response ? 50000 : 53, response);
}
function dhcp(code: number) {
	const server = code === 2 || code === 5,
		b = new Uint8Array(256),
		v = new DataView(b.buffer);
	b[0] = server ? 2 : 1;
	b[1] = 1;
	b[2] = 6;
	v.setUint32(4, 0x10203040);
	v.setUint16(10, 0x8000);
	b.set([2, 0, 0, 0, 0, 1], 28);
	if (server) {
		b.set([192, 0, 2, 10], 16);
		b.set([192, 0, 2, 2], 20);
	}
	v.setUint32(236, 0x63825363);
	b.set(
		code === 1
			? [53, 1, code, 255]
			: code === 3
				? [53, 1, code, 50, 4, 192, 0, 2, 10, 54, 4, 192, 0, 2, 2, 255]
				: [53, 1, code, 54, 4, 192, 0, 2, 2, 51, 4, 0, 0, 14, 16, 255],
		240,
	);
	const f = udp(
		b,
		server ? 67 : 68,
		server ? 68 : 67,
		server,
		server ? [192, 0, 2, 2] : [0, 0, 0, 0],
		[255, 255, 255, 255],
	);
	f.fill(255, 0, 6);
	return f;
}
function arp(reply: boolean) {
	const b = new Uint8Array(42),
		v = new DataView(b.buffer),
		client = [2, 0, 0, 0, 0, 1],
		server = [2, 0, 0, 0, 0, 2];
	b.set(reply ? client : [255, 255, 255, 255, 255, 255], 0);
	b.set(reply ? server : client, 6);
	v.setUint16(12, 0x806);
	v.setUint16(14, 1);
	v.setUint16(16, 0x800);
	b[18] = 6;
	b[19] = 4;
	v.setUint16(20, reply ? 2 : 1);
	b.set(reply ? server : client, 22);
	b.set(reply ? [192, 0, 2, 2] : [192, 0, 2, 1], 28);
	b.set(reply ? client : [0, 0, 0, 0, 0, 0], 32);
	b.set(reply ? [192, 0, 2, 1] : [192, 0, 2, 2], 38);
	return b;
}
function echo(reply: boolean) {
	const p = new Uint8Array([reply ? 0 : 8, 0, 0, 0, 0, 1, 0, 1, 82, 77, 82]);
	new DataView(p.buffer).setUint16(2, checksum(p));
	return ipv4(p, 1, reply);
}
export function lessonCapture(id: LessonId): Uint8Array {
	switch (id) {
		case "tcp":
			return pcap(handshake());
		case "dns":
			return pcap([dns(false), dns(true)]);
		case "dhcp":
			return pcap([1, 2, 3, 5].map(dhcp));
		case "arp":
			return pcap([arp(false), arp(true)]);
		case "icmp":
			return pcap([echo(false), echo(true)]);
	}
}
export const lessonIds: LessonId[] = ["tcp", "dns", "dhcp", "arp", "icmp"];
export function isLessonId(id: string | null): id is LessonId {
	return lessonIds.some((v) => v === id);
}
