import { localizeMessage } from "./messages";
import {
	Activity,
	ArrowLeftRight,
	BookOpen,
	Braces,
	ChevronRight,
	CircleAlert,
	FileChartColumn,
	FolderOpen,
	Globe,
	LayoutGrid,
	LockKeyhole,
	Network,
	Pause,
	Play,
	Settings2,
	ShieldCheck,
	SquareTerminal,
	Workflow,
} from "lucide-react";
import type { Language } from "../../../packages/localization/lessons";
import { translate } from "./localization";
import { Organism } from "./Organism";

export const icons = {
	Overview: LayoutGrid,
	Flows: ArrowLeftRight,
	Replay: Activity,
	Packets: Braces,
	Topology: Network,
	Findings: CircleAlert,
	Lab: BookOpen,
	Terminal: SquareTerminal,
	Settings: Settings2,
};
export function LanguagePicker({
	language,
	set,
}: {
	language: Language;
	set: (lang: Language) => void;
}) {
	return (
		<label className="languages">
			<Globe />
			<select
				aria-label={translate(language, "language")}
				value={language}
				onChange={(e) => set(e.target.value as Language)}
			>
				<option value="en">English</option>
				<option value="fr">Français</option>
				<option value="ar">العربية</option>
			</select>
		</label>
	);
}
export function MotionTools({
	language,
	paused,
	ascii,
	toggle,
	setPaused,
}: {
	language: Language;
	paused: boolean;
	ascii: boolean;
	toggle: () => void;
	setPaused: () => void;
}) {
	return (
		<div className="display-tools" dir="ltr">
			<span>RMR-01</span>
			<button
				type="button"
				aria-pressed={!ascii}
				onClick={() => ascii && toggle()}
			>
				{translate(language, "Wireframe")}
			</button>
			<button
				type="button"
				aria-pressed={ascii}
				onClick={() => !ascii && toggle()}
			>
				ASCII
			</button>
			<button
				type="button"
				className="pause"
				aria-label={
					paused
						? translate(language, "Resume motion")
						: translate(language, "Pause motion")
				}
				title={
					paused
						? translate(language, "Resume motion")
						: translate(language, "Pause motion")
				}
				onClick={setPaused}
			>
				{paused ? <Play /> : <Pause />}
			</button>
		</div>
	);
}
function Scope() {
	return (
		<svg
			aria-hidden="true"
			className="scope"
			viewBox="0 0 1400 360"
			fill="none"
			stroke="currentColor"
		>
			<circle cx="700" cy="180" r="154" strokeDasharray="1 6" />
			<circle cx="700" cy="180" r="129" opacity=".5" />
			{Array.from({ length: 96 }, (_, i) => i * 3.75).map((angle) => (
				<path
					key={angle}
					d={angle % 30 ? "M700 18v4" : "M700 11v12"}
					transform={`rotate(${angle} 700 180)`}
				/>
			))}
			{[1, -1].map((side) => (
				<g key={side} transform={`translate(700 180) scale(${side} 1)`}>
					<path d="M362 0H715M445 -88v16m-8 -8h16m-8 152v16m-8 -8h16M410 -120h-14v14m14 226h-14v-14" />
					{Array.from({ length: 9 }, (_, i) => i * 4 - 16).map((offset) => (
						<path
							key={offset}
							d={`M350 ${offset}q62 ${-offset * 0.75} 100 0t120 ${offset}t150 ${-offset}`}
							strokeDasharray="1 6"
							opacity=".75"
						/>
					))}
					{[377, 456, 537, 653].map((x) => (
						<g key={x} className="pulse">
							<path d={`M${x} 0h26`} strokeWidth="1" />
							<rect x={x} y="-2" width="4" height="4" fill="currentColor" />
						</g>
					))}
				</g>
			))}
		</svg>
	);
}
export function Landing({
	language,
	fish,
	ascii,
	paused,
	drag,
	open,
	sample,
}: {
	language: Language;
	fish: boolean;
	ascii: boolean;
	paused: boolean;
	drag: boolean;
	open: () => void;
	sample: () => void;
}) {
	const t = (k: string) => translate(language, k);
	return (
		<>
			{fish && (
				<div className="stage">
					<Scope />
					<Organism language={language} ascii={ascii} paused={paused} />
				</div>
			)}
			<div className="identity">
				<h1 dir="ltr">REMORA</h1>
				<h2>
					{t("tagline")}
					<span>.</span>
				</h2>
			</div>
			<div className="launch">
				<button type="button" className="primary" onClick={open}>
					<FolderOpen />
					{t("open")}
				</button>
				<button type="button" onClick={sample}>
					<Play />
					{t("sample")}
				</button>
			</div>
			<p className="drop">{t(drag ? "release" : "drop")}</p>
			<p className="privacy">
				<LockKeyhole />
				{t("privacy")}
			</p>
		</>
	);
}

type Complete = Extract<import("./capture-api").Response, { kind: "complete" }>;
export function Overview({
	data,
	language,
	size,
	fish,
	ascii,
	paused,
	packets,
	replay,
	time,
}: {
	data: Complete;
	language: Language;
	size: number;
	fish: boolean;
	ascii: boolean;
	paused: boolean;
	packets: () => void;
	replay: () => void;
	time: (value: bigint | null) => string;
}) {
	return (
		<>
			<div className="overview-intro">
				<h2>{translate(language, "Capture overview")}</h2>
				<div className="metrics">
					{[
						[data.count, data.count === 1 ? "Packet" : "Packets"],
						[
							data.flows.length,
							data.flows.length === 1 ? "TCP flow" : "TCP flows",
						],
						[
							data.index.interfaces.length,
							data.index.interfaces.length === 1 ? "Interface" : "Interfaces",
						],
						[
							data.findingCount,
							data.findingCount === 1 ? "Finding" : "Findings",
						],
					].map(([count, label]) => (
						<div key={label}>
							<strong>{count}</strong>
							{translate(language, String(label))}
						</div>
					))}
				</div>
				{fish && <Organism language={language} ascii={ascii} paused={paused} />}
			</div>
			{(data.findingLimit ||
				data.flowLimit ||
				data.application.limited ||
				data.topologyLimit) && (
				<p className="warning" role="status">
					{translate(language, "Partial analysis · Limit reached for")}{" "}
					{[
						data.flowLimit && "TCP flows",
						data.findingLimit && "findings",
						data.application.limited && "application observations",
						data.topologyLimit && "observed edges",
					]
						.filter(Boolean)
						.map((k) => translate(language, String(k)))
						.join(", ")}
					. {translate(language, "Counts reflect indexed results.")}
				</p>
			)}
			<div className="overview-actions">
				{data.flows.length > 0 && (
					<button type="button" className="primary" onClick={replay}>
						<Play />
						{data.flows.length === 1
							? translate(language, "Replay TCP story")
							: translate(language, "Choose a conversation")}
					</button>
				)}
				<button type="button" onClick={packets}>
					{translate(language, "Inspect packets")}
					<ChevronRight />
				</button>
			</div>
			<section className="panel">
				<h3>
					<Workflow />
					{translate(language, "Protocol distribution")}
				</h3>
				{Object.entries(data.protocols).map(([p, c]) => (
					<div className="meter" key={p}>
						<span>{p === "Unknown" ? translate(language, p) : p}</span>
						<meter
							aria-label={p === "Unknown" ? translate(language, p) : p}
							max={data.count || 1}
							value={c}
						/>
						<span>{c}</span>
					</div>
				))}
				{!data.count && <p>{translate(language, "No packets indexed.")}</p>}
			</section>
			<section className="panel">
				<h3>
					<FileChartColumn />
					{translate(language, "Capture details")}
				</h3>
				<dl>
					<dt>{translate(language, "Format")}</dt>
					<dd>{data.index.format}</dd>
					<dt>{translate(language, "Indexed bytes")}</dt>
					<dd>
						{data.index.stoppedAt} / {size}
					</dd>
					<dt>{translate(language, "First timestamp")}</dt>
					<dd>{time(data.first)}</dd>
					<dt>{translate(language, "Last timestamp")}</dt>
					<dd>{time(data.last)}</dd>
					<dt>{translate(language, "Packets with warnings")}</dt>
					<dd>{data.warned}</dd>
				</dl>
			</section>
			<section className="panel">
				<h3>
					{data.index.warnings.length ? <CircleAlert /> : <ShieldCheck />}
					{translate(language, "Capture warnings")}
				</h3>
				{data.index.warnings.length ? (
					<ul>
						{data.index.warnings.map((w) => (
							<li key={w}>{localizeMessage(language, w)}</li>
						))}
					</ul>
				) : (
					<p>{translate(language, "No container warnings")}</p>
				)}
			</section>
		</>
	);
}
