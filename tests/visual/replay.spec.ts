import { test, expect } from "@playwright/test";
test("bundled sample, play, seek, bit evidence, responsive viewport and privacy", async ({
	page,
	baseURL,
}, info) => {
	const unexpected: string[] = [];
	page.on("request", (r) => {
		if (new URL(r.url()).origin !== baseURL || r.method() !== "GET")
			unexpected.push(r.url());
	});
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await page.getByRole("button", { name: "Try synthetic TCP sample" }).click();
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Flows", exact: true }).click();
	await page.getByRole("button", { name: /↔/ }).click();
	await expect(
		page.getByRole("button", { name: "Play", exact: true }),
	).toBeVisible();
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(
		page.getByRole("heading", { name: "ACK completes the observed handshake" }),
	).toBeVisible();
	await page.getByRole("button", { name: "Previous step" }).click();
	await expect(page.getByRole("button", { name: "Byte 47: 12" })).toHaveClass(
		"active",
	);
	await expect(
		page.getByRole("button", { name: "Byte 47 bit 6, value 1", exact: true }),
	).toHaveClass("active");
	for (const [width, height] of [
		[1440, 900],
		[1280, 720],
		[390, 844],
	] as const) {
		await page.setViewportSize({ width, height });
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(width);
		await page.screenshot({
			path: info.outputPath(`replay-${width}.png`),
			fullPage: true,
		});
	}
	expect(unexpected).toEqual([]);
});
