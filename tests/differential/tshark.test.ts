import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test, expect } from "vitest";
import { pcap, pcapng, handshake } from "../../samples/normal/synthetic";
import { indexCapture, memorySource } from "../../packages/capture";
import { decode } from "../../packages/protocols";
import { lessonCapture, lessonIds } from "../../samples/normal/lessons";

test.each([
	pcap(handshake(), true),
	pcap(handshake(), false),
	pcap(handshake(), true, true),
	pcap(handshake(), false, true),
	pcapng(true, handshake()),
	pcapng(false, handshake()),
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
