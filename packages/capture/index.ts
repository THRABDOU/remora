export interface ByteSource {
	size: number;
	read(offset: number, length: number): Promise<Uint8Array>;
}
export interface InterfaceInfo {
	id: string;
	linkType: number;
	snapLength: number;
	ticksPerSecond: bigint;
	offsetSeconds: bigint;
}
export interface Frame {
	id: number;
	interfaceId: string;
	linkType: number;
	capturedLength: number;
	originalLength: number;
	fileOffset: number;
	timestampNs: bigint | null;
	ticks: bigint | null;
	ticksPerSecond: bigint;
}
export interface CaptureIndex {
	format: "pcap" | "pcapng";
	frames: Frame[];
	interfaces: InterfaceInfo[];
	warnings: string[];
	partial: boolean;
	stoppedAt: number;
}
export const MAX_FILE = 100 * 1024 * 1024;
const MAX_FRAMES = 500_000;
const MAX_BLOCK = 2 * 1024 * 1024;
const MAX_INTERFACES = 4096;
const BILLION = 1_000_000_000n;

export function memorySource(bytes: Uint8Array): ByteSource {
	return {
		size: bytes.length,
		read: async (offset, length) => bytes.subarray(offset, offset + length),
	};
}

export async function indexCapture(
	source: ByteSource,
	progress: (bytes: number, packets: number) => Promise<void> = async () => {},
): Promise<CaptureIndex> {
	if (source.size > MAX_FILE)
		throw new Error("Capture exceeds the 100 MiB input limit");
	async function read(offset: number, length: number) {
		if (
			offset < 0 ||
			length < 0 ||
			length > MAX_BLOCK ||
			offset + length > source.size
		)
			throw new Error("Truncated or oversized record");
		const bytes = await source.read(offset, length);
		if (bytes.length !== length) throw new Error("Short read");
		return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	}
	const magic = (await read(0, 4)).getUint32(0);
	const ng = magic === 0x0a0d0d0a;
	const result: CaptureIndex = {
		format: ng ? "pcapng" : "pcap",
		frames: [],
		interfaces: [],
		warnings: [],
		partial: false,
		stoppedAt: 0,
	};
	function warn(message: string) {
		if (result.warnings.length < 50) result.warnings.push(message);
		else if (result.warnings.length === 50)
			result.warnings.push("Further warnings omitted");
	}
	function addInterface(info: InterfaceInfo) {
		if (result.interfaces.length >= MAX_INTERFACES)
			throw new Error("Interface limit reached");
		result.interfaces.push(info);
	}
	function frame(
		info: InterfaceInfo,
		cap: number,
		orig: number,
		offset: number,
		ticks: bigint | null,
	) {
		if (
			cap > orig ||
			cap > MAX_BLOCK ||
			(info.snapLength !== 0 && cap > info.snapLength)
		)
			throw new Error("Invalid or oversized captured length");
		if (result.frames.length >= MAX_FRAMES)
			throw new Error("Packet index limit reached");
		result.frames.push({
			id: result.frames.length + 1,
			interfaceId: info.id,
			linkType: info.linkType,
			capturedLength: cap,
			originalLength: orig,
			fileOffset: offset,
			ticks,
			ticksPerSecond: info.ticksPerSecond,
			timestampNs:
				ticks === null
					? null
					: (ticks * BILLION) / info.ticksPerSecond +
						info.offsetSeconds * BILLION,
		});
	}
	let pos = 0;
	let little = false;
	let section = -1;
	let interfaces: InterfaceInfo[] = [];
	if (!ng) {
		little = magic === 0xd4c3b2a1 || magic === 0x4d3cb2a1;
		const nano = magic === 0xa1b23c4d || magic === 0x4d3cb2a1;
		if (!little && !nano && magic !== 0xa1b2c3d4)
			throw new Error("Unsupported capture format");
		const h = await read(0, 24);
		if (h.getUint16(4, little) !== 2 || h.getUint16(6, little) !== 4)
			throw new Error("Unsupported pcap version");
		const info = {
			id: "0:0",
			linkType: h.getUint16(little ? 20 : 22, little),
			snapLength: h.getUint32(16, little),
			ticksPerSecond: nano ? BILLION : 1_000_000n,
			offsetSeconds: 0n,
		};
		if (!info.snapLength) throw new Error("Invalid pcap snapshot length");
		addInterface(info);
		interfaces = [info];
		pos = 24;
	}
	let records = 0;
	while (pos < source.size) {
		try {
			if (!ng) {
				const h = await read(pos, 16);
				const info = interfaces[0];
				if (!info) throw new Error("Missing pcap interface");
				const frac = BigInt(h.getUint32(4, little));
				if (frac >= info.ticksPerSecond)
					throw new Error("Invalid timestamp fraction");
				const cap = h.getUint32(8, little);
				if (pos + 16 + cap > source.size)
					throw new Error("Truncated packet record");
				frame(
					info,
					cap,
					h.getUint32(12, little),
					pos + 16,
					BigInt(h.getUint32(0, little)) * info.ticksPerSecond + frac,
				);
				pos += 16 + cap;
			} else {
				const h = await read(pos, 12);
				const shb = h.getUint32(0) === 0x0a0d0d0a;
				if (shb) {
					const bom = h.getUint32(8);
					if (bom !== 0x1a2b3c4d && bom !== 0x4d3c2b1a)
						throw new Error("Invalid section byte order");
					little = bom === 0x4d3c2b1a;
				} else if (section < 0) throw new Error("Missing section header");
				const type = h.getUint32(0, little);
				const length = h.getUint32(4, little);
				if (length < 12 || length % 4 || pos + length > source.size)
					throw new Error("Invalid block length");
				if ((await read(pos + length - 4, 4)).getUint32(0, little) !== length)
					throw new Error("Block length mismatch");
				const padded = (n: number) => Math.ceil(n / 4) * 4;
				if (shb) {
					if (
						length < 28 ||
						(await read(pos + 12, 4)).getUint16(0, little) !== 1
					)
						throw new Error("Unsupported section header");
					section++;
					interfaces = [];
				} else if (type === 1) {
					if (length < 20) throw new Error("Short interface block");
					const b = await read(pos + 8, length - 12);
					const info: InterfaceInfo = {
						id: `${section}:${interfaces.length}`,
						linkType: b.getUint16(0, little),
						snapLength: b.getUint32(4, little),
						ticksPerSecond: 1_000_000n,
						offsetSeconds: 0n,
					};
					for (let i = 8; i < b.byteLength; ) {
						if (i + 4 > b.byteLength)
							throw new Error("Truncated interface option");
						const code = b.getUint16(i, little),
							len = b.getUint16(i + 2, little);
						i += 4;
						if (i + padded(len) > b.byteLength)
							throw new Error("Invalid interface option length");
						if (code === 0) {
							if (len !== 0) throw new Error("Invalid end option");
							break;
						}
						if (code === 9) {
							if (len !== 1) throw new Error("Invalid timestamp resolution");
							const v = b.getUint8(i);
							info.ticksPerSecond =
								v & 128 ? 2n ** BigInt(v & 127) : 10n ** BigInt(v);
						}
						if (code === 14) {
							if (len !== 8) throw new Error("Invalid timestamp offset");
							info.offsetSeconds = b.getBigInt64(i, little);
						}
						i += padded(len);
					}
					addInterface(info);
					interfaces.push(info);
				} else if (type === 6 || type === 2) {
					if (length < 32) throw new Error("Short enhanced packet block");
					const b = await read(pos + 8, 20);
					// Obsolete Packet Blocks have a 16-bit interface ID and a 16-bit drops count.
					const info =
						interfaces[
							type === 2 ? b.getUint16(0, little) : b.getUint32(0, little)
						];
					const cap = b.getUint32(12, little);
					if (!info || 32 + padded(cap) > length)
						throw new Error("Invalid enhanced packet block");
					frame(
						info,
						cap,
						b.getUint32(16, little),
						pos + 28,
						(BigInt(b.getUint32(4, little)) << 32n) |
							BigInt(b.getUint32(8, little)),
					);
				} else if (type === 3) {
					if (length < 16) throw new Error("Short simple packet block");
					const info = interfaces[0];
					const orig = h.getUint32(8, little);
					if (!info) throw new Error("Missing simple packet interface");
					const cap = info.snapLength ? Math.min(orig, info.snapLength) : orig;
					if (16 + padded(cap) !== length)
						throw new Error("Invalid simple packet block");
					frame(info, cap, orig, pos + 12, null);
				} else {
					warn(`Skipped unsupported block type ${type} at ${pos}`);
				}
				pos += length;
			}
			if (++records % 1024 === 0) await progress(pos, result.frames.length);
		} catch (error) {
			result.partial = true;
			warn(
				`Byte ${pos}: ${error instanceof Error ? error.message : "Invalid record"}`,
			);
			break;
		}
	}
	result.stoppedAt = pos;
	await progress(pos, result.frames.length);
	return result;
}
