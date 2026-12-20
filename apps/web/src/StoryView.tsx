import { localizeMessage, displayFieldValue } from "./messages";
import { fieldLabel } from "../../../packages/localization/glossary";
import {
	ArrowDownToLine,
	Monitor,
	Server,
	Play,
	Pause,
	SkipBack,
	SkipForward,
	Flag,
	ScanLine,
	Network,
} from "lucide-react";
import { Organism } from "./Organism";
import { useEffect, useMemo, useRef, useState } from "react";
import type { StoryPreview } from "./capture-api";
import type { Evidence, Story } from "../../../packages/analyzers/tcp";
import { makeTimeline, positionAt } from "../../../packages/timeline";
import { exportStory } from "./export-story";
import type { Language } from "../../../packages/localization/lessons";
import { translate } from "./localization";

export function StoryView({
	story,
	activeEvidence,
	exportText,
	inspect,
	sync,
	paused,
	fish,
	ascii,
	step,
	setStep,
	initialPlaying,
	language,
}: {
	story: StoryPreview;
	activeEvidence: Evidence[] | undefined;
	exportText: (format: "json" | "txt") => void;
	sync: (id: number, evidence?: Evidence) => void;
	paused: boolean;
	fish: boolean;
	ascii: boolean;
	inspect: (id: number, evidence?: Evidence) => void;
	step: number;
	setStep: (step: number) => void;
	initialPlaying: boolean;
	language: Language;
}) {
	const t = (key: string, params?: Record<string, string | number>) =>
		translate(language, key, params);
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
		if (e) sync(e.packetId, e);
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
	const start = Math.max(0, Math.min(step - 2, story.steps.length - 5));
	const [transcriptPage, setTranscriptPage] = useState(0);
	const origin = story.steps[0]?.timestampNs;
	const marked = useMemo(() => new Set(story.findingPackets), [story]);
	const client = useMemo(
		() =>
			story.summaryKey === "tcp.summary.handshake"
				? story.steps.find((s) => s.messageKey === "tcp.syn")?.source
				: undefined,
		[story],
	);
	const chartSteps = story.steps.slice(Math.max(0, step - 24), step + 26);
	const divisor = Math.max(1, story.steps.length - 1);
	const ticks = useMemo(
		() =>
			Array.from({ length: Math.min(81, divisor + 1) }, (_, i) =>
				Math.round((i * divisor) / Math.min(80, divisor)),
			),
		[divisor],
	);
	// Coalesce nearby finding markers only in the overview strip. All remain navigable.
	const markers = useMemo(() => {
		const bins = new Map<number, number>();
		story.steps.forEach((s, i) => {
			if (marked.has(s.packetIds[0] ?? 0))
				bins.set(Math.round((i * 320) / divisor), i);
		});
		return [...bins.values()];
	}, [story, marked, divisor]);
	const describe = (s: Story["steps"][number]) =>
		language === "en"
			? s.message
			: t(s.messageKey, s.messageParams) +
				(s.messageParams.truncated ? ` ${t("tcp.truncated")}` : "");
	return (
		<>
			<div className="story-head">
				<h2>{t("TCP story")}</h2>
				<p>
					{language === "en"
						? story.summary
						: `${t(story.summaryKey)}${story.summaryParams.intervalNs !== undefined ? ` · ${t("tcp.summary.interval", story.summaryParams)}` : ""}`}
				</p>
				<details className="export">
					<summary>
						<ArrowDownToLine />
						{t("Export story locally")}
					</summary>
					<p>
						{t("Exports may contain sensitive addresses and packet evidence.")}
					</p>
					{(["json", "txt", "svg", "png"] as const).map((format) => (
						<button
							type="button"
							key={format}
							onClick={() =>
								format === "json" || format === "txt"
									? exportText(format)
									: exportStory(story, format, step)
							}
						>
							{translate(language, "Save")} {format.toUpperCase()}
						</button>
					))}
				</details>
			</div>
			{active && (
				<>
					<div className="sequence" dir="ltr">
						<div className="actors">
							{story.actors.map((actor, i) => {
								return (
									<div key={actor}>
										{!client ? (
											<Network />
										) : client === actor ? (
											<Monitor />
										) : (
											<Server />
										)}
										<span>
											<b>
												{!client
													? `${t("Endpoint")} ${i ? "B" : "A"}`
													: client === actor
														? translate(language, "Client")
														: translate(language, "Server")}
											</b>
											{actor}
										</span>
									</div>
								);
							})}
						</div>
						<div className="lanes">
							{story.steps.slice(start, start + 5).map((event, i) => {
								const index = i + start,
									id = event.packetIds[0] ?? 0;
								const finding = marked.has(id);
								const stamp =
									event.timestampNs === null
										? translate(language, "Untimed")
										: origin == null
											? `${event.timestampNs} ns`
											: (event.timestampNs >= origin ? "+" : "") +
												(event.timestampNs - origin) +
												" ns";
								return (
									<button
										key={event.id}
										type="button"
										className={
											index === step ? "now" : index < step ? "past" : "future"
										}
										aria-current={index === step ? "step" : undefined}
										onClick={() => manualSeek(index)}
									>
										<span className="number">
											#{id}
											{finding && <Flag />}
										</span>
										<span
											className={
												event.source === story.actors[0]
													? "link"
													: "link reverse"
											}
										>
											<b>{event.flags}</b>
											<i />
										</span>
										<span className="stamp">{stamp}</span>
										<span className="sr">
											{" "}
											{event.source} {translate(language, "to")}{" "}
											{event.destination}
											{finding ? `, ${t("finding")}` : ""}
										</span>
									</button>
								);
							})}
						</div>
					</div>
					<div className="transport">
						<div className="playback" dir="ltr">
							<button
								type="button"
								aria-label={t("Previous step")}
								title={t("Previous step")}
								disabled={step === 0}
								onClick={() => manualSeek(step - 1)}
							>
								<SkipBack />
							</button>
							<button
								className="primary"
								type="button"
								aria-label={t(playing ? "Pause" : "Play")}
								title={t(playing ? "Pause" : "Play")}
								onClick={() => {
									if (!playing && step === story.steps.length - 1) seek(0);
									setPlaying(!playing);
								}}
							>
								{playing ? <Pause /> : <Play />}
							</button>

							<button
								type="button"
								aria-label={t("Next step")}
								title={t("Next step")}
								disabled={step + 1 >= story.steps.length}
								onClick={() => manualSeek(step + 1)}
							>
								<SkipForward />
							</button>
							<span className="step-count">
								{step + 1} / {story.steps.length}
							</span>
							<label>
								<span className="sr">{t("Speed")}</span>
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
								{t("Loop")}
							</label>
							<label>
								<input
									type="checkbox"
									checked={compress}
									onChange={(e) => setCompress(e.target.checked)}
								/>{" "}
								{t("Compress idle")}
							</label>
							<button
								type="button"
								disabled={!story.findingCount}
								onClick={() => {
									const next = story.steps.findIndex(
										(s, i) => i > step && marked.has(s.packetIds[0] ?? 0),
									);
									manualSeek(
										next < 0
											? story.steps.findIndex((s) =>
													marked.has(s.packetIds[0] ?? 0),
												)
											: next,
									);
								}}
							>
								<Flag />
								{t("Next finding")}
							</button>
						</div>
						<div className="scrubber" dir="ltr">
							<svg
								aria-hidden="true"
								preserveAspectRatio="none"
								viewBox="0 0 1000 24"
							>
								<path d="M0 12H1000" stroke="#57534d" strokeWidth="2" />
								<path
									d={`M0 12H${(step * 1000) / divisor}`}
									stroke="var(--accent)"
									strokeWidth="2"
								/>
								{ticks.map((n) => (
									<path
										key={n}
										d={`M${(n * 1000) / divisor} 8v8`}
										stroke={n <= step ? "var(--accent)" : "#918980"}
										strokeWidth="1.5"
										vectorEffect="non-scaling-stroke"
									/>
								))}
								{markers.map((n) => (
									<path
										key={n}
										d={`M${(n * 1000) / divisor} 0v7`}
										stroke="var(--accent-bright)"
										strokeWidth="4"
										vectorEffect="non-scaling-stroke"
									/>
								))}
							</svg>
							<input
								dir="ltr"
								aria-label={translate(language, "Story step")}
								aria-valuetext={
									active
										? `Packet ${active.packetIds[0]}, ${active.flags}`
										: undefined
								}
								type="range"
								min={0}
								max={Math.max(0, story.steps.length - 1)}
								value={step}
								onChange={(e) => manualSeek(Number(e.target.value))}
							/>{" "}
						</div>
					</div>
					<div className="explain">
						<div className="narration" aria-live="polite">
							<span className="eyebrow">
								<ScanLine /> {translate(language, "Packet")} #
								{active.packetIds[0]}
							</span>
							<h3>{describe(active)}</h3>
							<p>
								{t(active.stateAfter)} ·{" "}
								{translate(language, `${active.confidence} confidence`)}
							</p>
						</div>
						{fish && (
							<div
								className="stream"
								dir="ltr"
								data-reverse={active.source === story.actors[0]}
							>
								<Organism
									language={language}
									ascii={ascii}
									paused={paused || !playing}
								/>
							</div>
						)}
						<div className="references">
							{(activeEvidence ?? active.evidence).map((e) => (
								<button
									type="button"
									key={`${e.packetId}-${e.field}-${e.byteOffset}`}
									onClick={() => inspect(e.packetId, e)}
								>
									#{e.packetId} {fieldLabel(e.field, language)}
								</button>
							))}
						</div>
						<div className="technical">
							{translate(language, "Evidence")}{" "}
							{active.packetIds.map((id) => `#${id}`).join(", ")} ·{" "}
							{active.timestampNs === null
								? translate(language, "Untimed")
								: `${active.timestampNs} ns`}
						</div>
					</div>
				</>
			)}
			<details className="transcript">
				<summary>
					{t("Story transcript")} · {story.steps.length}{" "}
					{translate(language, "steps")}
				</summary>
				<div className="pagination">
					<button
						type="button"
						disabled={transcriptPage === 0}
						onClick={() => setTranscriptPage(transcriptPage - 100)}
					>
						{translate(language, "Previous")}
					</button>
					<span>
						{transcriptPage + 1}–
						{Math.min(story.steps.length, transcriptPage + 100)}
					</span>
					<button
						type="button"
						disabled={transcriptPage + 100 >= story.steps.length}
						onClick={() => setTranscriptPage(transcriptPage + 100)}
					>
						{translate(language, "Next")}
					</button>
				</div>
				{story.steps.slice(transcriptPage, transcriptPage + 100).map((s, i) => (
					<p key={s.id}>
						<button
							type="button"
							aria-current={transcriptPage + i === step ? "step" : undefined}
							onClick={() => manualSeek(transcriptPage + i)}
						>
							#{s.packetIds[0]}
						</button>{" "}
						<bdi dir="ltr">
							{s.source} → {s.destination} · {s.flags} ·{" "}
							{s.timestampNs === null
								? translate(language, "Untimed")
								: `${s.timestampNs} ns`}
						</bdi>{" "}
						{describe(s)}
					</p>
				))}
			</details>
			<details>
				<summary>{t("Observed TCP window and payload")}</summary>
				<p className="technical">
					{translate(
						language,
						"Raw advertised window (unscaled) and captured payload bytes for up to 50 steps near the selected packet.",
					)}
				</p>
				<div className="panel">
					<SeriesPlot
						language={language}
						label={translate(language, "Advertised window (raw bytes)")}
						values={chartSteps.map((s) => Number(s.messageParams.window ?? 0))}
					/>
					<SeriesPlot
						language={language}
						label={translate(
							language,
							"Captured payload rate per next observed interval (B/s)",
						)}
						values={chartSteps.map((s, i) => {
							const next = chartSteps[i + 1]?.timestampNs;
							return s.timestampNs != null &&
								next != null &&
								next > s.timestampNs
								? (Number(s.messageParams.capturedBytes ?? 0) * 1e9) /
										Number(next - s.timestampNs)
								: null;
						})}
					/>
				</div>
				<div className="table-scroll">
					<table>
						<thead>
							<tr>
								<th>{t("Packet")}</th>
								<th>{t("Window")}</th>
								<th>{t("Payload bytes")}</th>
							</tr>
						</thead>
						<tbody>
							{story.steps.slice(Math.max(0, step - 24), step + 26).map((s) => (
								<tr key={s.id}>
									<td>
										<button
											type="button"
											onClick={() => inspect(s.packetIds[0] ?? 0)}
										>
											#{s.packetIds[0]}
										</button>
									</td>
									<td>{s.messageParams.window ?? "—"}</td>
									<td>{s.messageParams.capturedBytes ?? "—"}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</details>
			<h3>
				{translate(language, "Findings")} ({story.findingCount})
			</h3>
			{!story.findingCount && (
				<p>{t("No findings from the current TCP rules.")}</p>
			)}
			{story.findings.slice(0, 100).map((f) => (
				<article className="finding" key={f.id}>
					<strong>
						{language === "en" || !f.messageKey ? f.message : t(f.messageKey)}
					</strong>
					<p>
						{translate(language, f.severity)} ·{" "}
						{translate(language, `${f.confidence} confidence`)}
					</p>
					{f.alternatives.length > 0 && (
						<p>
							{translate(language, "Possible explanations")}:{" "}
							{f.alternatives
								.map((v) => localizeMessage(language, v))
								.join(", ")}
						</p>
					)}
					{f.evidence.map((e) => (
						<button
							type="button"
							key={`${e.packetId}-${e.field}-${e.byteOffset}`}
							onClick={() => inspect(e.packetId, e)}
						>
							#{e.packetId} {fieldLabel(e.field, language)}
						</button>
					))}
				</article>
			))}
			{story.findingCount > 100 && (
				<p>{translate(language, "Showing first 100 findings.")}</p>
			)}

			{story.rttSamples.length > 0 && (
				<>
					<h3>
						{translate(language, "Matched acknowledgment intervals")} (
						{story.rttCount})
					</h3>
					<div className="panel technical">
						<svg
							role="img"
							aria-label={translate(
								language,
								"First fifty matched ACK intervals, relative bar heights",
							)}
							viewBox="0 0 500 90"
							width="100%"
						>
							<title>
								{translate(language, "Matched acknowledgment intervals")}
							</title>
							{story.rttSamples.map((s, i) => {
								const max = Math.max(
									1,
									...story.rttSamples.map((v) => Number(v.intervalNs)),
								);
								return (
									<rect
										key={s.ackPacket}
										x={(i * 500) / story.rttSamples.length}
										y={90 - (85 * Number(s.intervalNs)) / max}
										width={Math.max(1, 500 / story.rttSamples.length - 2)}
										height={(85 * Number(s.intervalNs)) / max}
										fill="var(--accent)"
									/>
								);
							})}
						</svg>
					</div>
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
				<section key={r.endpoint}>
					<p>
						{r.endpoint} · {r.observedBytes}{" "}
						{translate(language, "observed payload bytes")}, {r.missingBytes}{" "}
						{translate(language, "missing within indexed span")},{" "}
						{r.conflictingBytes} {translate(language, "conflicting positions")}
						{r.limited ? ` · ${t("Reassembly limited")}` : ""}
					</p>
					{r.warnings?.map((w) => (
						<p key={w}>{localizeMessage(language, w)}</p>
					))}
					{r.application && (
						<>
							<h3>
								{translate(language, "Reassembled")} {r.application.protocol}{" "}
								{translate(language, "fields")}
							</h3>
							{r.application.fields.map((f, i) => (
								<div
									className="flow-row"
									key={`${f.name}-${f.evidence[0]?.packetId}-${f.evidence[0]?.byteOffset}`}
								>
									{f.message > 1 &&
										r.application?.fields[i - 1]?.message !== f.message && (
											<span>
												{translate(language, "Message")} {f.message}
											</span>
										)}
									<strong>
										{fieldLabel(f.name, language, r.application?.protocol)}:{" "}
										{displayFieldValue(language, f.name, f.value)}
									</strong>
									<div>
										{f.evidence.map((e) => (
											<button
												type="button"
												key={`${e.packetId}-${e.byteOffset}`}
												onClick={() => inspect(e.packetId, e)}
											>
												#{e.packetId} {translate(language, "bytes")}{" "}
												{e.byteOffset}–{e.byteOffset + e.byteLength - 1}
											</button>
										))}
									</div>
								</div>
							))}
						</>
					)}
				</section>
			))}
			<h3>{t("Limitations")}</h3>
			<ul>
				{story.limitations.map((l) => (
					<li key={l}>{localizeMessage(language, l)}</li>
				))}
			</ul>
		</>
	);
}

function SeriesPlot({
	language,
	label,
	values,
}: {
	language: Language;
	label: string;
	values: (number | null)[];
}) {
	const max = Math.max(1, ...values.map((value) => value ?? 0));
	return (
		<div className="technical">
			<p>
				{label} · {translate(language, "scale")} 0–
				{Math.round(max).toLocaleString("en-US")}
			</p>
			<svg role="img" aria-label={label} viewBox="0 0 500 65" width="100%">
				<title>{label}</title>
				{values
					.map((value, i) => ({ value, index: i }))
					.map(({ value, index }) =>
						value === null ? null : (
							<rect
								key={(index * 500) / values.length}
								x={(index * 500) / values.length}
								y={65 - (60 * value) / max}
								width={Math.max(1, 500 / values.length - 2)}
								height={(60 * value) / max}
								fill="var(--accent)"
							/>
						),
					)}
			</svg>
		</div>
	);
}
