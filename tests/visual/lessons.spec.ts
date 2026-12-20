import { lessons, labText } from "../../packages/localization/lessons";
import { lessonIds } from "../../samples/normal/lessons";
import AxeBuilder from "@axe-core/playwright";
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
	expect(new URL(link).searchParams.get("lang")).toBe("ar");
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto(link);
	await expect(page.locator("html")).toHaveAttribute("lang", "ar");
	await expect(page.getByText("تمت فهرسة التسجيل · محلي فقط")).toBeVisible();
	await expect(page.getByRole("button", { name: "بايت 47: 12" })).toHaveClass(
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
		await page.locator(".lab summary").press("Enter");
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
		const audit = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
			.analyze();
		expect(
			audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
		).toEqual([]);
		await page
			.locator(".lesson-terms")
			.getByRole("button", { name: term[language].label })
			.press("Enter");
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

for (const language of ["en", "fr", "ar"] as const) {
	test(`all quiz and teacher links preserve evidence in ${language}`, async ({
		page,
	}) => {
		await page.goto("/?lang=" + language);
		await page.locator(".lab-button").click();
		const text = labText[language];
		const links = [];
		for (const id of lessonIds) {
			await page.locator(".lab select").selectOption(id);
			const lesson = lessons[language][id];
			const radios = page.getByRole("radio");
			await radios.nth((lesson.answer + 1) % 3).check();
			const check = page.getByRole("button", { name: text.check, exact: true });
			await check.click();
			await expect(page.locator(".lab [role=status]")).toHaveText(text.retry);
			await radios.nth(lesson.answer).check();
			await check.click();
			await expect(page.locator(".lab [role=status]")).toContainText(
				lesson.explanation,
			);
			const url = new URL(await page.getByLabel(text.link).inputValue());
			expect([...url.searchParams.keys()].sort()).toEqual([
				"lang",
				"lesson",
				"packet",
			]);
			links.push({ url, id, lesson });
		}
		for (const { url, id, lesson } of links) {
			await page.goto(url.href);
			const term = glossary[id].find((t) => t.field === lesson.field);
			if (!term) throw Error("Missing answer");
			await expect(page.locator(".field-help")).toContainText(
				term[language].description,
			);
			await expect(page.locator(".evidence-title b")).toHaveText(
				"#" + lesson.packet,
			);
		}
	});
}
