import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { pcap, handshake, tcpFrame } from "../../samples/normal/synthetic";

test("filter, topology, registered terminal and story exports", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Try synthetic TCP sample" }).click();
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Packets", exact: true }).click();
	await page.getByLabel("Packet filter").fill("frame.number == 2");
	await page.getByRole("button", { name: "Apply", exact: true }).click();
	await expect(
		page.getByRole("button", { name: "Inspect packet 2" }),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: "Inspect packet 1" }),
	).toHaveCount(0);
	await page.getByRole("button", { name: "Topology", exact: true }).click();
	await expect(page.getByText("2 observed edges")).toBeVisible();
	await page.getByRole("button", { name: "Inspect first packet #2" }).click();
	await expect(page.getByText(/#2 · 1700000000000001000 ns/)).toBeVisible();
	await page.getByRole("button", { name: "Terminal", exact: true }).click();
	const command = page.getByLabel("Command");
	await command.fill("whoami");
	await page.getByRole("button", { name: "Run", exact: true }).click();
	await expect(page.getByText(/Unknown or unavailable command/)).toBeVisible();
	await command.fill("flow inspect tcp-1");
	await page.getByRole("button", { name: "Run", exact: true }).click();
	await expect(page.getByRole("heading", { name: "TCP story" })).toBeVisible();
	await page.getByText("Export story locally").click();
	for (const format of ["JSON", "TXT", "SVG", "PNG"]) {
		const download = page.waitForEvent("download");
		await page.getByRole("button", { name: `Save ${format}` }).click();
		const file = await download,
			path = await file.path();
		if (!path) throw Error("No download path");
		const b = readFileSync(path);
		expect(b.length).toBeGreaterThan(10);
		if (format === "JSON") {
			const content = JSON.parse(b.toString());
			expect(content.schemaVersion).toBe(1);
			expect(content.story.steps[0].timestampNs).toBe("1700000000000000000");
		}
		if (format === "PNG")
			expect(b.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
	}
	await page.getByRole("button", { name: "Settings", exact: true }).click();
	await page.getByRole("button", { name: "Clear local data" }).click();
	await expect(page.getByText("Local data cleared · Local only")).toBeVisible();
});

test("findings pages request bounded batches from the worker", async ({
	page,
}) => {
	const bytes = pcap([
		...handshake(),
		...Array.from({ length: 150 }, (_, i) =>
			tcpFrame(16, false, 101 + i, 201, new Uint8Array([i]), 0),
		),
	]);
	await page.goto("/");
	await page
		.getByLabel("Capture file")
		.setInputFiles({
			name: "zero-window.pcap",
			mimeType: "application/octet-stream",
			buffer: Buffer.from(bytes),
		});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Findings", exact: true }).click();
	await expect(page.getByText("150 findings", { exact: true })).toBeVisible();
	await expect(
		page.getByRole("button", { name: "#4 Window", exact: true }),
	).toBeVisible();
	await page
		.locator(".content")
		.getByRole("button", { name: "Next", exact: true })
		.click();
	await expect(
		page.getByRole("button", { name: "#104 Window", exact: true }),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: "#4 Window", exact: true }),
	).toHaveCount(0);
});
