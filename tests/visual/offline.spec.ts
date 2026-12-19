import { test, expect } from "@playwright/test";
import { pcap, handshake } from "../../samples/normal/synthetic";
test("installed shell opens bundled lessons and local files offline", async ({
	page,
	context,
}) => {
	await page.goto("/");
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		if (!navigator.serviceWorker.controller)
			await new Promise<void>((resolve) =>
				navigator.serviceWorker.addEventListener(
					"controllerchange",
					() => resolve(),
					{ once: true },
				),
			);
	});
	await context.setOffline(true);
	await page.reload();
	await expect(page.getByRole("heading", { name: "REMORA" })).toBeVisible();
	await page.getByRole("button", { name: "Try synthetic TCP sample" }).click();
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await page.getByRole("button", { name: "Replay", exact: true }).click();
	await expect(page.getByRole("slider")).toBeVisible();
	await page.getByRole("button", { name: "Next step" }).click();
	await expect(
		page.getByRole("button", { name: "Byte 47: 12" }),
	).toHaveAttribute("aria-pressed", "true");
	await page
		.getByLabel("Capture file")
		.setInputFiles({
			name: "offline-local.pcap",
			mimeType: "application/octet-stream",
			buffer: Buffer.from(pcap(handshake())),
		});
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await context.setOffline(false);
});
