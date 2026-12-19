import { useEffect, useMemo, useRef, useState } from "react";
import type { Evidence, Story } from "../../../packages/analyzers/tcp";
import { makeTimeline, positionAt } from "../../../packages/timeline";
import { exportStory } from "./export-story";

export function StoryView({
	story,
	inspect,
	step,
	setStep,
	initialPlaying,
}: {
	story: Story;
	inspect: (id: number, evidence?: Evidence) => void;
	step: number;
	setStep: (step: number) => void;
	initialPlaying: boolean;
}) {
	const [playing, setPlaying] = useState(initialPlaying);
	const [speed, setSpeed] = useState(1);
	const [loop, setLoop] = useState(false);
	const [compress, setCompress] = useState(true);
	const starts = useMemo(
		() => makeTimeline(story.steps, compress),
		[story, compress],
	);
	const cursor = useRef(step);
	const active = story.steps[step];
	function seek(n: number) {
		const s = story.steps[n];
		if (!s) return;
		setStep(n);
		cursor.current = n;
		const e = s.evidence.find((e) => e.field === "Flags");
		if (e) inspect(e.packetId, e);
	}
	const seekRef = useRef(seek);
	seekRef.current = seek;
	useEffect(() => {
		cursor.current = step;
	}, [step]);
	useEffect(() => {
		if (!playing) return;
		let frame = 0,
			previous = performance.now(),
			elapsed = starts[cursor.current] ?? 0;
		const end = starts.at(-1) ?? 0;
		function tick(now: number) {
			elapsed += (now - previous) * speed;
			previous = now;
			if (elapsed >= end + 250) {
				if (loop) {
					elapsed = 0;
				} else {
					seekRef.current(starts.length - 1);
					setPlaying(false);
					return;
				}
			}
			const next = positionAt(starts, elapsed);
			if (next !== cursor.current) seekRef.current(next);
			frame = requestAnimationFrame(tick);
		}
		const visibility = () => {
			if (document.hidden) setPlaying(false);
		};
		document.addEventListener("visibilitychange", visibility);
		frame = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener("visibilitychange", visibility);
		};
	}, [playing, speed, loop, starts]);
	function manualSeek(n: number) {
		setPlaying(false);
		seek(n);
	}
	return (
		<>
			<h2>TCP story</h2>
			<p>{story.summary}</p>
			<details>
				<summary>Export story locally</summary>
				<p>Exports may contain sensitive addresses and packet evidence.</p>
				{(["json", "txt", "svg", "png"] as const).map((format) => (
					<button
						type="button"
						key={format}
						onClick={() => exportStory(story, format, step)}
					>
						Save {format.toUpperCase()}
					</button>
				))}
			</details>
			<div className="pagination">
				<button
					type="button"
					disabled={step === 0}
					onClick={() => manualSeek(step - 1)}
				>
					Previous step
				</button>
				<span>
					{step + 1} / {story.steps.length}
				</span>
				<button
					type="button"
					disabled={step + 1 >= story.steps.length}
					onClick={() => manualSeek(step + 1)}
				>
					Next step
				</button>
			</div>
			<div className="pagination">
				<button
					type="button"
					onClick={() => {
						if (!playing && step === story.steps.length - 1) seek(0);
						setPlaying(!playing);
					}}
				>
					{playing ? "Pause" : "Play"}
				</button>
				<label>
					Speed{" "}
					<select
						value={speed}
						onChange={(e) => setSpeed(Number(e.target.value))}
					>
						{[0.25, 0.5, 1, 2, 4].map((n) => (
							<option key={n} value={n}>
								{n}x
							</option>
						))}
					</select>
				</label>
				<label>
					<input
						type="checkbox"
						checked={loop}
						onChange={(e) => setLoop(e.target.checked)}
					/>{" "}
					Loop
				</label>
				<label>
					<input
						type="checkbox"
						checked={compress}
						onChange={(e) => setCompress(e.target.checked)}
					/>{" "}
					Compress idle
				</label>
				<button
					type="button"
					disabled={!story.findings.length}
					onClick={() => {
						const packets = new Set(
							story.findings.flatMap((f) => f.evidence.map((e) => e.packetId)),
						);
						const next = story.steps.findIndex(
							(s, i) => i > step && packets.has(s.packetIds[0] ?? 0),
						);
						manualSeek(
							next < 0
								? story.steps.findIndex((s) => packets.has(s.packetIds[0] ?? 0))
								: next,
						);
					}}
				>
					Next finding
				</button>
			</div>
			<input
				aria-label="Story step"
				type="range"
				min={0}
				max={Math.max(0, story.steps.length - 1)}
				value={step}
				onChange={(e) => manualSeek(Number(e.target.value))}
			/>
			{active && (
				<div className="story-card">
					<div className="actors">
						<span>{story.actors[0]}</span>
						<span>{story.actors[1]}</span>
					</div>
					<svg
						viewBox="0 0 500 90"
						role="img"
						aria-label={`${active.source} to ${active.destination}: ${active.flags}`}
					>
						<title>Observed TCP packet direction</title>
						<path
							d="M20 0 V90 M480 0 V90"
							stroke="var(--muted)"
							strokeDasharray="4 5"
						/>
						<text
							x="250"
							y="30"
							fill="var(--accent-bright)"
							textAnchor="middle"
						>
							{active.flags}
						</text>
						<path
							d={
								active.source === story.actors[0]
									? "M20 48H480 M467 40L480 48L467 56"
									: "M480 48H20 M33 40L20 48L33 56"
							}
							stroke="var(--accent)"
							strokeWidth="2"
							fill="none"
						/>
					</svg>
					<h3>{active.message}</h3>
					<p>
						{active.stateAfter} · {active.confidence} confidence
					</p>
					<p className="technical">
						Packet {active.packetIds.join(", ")} ·{" "}
						{active.timestampNs === null
							? "Untimed"
							: `${active.timestampNs} ns`}
					</p>
					{active.evidence.map((e) => (
						<button
							type="button"
							key={`${e.packetId}-${e.field}`}
							onClick={() => inspect(e.packetId, e)}
						>
							#{e.packetId} {e.field}
						</button>
					))}
				</div>
			)}
			<h3>Findings ({story.findings.length})</h3>
			{!story.findings.length && <p>No findings from the current TCP rules.</p>}
			{story.findings.slice(0, 100).map((f) => (
				<article className="finding" key={f.id}>
					<strong>{f.message}</strong>
					<p>
						{f.severity} · {f.confidence} confidence
					</p>
					{f.alternatives.length > 0 && (
						<p>Possible explanations: {f.alternatives.join(", ")}</p>
					)}
					{f.evidence.map((e) => (
						<button
							type="button"
							key={`${e.packetId}-${e.field}`}
							onClick={() => inspect(e.packetId, e)}
						>
							#{e.packetId} {e.field}
						</button>
					))}
				</article>
			))}
			{story.findings.length > 100 && <p>Showing first 100 findings.</p>}
			<h3>Limitations</h3>
			{story.rttSamples.length > 0 && (
				<>
					<h3>Matched acknowledgment intervals ({story.rttSamples.length})</h3>
					{story.rttSamples.slice(0, 50).map((s) => (
						<p key={s.ackPacket}>
							<button type="button" onClick={() => inspect(s.sentPacket)}>
								#{s.sentPacket}
							</button>{" "}
							→{" "}
							<button type="button" onClick={() => inspect(s.ackPacket)}>
								#{s.ackPacket}
							</button>{" "}
							· {String(s.intervalNs)} ns
						</p>
					))}
				</>
			)}
			{story.reassembly?.map((r) => (
				<p key={r.endpoint}>
					{r.endpoint} · {r.observedBytes} observed payload bytes,{" "}
					{r.missingBytes} missing within indexed span, {r.conflictingBytes}{" "}
					conflicting positions{r.limited ? " · Reassembly limited" : ""}
				</p>
			))}
			<ul>
				{story.limitations.map((l) => (
					<li key={l}>{l}</li>
				))}
			</ul>
		</>
	);
}
