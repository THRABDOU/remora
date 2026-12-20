import { watchCaptures } from "./desktop";
import { localizeMessage, displayFieldValue } from "./messages";

import { fieldHelp, fieldLabel } from "../../../packages/localization/glossary";
import {
	BookOpen,
	FolderOpen,
	File as FileIcon,
	PanelRightOpen,
	X,
	Menu,
	CircleAlert,
	ShieldCheck,
	ChevronRight,
} from "lucide-react";
import disc from "./disc.svg";
import {
	icons,
	LanguagePicker,
	MotionTools,
	Overview,
	Landing,
} from "./Console";
import { useEffect, useRef, useState } from "react";
import {
	PAGE_SIZE,
	type Request,
	type Response,
	type Row,
	type StoryPreview,
} from "./capture-api";
import type { Field } from "../../../packages/protocols";
import type { Evidence, Finding } from "../../../packages/analyzers/tcp";
import { ProtocolReview } from "./ProtocolReview";
import { StoryView } from "./StoryView";
import { Organism } from "./Organism";
import { BitInspector } from "./BitInspector";
import { pcap, handshake } from "../../../samples/normal/synthetic";
import { parseFilter } from "../../../packages/capture/filter";
import { saveLocal } from "./export-story";
import { Terminal } from "./Terminal";
import { LabView } from "./LabView";
import {
	lessonCapture,
	isLessonId,
	type LessonId,
} from "../../../samples/normal/lessons";
import { lessons, type Language } from "../../../packages/localization/lessons";
import { translate } from "./localization";
import "./workspace.css";

type Complete = Extract<Response, { kind: "complete" }>;
type Detail = Extract<Response, { kind: "detail" }>;
export function App() {
	const worker = useRef<Worker | null>(null),
		job = useRef(0),
		pageToken = useRef(0),
		detailToken = useRef(0);
	const storyToken = useRef(0);
	const stepEvidenceToken = useRef(0);
	const selectedPacket = useRef(0);
	const [stepEvidence, setStepEvidence] = useState<{
		id: string;
		step: number;
		evidence: Evidence[];
	}>();
	const evidenceTarget = useRef<Evidence | undefined>(undefined);
	const [story, setStory] = useState<StoryPreview>();
	const [storyStep, setStoryStep] = useState(0);
	const [flowId, setFlowId] = useState("");
	const [flowPage, setFlowPage] = useState(0);
	const [flowQuery, setFlowQuery] = useState("");
	const [flowSort, setFlowSort] = useState(false);
	const [filter, setFilter] = useState("");
	const [filterInput, setFilterInput] = useState("");
	const [filterError, setFilterError] = useState("");
	const [filteredTotal, setFilteredTotal] = useState(0);
	const [findingPage, setFindingPage] = useState(0);
	const [findingRows, setFindingRows] = useState<Finding[]>([]);
	const findingToken = useRef(0);
	const [edgePage, setEdgePage] = useState(0);
	const [ascii, setAscii] = useState(false);
	const [paused, setPaused] = useState(false);
	const [drag, setDrag] = useState(false);
	const [menu, setMenu] = useState(false);
	const [compact, setCompact] = useState(
		() => matchMedia("(max-width: 1000px)").matches,
	);
	const drawer = useRef<HTMLDialogElement>(null);
	const content = useRef<HTMLElement>(null);
	const openLessonDrawer = useRef(false);
	const opener = useRef<HTMLElement | null>(null);
	const evidenceButton = useRef<HTMLButtonElement>(null);
	const [fish, setFish] = useState(true);
	const [playOnOpen, setPlayOnOpen] = useState(false);
	const [language, setLanguage] = useState<Language>(() => {
		const lang = new URLSearchParams(location.search).get("lang");
		return lang === "ar" || lang === "fr" ? lang : "en";
	});
	const tr = (key: string) => translate(language, key);
	const time = (value: bigint | null) =>
		value === null ? tr("Untimed") : `${value} ns`;
	const [lesson, setLesson] = useState<LessonId>("tcp");
	const lessonTarget = useRef<string | undefined>(undefined);
	const initialLessonOpen = useRef(openLesson);
	const desktop = useRef<ReturnType<typeof watchCaptures> | undefined>(
		undefined,
	);
	const picker = useRef<HTMLInputElement>(null);
	const [name, setName] = useState(""),
		[size, setSize] = useState(0);
	const [status, setStatus] = useState("Ready"),
		[loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0),
		[complete, setComplete] = useState<Complete>();
	const nativeHandlers = useRef({
		start(fileName: string, bytes: number) {
			clear("Indexing capture", true);
			setName(fileName);
			setSize(bytes);
			setLoading(true);
		},
		progress: setProgress,
		open: (file: File) => open(file),
		error(message: string) {
			clear(message, true);
			setError(true);
		},
	});

	useEffect(() => {
		if (import.meta.env.MODE !== "desktop") return;
		const connection = watchCaptures(nativeHandlers.current);
		desktop.current = connection;
		return () => connection.dispose();
	}, []);

	const [rows, setRows] = useState<Row[]>([]),
		[page, setPage] = useState(0),
		[detail, setDetail] = useState<Detail>();
	const [previewField, setPreviewField] = useState<Field>();
	const [field, setField] = useState<Field>(),
		[tab, setTab] = useState<
			| "Overview"
			| "Packets"
			| "Flows"
			| "Replay"
			| "Findings"
			| "Topology"
			| "Terminal"
			| "Settings"
			| "Lab"
		>("Overview");
	const [bytePage, setBytePage] = useState(0);
	const [error, setError] = useState(false);
	useEffect(() => () => worker.current?.terminate(), []);
	useEffect(() => {
		document.documentElement.lang = language;
		document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
	}, [language]);
	useEffect(() => {
		const params = new URLSearchParams(location.search),
			id = params.get("lesson");
		if (isLessonId(id)) {
			setLesson(id);
			initialLessonOpen.current(id, params.has("packet"));
		}
	}, []);
	useEffect(() => {
		const media = matchMedia("(max-width: 1000px)");
		const sync = () => setCompact(media.matches);
		media.addEventListener("change", sync);
		return () => media.removeEventListener("change", sync);
	}, []);
	useEffect(() => {
		setMenu(false);
		content.current?.scrollTo(0, 0);
		if (matchMedia("(max-width:740px)").matches) content.current?.focus();
		if (tab === "Packets" && openLessonDrawer.current) {
			openLessonDrawer.current = false;
			opener.current = evidenceButton.current;
			drawer.current?.showModal();
		}
	}, [tab]);
	function showEvidence() {
		if (!drawer.current) return;
		opener.current =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;
		drawer.current.showModal();
	}
	function inspect(id: number, evidence?: Evidence) {
		select(id, evidence);
		showEvidence();
	}
	function post(request: Request) {
		worker.current?.postMessage(request);
	}
	function requestPage(start: number, query = filter) {
		setPage(start);
		setRows([]);
		post({
			job: job.current,
			kind: "page",
			start,
			token: ++pageToken.current,
			filter: query,
		});
	}
	function requestFindings(start: number) {
		setFindingPage(start);
		setFindingRows([]);
		post({
			job: job.current,
			kind: "findings",
			start,
			token: ++findingToken.current,
		});
	}
	function select(id: number, evidence?: Evidence) {
		setPreviewField(undefined);
		selectedPacket.current = id;
		evidenceTarget.current = evidence;
		setDetail(undefined);
		setField(undefined);
		setBytePage(0);
		post({
			job: job.current,
			kind: "detail",
			id,
			token: ++detailToken.current,
		});
	}
	function openStory(id: string) {
		setFlowId(id);
		setStory(undefined);
		setStoryStep(0);
		setTab("Replay");
		post({ job: job.current, kind: "story", id, token: ++storyToken.current });
	}
	function clear(message = "Ready", nativeTransfer = false) {
		if (!nativeTransfer) desktop.current?.cancel();
		setPreviewField(undefined);
		setDrag(false);
		openLessonDrawer.current = false;
		setMenu(false);
		lessonTarget.current = undefined;
		++job.current;
		worker.current?.terminate();
		worker.current = null;
		setComplete(undefined);
		setDetail(undefined);
		setRows([]);
		setField(undefined);
		setLoading(false);
		setError(false);
		setStatus(message);
		setProgress(0);
		setPage(0);
		setName("");
		selectedPacket.current = 0;
		setStepEvidence(undefined);
		setSize(0);
		setTab("Overview");
		setStory(undefined);
		setStoryStep(0);
		setFlowId("");
		setFlowPage(0);
		setFilter("");
		setFilterInput("");
		setFilterError("");
		setFilteredTotal(0);
		setFindingPage(0);
		setFindingRows([]);
		setEdgePage(0);
		setFlowQuery("");
		setPlayOnOpen(false);
		evidenceTarget.current = undefined;
	}
	function open(file: File, focus?: { packet: number; field: string }) {
		clear();
		lessonTarget.current = focus?.field;
		setName(file.name);
		setSize(file.size);
		setLoading(true);
		setStatus("Indexing capture");
		const current = job.current;
		const w = new Worker(new URL("./capture.worker.ts", import.meta.url), {
			type: "module",
		});
		worker.current = w;
		function fail(message: string) {
			if (current !== job.current) return;
			w.terminate();
			setError(true);
			setLoading(false);
			setStatus(message);
		}
		w.onerror = () => fail("Capture worker failed");
		w.onmessage = (event: MessageEvent<Response>) => {
			const m = event.data;
			if (m.job !== job.current) return;
			if (m.kind === "progress") {
				setProgress(m.bytes);
				setStatus(
					m.bytes === file.size
						? "Decoding packet headers"
						: `Indexing · ${m.packets} packets`,
				);
			}
			if (m.kind === "complete") {
				setComplete(m);
				setFindingRows(m.findings);
				setLoading(false);
				setStatus(m.index.partial ? "Partial capture" : "Capture indexed");
				requestPage(0, "");
				if (m.count)
					select(focus && focus.packet <= m.count ? focus.packet : 1);
				if (focus) {
					openLessonDrawer.current = true;
					setTab("Packets");
				}
			}
			if (m.kind === "page" && m.token === pageToken.current) {
				setRows(m.rows);
				setFilteredTotal(m.total);
			}
			if (m.kind === "findings" && m.token === findingToken.current)
				setFindingRows(m.rows);
			if (m.kind === "story" && m.token === storyToken.current) {
				setStory(m.story);
				const next = Math.max(
					0,
					m.story.steps.findIndex(
						(s) => s.packetIds[0] === selectedPacket.current,
					),
				);
				setStoryStep(next);
				const e = m.story.steps[next]?.evidence.find(
					(e) => e.field === "Flags",
				);
				if (e) select(e.packetId, e);
			}
			if (m.kind === "step-evidence" && m.token === stepEvidenceToken.current)
				setStepEvidence(m);
			if (m.kind === "story-export") saveLocal(m.name, m.blob);
			if (m.kind === "detail" && m.token === detailToken.current) {
				setDetail(m);
				const target = evidenceTarget.current;
				if (target) {
					const match = m.decoded.layers
						.flatMap((l) => l.fields)
						.find(
							(f) =>
								f.name === target.field && f.byteOffset === target.byteOffset,
						);
					if (match) chooseField(match);
					else if (target.byteOffset + target.byteLength <= m.bytes.length)
						chooseField({
							name: target.field,
							value: "Reassembled field",
							byteOffset: target.byteOffset,
							byteLength: target.byteLength,
							...(target.bitOffset === undefined
								? {}
								: { bitOffset: target.bitOffset }),
							...(target.bitLength === undefined
								? {}
								: { bitLength: target.bitLength }),
						});
				} else if (lessonTarget.current) {
					const match = m.decoded.layers
						.flatMap((l) => l.fields)
						.find((f) => f.name === lessonTarget.current);
					if (match) chooseField(match);
					lessonTarget.current = undefined;
				}
			}
			if (m.kind === "error") fail(m.message);
		};
		post({ job: current, kind: "open", file });
	}
	function openLesson(id: LessonId, inspect: boolean, targetField?: string) {
		const lessonInfo = lessons[language][id];
		open(
			new File(
				[new Uint8Array(lessonCapture(id)).buffer],
				`Synthetic ${id.toUpperCase()} lesson.pcap`,
			),
			inspect
				? { packet: lessonInfo.packet, field: targetField ?? lessonInfo.field }
				: undefined,
		);
	}
	function chooseField(f: Field) {
		setField(f);
		setBytePage(Math.floor(f.byteOffset / 256));
	}
	function applyFilter(query: string) {
		try {
			parseFilter(query);
			setFilter(query);
			setFilterInput(query);
			setFilterError("");
			requestPage(0, query);
			return true;
		} catch (e) {
			setFilterError(e instanceof Error ? e.message : "Invalid filter");
			return false;
		}
	}
	function execute(command: string): string {
		const trimmed = command.trim(),
			[verb, action, ...rest] = trimmed.split(/\s+/),
			arg = rest.join(" ");
		if (verb === "help")
			return "open | capture info | flows list | flow inspect ID | replay start | replay pause | packet inspect N | filter EXPRESSION | findings list | story export | theme ascii | clear";
		if (verb === "open" && !action) {
			picker.current?.click();
			return translate(language, "Choose local capture.");
		}
		if (verb === "theme" && action === "ascii") {
			setAscii((v) => !v);
			return translate(language, "ASCII mascot toggled.");
		}
		if (!complete) return translate(language, "Open a capture first.");
		if (verb === "capture" && action === "info")
			return `${name} | ${complete.count} ${tr("packets")} | ${complete.index.format} | ${complete.warned} ${tr("warned packets")}`;
		if (verb === "flows" && action === "list")
			return (
				complete.flows
					.slice(0, 100)
					.map((f) => `${f.id}: ${f.endpoints.join(" ↔ ")} (${f.count})`)
					.join("\n") || translate(language, "No TCP flows.")
			);
		if (
			verb === "flow" &&
			action === "inspect" &&
			complete.flows.some((f) => f.id === arg)
		) {
			openStory(arg);
			return translate(language, "Flow opened.");
		}
		if (
			verb === "packet" &&
			action === "inspect" &&
			/^\d+$/.test(arg) &&
			Number(arg) > 0 &&
			Number(arg) <= complete.count
		) {
			select(Number(arg));
			setTab("Packets");
			return translate(language, "Packet opened.");
		}
		if (verb === "filter") {
			const query = trimmed.slice(6).trim();
			if (applyFilter(query)) {
				setTab("Packets");
				return translate(language, "Filter applied.");
			}
			return translate(language, "Unsupported filter.");
		}
		if (verb === "findings" && action === "list")
			return (
				allFindings
					.slice(0, 100)
					.map(
						(f) =>
							`${translate(language, f.severity)}: ${findingMessage(f)} (${f.filter})`,
					)
					.join("\n") || translate(language, "No findings from current rules.")
			);
		if (
			verb === "replay" &&
			(action === "start" || action === "pause") &&
			story
		) {
			setPlayOnOpen(action === "start");
			setTab("Replay");
			return tr(`Replay ${action} requested.`);
		}
		if (verb === "story" && action === "export" && story) {
			post({
				job: job.current,
				kind: "story-export",
				id: story.id,
				format: "json",
			});
			return translate(
				language,
				"Local JSON export requested; contains capture addresses/evidence.",
			);
		}
		return translate(language, "Unknown or unavailable command. Type help.");
	}
	useEffect(() => {
		if (story && tab === "Replay") {
			worker.current?.postMessage({
				job: job.current,
				kind: "step-evidence",
				id: story.id,
				step: storyStep,
				token: ++stepEvidenceToken.current,
			} satisfies Request);
		}
	}, [story, storyStep, tab]);
	const findingMessage = (f: Complete["findings"][number]) =>
		language !== "en" && f.messageKey
			? tr(f.messageKey)
			: localizeMessage(language, f.message);
	const allFindings = complete?.findings ?? [];
	const visibleFlows = (complete?.flows ?? []).filter((f) =>
		f.endpoints.join(" ").toLowerCase().includes(flowQuery.toLowerCase()),
	);
	if (flowSort) visibleFlows.sort((a, b) => b.count - a.count);
	const bytes = detail?.bytes.subarray(bytePage * 256, (bytePage + 1) * 256);
	const isHome = !name && !error && tab !== "Lab";
	const hasEvidence =
		!!complete?.count && !["Lab", "Terminal", "Settings"].includes(tab);
	const selectedLayer =
		field && detail?.decoded.layers.find((l) => l.fields.includes(field));
	const help =
		selectedLayer &&
		field &&
		fieldHelp(selectedLayer.name, field.name, language);
	const evidencePanel = (
		<aside className="inspector">
			<div className="evidence-title">
				<h2>
					<PanelRightOpen />
					{translate(language, "Packet evidence")}
				</h2>
				{detail && <b>#{detail.frame.id}</b>}
				{compact && (
					<button
						type="button"
						aria-label={translate(language, "Close evidence")}
						onClick={() => drawer.current?.close()}
					>
						<X />
					</button>
				)}
			</div>
			{detail && (
				<>
					<p className="technical metadata" dir="ltr">
						#{detail.frame.id} · {time(detail.frame.timestampNs)}
						<br />
						IF {detail.frame.interfaceId} · {translate(language, "Offset")}{" "}
						{detail.frame.fileOffset} · {detail.frame.capturedLength}/
						{detail.frame.originalLength} B
					</p>
					{detail.frame.capturedLength < detail.frame.originalLength && (
						<p role="status">{translate(language, "Truncated frame")}</p>
					)}
					{detail.decoded.warnings.map((w) => (
						<p key={w} className="warning">
							{localizeMessage(language, w)}
						</p>
					))}
					{detail.decoded.layers.map((l) => (
						<details
							key={`${detail.frame.id}-${l.name}-${l.fields[0]?.byteOffset}`}
							open={
								field
									? l.fields.includes(field)
									: l === detail.decoded.layers.at(-1)
							}
						>
							<summary>
								<ChevronRight />
								{l.name === "IPv6 extension" ? tr(l.name) : l.name}
								<small>
									{l.fields.length} {translate(language, "fields")}
								</small>
							</summary>
							{l.fields.map((f) => (
								<button
									type="button"
									className={field === f ? "field active" : "field"}
									key={`${f.name}-${f.byteOffset}`}
									aria-pressed={field === f}
									aria-description={
										fieldHelp(l.name, f.name, language)?.description
									}
									onPointerEnter={() => setPreviewField(f)}
									onPointerLeave={() => setPreviewField(undefined)}
									onFocus={() => setPreviewField(f)}
									onBlur={() => setPreviewField(undefined)}
									onClick={() => chooseField(f)}
								>
									<span>{fieldLabel(f.name, language, l.name)}</span>
									<bdi dir="ltr">
										{displayFieldValue(language, f.name, f.value)}
									</bdi>
								</button>
							))}
						</details>
					))}
					{field && field.byteLength > 0 && (
						<div className="field-readout" dir="ltr">
							<b>{fieldLabel(field.name, language, selectedLayer?.name)}</b>
							<span>
								{translate(language, field.byteLength === 1 ? "Byte" : "Bytes")}{" "}
								{field.byteOffset}
								{field.byteLength > 1 &&
									`–${field.byteOffset + field.byteLength - 1}`}
							</span>
							<code>
								{Array.from(
									detail.bytes.subarray(
										field.byteOffset,
										field.byteOffset + Math.min(field.byteLength, 6),
									),
									(b) => b.toString(16).padStart(2, "0"),
								).join(" ")}
								{field.byteLength > 6 ? "…" : ""}
							</code>
						</div>
					)}
					{help && (
						<p className="field-help">
							<strong>{help.label}</strong> {help.description}
						</p>
					)}
					<BitInspector
						language={language}
						bytes={detail.bytes}
						field={field}
						onSelect={(offset, bit) => {
							const absolute = offset * 8 + bit;
							const f = detail.decoded.layers
								.flatMap((l) => l.fields)
								.find((f) => {
									const start = f.byteOffset * 8 + (f.bitOffset ?? 0);
									return (
										absolute >= start &&
										absolute < start + (f.bitLength ?? f.byteLength * 8)
									);
								});
							if (f) chooseField(f);
						}}
					/>
					<h3>
						{translate(language, "Captured bytes")}{" "}
						<small>{detail.bytes.length} B</small>
					</h3>
					{detail.bytes.length > 256 && (
						<div className="pagination">
							<button
								type="button"
								disabled={!bytePage}
								onClick={() => setBytePage(bytePage - 1)}
							>
								{translate(language, "Previous")}
							</button>
							<span>
								{translate(language, "Offset")} {bytePage * 256}
							</span>
							<button
								type="button"
								disabled={(bytePage + 1) * 256 >= detail.bytes.length}
								onClick={() => setBytePage(bytePage + 1)}
							>
								{translate(language, "Next")}
							</button>
						</div>
					)}
					<div className="hex" dir="ltr">
						{bytes &&
							Array.from(bytes, (b, i) => {
								const offset = bytePage * 256 + i,
									selected =
										field &&
										offset >= field.byteOffset &&
										offset < field.byteOffset + field.byteLength;
								return (
									<button
										type="button"
										key={offset}
										data-offset={i % 8 === 0 ? offset : undefined}
										data-preview={
											!!previewField &&
											offset >= previewField.byteOffset &&
											offset < previewField.byteOffset + previewField.byteLength
										}
										className={selected ? "active" : ""}
										aria-pressed={!!selected}
										aria-label={`${translate(language, "Byte")} ${offset}: ${b.toString(16).padStart(2, "0")}`}
										onClick={() =>
											setField(
												detail.decoded.layers
													.flatMap((l) => l.fields)
													.find(
														(f) =>
															offset >= f.byteOffset &&
															offset < f.byteOffset + f.byteLength,
													),
											)
										}
									>
										{b.toString(16).padStart(2, "0")}
									</button>
								);
							})}
					</div>
					<pre className="ascii" dir="ltr">
						{bytes &&
							Array.from(bytes, (b) =>
								b >= 32 && b <= 126 ? String.fromCharCode(b) : ".",
							).join("")}
					</pre>
				</>
			)}
		</aside>
	);
	const languagePicker = (
		<LanguagePicker language={language} set={setLanguage} />
	);
	const motionTools = (
		<MotionTools
			language={language}
			paused={paused}
			ascii={ascii}
			toggle={() => setAscii(!ascii)}
			setPaused={() => setPaused(!paused)}
		/>
	);
	return (
		<div className="shell" data-paused={paused}>
			<a href="#main" className="skip">
				{translate(language, "Skip to content")}
			</a>
			<header className="bar">
				{!isHome && (
					<button
						type="button"
						className="menu"
						aria-label={translate(language, "Workspace menu")}
						aria-expanded={menu}
						onClick={() => setMenu(!menu)}
					>
						<Menu />
					</button>
				)}
				<div className="brand" dir="ltr">
					<img src={disc} alt="" />
					{isHome ? (
						<span>
							{translate(language, "Network Protocol Visualization Engine")}
						</span>
					) : (
						<h1>REMORA</h1>
					)}
				</div>
				{isHome ? (
					<>
						<button
							type="button"
							className="lab-button"
							onClick={() => setTab("Lab")}
						>
							<BookOpen />
							{translate(language, "Lab")}
						</button>
						{languagePicker}
					</>
				) : (
					<>
						<span className="capture-name">
							{name && <FileIcon />}
							<bdi title={name}>{name}</bdi>
						</span>
						<button
							type="button"
							className="open"
							aria-label={translate(language, "open")}
							title={translate(language, "open")}
							onClick={() => picker.current?.click()}
						>
							<FolderOpen />
							<span>{translate(language, "open")}</span>
						</button>
						{name && (
							<button
								type="button"
								aria-label={translate(language, "clear")}
								title={translate(language, "clear")}
								onClick={() => clear()}
							>
								<X />
								<span>{translate(language, "clear")}</span>
							</button>
						)}
					</>
				)}
			</header>
			<input
				ref={picker}
				type="file"
				accept=".pcap,.pcapng"
				hidden
				aria-label={translate(language, "Capture file")}
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) open(file);
					event.target.value = "";
				}}
			/>
			{isHome ? (
				<main
					id="main"
					tabIndex={-1}
					className={drag ? "landing dragging" : "landing"}
					onDragOver={(e) => {
						e.preventDefault();
						setDrag(true);
					}}
					onDragLeave={(e) => {
						if (
							!(
								e.relatedTarget instanceof Node &&
								e.currentTarget.contains(e.relatedTarget)
							)
						)
							setDrag(false);
					}}
					onDrop={(e) => {
						e.preventDefault();
						setDrag(false);
						const f = e.dataTransfer.files[0];
						if (f) open(f);
					}}
				>
					<Landing
						language={language}
						fish={fish}
						ascii={ascii}
						paused={paused}
						drag={drag}
						open={() => picker.current?.click()}
						sample={() =>
							open(
								new File(
									[new Uint8Array(pcap(handshake())).buffer],
									"Synthetic TCP handshake.pcap",
								),
							)
						}
					/>
				</main>
			) : (
				<main
					className={hasEvidence ? "workspace evidence" : "workspace"}
					data-tab={tab}
					data-menu={menu}
				>
					<nav aria-label={translate(language, "Workspace")}>
						{(Object.keys(icons) as Array<keyof typeof icons>)
							.filter((t) => name || t === "Overview" || t === "Lab")
							.map((t) => {
								const Icon = icons[t];
								return (
									<button
										type="button"
										key={t}
										disabled={(error || loading) && t !== "Overview"}
										aria-label={translate(language, t)}
										title={translate(language, t)}
										aria-current={t === tab ? "page" : undefined}
										onClick={() => {
											setPlayOnOpen(false);
											if (
												t === "Replay" &&
												!story &&
												complete?.flows.length === 1 &&
												complete.flows[0]
											)
												openStory(complete.flows[0].id);
											else setTab(t);
											setMenu(false);
										}}
									>
										<Icon />
										<span>{translate(language, t)}</span>
									</button>
								);
							})}
					</nav>
					<section id="main" ref={content} tabIndex={-1} className="content">
						{compact && hasEvidence && (
							<button
								ref={evidenceButton}
								type="button"
								className="evidence-open"
								onClick={showEvidence}
							>
								<PanelRightOpen />
								{translate(language, "Evidence")}{" "}
								{detail && `#${detail.frame.id}`}
							</button>
						)}
						{loading && (
							<div role="status" className="busy">
								{fish && (
									<div className="processing" data-indexing={progress < size}>
										<FileIcon />
										<Organism
											language={language}
											ascii={ascii}
											paused={paused}
											progress={progress < size ? progress / size : undefined}
										/>
									</div>
								)}
								<h2>{localizeMessage(language, status)}</h2>
								<progress
									aria-label={translate(language, "Indexing capture")}
									value={progress < size ? progress : undefined}
									max={size || 1}
								/>
								<button type="button" onClick={() => clear("Canceled")}>
									{translate(language, "Cancel")}
								</button>
							</div>
						)}
						{error && (
							<div className="error-state" role="alert">
								<CircleAlert />
								<h2>{translate(language, "Capture error")}</h2>
								<p>{localizeMessage(language, status)}</p>
								<button type="button" onClick={() => clear()}>
									{translate(language, "Return to start")}
								</button>
							</div>
						)}
						{tab === "Lab" && (
							<>
								{languagePicker}
								<LabView
									language={language}
									id={lesson}
									setId={setLesson}
									open={openLesson}
								/>
							</>
						)}
						{tab === "Terminal" && (
							<Terminal language={language} run={execute} />
						)}
						{tab === "Settings" && (
							<>
								<h2>{translate(language, "Settings")}</h2>
								<div className="preferences">
									<h3>{translate(language, "Workspace")}</h3>
									<div>
										{translate(language, "language")}
										{languagePicker}
									</div>
									<label>
										{translate(language, "Show organism")}
										<input
											type="checkbox"
											checked={fish}
											onChange={(e) => setFish(e.target.checked)}
										/>
									</label>
									<label>
										{translate(language, "ASCII organism")}
										<input
											type="checkbox"
											checked={ascii}
											onChange={(e) => setAscii(e.target.checked)}
										/>
									</label>
									<label>
										{translate(language, "Pause visual motion")}
										<input
											type="checkbox"
											checked={paused}
											onChange={() => setPaused(!paused)}
										/>
									</label>
									{fish && (
										<Organism
											language={language}
											ascii={ascii}
											paused={paused}
										/>
									)}
								</div>
								<h3>{translate(language, "Local session")}</h3>
								<p>
									{translate(
										language,
										"Capture limit 100 MiB · Capture data held in memory only.",
									)}
								</p>
								<button
									type="button"
									onClick={() => clear("Local data cleared")}
								>
									{translate(language, "Clear local data")}
								</button>
							</>
						)}
						{complete && tab === "Topology" && (
							<>
								<h2>{translate(language, "Observed communication")}</h2>
								<p>
									{translate(
										language,
										"Directed endpoint pairs from captured frames. No physical links inferred.",
									)}
								</p>
								{complete.topologyLimit && (
									<p>
										{translate(
											language,
											"Edge budget reached. View is partial.",
										)}
									</p>
								)}
								<div className="pagination">
									<button
										type="button"
										disabled={!edgePage}
										onClick={() => setEdgePage(edgePage - 100)}
									>
										{translate(language, "Previous")}
									</button>
									<span>
										{complete.edges.length}{" "}
										{translate(language, "observed edges")}
									</span>
									<button
										type="button"
										disabled={edgePage + 100 >= complete.edges.length}
										onClick={() => setEdgePage(edgePage + 100)}
									>
										{translate(language, "Next")}
									</button>
								</div>
								{complete.edges.slice(edgePage, edgePage + 100).map((e) => (
									<article className="edge" key={e.id}>
										<div className="route" dir="ltr">
											<bdi>{e.source}</bdi>
											<span aria-label={translate(language, "to")} role="img" />
											<bdi>{e.destination}</bdi>
										</div>
										<small>
											{e.protocol} · {e.count}{" "}
											{tr(e.count === 1 ? "packet" : "packets")} ·{" "}
											{translate(language, "Interface")} {e.interfaceId}
										</small>
										<button
											type="button"
											onClick={() => inspect(e.firstPacket)}
										>
											{translate(language, "Inspect first packet")} #
											{e.firstPacket}
										</button>
									</article>
								))}
							</>
						)}
						{complete && tab === "Findings" && (
							<>
								<h2>{translate(language, "Protocol findings")}</h2>
								{complete.application.packets.length > 0 && (
									<details>
										<summary>
											{translate(language, "Replay protocol observations")}
										</summary>
										<ProtocolReview
											language={language}
											packets={complete.application.packets}
											inspect={inspect}
										/>
									</details>
								)}
								{complete.application.correlations.length > 0 && (
									<>
										<h3>{translate(language, "Observed associations")}</h3>
										{complete.application.correlations
											.slice(0, 100)
											.map((c) => (
												<article className="finding" key={c.id}>
													<p>{localizeMessage(language, c.message)}</p>
													{Array.from(
														new Map(
															c.evidence.map((e) => [
																`${e.packetId}-${e.field}-${e.byteOffset}`,
																e,
															]),
														).values(),
													).map((e) => (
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
									</>
								)}
								{complete.application.limited && (
									<p>
										{translate(
											language,
											"Application observation budget reached.",
										)}
									</p>
								)}
								{complete.findingCount === 0 && (
									<p className="no-findings">
										<ShieldCheck />
										{translate(
											language,
											"No findings from current protocol rules.",
										)}
									</p>
								)}
								{complete.findingLimit && (
									<p>
										{translate(
											language,
											"Finding budget reached. Analysis is partial.",
										)}
									</p>
								)}
								<div className="pagination">
									<button
										type="button"
										disabled={!findingPage}
										onClick={() => requestFindings(findingPage - 100)}
									>
										{translate(language, "Previous")}
									</button>
									<span>
										{complete.findingCount} {translate(language, "findings")}
									</span>
									<button
										type="button"
										disabled={findingPage + 100 >= complete.findingCount}
										onClick={() => requestFindings(findingPage + 100)}
									>
										{translate(language, "Next")}
									</button>
								</div>
								{findingRows.map((f) => (
									<article key={f.id} className="finding">
										<strong>{findingMessage(f)}</strong>
										<input
											aria-label={translate(
												language,
												"Wireshark display filter",
											)}
											readOnly
											value={f.filter}
											onFocus={(e) => e.target.select()}
										/>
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
								<h3>
									{translate(language, "Application observations")} (
									{complete.application.packets.length})
								</h3>
								{complete.application.packets.slice(0, 100).map((p) => (
									<div className="flow-row" key={p.packetId}>
										<button
											type="button"
											onClick={() => inspect(p.packetId, p.evidence[0])}
										>
											#{p.packetId}{" "}
											{p.protocol === "HTTP/1.1"
												? p.summary
												: localizeMessage(language, p.summary)}
										</button>
										<small>
											{p.source} → {p.destination}
										</small>
									</div>
								))}
								{complete.application.packets.length > 100 && (
									<p>
										{translate(
											language,
											"Showing first 100 application observations.",
										)}
									</p>
								)}
							</>
						)}
						{complete && tab === "Flows" && (
							<>
								<h2>{translate(language, "TCP conversations")}</h2>
								<label>
									{translate(language, "Filter endpoints")}{" "}
									<input
										value={flowQuery}
										onChange={(e) => {
											setFlowQuery(e.target.value);
											setFlowPage(0);
										}}
									/>
								</label>
								<button
									type="button"
									onClick={() => {
										setFlowSort(!flowSort);
										setFlowPage(0);
									}}
								>
									{flowSort
										? translate(language, "Sort by capture order")
										: translate(language, "Sort by packet count")}
								</button>
								{complete.flowLimit && (
									<p role="status">
										{translate(
											language,
											"Flow observation limit reached. Analysis is partial.",
										)}
									</p>
								)}
								{!complete.flows.length && (
									<p>{translate(language, "No decoded TCP conversations.")}</p>
								)}
								<div className="pagination">
									<button
										type="button"
										disabled={!flowPage}
										onClick={() => setFlowPage(flowPage - 100)}
									>
										{translate(language, "Previous")}
									</button>
									<span>
										{visibleFlows.length}{" "}
										{tr(visibleFlows.length === 1 ? "flow" : "flows")}
									</span>
									<button
										type="button"
										disabled={flowPage + 100 >= visibleFlows.length}
										onClick={() => setFlowPage(flowPage + 100)}
									>
										{translate(language, "Next")}
									</button>
								</div>
								{visibleFlows.slice(flowPage, flowPage + 100).map((f) => (
									<div className="flow-row conversation" key={f.id}>
										<button type="button" onClick={() => openStory(f.id)}>
											{f.endpoints.join(" ↔ ")}
											<ChevronRight />
										</button>
										<small>
											{f.count} {translate(language, "packets")} ·{" "}
											{translate(language, "Interface")} {f.interfaceId} ·{" "}
											{translate(language, "Epoch")} {f.epoch} ·{" "}
											{f.durationNs === null
												? translate(language, "Duration unknown")
												: `${f.durationNs} ns`}{" "}
											·{" "}
											{f.closed
												? translate(language, "Reset observed")
												: f.started
													? translate(language, "Traffic observed")
													: translate(language, "Opening observed")}
											{f.limited ? ` · ${tr("Partial analysis")}` : ""}
										</small>
									</div>
								))}
							</>
						)}
						{complete &&
							tab === "Replay" &&
							(story ? (
								<StoryView
									key={flowId}
									story={story}
									activeEvidence={
										stepEvidence?.id === story.id &&
										stepEvidence.step === storyStep
											? stepEvidence.evidence
											: undefined
									}
									exportText={(format) =>
										post({
											job: job.current,
											kind: "story-export",
											id: story.id,
											format,
										})
									}
									inspect={inspect}
									sync={select}
									fish={fish}
									ascii={ascii}
									paused={paused}
									step={storyStep}
									setStep={setStoryStep}
									initialPlaying={playOnOpen}
									language={language}
								/>
							) : (
								<>
									<h2>{translate(language, "TCP story")}</h2>
									<button type="button" onClick={() => setTab("Flows")}>
										{translate(language, "Choose a conversation")}
									</button>
									{flowId && (
										<p role="status">
											{translate(language, "Analyzing flow…")}
										</p>
									)}
								</>
							))}
						{complete && tab === "Overview" && (
							<Overview
								data={complete}
								language={language}
								size={size}
								fish={fish}
								ascii={ascii}
								paused={paused}
								time={time}
								packets={() => setTab("Packets")}
								replay={() => {
									const first = complete.flows[0];
									if (first && complete.flows.length === 1) openStory(first.id);
									else setTab("Flows");
								}}
							/>
						)}
						{complete && tab === "Packets" && (
							<>
								<h2>{translate(language, "Packets")}</h2>
								<form
									onSubmit={(e) => {
										e.preventDefault();
										applyFilter(filterInput);
									}}
								>
									<label>
										{translate(language, "Packet filter")}{" "}
										<input
											dir="ltr"
											value={filterInput}
											onChange={(e) => setFilterInput(e.target.value)}
											placeholder={translate(
												language,
												"tcp or frame.number == 2",
											)}
										/>
									</label>
									<button type="submit">{translate(language, "Apply")}</button>
								</form>
								{filterError && (
									<p role="alert">{localizeMessage(language, filterError)}</p>
								)}
								<div className="pagination">
									<button
										type="button"
										disabled={!page}
										onClick={() => requestPage(Math.max(0, page - PAGE_SIZE))}
									>
										{translate(language, "Previous page")}
									</button>
									<span>
										{filteredTotal ? page + 1 : 0}–
										{Math.min(page + PAGE_SIZE, filteredTotal)} /{" "}
										{filteredTotal}
									</span>
									<button
										type="button"
										disabled={page + PAGE_SIZE >= filteredTotal}
										onClick={() => requestPage(page + PAGE_SIZE)}
									>
										{translate(language, "Next page")}
									</button>
								</div>
								<div className="table-scroll">
									<table>
										<thead>
											<tr>
												<th>{translate(language, "No.")}</th>
												<th>{translate(language, "Δ from first")}</th>
												<th>{translate(language, "Source")}</th>
												<th>{translate(language, "Destination")}</th>
												<th>{translate(language, "Protocol")}</th>
												<th>{translate(language, "Bytes")}</th>
											</tr>
										</thead>
										<tbody>
											{rows.map((r) => (
												<tr
													key={r.frame.id}
													className={
														detail?.frame.id === r.frame.id ? "selected" : ""
													}
												>
													<td>
														<button
															type="button"
															onClick={() => {
																const n =
																	story?.steps.findIndex(
																		(s) => s.packetIds[0] === r.frame.id,
																	) ?? -1;
																if (n >= 0) setStoryStep(n);
																inspect(r.frame.id);
															}}
															aria-label={`${tr("Inspect packet")} ${r.frame.id}`}
														>
															{r.frame.id}
														</button>
													</td>
													<td>
														{r.frame.timestampNs === null ||
														complete.first === null
															? "—"
															: `${r.frame.timestampNs - complete.first} ns`}
													</td>
													<td>{r.source || "—"}</td>
													<td>{r.destination || "—"}</td>
													<td>
														{r.protocol === "Unknown"
															? tr("Unknown")
															: r.protocol}
														{r.warning ? " ⚠" : ""}
													</td>
													<td>{r.frame.capturedLength}</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</>
						)}
					</section>
					{hasEvidence &&
						(compact ? (
							<dialog
								aria-label={translate(language, "Packet evidence")}
								ref={drawer}
								onClose={() => {
									(opener.current?.isConnected
										? opener.current
										: evidenceButton.current
									)?.focus();
								}}
							>
								{evidencePanel}
							</dialog>
						) : (
							evidencePanel
						))}
				</main>
			)}
			<footer>
				<span
					role="status"
					className={error ? "fault" : complete?.index.partial ? "warning" : ""}
				>
					<ShieldCheck />
					{localizeMessage(language, status)} ·{" "}
					{translate(language, "Local only")}
				</span>
				{complete && (
					<span className="totals" dir="ltr">
						{(complete.flowLimit ||
							complete.findingLimit ||
							complete.application.limited ||
							complete.topologyLimit) && (
							<span className="warning">
								{translate(language, "Partial analysis")}
							</span>
						)}
						{complete.count} {tr(complete.count === 1 ? "packet" : "packets")}
						{" / "}
						{complete.flows.length} TCP{" "}
						{tr(complete.flows.length === 1 ? "flow" : "flows")}
						{" / "}
						{complete.findingCount}{" "}
						{tr(complete.findingCount === 1 ? "finding" : "findings")}
					</span>
				)}
				{fish &&
					(isHome ||
						loading ||
						(complete && ["Overview", "Replay", "Settings"].includes(tab))) &&
					motionTools}
			</footer>
		</div>
	);
}
