// Deterministic synthetic Ethernet lab traffic. No private addresses or payloads.
export function tcpFrame(
	flags: number,
	reverse = false,
	seq = 100,
	ack = 0,
	payload = new Uint8Array(0),
	window = 4096,
) {
	const bytes = new Uint8Array(54 + payload.length);
	const v = new DataView(bytes.buffer);
	bytes.set([2, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 1, 8, 0], 0);
	if (reverse) bytes.set([2, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 2], 0);
	bytes[14] = 0x45;
	v.setUint16(16, 40 + payload.length);
	bytes[22] = 64;
	bytes[23] = 6;
	bytes.set(
		reverse ? [192, 0, 2, 2, 192, 0, 2, 1] : [192, 0, 2, 1, 192, 0, 2, 2],
		26,
	);
	v.setUint16(34, reverse ? 80 : 50000);
	v.setUint16(36, reverse ? 50000 : 80);
	v.setUint32(38, seq);
	v.setUint32(42, ack);
	bytes[46] = 0x50;
	bytes[47] = flags;
	v.setUint16(48, window);
	bytes.set(payload, 54);
	function checksum(data: Uint8Array) {
		let sum = 0;
		for (let i = 0; i < data.length; i += 2)
			sum += ((data[i] ?? 0) << 8) + (data[i + 1] ?? 0);
		while (sum > 65535) sum = (sum & 65535) + (sum >>> 16);
		return ~sum & 65535;
	}
	v.setUint16(24, checksum(bytes.subarray(14, 34)));
	const pseudo = new Uint8Array(12 + 20 + payload.length);
	pseudo.set(bytes.subarray(26, 34));
	pseudo[9] = 6;
	new DataView(pseudo.buffer).setUint16(10, 20 + payload.length);
	pseudo.set(bytes.subarray(34), 12);
	v.setUint16(50, checksum(pseudo));
	return bytes;
}
export const handshake = () => [
	tcpFrame(2),
	tcpFrame(18, true, 200, 101),
	tcpFrame(16, false, 101, 201),
];
export function pcap(frames: Uint8Array[], little = true, nano = false) {
	const bytes = new Uint8Array(
			24 + frames.reduce((n, f) => n + 16 + f.length, 0),
		),
		v = new DataView(bytes.buffer);
	v.setUint32(0, nano ? 0xa1b23c4d : 0xa1b2c3d4, little);
	v.setUint16(4, 2, little);
	v.setUint16(6, 4, little);
	v.setUint32(16, 65535, little);
	v.setUint32(20, 1, little);
	let pos = 24;
	for (const [i, frame] of frames.entries()) {
		v.setUint32(pos, 1700000000, little);
		v.setUint32(pos + 4, i % 1000000, little);
		v.setUint32(pos + 8, frame.length, little);
		v.setUint32(pos + 12, frame.length, little);
		bytes.set(frame, pos + 16);
		pos += 16 + frame.length;
	}
	return bytes;
}
export function pcapng(little: boolean, frames: Uint8Array[], simple = false) {
	const parts: Uint8Array[] = [];
	function block(type: number, body: Uint8Array) {
		const b = new Uint8Array(12 + Math.ceil(body.length / 4) * 4),
			v = new DataView(b.buffer);
		v.setUint32(0, type, little);
		v.setUint32(4, b.length, little);
		b.set(body, 8);
		v.setUint32(b.length - 4, b.length, little);
		parts.push(b);
	}
	const shb = new Uint8Array(16),
		s = new DataView(shb.buffer);
	s.setUint32(0, 0x1a2b3c4d, little);
	s.setUint16(4, 1, little);
	s.setBigInt64(8, -1n, little);
	block(0x0a0d0d0a, shb);
	const idb = new Uint8Array(32),
		i = new DataView(idb.buffer);
	i.setUint16(0, 1, little);
	i.setUint32(4, 65535, little);
	i.setUint16(8, 9, little);
	i.setUint16(10, 1, little);
	idb[12] = 9;
	i.setUint16(16, 14, little);
	i.setUint16(18, 8, little);
	i.setBigInt64(20, -2n, little);
	block(1, idb);
	for (const [n, f] of frames.entries()) {
		const b = new Uint8Array((simple ? 4 : 20) + f.length),
			v = new DataView(b.buffer);
		if (simple) {
			v.setUint32(0, f.length, little);
			b.set(f, 4);
			block(3, b);
		} else {
			v.setUint32(8, n + 1, little);
			v.setUint32(12, f.length, little);
			v.setUint32(16, f.length, little);
			b.set(f, 20);
			block(6, b);
		}
	}
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let off = 0;
	for (const p of parts) {
		out.set(p, off);
		off += p.length;
	}
	return out;
}
