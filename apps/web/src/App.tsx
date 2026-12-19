import { useEffect, useRef, useState } from "react";
import {
	PAGE_SIZE,
	type Request,
	type Response,
	type Row,
} from "./capture-api";
import type { Field } from "../../../packages/protocols";
import type { Evidence, Story, Finding } from "../../../packages/analyzers/tcp";
import { StoryView } from "./StoryView";
import { Organism } from "./Organism";
import { BitInspector } from "./BitInspector";
import { pcap, handshake } from "../../../samples/normal/synthetic";
import { parseFilter } from "../../../packages/capture/filter";
import { exportStory } from "./export-story";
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
const time = (value: bigint | null) =>
	value === null ? "Untimed" : `${value} ns`;
export function App() {
	const worker = useRef<Worker | null>(null),
		job = useRef(0),
		pageToken = useRef(0),
		detailToken = useRef(0);
	const storyToken = useRef(0);
	const evidenceTarget = useRef<Evidence | undefined>(undefined);
	const [story, setStory] = useState<Story>();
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
	const [fish, setFish] = useState(true);
	const [playOnOpen, setPlayOnOpen] = useState(false);
	const [language, setLanguage] = useState<Language>("en");
	const [lesson, setLesson] = useState<LessonId>("tcp");
	const lessonTarget = useRef<string | undefined>(undefined);
	const initialLessonOpen = useRef(openLesson);
	const picker = useRef<HTMLInputElement>(null);
	const [name, setName] = useState(""),
		[size, setSize] = useState(0);
	const [status, setStatus] = useState("Ready"),
		[loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0),
		[complete, setComplete] = useState<Complete>();
	const [rows, setRows] = useState<Row[]>([]),
		[page, setPage] = useState(0),
		[detail, setDetail] = useState<Detail>();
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
	function clear(message = "Ready") {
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
				if (focus) setTab("Packets");
			}
			if (m.kind === "page" && m.token === pageToken.current) {
				setRows(m.rows);
				setFilteredTotal(m.total);
			}
			if (m.kind === "findings" && m.token === findingToken.current)
				setFindingRows(m.rows);
			if (m.kind === "story" && m.token === storyToken.current) {
				setStory(m.story);
				const e = m.story.steps[0]?.evidence.find((e) => e.field === "Flags");
				if (e) select(e.packetId, e);
			}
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
	function openLesson(id: LessonId, inspect: boolean) {
		const lessonInfo = lessons[language][id];
		open(
			new File(
				[new Uint8Array(lessonCapture(id)).buffer],
				`Synthetic ${id.toUpperCase()} lesson.pcap`,
			),
			inspect
				? { packet: lessonInfo.packet, field: lessonInfo.field }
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
			return "Choose local capture.";
		}
		if (verb === "theme" && action === "ascii") {
			setAscii((v) => !v);
			return "ASCII mascot toggled.";
		}
		if (!complete) return "Open a capture first.";
		if (verb === "capture" && action === "info")
			return `${name} | ${complete.count} packets | ${complete.index.format} | ${complete.warned} warned packets`;
		if (verb === "flows" && action === "list")
			return (
				complete.flows
					.slice(0, 100)
					.map((f) => `${f.id}: ${f.endpoints.join(" ↔ ")} (${f.count})`)
					.join("\n") || "No TCP flows."
			);
		if (
			verb === "flow" &&
			action === "inspect" &&
			complete.flows.some((f) => f.id === arg)
		) {
			openStory(arg);
			return "Flow opened.";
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
			return "Packet opened.";
		}
		if (verb === "filter") {
			const query = trimmed.slice(6).trim();
			if (applyFilter(query)) {
				setTab("Packets");
				return "Filter applied.";
			}
			return "Unsupported filter.";
		}
		if (verb === "findings" && action === "list")
			return (
				allFindings
					.slice(0, 100)
					.map((f) => `${f.severity}: ${f.message} (${f.filter})`)
					.join("\n") || "No findings from current rules."
			);
		if (
			verb === "replay" &&
			(action === "start" || action === "pause") &&
			story
		) {
			setPlayOnOpen(action === "start");
			setTab("Replay");
			return `Replay ${action} requested.`;
		}
		if (verb === "story" && action === "export" && story) {
			exportStory(story, "json", storyStep);
			return "Local JSON export requested; contains capture addresses/evidence.";
		}
		return "Unknown or unavailable command. Type help.";
	}
	const allFindings = complete?.findings ?? [];
	const visibleFlows = (complete?.flows ?? []).filter((f) =>
		f.endpoints.join(" ").toLowerCase().includes(flowQuery.toLowerCase()),
	);
	if (flowSort) visibleFlows.sort((a, b) => b.count - a.count);
	const bytes = detail?.bytes.subarray(bytePage * 256, (bytePage + 1) * 256);
	return (
		<>
			<header className="bar">
				<h1>REMORA</h1>
				<span className="muted">LOCAL ENGINE</span>
				<span className="capture-name">{name}</span>
				<button type="button" onClick={() => picker.current?.click()}>
					{translate(language, "open")}
				</button>
				{name && (
					<button type="button" onClick={() => clear()}>
						{translate(language, "clear")}
					</button>
				)}
			</header>
			<input
				ref={picker}
				type="file"
				accept=".pcap,.pcapng"
				hidden
				aria-label="Capture file"
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) open(file);
					event.target.value = "";
				}}
			/>
			{!name && tab !== "Lab" ? (
				<main
					className="landing"
					onDragOver={(e) => e.preventDefault()}
					onDrop={(e) => {
						e.preventDefault();
						const f = e.dataTransfer.files[0];
						if (f) open(f);
					}}
				>
					{fish &&
						(ascii ? (
							<pre
								role="img"
								aria-label="ASCII remora"
							>{`     .||||||||.\n  <==/_________\\=======<\n       \\__/`}</pre>
						) : (
							<Organism />
						))}
					<h2>Every packet tells a story.</h2>
					<p>Open or drop a local PCAP or PCAPNG capture.</p>
					<button
						type="button"
						className="primary"
						onClick={() => picker.current?.click()}
					>
						Choose capture
					</button>
					<button
						type="button"
						onClick={() =>
							open(
								new File(
									[new Uint8Array(pcap(handshake())).buffer],
									"Synthetic TCP handshake.pcap",
								),
							)
						}
					>
						Try synthetic TCP sample
					</button>
					<button type="button" onClick={() => setTab("Lab")}>
						{translate(language, "Lab")}
					</button>
					<label>
						{translate(language, "language")}{" "}
						<select
							value={language}
							onChange={(e) => setLanguage(e.target.value as Language)}
						>
							<option value="en">English</option>
							<option value="fr">Français</option>
							<option value="ar">العربية</option>
						</select>
					</label>
					<p className="muted">Files stay on this device.</p>
				</main>
			) : (
				<main className="workspace">
					<nav aria-label="Workspace">
						{(
							[
								"Overview",
								"Flows",
								"Replay",
								"Packets",
								"Topology",
								"Findings",
								"Terminal",
								"Settings",
								"Lab",
							] as const
						)
							.filter((t) => name || t === "Overview" || t === "Lab")
							.map((t) => (
								<button
									type="button"
									key={t}
									aria-current={t === tab ? "page" : undefined}
									onClick={() => {
										setPlayOnOpen(false);
										setTab(t);
									}}
								>
									{translate(language, t)}
								</button>
							))}
					</nav>
					<section className="content">
						{loading && (
							<div role="status">
								<h2>{status}</h2>
								<progress value={progress} max={size || 1} />
								<button type="button" onClick={() => clear("Canceled")}>
									Cancel
								</button>
							</div>
						)}
						{error && <p role="alert">{status}</p>}
						{tab === "Lab" && (
							<>
								<label>
									{translate(language, "language")}{" "}
									<select
										value={language}
										onChange={(e) => setLanguage(e.target.value as Language)}
									>
										<option value="en">English</option>
										<option value="fr">Français</option>
										<option value="ar">العربية</option>
									</select>
								</label>
								<LabView
									language={language}
									id={lesson}
									setId={setLesson}
									open={openLesson}
								/>
							</>
						)}
						{tab === "Terminal" && <Terminal run={execute} />}
						{tab === "Settings" && (
							<>
								<h2>Settings</h2>
								<label>
									{translate(language, "language")}{" "}
									<select
										value={language}
										onChange={(e) => setLanguage(e.target.value as Language)}
									>
										<option value="en">English</option>
										<option value="fr">Français</option>
										<option value="ar">العربية</option>
									</select>
								</label>
								<br />
								<label>
									<input
										type="checkbox"
										checked={fish}
										onChange={(e) => setFish(e.target.checked)}
									/>{" "}
									Show organism
								</label>
								<br />
								<label>
									<input
										type="checkbox"
										checked={ascii}
										onChange={(e) => setAscii(e.target.checked)}
									/>{" "}
									ASCII organism
								</label>
								<p>Capture limit 100 MiB · Capture data held in memory only.</p>
								<button
									type="button"
									onClick={() => clear("Local data cleared")}
								>
									Clear local data
								</button>
							</>
						)}
						{complete && tab === "Topology" && (
							<>
								<h2>Observed communication</h2>
								<p>
									Directed endpoint pairs from captured frames. No physical
									links inferred.
								</p>
								{complete.topologyLimit && (
									<p>Edge budget reached. View is partial.</p>
								)}
								<div className="pagination">
									<button
										type="button"
										disabled={!edgePage}
										onClick={() => setEdgePage(edgePage - 100)}
									>
										Previous
									</button>
									<span>{complete.edges.length} observed edges</span>
									<button
										type="button"
										disabled={edgePage + 100 >= complete.edges.length}
										onClick={() => setEdgePage(edgePage + 100)}
									>
										Next
									</button>
								</div>
								{complete.edges.slice(edgePage, edgePage + 100).map((e) => (
									<article className="flow-row" key={e.id}>
										<div className="actors">
											<span>{e.source}</span>
											<span>{e.destination}</span>
										</div>
										<svg
											viewBox="0 0 500 28"
											role="img"
											aria-label={`${e.source} to ${e.destination}`}
										>
											<title>Observed communication direction</title>
											<path
												d="M12 14H488 M478 8L488 14L478 20"
												stroke="var(--accent)"
												strokeWidth="2"
												fill="none"
											/>
										</svg>
										<small>
											{e.protocol} · {e.count} packets · Interface{" "}
											{e.interfaceId}
										</small>
										<button type="button" onClick={() => select(e.firstPacket)}>
											Inspect first packet #{e.firstPacket}
										</button>
									</article>
								))}
							</>
						)}
						{complete && tab === "Findings" && (
							<>
								<h2>Protocol findings</h2>
								{complete.application.correlations.length > 0 && (
									<>
										<h3>Observed associations</h3>
										{complete.application.correlations
											.slice(0, 100)
											.map((c) => (
												<article className="finding" key={c.id}>
													<p>{c.message}</p>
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
															onClick={() => select(e.packetId, e)}
														>
															#{e.packetId} {e.field}
														</button>
													))}
												</article>
											))}
									</>
								)}
								{complete.application.limited && (
									<p>Application observation budget reached.</p>
								)}
								{complete.findingCount === 0 && (
									<p>No findings from current protocol rules.</p>
								)}
								{complete.findingLimit && (
									<p>Finding budget reached. Analysis is partial.</p>
								)}
								<div className="pagination">
									<button
										type="button"
										disabled={!findingPage}
										onClick={() => requestFindings(findingPage - 100)}
									>
										Previous
									</button>
									<span>{complete.findingCount} findings</span>
									<button
										type="button"
										disabled={findingPage + 100 >= complete.findingCount}
										onClick={() => requestFindings(findingPage + 100)}
									>
										Next
									</button>
								</div>
								{findingRows.map((f) => (
									<article key={f.id} className="finding">
										<strong>{f.message}</strong>
										<input
											aria-label="Wireshark display filter"
											readOnly
											value={f.filter}
											onFocus={(e) => e.target.select()}
										/>
										<p>
											{f.severity} · {f.confidence} confidence
										</p>
										{f.alternatives.length > 0 && (
											<p>Possible explanations: {f.alternatives.join(", ")}</p>
										)}
										{f.evidence.map((e) => (
											<button
												type="button"
												key={`${e.packetId}-${e.field}-${e.byteOffset}`}
												onClick={() => select(e.packetId, e)}
											>
												#{e.packetId} {e.field}
											</button>
										))}
									</article>
								))}
								<h3>
									Application observations (
									{complete.application.packets.length})
								</h3>
								{complete.application.packets.slice(0, 100).map((p) => (
									<div className="flow-row" key={p.packetId}>
										<button
											type="button"
											onClick={() => select(p.packetId, p.evidence[0])}
										>
											#{p.packetId} {p.summary}
										</button>
										<small>
											{p.source} → {p.destination}
										</small>
									</div>
								))}
								{complete.application.packets.length > 100 && (
									<p>Showing first 100 application observations.</p>
								)}
							</>
						)}
						{complete && tab === "Flows" && (
							<>
								<h2>TCP conversations</h2>
								<label>
									Filter endpoints{" "}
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
									{flowSort ? "Sort by capture order" : "Sort by packet count"}
								</button>
								{complete.flowLimit && (
									<p role="status">
										Flow observation limit reached. Analysis is partial.
									</p>
								)}
								{!complete.flows.length && <p>No decoded TCP conversations.</p>}
								<div className="pagination">
									<button
										type="button"
										disabled={!flowPage}
										onClick={() => setFlowPage(flowPage - 100)}
									>
										Previous
									</button>
									<span>{visibleFlows.length} flows</span>
									<button
										type="button"
										disabled={flowPage + 100 >= visibleFlows.length}
										onClick={() => setFlowPage(flowPage + 100)}
									>
										Next
									</button>
								</div>
								{visibleFlows.slice(flowPage, flowPage + 100).map((f) => (
									<div className="flow-row" key={f.id}>
										<button type="button" onClick={() => openStory(f.id)}>
											{f.endpoints.join(" ↔ ")}
										</button>
										<small>
											{f.count} packets · Interface {f.interfaceId} · Epoch{" "}
											{f.epoch}
											{f.limited ? " · Partial" : ""}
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
									inspect={select}
									step={storyStep}
									setStep={setStoryStep}
									initialPlaying={playOnOpen}
									language={language}
								/>
							) : (
								<>
									<h2>TCP story</h2>
									<button type="button" onClick={() => setTab("Flows")}>
										Choose a conversation
									</button>
									{flowId && <p role="status">Analyzing flow…</p>}
								</>
							))}
						{complete && tab === "Overview" && (
							<>
								<h2>Capture overview</h2>
								<div className="metrics">
									<div>
										<strong>{complete.count}</strong>Packets
									</div>
									<div>
										<strong>{complete.index.interfaces.length}</strong>
										Interfaces
									</div>
									<div>
										<strong>{complete.warned}</strong>Packets with warnings
									</div>
								</div>
								<dl>
									<dt>Format</dt>
									<dd>{complete.index.format}</dd>
									<dt>First timestamp</dt>
									<dd>{time(complete.first)}</dd>
									<dt>Last timestamp</dt>
									<dd>{time(complete.last)}</dd>
									<dt>Indexed bytes</dt>
									<dd>
										{complete.index.stoppedAt} / {size}
									</dd>
								</dl>
								<h3>Protocols</h3>
								{Object.entries(complete.protocols).map(([p, c]) => (
									<p key={p}>
										{p} · {c}
									</p>
								))}
								<h3>Capture warnings</h3>
								{complete.index.warnings.length ? (
									<ul>
										{complete.index.warnings.map((w) => (
											<li key={w}>{w}</li>
										))}
									</ul>
								) : (
									<p>No container warnings</p>
								)}
								<button type="button" onClick={() => setTab("Packets")}>
									Inspect packets
								</button>
							</>
						)}
						{complete && tab === "Packets" && (
							<>
								<h2>Packets</h2>
								<form
									onSubmit={(e) => {
										e.preventDefault();
										applyFilter(filterInput);
									}}
								>
									<label>
										Packet filter{" "}
										<input
											value={filterInput}
											onChange={(e) => setFilterInput(e.target.value)}
											placeholder="tcp or frame.number == 2"
										/>
									</label>
									<button type="submit">Apply</button>
								</form>
								{filterError && <p role="alert">{filterError}</p>}
								<div className="pagination">
									<button
										type="button"
										disabled={!page}
										onClick={() => requestPage(Math.max(0, page - PAGE_SIZE))}
									>
										Previous page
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
										Next page
									</button>
								</div>
								<div className="table-scroll">
									<table>
										<thead>
											<tr>
												<th>No.</th>
												<th>Source</th>
												<th>Destination</th>
												<th>Protocol</th>
												<th>Bytes</th>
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
																select(r.frame.id);
															}}
															aria-label={`Inspect packet ${r.frame.id}`}
														>
															{r.frame.id}
														</button>
													</td>
													<td>{r.source || "—"}</td>
													<td>{r.destination || "—"}</td>
													<td>
														{r.protocol}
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
					<aside className="inspector">
						<h2>Packet evidence</h2>
						{detail && (
							<>
								<p className="technical">
									#{detail.frame.id} · {time(detail.frame.timestampNs)}
									<br />
									Interface {detail.frame.interfaceId}
									<br />
									File offset {detail.frame.fileOffset} ·{" "}
									{detail.frame.capturedLength}/{detail.frame.originalLength}{" "}
									bytes
								</p>
								{detail.frame.capturedLength < detail.frame.originalLength && (
									<p role="status">Truncated frame</p>
								)}
								{detail.decoded.warnings.map((w) => (
									<p key={w} className="warning">
										{w}
									</p>
								))}
								{detail.decoded.layers.map((l) => (
									<details key={`${l.name}-${l.fields[0]?.byteOffset}`} open>
										<summary>{l.name}</summary>
										{l.fields.map((f) => (
											<button
												type="button"
												className={field === f ? "field active" : "field"}
												key={`${f.name}-${f.byteOffset}`}
												onClick={() => chooseField(f)}
											>
												<span>{f.name}</span>
												<span>{f.value}</span>
											</button>
										))}
									</details>
								))}
								<BitInspector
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
								<h3>Captured bytes</h3>
								<div className="pagination">
									<button
										type="button"
										disabled={!bytePage}
										onClick={() => setBytePage(bytePage - 1)}
									>
										Previous
									</button>
									<span>Offset {bytePage * 256}</span>
									<button
										type="button"
										disabled={(bytePage + 1) * 256 >= detail.bytes.length}
										onClick={() => setBytePage(bytePage + 1)}
									>
										Next
									</button>
								</div>
								<div className="hex">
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
													className={selected ? "active" : ""}
													aria-label={`Byte ${offset}: ${b.toString(16).padStart(2, "0")}`}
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
								<pre className="ascii">
									{bytes &&
										Array.from(bytes, (b) =>
											b >= 32 && b <= 126 ? String.fromCharCode(b) : ".",
										).join("")}
								</pre>
							</>
						)}
					</aside>
				</main>
			)}
			<footer role="status">{status} · Local only</footer>
		</>
	);
}
