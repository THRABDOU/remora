import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test, expect } from "vitest";
import { pcap, pcapng, handshake } from "../../samples/normal/synthetic";
import { indexCapture, memorySource } from "../../packages/capture";
import { decode } from "../../packages/protocols";
import { lessonCapture, lessonIds } from "../../samples/normal/lessons";

const mixedPacketBlock = (little: boolean) => {
	const bytes = pcapng(little, handshake());
	const v = new DataView(bytes.buffer);
	let p = 0;
	while (v.getUint32(p, little) !== 6) p += v.getUint32(p + 4, little);
	v.setUint32(p, 2, little);
	return bytes;
};
test.each([
	pcap(handshake(), true),
	pcap(handshake(), false),
	pcap(handshake(), true, true),
	pcap(handshake(), false, true),
	pcapng(true, handshake()),
	pcapng(false, handshake()),
	mixedPacketBlock(true),
	mixedPacketBlock(false),
])("compare TCP fields with TShark", async (bytes) => {
	const dir = mkdtempSync(join(tmpdir(), "remora-oracle-"));
	try {
		const path = join(dir, "fixture.pcap");
		writeFileSync(path, bytes);
		const output = execFileSync(
			process.env.TSHARK ?? "tshark",
			[
				"-n",
				"-r",
				path,
				"-T",
				"fields",
				"-e",
				"frame.number",
				"-e",
				"frame.cap_len",
				"-e",
				"ip.src",
				"-e",
				"ip.dst",
				"-e",
				"tcp.srcport",
				"-e",
				"tcp.dstport",
				"-e",
				"tcp.seq_raw",
				"-e",
				"tcp.ack_raw",
				"-e",
				"tcp.flags",
				"-e",
				"frame.time_epoch",
			],
			{ encoding: "utf8" },
		);
		const rows = output
			.trim()
			.split(/\r?\n/)
			.map((line) => line.split("\t"));
		const idx = await indexCapture(memorySource(bytes));
		expect(rows.length).toBe(idx.frames.length);
		for (const [i, frame] of idx.frames.entries()) {
			const d = decode(
				bytes.subarray(
					frame.fileOffset,
					frame.fileOffset + frame.capturedLength,
				),
				frame.linkType,
			);
			const row = rows[i];
			if (!row || !d.tcp) throw new Error("Missing TCP observation");
			expect(
				[
					frame.id,
					frame.capturedLength,
					d.source,
					d.destination,
					d.tcp.sourcePort,
					d.tcp.destinationPort,
					d.tcp.sequence,
					d.tcp.acknowledgment,
				].map(String),
			).toEqual(row.slice(0, 8));
			expect(d.tcp.flags).toBe(Number(row[8]));
			const timestamp = row[9] ?? "";
			const match = /^(-?)(\d+)\.(\d+)$/.exec(timestamp);
			if (!match) throw Error(`Unexpected TShark timestamp ${timestamp}`);
			const actual =
				(match[1] === "-" ? -1n : 1n) *
				(BigInt(match[2] ?? "0") * 1_000_000_000n +
					BigInt((match[3] ?? "").padEnd(9, "0").slice(0, 9)));
			// TShark 5.0.1 prints pre-epoch pcapng values as signed whole
			// seconds followed by a positive fractional field (e.g. -2.000000001).
			// Accept that display convention as well as signed decimal seconds.
			const normalized =
				BigInt(`${match[1] ?? ""}${match[2] ?? "0"}`) * 1_000_000_000n +
				BigInt((match[3] ?? "").padEnd(9, "0").slice(0, 9));
			expect([actual, normalized]).toContain(frame.timestampNs);
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test.each(lessonIds)(
	"TShark identifies bundled %s lesson protocol",
	async (id) => {
		const dir = mkdtempSync(join(tmpdir(), "remora-lesson-"));
		try {
			const bytes = lessonCapture(id),
				path = join(dir, "lesson.pcap");
			writeFileSync(path, bytes);
			const output = execFileSync(
				process.env.TSHARK ?? "tshark",
				["-n", "-r", path, "-T", "fields", "-e", "frame.protocols"],
				{ encoding: "utf8" },
			);
			const rows = output.trim().split(/\r?\n/);
			const index = await indexCapture(memorySource(bytes));
			const [oracleField, localField] = (
				{
					tcp: ["tcp.seq_raw", "Sequence"],
					dns: ["dns.id", "Transaction ID"],
					dhcp: ["dhcp.option.dhcp", "Message type"],
					arp: ["arp.opcode", "Operation"],
					icmp: ["icmp.type", "Type"],
				} as const
			)[id];
			const pdml = execFileSync(
				process.env.TSHARK ?? "tshark",
				["-n", "-r", path, "-T", "pdml"],
				{ encoding: "utf8" },
			);
			const packets = pdml.split("<packet>").slice(1);
			expect(packets.length).toBe(index.frames.length);
			for (const [i, frame] of index.frames.entries()) {
				const raw = bytes.subarray(
					frame.fileOffset,
					frame.fileOffset + frame.capturedLength,
				);
				const decoded = decode(raw, frame.linkType);
				const field = decoded.layers
					.flatMap((l) => l.fields)
					.find((f) => f.name === localField);
				const tag = packets[i]
					?.split("\n")
					.find(
						(line) =>
							line.includes(`name="${oracleField}"`) ||
							(id === "dhcp" && line.includes('name="bootp.option.dhcp"')),
					);
				if (!field || !tag)
					throw Error(`Missing oracle evidence ${oracleField}`);
				const attribute = (name: string) =>
					new RegExp(`(?:^| )${name}="([^"]+)"`).exec(tag)?.[1];
				expect(field.byteOffset).toBe(Number(attribute("pos")));
				expect(field.byteLength).toBe(Number(attribute("size")));
				expect(
					Buffer.from(
						raw.subarray(field.byteOffset, field.byteOffset + field.byteLength),
					).toString("hex"),
				).toBe(attribute("value"));
			}
			expect(rows).toHaveLength(index.frames.length);
			for (const row of rows)
				expect(row.split(":")).toEqual(
					expect.arrayContaining([
						id === "dhcp" && row.includes("bootp") ? "bootp" : id,
					]),
				);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	},
);

test.skipIf(!process.env.REMORA_LAB_CAPTURE)(
	"authorized loopback HTTP lab fields match TShark",
	async () => {
		const path = process.env.REMORA_LAB_CAPTURE;
		if (!path) throw Error("Missing lab capture");
		const raw = readFileSync(path);
		const index = await indexCapture(memorySource(raw));
		expect(index.partial).toBe(false);
		const output = execFileSync(
			process.env.TSHARK ?? "tshark",
			[
				"-n",
				"-r",
				path,
				"-T",
				"fields",
				"-e",
				"frame.number",
				"-e",
				"frame.cap_len",
				"-e",
				"ip.src",
				"-e",
				"ip.dst",
				"-e",
				"tcp.srcport",
				"-e",
				"tcp.dstport",
				"-e",
				"tcp.seq_raw",
				"-e",
				"tcp.ack_raw",
				"-e",
				"tcp.flags",
			],
			{ encoding: "utf8" },
		);
		const rows = output
			.trim()
			.split(/\r?\n/)
			.map((row) => row.split("\t"));
		expect(index.frames.length).toBeGreaterThanOrEqual(3);
		expect(rows.length).toBe(index.frames.length);
		for (const [i, frame] of index.frames.entries()) {
			const d = decode(
				raw.subarray(frame.fileOffset, frame.fileOffset + frame.capturedLength),
				frame.linkType,
			);
			if (!d.tcp) throw Error("Missing TCP");
			const row = rows[i];
			if (!row) throw Error("Missing oracle frame");
			expect(
				[
					frame.id,
					frame.capturedLength,
					d.source,
					d.destination,
					d.tcp.sourcePort,
					d.tcp.destinationPort,
					d.tcp.sequence,
					d.tcp.acknowledgment,
				].map(String),
			).toEqual(row.slice(0, 8));
			expect(d.tcp.flags).toBe(Number(row[8]));
		}
	},
);
