import { test, expect } from "@playwright/test";
test("lesson quiz, translated navigation, RTL and teacher link reopen local evidence", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Lab", exact: true }).click();
	await page.getByRole("radio", { name: "SYN + ACK" }).check();
	await page.getByRole("button", { name: "Check answer" }).click();
	await expect(page.getByText("Correct", { exact: true })).toBeVisible();
	await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("ar");
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	await expect(
		page.getByRole("heading", { name: "مختبر التعلم" }),
	).toBeVisible();
	await page.setViewportSize({ width: 390, height: 844 });
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth),
	).toBeLessThanOrEqual(390);
	const link = await page.getByLabel("رابط المعلم").inputValue();
	expect(new URL(link).searchParams.get("lesson")).toBe("tcp");
	await page.goto(link);
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await expect(page.getByRole("button", { name: "Byte 47: 12" })).toHaveClass(
		"active",
	);
});
