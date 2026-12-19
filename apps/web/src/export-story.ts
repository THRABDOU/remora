import type { Story } from "../../../packages/analyzers/tcp";
export function saveLocal(name: string, data: Blob) {
	const url = URL.createObjectURL(data),
		link = document.createElement("a");
	link.href = url;
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportStory(
	story: Story,
	format: "json" | "txt" | "svg" | "png",
	step: number,
) {
	const name = `remora-${story.id}`;
	if (format === "json") {
		saveLocal(
			name + ".json",
			new Blob(
				[
					JSON.stringify(
						{ schemaVersion: 1, story },
						(_, v) => (typeof v === "bigint" ? v.toString() : v),
						2,
					),
				],
				{ type: "application/json" },
			),
		);
		return;
	}
	if (format === "txt") {
		const lines = [
			story.summary,
			...story.steps.map(
				(s) =>
					`#${s.packetIds.join(",")} ${s.timestampNs ?? "untimed"} ${s.source} -> ${s.destination}: ${s.message} [${s.confidence}]`,
			),
			...story.findings.map(
				(f) => `${f.severity} / ${f.confidence}: ${f.message} (${f.filter})`,
			),
			...story.limitations,
		];
		saveLocal(
			name + ".txt",
			new Blob([lines.join("\n")], { type: "text/plain" }),
		);
		return;
	}
	const s = story.steps[step];
	if (!s) return;
	const left = story.actors[0],
		right = story.actors[1],
		direction = s.source === left;
	const escapeXml = (v: string) =>
		v
			.replaceAll("&", "&amp;")
			.replaceAll("<", "&lt;")
			.replaceAll(">", "&gt;")
			.replaceAll('"', "&quot;");
	if (format === "svg") {
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 230"><rect width="1000" height="230" fill="#080808"/><g fill="#e8e4df" font-family="monospace" font-size="16"><text x="40" y="40">${escapeXml(left)}</text><text x="960" y="40" text-anchor="end">${escapeXml(right)}</text><text x="500" y="92" text-anchor="middle">${escapeXml(s.flags)}</text><text x="40" y="185">${escapeXml(s.message)}</text></g><path stroke="#ff6500" stroke-width="3" fill="none" d="${direction ? "M40 120H960 M945 110L960 120L945 130" : "M960 120H40 M55 110L40 120L55 130"}"/></svg>`;
		saveLocal(name + ".svg", new Blob([svg], { type: "image/svg+xml" }));
		return;
	}
	const canvas = document.createElement("canvas");
	canvas.width = 1000;
	canvas.height = 230;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw Error("Canvas unavailable");
	ctx.fillStyle = "#080808";
	ctx.fillRect(0, 0, 1000, 230);
	ctx.fillStyle = "#e8e4df";
	ctx.font = "16px monospace";
	ctx.fillText(left, 40, 40);
	ctx.textAlign = "right";
	ctx.fillText(right, 960, 40);
	ctx.textAlign = "center";
	ctx.fillText(s.flags, 500, 92);
	ctx.textAlign = "left";
	ctx.fillText(s.message, 40, 185, 920);
	ctx.strokeStyle = "#ff6500";
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(direction ? 40 : 960, 120);
	ctx.lineTo(direction ? 960 : 40, 120);
	ctx.lineTo(direction ? 945 : 55, 110);
	ctx.moveTo(direction ? 960 : 40, 120);
	ctx.lineTo(direction ? 945 : 55, 130);
	ctx.stroke();
	canvas.toBlob((blob) => {
		if (blob) saveLocal(name + ".png", blob);
	}, "image/png");
}
