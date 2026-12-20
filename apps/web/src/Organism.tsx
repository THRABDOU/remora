import { translate } from "./localization";
import type { Language } from "../../../packages/localization/lessons";
import { useEffect, useRef } from "react";

type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
// Stations along the spine: distance from nose, dorsal and ventral contours.
const stations = [
	[48, 158, 159],
	[54, 151, 166],
	[76, 134, 176],
	[110, 123, 184],
	[162, 110, 192],
	[214, 105, 196],
	[274, 104, 196],
	[334, 107, 191],
	[398, 113, 184],
	[460, 120, 177],
	[520, 127, 168],
	[580, 133, 159],
	[625, 138, 154],
	[653, 139, 155],
] as const;
function drawFish(c: Pen, t: number, progress?: number, glyphs = false) {
	const live = t * 1.85,
		sway = sin(live * 0.65);
	const wave = (x: number) =>
		5 * sway + (x / 750) ** 2.9 * 20 * sin(live - x / 114);
	const orange = "#ff6500",
		hot = "#ffb451",
		mid = glyphs ? "#883805" : "#c54705",
		dark = "#6e2607";
	c.save();
	c.translate(400 + 7 * sin(t * 0.52), 147);
	c.rotate(-0.092 + 0.014 * sway);
	c.translate(-400, -150);
	function stroke(color: string, width = 1, fill?: string) {
		if (fill) {
			c.fillStyle = fill;
			c.fill();
		}
		c.strokeStyle = color;
		c.lineWidth = glyphs && width >= 1.1 ? width * 1.9 : width;
		c.stroke();
	}
	function curve(
		point: (i: number) => number[],
		color = orange,
		width = 1,
		steps = 48,
		fill?: string,
	) {
		c.beginPath();
		for (let k = 0; k <= steps; k++) {
			const [x = 0, y = 0] = point(k / steps);
			c.lineTo(x, y + wave(x));
		}
		stroke(color, width, fill);
	}
	function line(
		x: number,
		y: number,
		u: number,
		v: number,
		color = orange,
		w = 1,
	) {
		curve((i) => [x + (u - x) * i, y + (v - y) * i], color, w, 5);
	}
	// Fins are fans of individually bent rays. Paired fins flex at their roots.
	function fin(
		x: number,
		y: number,
		base: number,
		dy: number,
		l: number,
		h: number,
		flex = 0,
	) {
		const rays = 20;
		for (let k = rays; k >= 0; k--) {
			const a = k / rays;
			const dx = l + (base - l) * a,
				rise = h * (1 - a) ** 1.9 + dy * a + flex * sin(live) * sin(a * PI);
			curve((i) => [x + base * a * i, y + dy * a * i], dark, 0.7, 5);
			curve(
				(i) => [
					x + base * a * 0.82 + (dx - base * a * 0.82) * i,
					y +
						dy * a * 0.82 +
						(rise - dy * a * 0.82) * i -
						4 * sin(i * PI) * Math.sign(h),
				],
				k === 0 ? hot : k % 4 === 0 ? orange : mid,
				k === 0 ? 1.6 : 0.95,
				14,
			);
			if (k > 0) {
				const b = (k - 1) / rays;
				line(
					x + dx,
					y + rise,
					x + l + (base - l) * b,
					y + h * (1 - b) ** 1.9 + dy * b + flex * sin(live) * sin(b * PI),
					orange,
					1.15,
				);
			}
		}
	}
	fin(406, 118, 199, 20, 91, -45);
	fin(415, 178, 185, -23, 75, 43);
	fin(236, 186, 87, 3, 48, 37, 6);
	// Broad, slightly emarginate caudal fin
	for (let j = -20; j <= 20; j++) {
		const u = j / 20,
			end = 722 + 26 * u * u + 5 * sin(live - 6);
		curve(
			(i) => [642 + (end - 642) * i, 147 + u * (8 + 47 * i + 6 * sin(i * PI))],
			Math.abs(j) === 20 ? hot : j % 4 === 0 ? orange : mid,
			Math.abs(j) === 20 ? 1.6 : 0.9,
			14,
		);
	}
	for (let j = 0; j <= 6; j++) {
		const a = j / 6;
		curve(
			(i) => {
				const u = 2 * i - 1;
				return [
					642 + (80 + 26 * u * u + 5 * sin(live - 6)) * a,
					147 + u * (8 + 47 * a + 6 * sin(a * PI)),
				];
			},
			j === 6 ? orange : dark,
			1,
		);
	}
	function surface(u: number, v: number) {
		const pos = Math.min(0.999999, Math.max(0, u)) * (stations.length - 1),
			index = Math.floor(pos),
			a = pos - index;
		const start = stations[index] ?? stations[0],
			end = stations[index + 1] ?? start;
		const x = start[0] + a * (end[0] - start[0]),
			top = start[1] + a * (end[1] - start[1]),
			bottom = start[2] + a * (end[2] - start[2]);
		return [
			x + (bottom - top) * 0.155 * sin(PI * v) * sin(PI * u),
			top + (bottom - top) * v,
		];
	}
	curve(
		(i) => surface(i < 0.5 ? i * 2 : 2 - 2 * i, i < 0.5 ? 0 : 1),
		orange,
		1.8,
		168,
		"#200e06",
	);
	// Transverse contours and a dark lateral stripe
	for (let j = 1; j <= 56; j++) {
		curve(
			(i) => surface(j / 56, i),
			j % 4 === 0 ? orange : mid,
			j % 4 === 0 ? 1 : 0.7,
			16,
		);
	}
	for (let j = 0; j <= 24; j++) {
		const v = (1 - cos((j / 24) * PI)) / 2;
		curve(
			(i) => surface(i, v),
			j === 0 || j === 24
				? hot
				: j > 9 && j < 14
					? dark
					: j % 2 === 0
						? orange
						: mid,
			j % 6 === 0 ? 1.25 : 0.7,
			56,
		);
	}
	if (glyphs) curve((i) => surface(i, 0.55), "#080808", 6, 56);
	curve((i) => surface(i, 0.43), hot, 1.45, 56);
	for (let j = 0; j < 3; j++)
		curve(
			(i) => [163 + j * 6 + 22 * sin(i * PI) - 12 * i, 118 + i * 70],
			j === 0 ? hot : orange,
			1.4,
		);
	// Mouth and eye
	curve((i) => [47 + 71 * i, 160 + 6 * sin(PI * i) - 2 * i], "#100904", 4);
	curve((i) => [46 + 72 * i, 162 + 6 * sin(PI * i) - 2 * i], hot, 1.45);
	function oval(
		x: number,
		y: number,
		w: number,
		h: number,
		edge: string,
		fill: string,
	) {
		c.beginPath();
		c.ellipse(x, y + wave(x), w, h, 0, 0, 2 * PI);
		stroke(edge, 1.7, fill);
	}
	oval(108, 146, glyphs ? 17 : 12, glyphs ? 16 : 11, orange, "#080808");
	oval(108, 146, 7, 7, hot, orange);
	oval(106, 145, 2.7, 2.7, hot, "#fff6cc");
	// Swept pectoral
	for (let j = 0; j <= 14; j++) {
		const a = j / 14;
		curve(
			(i) => [
				190 + 9 * a + (107 - 40 * a) * i,
				158 + 10 * a + (40 + 14 * sin(PI * a) - 8 * a) * i + 7 * sin(i * PI),
			],
			j % 3 === 0 ? hot : orange,
			1.1,
			18,
		);
	}
	// Attached oval adhesive disc and transverse, paired lamellae
	c.save();
	c.translate(185, 108);
	c.rotate(-0.114);
	c.translate(-185, -108);
	if (glyphs) oval(185, 108, 104, 23, "#000", "#000");
	oval(185, 108, 97, 17, hot, "#230c00");
	if (!glyphs) oval(185, 108, 92, 13.5, orange, "#160902");
	for (let j = 0; j < 19; j++) {
		if (glyphs && j % 2) continue;
		const u = (j - 9) / 9.5,
			x = 185 + u * 89,
			h = 12 * Math.sqrt(1 - u * u);
		const color =
			progress === undefined
				? j % 3
					? orange
					: hot
				: (j + 1) / 19 <= progress
					? hot
					: dark;
		for (const side of [-1, 1])
			line(x + 4, 108 + side * 1.3, x - 3, 108 + side * h, color, 2.8);
	}
	if (!glyphs) line(94, 108, 276, 108, orange, 1);
	c.restore();
	c.restore();
}

function raster(width: number, height: number) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return canvas.getContext("2d", { willReadFrequently: true });
}
// Rasterize the same skeleton into a fixed glyph grid. Each cell is selected
// by luminance, so highlights move with the animal without random noise.
function asciiRenderer() {
	const source = raster(800, 300),
		grid = raster(200, 50);
	const ramp = " .:-+ioxX#%@@";
	const atlas = raster(6 * ramp.length, 9),
		output = raster(1200, 450);
	if (!source || !grid || !atlas || !output) return;
	atlas.font = "bold 9px monospace";
	for (let i = 1; i < ramp.length; i++) {
		atlas.fillStyle =
			i > 10 ? "#ffca77" : i > 7 ? "#ff882b" : i > 3 ? "#ff6500" : "#be490e";
		atlas.fillText(ramp.charAt(i), i * 6, 8);
	}
	// Build each frame in one reusable buffer instead of issuing thousands of tiny canvas draws.
	const stride = 6 * ramp.length;
	const glyphs = new Uint32Array(
		atlas.getImageData(0, 0, stride, 9).data.buffer,
	);
	const frame = output.createImageData(1200, 450);
	const pixelsOut = new Uint32Array(frame.data.buffer);
	return (c: Pen, t: number, progress?: number) => {
		pixelsOut.fill(0);
		source.clearRect(0, 0, 800, 300);
		drawFish(source, t, progress, true);
		grid.clearRect(0, 0, 200, 50);
		grid.imageSmoothingQuality = "high";
		grid.drawImage(source.canvas, 0, 0, 200, 50);
		const pixels = grid.getImageData(0, 0, 200, 50).data;
		for (let i = 0; i < 10000; i++) {
			const level = Math.min(
				ramp.length - 1,
				Math.round(
					(((pixels[4 * i] ?? 0) + (pixels[4 * i + 1] ?? 0)) *
						(pixels[4 * i + 3] ?? 0)) /
						6100,
				),
			);
			if (!level) continue;
			const destination = (i % 200) * 6 + Math.floor(i / 200) * 9 * 1200;
			for (let row = 0; row < 9; row++) {
				const offset = destination + row * 1200,
					src = level * 6 + row * stride;
				for (let j = 0; j < 6; j++)
					pixelsOut[offset + j] = glyphs[src + j] ?? 0;
			}
		}
		output.putImageData(frame, 0, 0);
		c.drawImage(output.canvas, 0, 0, 800, 300);
	};
}

export function Organism({
	language,
	ascii = false,
	paused = false,
	progress,
}: {
	language: Language;
	ascii?: boolean;
	paused?: boolean;
	progress?: number | undefined;
}) {
	const ref = useRef<HTMLCanvasElement>(null);
	const clock = useRef(0);
	const value = useRef(progress);
	const redraw = useRef<() => void>(() => {});
	useEffect(() => {
		value.current = progress;
		redraw.current();
	}, [progress]);
	useEffect(() => {
		const canvas = ref.current,
			ctx = canvas?.getContext("2d");
		if (!ctx || !canvas) return;
		const draw = ascii ? (asciiRenderer() ?? drawFish) : drawFish;
		const motion = matchMedia("(prefers-reduced-motion: reduce)");
		let frame = 0,
			visible = false,
			previous = 0;
		const paint = () => {
			ctx.setTransform(canvas.width / 800, 0, 0, canvas.height / 300, 0, 0);
			ctx.clearRect(0, 0, 800, 300);
			draw(ctx, clock.current, value.current);
		};
		const tick = (now: number) => {
			if (
				now - previous >=
				1000 / (navigator.hardwareConcurrency <= 4 || ascii ? 20 : 30) - 1
			) {
				clock.current += Math.min(80, now - previous) / 1000;
				previous = now;
				paint();
			}
			frame = requestAnimationFrame(tick);
		};
		const sync = () => {
			cancelAnimationFrame(frame);
			if (!visible || document.hidden) return;
			paint();
			if (!paused && !motion.matches) {
				previous = performance.now();
				frame = requestAnimationFrame(tick);
			}
		};
		redraw.current = () => {
			if (visible && !document.hidden) paint();
		};
		const resize = new ResizeObserver(() => {
			canvas.width = Math.min(
				1600,
				Math.max(
					1,
					Math.round(
						canvas.clientWidth * Math.min(2, Math.max(1.5, devicePixelRatio)),
					),
				),
			);
			canvas.height = Math.round((canvas.width * 3) / 8);
			sync();
		});
		const observer = new IntersectionObserver((entries) => {
			visible = !!entries[0]?.isIntersecting;
			sync();
		});
		observer.observe(canvas);
		resize.observe(canvas);
		motion.addEventListener("change", sync);
		document.addEventListener("visibilitychange", sync);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			resize.disconnect();
			motion.removeEventListener("change", sync);
			document.removeEventListener("visibilitychange", sync);
		};
	}, [ascii, paused]);
	return (
		<canvas
			className="organism"
			ref={ref}
			width="800"
			height="300"
			role="img"
			aria-label={
				ascii
					? translate(language, "ASCII remora")
					: translate(language, "Wireframe remora with a dorsal suction disc")
			}
		/>
	);
}
