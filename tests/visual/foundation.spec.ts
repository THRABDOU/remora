import { expect, test } from "@playwright/test";

test("production entry renders with local assets and restricted connections", async ({ page, baseURL }) => {
  const unexpected: string[] = [];
  page.on("request", request => {
    if (new URL(request.url()).origin !== baseURL) unexpected.push(request.url());
  });
  page.on("pageerror", error => unexpected.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") unexpected.push(message.text());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "REMORA" })).toHaveCSS("color", "rgb(255, 101, 0)");
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute("content", /connect-src 'none'/);
  expect(unexpected).toEqual([]);
});
