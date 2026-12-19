import { expect, test } from "@playwright/test";
import { pcap, tcpFrame } from "../../samples/normal/synthetic";
test("visible ICMP error is evidence-linked in findings", async ({ page }) => {
	const b = tcpFrame(2).subarray(0, 42).slice();
	b[23] = 1;
	new DataView(b.buffer).setUint16(16, 28);
	b[34] = 3;
	b[35] = 1;
	await page.goto("/");
	await page
		.getByLabel("Capture file")
		.setInputFiles({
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
