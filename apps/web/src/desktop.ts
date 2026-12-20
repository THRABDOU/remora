type Native = {
	core: { invoke<T>(command: string, args?: { id: number }): Promise<T> };
	event: { listen(event: string, callback: () => void): Promise<() => void> };
};

type Handlers = {
	start: (name: string, size: number) => void;
	progress: (bytes: number) => void;
	open: (file: File) => void;
	error: (message: string) => void;
};

export function watchCaptures(
	handlers: Handlers,
	native = (window as Window & { __TAURI__?: Native }).__TAURI__,
) {
	let sequence = 0;
	let latest = 0;
	let disposed = false;

	let unlisten: (() => void) | undefined;
	async function receive() {
		if (!native || disposed) return;
		const current = ++sequence;
		const active = () => !disposed && current >= latest;
		let id: number | undefined;
		try {
			const transfer = await native.core.invoke<
				[number, string, number] | null
			>("begin_capture");
			if (!transfer) return;
			const [token, name, size] = transfer;
			id = token;
			if (!active()) return;
			latest = current;
			if (!Number.isSafeInteger(size) || size <= 0 || size > 100 * 1024 * 1024)
				throw Error();
			handlers.start(name, size);
			const parts: ArrayBuffer[] = [];
			let bytes = 0;
			while (bytes < size && active()) {
				const part = await native.core.invoke<ArrayBuffer>("read_chunk", {
					id,
				});
				if (!active()) return;
				if (
					!(part instanceof ArrayBuffer) ||
					!part.byteLength ||
					part.byteLength > 1024 * 1024 ||
					bytes + part.byteLength > size
				)
					throw Error();
				parts.push(part);
				bytes += part.byteLength;
				handlers.progress(bytes);
			}
			if (active()) handlers.open(new File(parts, name));
		} catch (error) {
			if (active())
				handlers.error(
					typeof error === "string" ? error : "Capture processing failed",
				);
		} finally {
			if (id !== undefined)
				await native.core.invoke("close_capture", { id }).catch(() => {});
		}
	}
	if (native)
		void native.event
			.listen("capture-ready", receive)
			.then((stop) => {
				if (disposed) {
					stop();
					return;
				}
				unlisten = stop;
				return receive();
			})
			.catch(() => {
				if (!disposed) handlers.error("Capture processing failed");
			});
	return {
		cancel() {
			latest = ++sequence;
		},
		dispose() {
			disposed = true;
			unlisten?.();
		},
	};
}
