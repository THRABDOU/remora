import { expect, test, vi } from "vitest";
import { watchCaptures } from "../../apps/web/src/desktop";
import { lessonCapture } from "../../samples/normal/lessons";

function transfer(
	invoke: (name: string, args?: { id: number }) => Promise<unknown>,
) {
	const handlers = {
		start: vi.fn(),
		progress: vi.fn(),
		open: vi.fn(),
		error: vi.fn(),
	};
	let notify = () => {};
	const stop = vi.fn();
	const bridge = watchCaptures(handlers, {
		core: {
			invoke: <T>(command: string, args?: { id: number }) =>
				invoke(command, args) as Promise<T>,
		},
		event: {
			listen: async (name, callback) => {
				expect(name).toBe("capture-ready");
				notify = callback;
				return stop;
			},
		},
	});
	return { handlers, bridge, stop, notify: () => notify() };
}
test("desktop hands the original bytes to the local File pipeline and releases the handle", async () => {
	const bytes = lessonCapture("tcp");
	const chunks = [bytes.slice(0, 9), bytes.slice(9)];
	const closed: number[] = [];
	const { handlers, bridge, stop } = transfer(async (command, args) => {
		if (command === "begin_capture") return [3, "sample.pcap", bytes.length];
		expect(args).toEqual({ id: 3 });
		if (command === "read_chunk") return chunks.shift()?.buffer;
		if (command === "close_capture") closed.push(3);
	});
	await vi.waitFor(() => expect(handlers.open).toHaveBeenCalledTimes(1));
	const file = handlers.open.mock.calls[0]?.[0] as File;
	expect(file.name).toBe("sample.pcap");
	expect(new Uint8Array(await file.arrayBuffer())).toEqual(bytes);
	expect(closed).toEqual([3]);
	expect(handlers.error).not.toHaveBeenCalled();
	bridge.dispose();
	expect(stop).toHaveBeenCalledOnce();
});
test("cancel discards pending reads and a later OS open still works", async () => {
	let id = 0;
	let finish!: (bytes: ArrayBuffer) => void;
	const first = new Promise<ArrayBuffer>((resolve) => {
		finish = resolve;
	});
	const { handlers, bridge, notify } = transfer(async (command, args) => {
		if (command === "begin_capture") return [++id, "sample.pcap", 1];
		if (command === "read_chunk")
			return args?.id === 1 ? first : new Uint8Array([9]).buffer;
	});
	await vi.waitFor(() => expect(handlers.start).toHaveBeenCalledOnce());
	bridge.cancel();
	notify();
	finish(new ArrayBuffer(1));
	await vi.waitFor(() => expect(handlers.open).toHaveBeenCalledOnce());
	expect(handlers.error).not.toHaveBeenCalled();
	bridge.dispose();
});
test.each([0, 2, 104857601])(
	"reject invalid or incomplete transfer of %i bytes",
	async (size) => {
		const { handlers, bridge } = transfer(async (command) =>
			command === "begin_capture" ? [1, "bad.pcap", size] : new ArrayBuffer(0),
		);
		await vi.waitFor(() => expect(handlers.error).toHaveBeenCalledOnce());
		expect(handlers.open).not.toHaveBeenCalled();
		bridge.dispose();
	},
);
