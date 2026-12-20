import { inspectApplication } from "../protocols/application";
import type { Decoded, Layer } from "../protocols";

function chunkEnd(text: string, start: number) {
	let pos = start;
	for (let chunks = 0; chunks < 4096; chunks++) {
		const end = text.indexOf("\r\n", pos);
		if (end < 0 || end - pos > 1024) break;
		const hex = text.slice(pos, end).split(";")[0] ?? "";
		if (!/^[a-f\d]+$/i.test(hex)) break;
		const size = Number.parseInt(hex, 16);
		if (size === 0) {
			const trailers = text.indexOf("\r\n\r\n", end);
			if (trailers < 0) break;
			return trailers + 4;
		}
		pos = end + 2 + size;
		if (text.slice(pos, pos + 2) !== "\r\n") break;
		pos += 2;
	}
	throw Error("Incomplete or invalid chunked body or chunk budget reached");
}

// Only advance at a known message boundary. Do not search body bytes for signatures.
export function* streamMessages(
	bytes: Uint8Array,
	ports: [number, number],
	decoded: Decoded,
	methods: string[],
) {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	const dns = ports.includes(53);
	const tls = !dns && [20, 21, 22, 23].includes(bytes[0] ?? 0);
	let text = "";
	if (!dns && !tls) {
		if (![67, 68, 71, 72, 79, 80, 84].includes(bytes[0] ?? 0)) return;
		for (let i = 0; i < bytes.length; i += 4096)
			text += String.fromCharCode(...bytes.subarray(i, i + 4096));
	}
	let pos = 0,
		encrypted = false;
	for (let message = 1; pos < bytes.length; message++) {
		if (message > 64) throw Error("Stream message budget reached");
		let end: number;
		if (dns || tls) {
			const header = dns ? 2 : 5;
			if (pos + header > bytes.length)
				throw Error("Incomplete stream record header");
			end = pos + header + view.getUint16(pos + header - 2);
			if (end > bytes.length) throw Error("Incomplete stream record");
			if (
				tls &&
				(![20, 21, 22, 23].includes(view.getUint8(pos)) ||
					view.getUint8(pos + 1) !== 3 ||
					view.getUint8(pos + 2) > 4)
			)
				return;
		} else {
			const stop = text.indexOf("\r\n\r\n", pos);
			if (stop < 0 || stop + 4 - pos > 16384) {
				if (message > 1) throw Error("Incomplete or oversized HTTP header");
				return;
			}
			end = stop + 4;
		}
		const layers: Layer[] = [];
		inspectApplication(
			bytes,
			pos,
			end,
			"TCP",
			ports,
			(name) => {
				const layer: Layer = { name, fields: [] };
				layers.push(layer);
				return (name, value, byteOffset, byteLength, bitOffset, bitLength) =>
					layer.fields.push({
						name,
						value: String(value),
						byteOffset,
						byteLength,
						...(bitOffset === undefined ? {} : { bitOffset }),
						...(bitLength === undefined ? {} : { bitLength }),
					});
			},
			decoded,
			encrypted,
		);
		const layer = layers[0];
		if (!layer) return;
		yield { layer, message };
		if (tls || dns) {
			if (tls && bytes[pos] === 20) encrypted = true;
			pos = end;
			continue;
		}
		const [line = "", ...headers] = text.slice(pos, end - 4).split("\r\n");
		pos = end;
		const status = line.startsWith("HTTP/") ? Number(line.slice(9, 12)) : 0;
		if (status === 101) return;
		if (status && status < 200) continue;
		if (status) {
			const method = methods.shift();
			if (method === "CONNECT" && status < 300) return;
			if (method === "HEAD" || status === 204 || status === 304) continue;
		} else methods.push(line.split(" ")[0] ?? "");
		if (
			headers.length > 128 ||
			headers.some((h) => !/^[!#$%&'*+.^_`|~\w-]+:[^\r\n]*$/.test(h))
		)
			throw Error("Invalid or excessive HTTP headers");
		const values = (key: string) =>
			headers
				.filter((h) => h.toLowerCase().startsWith(key + ":"))
				.map((h) => h.slice(key.length + 1).trim());
		const lengths = values("content-length"),
			transfers = values("transfer-encoding");
		if (transfers.length) {
			if (
				lengths.length ||
				transfers.length !== 1 ||
				transfers[0]?.toLowerCase() !== "chunked"
			)
				throw Error("Ambiguous or unsupported HTTP transfer framing");
			pos = chunkEnd(text, pos);
		} else if (lengths.length) {
			const n = lengths[0] ?? "";
			if (lengths.length !== 1 || !/^\d+$/.test(n))
				throw Error("Ambiguous HTTP content length");
			pos += Number(n);
			if (pos > bytes.length) throw Error("Incomplete HTTP body");
		} else if (status) return;
	}
}
