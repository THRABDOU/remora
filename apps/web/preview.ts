import type { FullConfig } from "@playwright/test";
import { preview } from "vite";

export default async function startPreview(config: FullConfig) {
  const address = new URL(config.projects[0]?.use.baseURL ?? "");
  const server = await preview({
    root: "apps/web",
    build: { outDir: config.metadata.desktop ? "../desktop/dist" : "dist" },
    preview: { host: address.hostname, port: Number(address.port), strictPort: true },
  });
  return () => server.close();
}
