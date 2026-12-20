import type { Decoded } from "./index";
type AddField = (
	name: string,
	value: string | number,
	offset: number,
	length: number,
	bitOffset?: number,
	bitLength?: number,
) => void;
type LayerFactory = (name: string) => AddField;
export function inspectApplication(
	bytes: Uint8Array,
	start: number,
	end: number,
	transport: "TCP" | "UDP",
	ports: [number, number],
	layer: LayerFactory,
	d: Decoded,
	opaqueRecord = false,
) {
	if (start >= end) return;
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const u8 = (p: number) => v.getUint8(p),
		u16 = (p: number) => v.getUint16(p),
		u32 = (p: number) => v.getUint32(p);
	const require = (p: number, n: number, limit = end) => {
		if (n < 0 || p < start || p + n > limit)
			throw Error("Truncated application message");
	};
	const ascii = (p: number, n: number) =>
		Array.from(bytes.subarray(p, p + n), (b) =>
			b >= 32 && b <= 126
				? String.fromCharCode(b)
				: `\\x${b.toString(16).padStart(2, "0")}`,
		).join("");
	const ip = (p: number) => Array.from(bytes.subarray(p, p + 4)).join(".");
	if (ports.includes(53)) {
		if (transport === "TCP") {
			require(start, 2);
			const n = u16(start);
			start += 2;
			require(start, n);
			end = start + n;
		}
		require(start, 12);
		const f = layer("DNS"),
			flags = u16(start + 2),
			counts = [
				u16(start + 4),
				u16(start + 6),
				u16(start + 8),
				u16(start + 10),
			];
		if ((counts[0] ?? 0) > 32 || counts.reduce((a, b) => a + b, 0) > 256)
			throw Error("DNS record budget reached");
		f("Transaction ID", u16(start), start, 2);
		f("Response", flags >> 15, start + 2, 1, 0, 1);
		f("Flags", flags, start + 2, 2);
		f("Response code", flags & 15, start + 3, 1, 4, 4);
		f("Questions", counts[0] ?? 0, start + 4, 2);
		f("Answers", counts[1] ?? 0, start + 6, 2);
		f("Authority records", counts[2] ?? 0, start + 8, 2);
		f("Additional records", counts[3] ?? 0, start + 10, 2);
		const compressionTargets = new Set<number>();
		function name(at: number) {
			const seen = new Set<number>();
			const labels: string[] = [];
			const targetOffsets: number[] = [];
			const target = (at: number, length: number) => {
				if (!jumped) return;
				targetOffsets.push(at);
				if (!compressionTargets.has(at)) {
					compressionTargets.add(at);
					f("Compression target", ascii(at, length), at, length);
				}
			};
			let p = at,
				consumed = 0,
				jumped = false,
				total = 0;
			for (let i = 0; i < 128; i++) {
				require(p, 1);
				if (seen.has(p)) throw Error("DNS compression pointer cycle");
				seen.add(p);
				const size = u8(p);
				if ((size & 192) === 192) {
					require(p, 2);
					target(p, 2);
					if (!jumped) consumed += 2;
					jumped = true;
					p = start + ((size & 63) << 8) + u8(p + 1);
					continue;
				}
				if (size & 192) throw Error("Invalid DNS label");
				if (!jumped) consumed += 1 + size;
				if (size === 0) {
					target(p, 1);
					return { value: labels.join(".") || ".", consumed, targetOffsets };
				}
				require(p + 1, size);
				target(p, size + 1);
				total += size + 1;
				if (total > 255) throw Error("DNS name length exceeded");
				labels.push(ascii(p + 1, size));
				p += size + 1;
			}
			throw Error("DNS compression depth exceeded");
		}
		let p = start + 12;
		const questions: string[] = [];
		const answers: NonNullable<NonNullable<Decoded["application"]>["answers"]> =
			[];
		for (let i = 0; i < (counts[0] ?? 0); i++) {
			const q = name(p);
			f("Question name", q.value, p, q.consumed);
			p += q.consumed;
			require(p, 4);
			f("Question type", u16(p), p, 2);
			f("Question class", u16(p + 2), p + 2, 2);
			questions.push(`${q.value.toLowerCase()}|${u16(p)}|${u16(p + 2)}`);
			p += 4;
		}
		for (let i = 0; i < counts.slice(1).reduce((a, b) => a + b, 0); i++) {
			const nameStart = p;
			const n = name(p);
			f("Record name", n.value, p, n.consumed);
			p += n.consumed;
			require(p, 10);
			const t = u16(p),
				len = u16(p + 8);
			const ttl = u32(p + 4),
				recordClass = u16(p + 2);
			f("Record type", t, p, 2);
			f("Record class", recordClass, p + 2, 2);
			f("TTL", u32(p + 4), p + 4, 4);
			f("Data length", len, p + 8, 2);
			p += 10;
			require(p, len);
			if (t === 1 && len === 4) {
				f("IPv4 answer", ip(p), p, len);
				if (i < (counts[1] ?? 0) && recordClass === 1)
					answers.push({
						name: n.value.toLowerCase(),
						address: ip(p),
						offset: p,
						length: len,
						ttl,
						nameStart,
						nameLength: n.consumed,
						targetOffsets: n.targetOffsets,
					});
			} else if (t === 28 && len === 16)
				f(
					"IPv6 answer",
					Array.from({ length: 8 }, (_, i) => u16(p + i * 2).toString(16)).join(
						":",
					),
					p,
					len,
				);
			else if ([2, 5, 12].includes(t)) {
				const n = name(p);
				if (n.consumed > len) throw Error("DNS name exceeds record");
				f("Name data", n.value, p, len);
			} else f("Record data", `${len} bytes`, p, len);
			p += len;
		}
		d.application = {
			kind: "DNS",
			id: String(u16(start)),
			response: !!(flags & 0x8000),
			code: flags & 15,
			question: questions.join(";"),
			answers,
		};
	} else if (
		transport === "UDP" &&
		(ports.includes(67) || ports.includes(68))
	) {
		require(start, 240);
		if (u32(start + 236) !== 0x63825363)
			throw Error("BOOTP/DHCP cookie absent");
		const f = layer("DHCP"),
			hlen = u8(start + 2);
		if (hlen === 0 || hlen > 16)
			throw Error("Invalid DHCP hardware address length");
		const mac = Array.from(bytes.subarray(start + 28, start + 28 + hlen), (b) =>
			b.toString(16).padStart(2, "0"),
		).join(":");
		f("Operation", u8(start), start, 1);
		f("Transaction ID", u32(start + 4), start + 4, 4);
		f("Client IP", ip(start + 12), start + 12, 4);
		f("Your IP", ip(start + 16), start + 16, 4);
		f("Client hardware address", mac, start + 28, hlen);
		let code = 0,
			p = start + 240;
		for (let i = 0; i < 256 && p < end; i++) {
			const t = u8(p++);
			if (t === 255) break;
			if (t === 0) continue;
			require(p, 1);
			const n = u8(p++);
			require(p, n);
			if (t === 53 && n === 1) {
				code = u8(p);
				f("Message type", code, p, n);
			} else if ([1, 3, 6, 50, 54].includes(t) && n >= 4 && n % 4 === 0)
				f(
					`Option ${t}`,
					Array.from({ length: n / 4 }, (_, i) => ip(p + i * 4)).join(", "),
					p,
					n,
				);
			else f(`Option ${t}`, `${n} bytes`, p, n);
			p += n;
		}
		if (!code) throw Error("DHCP message type absent");
		const reply = [2, 5, 6].includes(code);
		if (
			u8(start) !== (reply ? 2 : 1) ||
			((ports[0] !== 67 || ports[1] !== 67) &&
				(ports[0] !== (reply ? 67 : 68) || ports[1] !== (reply ? 68 : 67)))
		)
			throw Error(
				"DHCP message disagrees with BOOTP operation or UDP direction",
			);
		d.application = { kind: "DHCP", id: `${u32(start + 4)}|${mac}`, code };
	} else if (transport === "TCP") {
		// Recognize complete TLS records at visible record boundaries. Encrypted payload stays opaque.
		if (
			end - start >= 5 &&
			[20, 21, 22, 23].includes(u8(start)) &&
			u8(start + 1) === 3 &&
			u8(start + 2) <= 4
		) {
			const type = u8(start),
				n = u16(start + 3),
				stop = start + 5 + n;
			const f = layer("TLS");
			f("Record type", type, start, 1);
			f("Record legacy version", u16(start + 1).toString(16), start + 1, 2);
			f("Record length", n, start + 3, 2);
			if (stop > end)
				throw Error("TLS record spans segments or capture is truncated");
			if (opaqueRecord) return;
			if (type === 21 && n === 2) {
				f("Visible alert level", u8(start + 5), start + 5, 1);
				f("Visible alert description", u8(start + 6), start + 6, 1);
				d.application = { kind: "TLS", code: u8(start + 6), alert: true };
			}
			if (type !== 22 || n < 4) return;
			const h = start + 5,
				kind = u8(h),
				len = (u8(h + 1) << 16) | u16(h + 2),
				limit = h + 4 + len;
			f("Handshake type", kind, h, 1);
			f("Handshake length", len, h + 1, 3);
			if (limit > stop) throw Error("TLS handshake spans records");
			if (kind !== 1 && kind !== 2) {
				d.application = { kind: "TLS", code: kind };
				return;
			}
			require(h + 4, 35, limit);
			f("Hello legacy version", u16(h + 4).toString(16), h + 4, 2);
			let p = h + 38;
			const session = u8(p++);
			if (session > 32) throw Error("Invalid TLS session ID length");
			require(p, session, limit);
			p += session;
			if (kind === 1) {
				require(p, 2, limit);
				const cipherLen = u16(p);
				if (cipherLen < 2 || cipherLen % 2)
					throw Error("Invalid TLS cipher list length");
				p += 2;
				require(p, cipherLen + 1, limit);
				p += cipherLen;
				const comp = u8(p++);
				if (!comp) throw Error("Invalid TLS compression list length");
				require(p, comp, limit);
				p += comp;
			} else {
				require(p, 3, limit);
				f("Cipher suite", u16(p).toString(16), p, 2);
				p += 3;
			}
			if (p === limit) {
				d.application = { kind: "TLS", code: kind };
				return;
			}
			require(p, 2, limit);
			const extEnd = p + 2 + u16(p);
			p += 2;
			if (extEnd !== limit) throw Error("Invalid TLS extension length");
			for (let count = 0; p < extEnd; count++) {
				if (count >= 128) throw Error("TLS extension budget reached");
				require(p, 4, extEnd);
				const ext = u16(p),
					size = u16(p + 2);
				p += 4;
				require(p, size, extEnd);
				if (ext === 0 && kind === 1 && size >= 5) {
					const list = u16(p);
					if (list + 2 === size && u8(p + 2) === 0) {
						const l = u16(p + 3);
						if (l + 5 <= size)
							f("Visible server name", ascii(p + 5, l), p + 5, l);
					}
				}
				if (ext === 43) f("Supported versions bytes", ascii(p, size), p, size);
				if (ext === 16) f("ALPN bytes", ascii(p, size), p, size);
				if (ext === 0xfe0d)
					f(
						"Encrypted ClientHello extension",
						"Present; inner names unknown",
						p,
						size,
					);
				p += size;
			}
			d.application = { kind: "TLS", code: kind };
			return;
		}
		if (![67, 68, 71, 72, 79, 80, 84].includes(u8(start))) return;
		const length = Math.min(end - start, 16384),
			text = Array.from(bytes.subarray(start, start + length), (b) =>
				String.fromCharCode(b),
			).join("");
		const first = text.indexOf("\r\n"),
			headerEnd = text.indexOf("\r\n\r\n");
		if (
			first > 0 &&
			headerEnd >= first &&
			(/^(GET|HEAD|POST|PUT|DELETE|OPTIONS|PATCH|CONNECT|TRACE) [^\r\n]+ HTTP\/1\.1\r\n/.test(
				text,
			) ||
				/^HTTP\/1\.1 [1-5][0-9]{2} [^\r\n]*\r\n/.test(text))
		) {
			const f = layer("HTTP/1.1");
			f("Start line", ascii(start, first), start, first);
			let p = first + 2;
			for (let count = 0; p < headerEnd && count < 128; count++) {
				const next = text.indexOf("\r\n", p);
				if (next < 0 || next > headerEnd) break;
				const colon = text.indexOf(":", p);
				if (colon > p && colon < next)
					f("Header", ascii(start + p, next - p), start + p, next - p);
				p = next + 2;
			}
			d.application = {
				kind: "HTTP/1.1",
				code: text.startsWith("HTTP/") ? Number(text.slice(9, 12)) : 0,
			};
		}
	}
}
