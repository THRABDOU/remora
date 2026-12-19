import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { pcap, handshake, tcpFrame } from "../../samples/normal/synthetic";

test("capture to TCP story and underlying evidence", async ({ page }) => {
	await page.goto("/");
	await page.getByLabel("Capture file").setInputFiles({
		name: "tcp.pcap",
		mimeType: "application/octet-stream",
		buffer: Buffer.from(pcap(handshake())),
	});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Flows", exact: true }).click();
	await page
		.getByRole("button", {
			name: "[192.0.2.1]:50000 ↔ [192.0.2.2]:80",
			exact: true,
		})
		.click();
	await expect(page.getByText(/Three-way handshake observed/)).toBeVisible();
	await page.getByRole("button", { name: "Next step" }).click();
	await expect(
		page.getByRole("heading", {
			name: "SYN-ACK acknowledges the observed SYN",
		}),
	).toBeVisible();
	await expect(page.getByRole("button", { name: "Byte 47: 12" })).toHaveClass(
		"active",
	);
	await page.getByRole("button", { name: "Next step" }).click();
	await expect(
		page.getByRole("heading", { name: "ACK completes the observed handshake" }),
	).toBeVisible();
	await page.getByRole("button", { name: "Previous step" }).click();
	await expect(page.getByRole("button", { name: "Byte 47: 12" })).toHaveClass(
		"active",
	);
});

test("capture to exact TCP flags bytes, partial result, clear", async ({
	page,
}) => {
	await page.goto("/");
	const capture = pcap(handshake());
	await page.getByLabel("Capture file").setInputFiles({
		name: "lab.pcap",
		mimeType: "application/octet-stream",
		buffer: Buffer.from(capture),
	});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Inspect packets" }).click();
	await page.getByRole("button", { name: "Inspect packet 2" }).click();
	await page.getByRole("button", { name: "Flags 012" }).click();
	await expect(page.getByRole("button", { name: "Byte 47: 12" })).toHaveClass(
		"active",
	);
	await page.getByLabel("Capture file").setInputFiles({
		name: "truncated.pcap",
		mimeType: "application/octet-stream",
		buffer: Buffer.from(capture.subarray(0, capture.length - 1)),
	});
	await expect(page.getByText("Partial capture · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Clear", exact: true }).click();
	await expect(
		page.getByRole("heading", { name: "Every packet tells a story." }),
	).toBeVisible();
});
test("50 MiB synthetic benchmark and cancellation", async ({ page }, info) => {
	await page.addInitScript(() => {
		const durations: number[] = [];
		(
			globalThis as typeof globalThis & { remoraLongTasks: number[] }
		).remoraLongTasks = durations;
		if (PerformanceObserver.supportedEntryTypes.includes("longtask"))
			new PerformanceObserver((list) => {
				for (const e of list.getEntries()) durations.push(e.duration);
			}).observe({ entryTypes: ["longtask"] });
	});
	const frame = tcpFrame(16, false, 101, 201, new Uint8Array(1400));
	const bytes = pcap(
		Array.from(
			{ length: Math.ceil((50 * 1024 * 1024) / (frame.length + 16)) },
			() => frame,
		),
	);
	await page.goto("/");
	const file = info.outputPath("benchmark.pcap");
	writeFileSync(file, bytes);
	await page.getByLabel("Capture file").setInputFiles(file);
	await page.getByRole("button", { name: "Cancel", exact: true }).click();
	await expect(page.getByText("Canceled · Local only")).toBeVisible();
	const start = Date.now();
	await page.evaluate(() => {
		(
			globalThis as typeof globalThis & { remoraLongTasks: number[] }
		).remoraLongTasks.length = 0;
	});
	await page.getByLabel("Capture file").setInputFiles(file);
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible({
		timeout: 30000,
	});
	console.log("50 MiB upload-to-index milliseconds:", Date.now() - start);
	const metrics = await page.evaluate(() => {
		const tasks = (
			globalThis as typeof globalThis & { remoraLongTasks: number[] }
		).remoraLongTasks;
		const heap = (
			performance as Performance & { memory?: { usedJSHeapSize: number } }
		).memory?.usedJSHeapSize;
		return {
			longTasks: tasks.length,
			longestTaskMs: Math.max(0, ...tasks),
			pageHeapBytes: heap ?? null,
		};
	});
	console.log("Browser page metrics (worker heap excluded):", metrics);
});
