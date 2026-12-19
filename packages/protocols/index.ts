import { inspectApplication } from "./application";
export interface ApplicationObservation {
	kind: "DNS" | "DHCP" | "ARP" | "ICMP" | "ICMPv6" | "TLS" | "HTTP/1.1";
	id?: string;
	code: number;
	response?: boolean;
	question?: string;
	alert?: boolean;
	mac?: string;
	answers?: {
		name: string;
		address: string;
		offset: number;
		length: number;
		ttl: number;
		nameStart: number;
		nameLength: number;
		targetOffsets: number[];
	}[];
}
export interface Field {
	name: string;
	value: string;
	byteOffset: number;
	byteLength: number;
	bitOffset?: number;
	bitLength?: number;
}
export interface Layer {
	name: string;
	fields: Field[];
}
export interface Tcp {
	sourcePort: number;
	destinationPort: number;
	sequence: number;
	acknowledgment: number;
	flags: number;
	window: number;
	payloadOffset: number;
	payloadLength: number;
	declaredPayloadLength: number;
}
export interface Decoded {
	source: string;
	destination: string;
	protocol: string;
	layers: Layer[];
	warnings: string[];
	vlan: number[];
	tcp?: Tcp;
	udp?: { sourcePort: number; destinationPort: number };
	application?: ApplicationObservation;
}
export function decode(bytes: Uint8Array, linkType: number): Decoded {
	const d: Decoded = {
		source: "",
		destination: "",
		protocol: "Unknown",
		layers: [],
		warnings: [],
		vlan: [],
	};
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let end = bytes.length;
	const check = (o: number, n: number) => {
		if (o + n > end || o < 0) throw new Error("Truncated header");
	};
	const u8 = (o: number) => v.getUint8(o);
	const u16 = (o: number) => v.getUint16(o);
	const u32 = (o: number) => v.getUint32(o);
	const hex = (o: number, n: number) =>
		Array.from(bytes.subarray(o, o + n), (b) =>
			b.toString(16).padStart(2, "0"),
		).join(":");
	const layer = (name: string) => {
		d.protocol = name;
		const fields: Field[] = [];
		d.layers.push({ name, fields });
		return (
			name: string,
			value: string | number,
			byteOffset: number,
			byteLength: number,
			bitOffset?: number,
			bitLength?: number,
		) =>
			fields.push({
				name,
				value: String(value),
				byteOffset,
				byteLength,
				...(bitOffset === undefined ? {} : { bitOffset }),
				...(bitLength === undefined ? {} : { bitLength }),
			});
	};
	try {
		if (linkType !== 1) throw new Error(`Unsupported link type ${linkType}`);
		check(0, 14);
		const eth = layer("Ethernet");
		d.destination = hex(0, 6);
		d.source = hex(6, 6);
		eth("Destination", d.destination, 0, 6);
		eth("Source", d.source, 6, 6);
		let type = u16(12),
			offset = 14;
		eth("EtherType", `0x${type.toString(16)}`, 12, 2);
		while (type === 0x8100 || type === 0x88a8) {
			if (d.vlan.length >= 8) throw new Error("VLAN nesting limit");
			check(offset, 4);
			const f = layer("VLAN");
			const id = u16(offset) & 4095;
			d.vlan.push(id);
			f("VLAN ID", id, offset, 2, 4, 12);
			type = u16(offset + 2);
			f("EtherType", `0x${type.toString(16)}`, offset + 2, 2);
			offset += 4;
		}
		if (type === 0x0806) {
			check(offset, 28);
			if (
				u16(offset) !== 1 ||
				u16(offset + 2) !== 0x0800 ||
				u8(offset + 4) !== 6 ||
				u8(offset + 5) !== 4
			)
				throw Error("Unsupported ARP address format");
			const f = layer("ARP"),
				op = u16(offset + 6),
				mac = hex(offset + 8, 6),
				sender = Array.from(bytes.subarray(offset + 14, offset + 18)).join("."),
				target = Array.from(bytes.subarray(offset + 24, offset + 28)).join(".");
			f("Operation", op, offset + 6, 2);
			f("Sender MAC", mac, offset + 8, 6);
			f("Sender IP", sender, offset + 14, 4);
			f("Target MAC", hex(offset + 18, 6), offset + 18, 6);
			f("Target IP", target, offset + 24, 4);
			d.source = sender;
			d.destination = target;
			d.application = { kind: "ARP", code: op, mac };
			return d;
		}
		let next: number, declaredEnd: number;
		if (type === 0x0800) {
			check(offset, 20);
			const f = layer("IPv4"),
				ihl = (u8(offset) & 15) * 4,
				total = u16(offset + 2);
			if (u8(offset) >> 4 !== 4 || ihl < 20 || total < ihl)
				throw new Error("Invalid IPv4 header");
			check(offset, ihl);
			declaredEnd = offset + total;
			end = Math.min(end, declaredEnd);
			if (declaredEnd > bytes.length) d.warnings.push("Truncated IPv4 payload");
			d.source = Array.from(bytes.subarray(offset + 12, offset + 16)).join(".");
			d.destination = Array.from(bytes.subarray(offset + 16, offset + 20)).join(
				".",
			);
			next = u8(offset + 9);
			f("Version", 4, offset, 1, 0, 4);
			f("Header length", ihl, offset, 1, 4, 4);
			f("Total length", total, offset + 2, 2);
			f("Identification", u16(offset + 4), offset + 4, 2);
			f("Fragment flags/offset", u16(offset + 6), offset + 6, 2);
			f("TTL", u8(offset + 8), offset + 8, 1);
			f("Protocol", next, offset + 9, 1);
			f("Checksum", u16(offset + 10), offset + 10, 2);
			f("Source IP", d.source, offset + 12, 4);
			f("Destination IP", d.destination, offset + 16, 4);
			if (ihl > 20)
				f("Options", hex(offset + 20, ihl - 20), offset + 20, ihl - 20);
			if (u16(offset + 6) & 0x3fff)
				throw new Error("IPv4 fragmentation not decoded");
			offset += ihl;
		} else if (type === 0x86dd) {
			check(offset, 40);
			if (u8(offset) >> 4 !== 6) throw new Error("Invalid IPv6 version");
			const f = layer("IPv6"),
				length = u16(offset + 4);
			if (!length)
				throw new Error("IPv6 zero payload or jumbogram not decoded");
			declaredEnd = offset + 40 + length;
			end = Math.min(end, declaredEnd);
			if (declaredEnd > bytes.length) d.warnings.push("Truncated IPv6 payload");
			const ip = (o: number) =>
				Array.from({ length: 8 }, (_, i) => u16(o + i * 2).toString(16)).join(
					":",
				);
			d.source = ip(offset + 8);
			d.destination = ip(offset + 24);
			next = u8(offset + 6);
			f("Version", 6, offset, 1, 0, 4);
			f("Payload length", length, offset + 4, 2);
			f("Next header", next, offset + 6, 1);
			f("Hop limit", u8(offset + 7), offset + 7, 1);
			f("Source IP", d.source, offset + 8, 16);
			f("Destination IP", d.destination, offset + 24, 16);
			offset += 40;
			for (let count = 0; [0, 43, 60, 51, 44].includes(next); count++) {
				if (count >= 8) throw new Error("IPv6 extension limit");
				if (next === 44) throw new Error("IPv6 fragmentation not decoded");
				check(offset, 2);
				const n =
					next === 51 ? (u8(offset + 1) + 2) * 4 : (u8(offset + 1) + 1) * 8;
				check(offset, n);
				const e = layer("IPv6 extension");
				e("Type", next, offset, 0);
				next = u8(offset);
				e("Next header", next, offset, 1);
				e("Extension bytes", n, offset, n);
				offset += n;
			}
		} else throw new Error(`Unsupported EtherType 0x${type.toString(16)}`);
		if (next === 6) {
			check(offset, 20);
			const length = (u8(offset + 12) >> 4) * 4;
			if (length < 20) throw new Error("Invalid TCP data offset");
			check(offset, length);
			const f = layer("TCP");
			const tcp = {
				sourcePort: u16(offset),
				destinationPort: u16(offset + 2),
				sequence: u32(offset + 4),
				acknowledgment: u32(offset + 8),
				flags: u16(offset + 12) & 0x1ff,
				window: u16(offset + 14),
				payloadOffset: offset + length,
				payloadLength: end - offset - length,
				declaredPayloadLength: declaredEnd - offset - length,
			};
			f("Source port", tcp.sourcePort, offset, 2);
			f("Destination port", tcp.destinationPort, offset + 2, 2);
			f("Sequence", tcp.sequence, offset + 4, 4);
			f("Acknowledgment", tcp.acknowledgment, offset + 8, 4);
			f("Data offset", length, offset + 12, 1, 0, 4);
			f("Flags", tcp.flags.toString(16).padStart(3, "0"), offset + 12, 2, 7, 9);
			f("Window", tcp.window, offset + 14, 2);
			f("Checksum", u16(offset + 16), offset + 16, 2);
			f("Urgent pointer", u16(offset + 18), offset + 18, 2);
			for (let i = offset + 20; i < offset + length; ) {
				const kind = u8(i);
				if (kind === 0) {
					f("End of options", kind, i, 1);
					break;
				}
				if (kind === 1) {
					f("NOP", kind, i++, 1);
					continue;
				}
				if (i + 2 > offset + length) throw new Error("Truncated TCP option");
				const n = u8(i + 1);
				if (n < 2 || i + n > offset + length)
					throw new Error("Invalid TCP option length");
				f(`Option ${kind}`, hex(i, n), i, n);
				i += n;
			}
			if (tcp.payloadLength)
				f(
					"Captured TCP payload",
					`${tcp.payloadLength} bytes`,
					tcp.payloadOffset,
					tcp.payloadLength,
				);
			d.tcp = tcp;
			inspectApplication(
				bytes,
				tcp.payloadOffset,
				end,
				"TCP",
				[tcp.sourcePort, tcp.destinationPort],
				layer,
				d,
			);
		} else if (next === 17) {
			check(offset, 8);
			const len = u16(offset + 4);
			if (len < 8 || offset + len > declaredEnd)
				throw new Error("Invalid UDP length");
			if (offset + len > end) d.warnings.push("Truncated UDP payload");
			const f = layer("UDP");
			d.udp = { sourcePort: u16(offset), destinationPort: u16(offset + 2) };
			f("Source port", d.udp.sourcePort, offset, 2);
			f("Destination port", d.udp.destinationPort, offset + 2, 2);
			f("Length", len, offset + 4, 2);
			f("Checksum", u16(offset + 6), offset + 6, 2);
			inspectApplication(
				bytes,
				offset + 8,
				Math.min(end, offset + len),
				"UDP",
				[d.udp.sourcePort, d.udp.destinationPort],
				layer,
				d,
			);
		} else if (
			(next === 1 && type === 0x0800) ||
			(next === 58 && type === 0x86dd)
		) {
			check(offset, 4);
			check(offset, 8);
			const kind = next === 1 ? "ICMP" : "ICMPv6",
				t = u8(offset),
				code = u8(offset + 1),
				f = layer(kind);
			f("Type", t, offset, 1);
			f("Code", code, offset + 1, 1);
			f("Checksum", u16(offset + 2), offset + 2, 2);
			if (
				(next === 1 && (t === 0 || t === 8)) ||
				(next === 58 && (t === 128 || t === 129))
			) {
				check(offset, 8);
				f("Identifier", u16(offset + 4), offset + 4, 2);
				f("Sequence", u16(offset + 6), offset + 6, 2);
			}
			if (next === 58 && (t === 135 || t === 136)) {
				check(offset, 24);
				f(
					"Target IPv6",
					Array.from({ length: 8 }, (_, i) =>
						u16(offset + 8 + i * 2).toString(16),
					).join(":"),
					offset + 8,
					16,
				);
			}
			d.application = { kind, code: t };
		} else throw new Error(`Unsupported IP protocol ${next}`);
	} catch (e) {
		d.warnings.push(e instanceof Error ? e.message : "Invalid packet");
	}
	return d;
}
