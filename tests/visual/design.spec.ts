import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function accessible(page: Page) {
	const results = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
		.analyze();
	expect(
		results.violations.map((v) => [
			v.id,
			v.nodes[0]?.target,
			v.nodes[0]?.failureSummary,
		]),
	).toEqual([]);
}

test("wireframe, ASCII and replay respect reduced motion and keyboard navigation", async ({
	page,
}) => {
	test.setTimeout(60000);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await page.keyboard.press("Tab");
	await expect(
		page.getByRole("link", { name: "Skip to content" }),
	).toBeFocused();
	const canvas = page.locator("canvas");
	const pixels = () =>
		canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
	await expect.poll(async () => (await pixels()).length).toBeGreaterThan(12000);
	const wire = await pixels();
	await accessible(page);
	expect((await pixels()) === wire).toBeTruthy();
	await page.getByRole("button", { name: "ASCII", exact: true }).click();
	await expect.poll(async () => (await pixels()) !== wire).toBeTruthy();
	for (const [width, height] of [
		[1280, 720],
		[768, 1024],
		[390, 844],
		[320, 700],
	] as const) {
		await page.setViewportSize({ width, height });
		await expect(
			page.getByRole("button", { name: "Open capture" }),
		).toBeInViewport({ ratio: 1 });
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(width);
	}
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.getByRole("button", { name: "Try synthetic TCP sample" }).click();
	await page.getByRole("button", { name: "Replay TCP story" }).click();
	await page.getByRole("slider").press("ArrowRight");
	await expect(
		page.getByRole("heading", { name: /SYN-ACK acknowledges/ }),
	).toBeVisible();
	await expect(page.locator(".lanes [aria-current=step]")).toContainText(
		"SYN ACK",
	);
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
	await accessible(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(page.getByRole("button", { name: "Next step" })).toBeInViewport({
		ratio: 1,
	});
	const ref = page.getByRole("button", { name: "#2 Flags", exact: true });
	await ref.press("Enter");
	const drawer = page.getByRole("dialog");
	await expect(drawer).toBeVisible();
	await expect(
		drawer.getByRole("button", { name: "Byte 47: 12" }),
	).toHaveAttribute("aria-pressed", "true");
	await accessible(page);
	await page.keyboard.press("Escape");
	await expect(ref).toBeFocused();
});

test("pause freezes the organism, malformed input offers a recovery path", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto("/");
	const pixels = () =>
		page.locator("canvas").evaluate((el: HTMLCanvasElement) => el.toDataURL());
	await expect.poll(async () => (await pixels()).length).toBeGreaterThan(12000);
	const before = await pixels();
	await expect.poll(async () => (await pixels()) !== before).toBeTruthy();
	await page.getByRole("button", { name: "Pause motion" }).click();
	await expect(
		page.getByRole("button", { name: "Resume motion" }),
	).toBeVisible();
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	);
	const still = await pixels();
	await page.evaluate(
		() =>
			new Promise<void>((resolve) => {
				const start = performance.now();
				function tick() {
					if (performance.now() - start > 250) resolve();
					else requestAnimationFrame(tick);
				}
				tick();
			}),
	);
	expect((await pixels()) === still).toBeTruthy();
	await page
		.getByLabel("Capture file")
		.setInputFiles({
			name: "invalid.pcap",
			mimeType: "application/octet-stream",
			buffer: Buffer.from("invalid"),
		});
	await expect(page.getByRole("alert")).toContainText("Capture error");
	await page.getByRole("button", { name: "Return to start" }).click();
	await expect(page.getByRole("heading", { name: "REMORA" })).toBeVisible();
});
