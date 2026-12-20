import { localizeMessage } from "./messages";
import { fieldLabel } from "../../../packages/localization/glossary";
import { translate } from "./localization";
import type { Language } from "../../../packages/localization/lessons";
import { useEffect, useMemo, useState } from "react";
import type { ProtocolPacket } from "../../../packages/analyzers/protocols";
import type { Evidence } from "../../../packages/analyzers/tcp";
import { makeTimeline } from "../../../packages/timeline";

export function ProtocolReview({
	language,
	packets,
	inspect,
}: {
	language: Language;
	packets: ProtocolPacket[];
	inspect: (id: number, evidence?: Evidence) => void;
}) {
	const groups = useMemo(() => {
		const result = new Map<string, ProtocolPacket[]>();
		for (const packet of packets) {
			const key = JSON.stringify([packet.protocol, packet.group]);
			const group = result.get(key);
			if (group) group.push(packet);
			else result.set(key, [packet]);
		}
		return Array.from(result.values());
	}, [packets]);
	const [group, setGroup] = useState(0),
		[page, setPage] = useState(0),
		[step, setStep] = useState(0),
		[playing, setPlaying] = useState(false);
	const activeGroup = groups[group] ?? [];
	const active = activeGroup[step];
	const starts = useMemo(() => makeTimeline(activeGroup, true), [activeGroup]);
	useEffect(() => {
		if (!playing) return;
		if (step + 1 >= starts.length) {
			setPlaying(false);
			return;
		}
		const timer = window.setTimeout(
			() => setStep((i) => i + 1),
			(starts[step + 1] ?? 0) - (starts[step] ?? 0),
		);
		const pause = () => {
			if (document.hidden) setPlaying(false);
		};
		document.addEventListener("visibilitychange", pause);
		return () => {
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", pause);
		};
	}, [playing, step, starts]);
	if (!active) return null;
	return (
		<section className="panel">
			<h3>{translate(language, "Protocol observation replay")}</h3>
			<p>
				{translate(
					language,
					"Capture-order observations grouped by protocol and observed exchange identifiers. Missing observations may reflect capture coverage.",
				)}
			</p>
			<div className="pagination">
				<button
					type="button"
					disabled={page === 0}
					onClick={() => {
						setPage((i) => i - 100);
						setGroup(page - 100);
						setStep(0);
						setPlaying(false);
					}}
				>
					{translate(language, "Previous exchanges")}
				</button>
				<span>
					{page + 1}–{Math.min(page + 100, groups.length)} / {groups.length}
				</span>
				<button
					type="button"
					disabled={page + 100 >= groups.length}
					onClick={() => {
						setPage((i) => i + 100);
						setGroup(page + 100);
						setStep(0);
						setPlaying(false);
					}}
				>
					{translate(language, "Next exchanges")}
				</button>
			</div>
			<label>
				{translate(language, "Observed exchange")}{" "}
				<select
					value={group}
					onChange={(event) => {
						setGroup(Number(event.target.value));
						setStep(0);
						setPlaying(false);
					}}
				>
					{groups.slice(page, page + 100).map((entry, i) => (
						<option key={entry[0]?.packetId} value={page + i}>
							{entry[0]?.protocol} · #{entry[0]?.packetId} · {entry[0]?.source}{" "}
							→ {entry[0]?.destination}
						</option>
					))}
				</select>
			</label>
			<div className="pagination">
				<button
					type="button"
					disabled={!step}
					onClick={() => {
						setPlaying(false);
						setStep((i) => i - 1);
					}}
				>
					{translate(language, "Previous observation")}
				</button>
				<button
					type="button"
					onClick={() => {
						if (!playing && step === activeGroup.length - 1) setStep(0);
						setPlaying(!playing);
					}}
				>
					{playing
						? translate(language, "Pause observations")
						: translate(language, "Play observations")}
				</button>
				<button
					type="button"
					disabled={step + 1 >= activeGroup.length}
					onClick={() => {
						setPlaying(false);
						setStep((i) => i + 1);
					}}
				>
					{translate(language, "Next observation")}
				</button>
			</div>
			<input
				type="range"
				aria-label={translate(language, "Protocol observation step")}
				min={0}
				max={activeGroup.length - 1}
				value={step}
				onChange={(event) => {
					setPlaying(false);
					setStep(Number(event.target.value));
				}}
			/>
			<div className="finding" aria-live="polite">
				<h3>
					{active.protocol === "HTTP/1.1"
						? active.summary
						: localizeMessage(language, active.summary)}
				</h3>
				<p dir="ltr">
					{active.source} → {active.destination}
				</p>
				<p className="technical">
					{translate(language, "Packet")} #{active.packetId} ·{" "}
					{active.timestampNs === null
						? translate(language, "Untimed")
						: `${active.timestampNs} ns`}{" "}
					· {step + 1} / {activeGroup.length}
				</p>
				{active.evidence.map((e) => (
					<button
						type="button"
						key={`${e.field}-${e.byteOffset}`}
						onClick={() => inspect(e.packetId, e)}
					>
						#{e.packetId} {fieldLabel(e.field, language)}
					</button>
				))}
			</div>
		</section>
	);
}
