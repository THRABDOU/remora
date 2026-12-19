import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:34173";
export default defineConfig({
  testDir: "./visual",
  use: {
    baseURL,
    screenshot: "only-on-failure",
  },
  globalSetup: "../apps/web/preview.ts",
});
