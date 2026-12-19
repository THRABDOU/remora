import { test, expect } from "@playwright/test";
import { lessonCapture } from "../../samples/normal/lessons";
import { pcap, handshake, tcpFrame } from "../../samples/normal/synthetic";
import { readFile } from "node:fs/promises";

test("mobile keyboard navigation and replay preserve packet selection", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	await page.getByRole("button", { name: "Try synthetic TCP sample" }).click();
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Workspace menu" }).click();
	await page
		.getByRole("button", { name: "Packets", exact: true })
		.press("Enter");
	await expect(page.locator(".content")).toBeFocused();
	await page.getByRole("button", { name: "Inspect packet 2" }).click();
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.keyboard.press("Escape");
	await page.getByRole("button", { name: "Workspace menu" }).click();
	await page.getByRole("button", { name: "Replay", exact: true }).click();
	await expect(
		page.getByRole("heading", {
			name: "SYN-ACK acknowledges the observed SYN",
		}),
	).toBeVisible();
});

test("large replay retrieves last-step evidence and exports the complete worker story", async ({
	page,
}) => {
	test.setTimeout(60000);
	const capture = pcap([
		...handshake(),
		...Array.from({ length: 19997 }, () =>
			tcpFrame(24, false, 101, 201, Uint8Array.of(1)),
		),
	]);
	await page.goto("/");
	await page
		.getByLabel("Capture file")
		.setInputFiles({
			name: "large-story.pcap",
			mimeType: "application/octet-stream",
			buffer: Buffer.from(capture),
		});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible({
		timeout: 15000,
	});
	await page.getByRole("button", { name: "Replay", exact: true }).click();
	await page.getByRole("slider").press("End");
	await expect(
		page.getByRole("button", {
			name: "#20000 Captured TCP payload",
			exact: true,
		}),
	).toBeVisible();
	await page
		.getByRole("button", { name: "#20000 Captured TCP payload", exact: true })
		.click();
	await expect(
		page.getByRole("button", { name: "Byte 54: 01" }),
	).toHaveAttribute("aria-pressed", "true");
	await page.getByText("Export story locally").click();
	const download = page.waitForEvent("download");
	await page.getByRole("button", { name: "Save JSON" }).click();
	const file = await (await download).path();
	if (!file) throw Error("Missing export");
	const exported = JSON.parse(await readFile(file, "utf8"));
	expect(exported.story.steps).toHaveLength(20000);
	expect(
		exported.story.steps
			.at(-1)
			.evidence.some(
				(e: { field: string; packetId: number }) =>
					e.field === "Captured TCP payload" && e.packetId === 20000,
			),
	).toBe(true);
});

test("DHCP observations replay with real packet evidence", async ({ page }) => {
	await page.goto("/");
	await page.getByLabel("Capture file").setInputFiles({
		name: "dhcp.pcap",
		mimeType: "application/octet-stream",
		buffer: Buffer.from(lessonCapture("dhcp")),
	});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Findings", exact: true }).click();
	await page.getByText("Replay protocol observations", { exact: true }).click();
	await expect(
		page.getByRole("heading", { name: "Discover", exact: true }),
	).toBeVisible();
	await page.getByRole("button", { name: "Next observation" }).click();
	await expect(
		page.getByRole("heading", { name: "Offer", exact: true }),
	).toBeVisible();
	await page
		.getByRole("button", { name: "#2 Message type", exact: true })
		.click();
	await expect(
		page.getByRole("button", { name: "Byte 284: 02" }),
	).toHaveAttribute("aria-pressed", "true");
});
