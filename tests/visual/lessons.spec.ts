import { glossary } from "../../packages/localization/glossary";
import { test, expect } from "@playwright/test";
test("lesson quiz, translated navigation, RTL and teacher link reopen local evidence", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Lab", exact: true }).click();
	await page.getByRole("radio", { name: "SYN + ACK" }).check();
	await page.getByRole("button", { name: "Check answer" }).click();
	await expect(page.getByText("Correct", { exact: true })).toBeVisible();
	await page
		.getByRole("combobox", { name: "Language", exact: true })
		.selectOption("ar");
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

for (const language of ["en", "fr", "ar"] as const) {
	test(`glossary opens exact TCP sequence bytes in ${language}`, async ({
		page,
	}) => {
		await page.goto("/");
		await page.getByRole("button", { name: "Lab", exact: true }).click();
		await page
			.getByRole("combobox", { name: "Language", exact: true })
			.selectOption(language);
		await page.locator(".lab summary").click();
		const term = glossary.tcp.find((t) => t.field === "Sequence");
		if (!term) throw Error("Missing TCP sequence");
		await page.emulateMedia({ media: "print" });
		await expect(page.locator(".print-explanation")).toBeVisible();
		await expect(page.locator(".print-explanation")).toContainText(
			term[language].description,
		);
		await page.emulateMedia({ media: "screen" });
		if (language === "ar")
			await page.setViewportSize({ width: 390, height: 844 });
		await page
			.locator(".lesson-terms")
			.getByRole("button", { name: term[language].label })
			.click();
		await expect(page.locator(".field-help")).toContainText(
			term[language].description,
		);
		await expect(page.locator(".hex button.active")).toHaveCount(4);
		await expect(page.locator(".hex button").nth(38)).toHaveClass("active");
		await expect(page.locator(".bit-word")).toHaveAttribute("dir", "ltr");
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		).toBe(true);
	});
}
