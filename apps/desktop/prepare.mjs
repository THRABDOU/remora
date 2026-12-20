import { readFile, writeFile } from "node:fs/promises";

// Only the native copy may connect to Tauri IPC. Leave the PWA's policy intact.
const index = new URL("./dist/index.html", import.meta.url);
const config = JSON.parse(
	await readFile(
		new URL("./src-tauri/tauri.conf.json", import.meta.url),
		"utf8",
	),
);
const html = await readFile(index, "utf8");
if (!html.includes("connect-src 'none'")) throw Error("Unexpected browser CSP");
await writeFile(
	index,
	html
		.replace(
			/<meta http-equiv="Content-Security-Policy" content="[^"]*">/,
			`<meta http-equiv="Content-Security-Policy" content="${config.app.security.csp}">`,
		)
		.replace(/<link rel="manifest"[^>]*>/, ""),
);
