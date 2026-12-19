import { useEffect, useRef, useState } from "react";
import {
	PAGE_SIZE,
	type Request,
	type Response,
	type Row,
} from "./capture-api";
import type { Field } from "../../../packages/protocols";
import type { Evidence, Story } from "../../../packages/analyzers/tcp";
import { StoryView } from "./StoryView";
import { Organism } from "./Organism";
import { BitInspector } from "./BitInspector";
import { pcap, handshake } from "../../../samples/normal/synthetic";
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
			"Overview" | "Packets" | "Flows" | "Replay" | "Findings"
		>("Overview");
	const [bytePage, setBytePage] = useState(0);
	const [error, setError] = useState(false);
	useEffect(() => () => worker.current?.terminate(), []);
	function post(request: Request) {
		worker.current?.postMessage(request);
	}
	function requestPage(start: number) {
		setPage(start);
		setRows([]);
		post({ job: job.current, kind: "page", start, token: ++pageToken.current });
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
		evidenceTarget.current = undefined;
	}
	function open(file: File) {
		clear();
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
				setLoading(false);
				setStatus(m.index.partial ? "Partial capture" : "Capture indexed");
				requestPage(0);
				if (m.count) select(1);
			}
			if (m.kind === "page" && m.token === pageToken.current) setRows(m.rows);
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
				}
			}
			if (m.kind === "error") fail(m.message);
		};
		post({ job: current, kind: "open", file });
	}
	function chooseField(f: Field) {
		setField(f);
		setBytePage(Math.floor(f.byteOffset / 256));
	}
	const bytes = detail?.bytes.subarray(bytePage * 256, (bytePage + 1) * 256);
	return (
		<>
			<header className="bar">
				<h1>REMORA</h1>
				<span className="muted">LOCAL ENGINE</span>
				<span className="capture-name">{name}</span>
				<button type="button" onClick={() => picker.current?.click()}>
					Open capture
				</button>
				{name && (
					<button type="button" onClick={() => clear()}>
						Clear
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
			{!name ? (
				<main
					className="landing"
					onDragOver={(e) => e.preventDefault()}
					onDrop={(e) => {
						e.preventDefault();
						const f = e.dataTransfer.files[0];
						if (f) open(f);
					}}
				>
					<Organism />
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
					<p className="muted">Files stay on this device.</p>
				</main>
			) : (
				<main className="workspace">
					<nav aria-label="Workspace">
						{(
							["Overview", "Flows", "Replay", "Packets", "Findings"] as const
						).map((t) => (
							<button
								type="button"
								key={t}
								aria-current={t === tab ? "page" : undefined}
								onClick={() => setTab(t)}
							>
								{t}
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
								{complete.application.findings.length === 0 && (
									<p>
										No findings from current application protocol rules. TCP
										findings appear in the flow story.
									</p>
								)}
								{complete.application.findings.slice(0, 100).map((f) => (
									<article key={f.id} className="finding">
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
									<span>{complete.flows.length} flows</span>
									<button
										type="button"
										disabled={flowPage + 100 >= complete.flows.length}
										onClick={() => setFlowPage(flowPage + 100)}
									>
										Next
									</button>
								</div>
								{complete.flows.slice(flowPage, flowPage + 100).map((f) => (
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
								<div className="pagination">
									<button
										type="button"
										disabled={!page}
										onClick={() => requestPage(Math.max(0, page - PAGE_SIZE))}
									>
										Previous page
									</button>
									<span>
										{complete.count ? page + 1 : 0}–
										{Math.min(page + PAGE_SIZE, complete.count)} /{" "}
										{complete.count}
									</span>
									<button
										type="button"
										disabled={page + PAGE_SIZE >= complete.count}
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
