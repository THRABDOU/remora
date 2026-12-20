import { defineConfig } from "@playwright/test";
export default defineConfig({
	testDir: "./desktop",
	metadata: { desktop: true },
	use: { baseURL: "http://127.0.0.1:34174" },
	globalSetup: "../apps/web/preview.ts",
});
