import { useState } from "react";
import type { Evidence, Story } from "../../../packages/analyzers/tcp";

export function StoryView({
	story,
	inspect,
}: {
	story: Story;
	inspect: (id: number, evidence?: Evidence) => void;
}) {
	const [step, setStep] = useState(0);
	const active = story.steps[step];
	function seek(n: number) {
		const s = story.steps[n];
		if (!s) return;
		setStep(n);
		const e = s.evidence.find((e) => e.field === "Flags");
		if (e) inspect(e.packetId, e);
	}
	return (
		<>
			<h2>TCP story</h2>
			<p>{story.summary}</p>
			<div className="pagination">
				<button
					type="button"
					disabled={step === 0}
					onClick={() => seek(step - 1)}
				>
					Previous step
				</button>
				<span>
					{step + 1} / {story.steps.length}
				</span>
				<button
					type="button"
					disabled={step + 1 >= story.steps.length}
					onClick={() => seek(step + 1)}
				>
					Next step
				</button>
			</div>
			<input
				aria-label="Story step"
				type="range"
				min={0}
				max={Math.max(0, story.steps.length - 1)}
				value={step}
				onChange={(e) => seek(Number(e.target.value))}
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
