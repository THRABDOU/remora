import { expect, test } from "@playwright/test";
import { pcap, tcpFrame } from "../../samples/normal/synthetic";
test("visible ICMP error is evidence-linked in findings", async ({ page }) => {
	const b = tcpFrame(2).subarray(0, 42).slice();
	b[23] = 1;
	new DataView(b.buffer).setUint16(16, 28);
	b[34] = 3;
	b[35] = 1;
	await page.goto("/");
	await page.getByLabel("Capture file").setInputFiles({
		name: "icmp.pcap",
		mimeType: "application/octet-stream",
		buffer: Buffer.from(pcap([b])),
	});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Findings", exact: true }).click();
	await expect(
		page.getByText("ICMP error/control type 3 observed"),
	).toBeVisible();
	await page.getByRole("button", { name: "#1 Type", exact: true }).click();
	await expect(page.getByRole("button", { name: "Byte 34: 03" })).toHaveClass(
		"active",
	);
});
test("reassembled TCP header field traces across split packets", async ({
	page,
}) => {
	const { handshake } = await import("../../samples/normal/synthetic");
	const a = Uint8Array.from(Buffer.from("GET / HTTP/1.")),
		b = Uint8Array.from(Buffer.from("1\r\nHost: example.com\r\n\r\n"));
	const frames = [
		...handshake(),
		tcpFrame(16, false, 101, 201, a),
		tcpFrame(16, false, 101 + a.length, 201, b),
	];
	await page.goto("/");
	await page
		.getByLabel("Capture file")
		.setInputFiles({
			name: "split-http.pcap",
			mimeType: "application/octet-stream",
			buffer: Buffer.from(pcap(frames)),
		});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Flows", exact: true }).click();
	await page.getByRole("button", { name: /↔/ }).click();
	await expect(
		page.getByRole("heading", { name: "Reassembled HTTP/1.1 fields" }),
	).toBeVisible();
	const entry = page
		.getByText("Start line: GET / HTTP/1.1", { exact: true })
		.locator("..");
	await entry.getByRole("button", { name: "#5 bytes 54–54" }).click();
	await expect(page.getByRole("button", { name: "Byte 54: 31" })).toHaveClass(
		"active",
	);
});
