import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test, expect } from "vitest";
import { pcap, pcapng, handshake } from "../../samples/normal/synthetic";
import { indexCapture, memorySource } from "../../packages/capture";
import { decode } from "../../packages/protocols";

test.each([
	pcap(handshake(), true),
	pcap(handshake(), false),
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
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
