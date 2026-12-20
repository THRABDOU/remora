import { expect, test } from "@playwright/test";
import { pcapng, handshake } from "../../samples/normal/synthetic";

test("desktop launch passes split binary IPC responses to the real capture worker", async ({
	page,
}) => {
	const requests: string[] = [];
	page.on("request", (request) => requests.push(request.url()));
	await page.addInitScript(
		(raw) => {
			const data = new Uint8Array(raw);
			const chunks = [data.slice(0, 12), data.slice(12)];
			Object.assign(window, {
				__TAURI__: {
					event: { listen: async () => () => {} },
					core: {
						invoke: async (command: string, args?: { id: number }) => {
							if (command === "begin_capture")
								return [1, "Lab capture.pcapng", data.length];
							if (args?.id !== 1) throw Error("Invalid transfer");
							if (command === "read_chunk") return chunks.shift()?.buffer;
							if (command === "close_capture") return;
							throw Error("Unexpected native command");
						},
					},
				},
			});
		},
		Array.from(pcapng(true, handshake())),
	);
	await page.goto("/");
	await expect(page.getByText("Capture indexed · Local only")).toBeVisible();
	await expect(
		page.getByText("Lab capture.pcapng", { exact: true }),
	).toBeVisible();
	await page.getByRole("button", { name: "Replay TCP story" }).click();
	await expect(
		page.getByText(/Three-way handshake observed/).first(),
	).toBeVisible();
	expect(
		await page.evaluate(
			async () => (await navigator.serviceWorker.getRegistrations()).length,
		),
	).toBe(0);
	expect(
		requests.every((url) => new URL(url).origin === new URL(page.url()).origin),
	).toBe(true);
});

test("failed native open can return to the capture picker", async ({
	page,
}) => {
	await page.addInitScript(() =>
		Object.assign(window, {
			__TAURI__: {
				event: { listen: async () => () => {} },
				core: {
					invoke: async () => {
						throw "Unsupported capture format";
					},
				},
			},
		}),
	);
	await page.goto("/");
	await expect(page.getByRole("alert")).toContainText(
		"Unsupported capture format",
	);
	await page.getByRole("button", { name: "Return to start" }).click();
	await expect(
		page.getByRole("button", { name: "Open capture" }),
	).toBeVisible();
});
