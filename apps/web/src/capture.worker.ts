import {
	indexCapture,
	type ByteSource,
	type CaptureIndex,
} from "../../../packages/capture";
import { decode } from "../../../packages/protocols";
import { FlowTracker, summarize } from "../../../packages/flows";
import {
	analyzeTcp,
	indexTcpFindings,
	type Finding,
	type Story,
} from "../../../packages/analyzers/tcp";
import { TopologyTracker } from "../../../packages/visualization/topology";
import { parseFilter } from "../../../packages/capture/filter";
import { ProtocolTracker } from "../../../packages/analyzers/protocols";
import { reassemble } from "../../../packages/reassembly";
import {
	PAGE_SIZE,
	type Request,
	type Response,
	type Row,
} from "./capture-api";

let source: ByteSource | undefined;
let index: CaptureIndex | undefined;
let job = 0;
let tracker = new FlowTracker();
let layers: string[][] = [];
let findings: Finding[] = [];
let selectedStory: Story | undefined;
function send(message: Response, transfer: Transferable[] = []) {
	self.postMessage(message, { transfer });
}
function fileSource(file: File): ByteSource {
	let start = -1,
		cache = new Uint8Array(0);
	return {
		size: file.size,
		async read(offset, length) {
			if (offset < start || offset + length > start + cache.length) {
				start = offset;
				cache = new Uint8Array(
					await file
						.slice(offset, offset + Math.max(length, 1024 * 1024))
						.arrayBuffer(),
				);
			}
			return cache.subarray(offset - start, offset - start + length);
		},
	};
}
async function handle(request: Request) {
	if (request.kind === "open") {
		job = request.job;
		source = fileSource(request.file);
		index = undefined;
		tracker = new FlowTracker();
		layers = [];
		findings = [];
		selectedStory = undefined;
		let decoderLimited = false;
		const application = new ProtocolTracker();
		const topology = new TopologyTracker();
		const current = job;
		const input = source;
		index = await indexCapture(input, async (bytes, packets) => {
			send({ job: current, kind: "progress", bytes, packets });
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
		const protocols: Record<string, number> = {};
		let first: bigint | null = null,
			last: bigint | null = null,
			warned = 0;
		for (const frame of index.frames) {
			const d = decode(
				await input.read(frame.fileOffset, frame.capturedLength),
				frame.linkType,
			);
			protocols[d.protocol] = (protocols[d.protocol] ?? 0) + 1;
			if (d.warnings.some((w) => w.includes("budget reached")))
				decoderLimited = true;
			const flow = tracker.add(frame, d);
			application.add(frame, d, flow);
			topology.add(frame, d);
			const lastLayers = layers.at(-1);
			layers.push(
				lastLayers?.length === d.layers.length &&
					d.layers.every((l, i) => lastLayers[i] === l.name)
					? lastLayers
					: d.layers.map((l) => l.name),
			);
			if (d.warnings.length || frame.capturedLength < frame.originalLength)
				warned++;
			if (frame.timestampNs !== null) {
				if (first === null || frame.timestampNs < first)
					first = frame.timestampNs;
				if (last === null || frame.timestampNs > last) last = frame.timestampNs;
			}
			if (frame.id % 1024 === 0)
				await new Promise((resolve) => setTimeout(resolve, 0));
		}
		const tcpFindings: Finding[] = [];
		let findingLimit = false;
		for (const flow of tracker.flows) {
			const remaining = 10000 - tcpFindings.length;
			const found = indexTcpFindings(flow, remaining + 1);
			tcpFindings.push(...found.slice(0, remaining));
			if (found.length > remaining) {
				findingLimit = true;
				break;
			}
		}
		const { findings: protocolFindings, ...applicationMetadata } =
			application.finish();
		findings = [...protocolFindings, ...tcpFindings];
		const { frames, ...metadata } = index;
		send({
			job,
			kind: "complete",
			index: metadata,
			count: frames.length,
			protocols,
			first,
			last,
			warned,
			flows: tracker.flows.map(summarize),
			flowLimit: tracker.limited,
			application: {
				...applicationMetadata,
				limited: applicationMetadata.limited || decoderLimited,
			},
			findings: findings.slice(0, 100),
			findingCount: findings.length,
			findingLimit,
			edges: topology.list(),
			topologyLimit: topology.limited,
		});
	} else if (request.job === job && index && source) {
		if (request.kind === "page") {
			const rows: Row[] = [];
			const predicate = parseFilter(request.filter);
			let total = 0;
			const page: CaptureIndex["frames"] = [];
			if (
				!request.filter.trim() ||
				request.filter.trim().toLowerCase() === "all"
			) {
				total = index.frames.length;
				page.push(
					...index.frames.slice(request.start, request.start + PAGE_SIZE),
				);
			} else {
				for (const f of index.frames) {
					if (!predicate(f.id, layers[f.id - 1] ?? [])) continue;
					if (total >= request.start && page.length < PAGE_SIZE) page.push(f);
					total++;
				}
			}
			for (const frame of page) {
				const d = decode(
					await source.read(frame.fileOffset, frame.capturedLength),
					frame.linkType,
				);
				rows.push({
					frame,
					source: d.source,
					destination: d.destination,
					protocol: d.protocol,
					warning:
						d.warnings.length > 0 ||
						frame.capturedLength < frame.originalLength,
				});
			}
			send({
				job,
				kind: "page",
				token: request.token,
				rows,
				total,
			});
		} else if (request.kind === "findings") {
			send({
				job,
				kind: "findings",
				token: request.token,
				rows: findings.slice(request.start, request.start + 100),
			});
		} else if (request.kind === "story") {
			const flow = tracker.flows.find((f) => f.id === request.id);
			if (!flow) throw new Error("Unknown flow ID");
			const story = analyzeTcp(flow);
			const input = source,
				frames = index.frames;
			story.reassembly = await reassemble(flow, async (p) => {
				const frame = frames[p.packetId - 1];
				if (!frame) throw new Error("Missing payload frame");
				return input.read(
					frame.fileOffset + p.tcp.payloadOffset,
					p.tcp.payloadLength,
				);
			});
			selectedStory = story;
			send({
				job,
				kind: "story",
				token: request.token,
				story: {
					...story,
					steps: story.steps.map((s) => ({
						...s,
						evidence: s.evidence.filter((e) => e.field === "Flags").slice(0, 1),
					})),
					findingCount: story.findings.length,
					findingPackets: [
						...new Set(
							story.findings.flatMap((f) => f.evidence.map((e) => e.packetId)),
						),
					],
					findings: story.findings.slice(0, 100),
					rttCount: story.rttSamples.length,
					rttSamples: story.rttSamples.slice(0, 50),
				},
			});
		} else if (request.kind === "step-evidence") {
			if (selectedStory?.id !== request.id) return;
			const step = selectedStory.steps[request.step];
			if (!step) return;
			send({
				job,
				kind: "step-evidence",
				token: request.token,
				id: request.id,
				step: request.step,
				evidence: step.evidence,
			});
		} else if (request.kind === "story-export") {
			if (selectedStory?.id !== request.id) return;
			const story = selectedStory;
			const data =
				request.format === "json"
					? JSON.stringify({ schemaVersion: 1, story }, (_, v) =>
							typeof v === "bigint" ? String(v) : v,
						)
					: [
							story.summary,
							...story.steps.map(
								(s) =>
									`#${s.packetIds.join(",")} ${s.timestampNs ?? "untimed"} ${s.source} -> ${s.destination}: ${s.message} [${s.confidence}]`,
							),
							...story.findings.map(
								(f) =>
									`${f.severity} / ${f.confidence}: ${f.message} (${f.filter})`,
							),
							...story.limitations,
						].join("\n");
			send({
				job,
				kind: "story-export",
				name: `remora-${story.id}.${request.format}`,
				blob: new Blob([data], {
					type: request.format === "json" ? "application/json" : "text/plain",
				}),
			});
		} else {
			const frame = index.frames[request.id - 1];
			if (!frame) throw new Error("Unknown packet ID");
			const bytes = (
				await source.read(frame.fileOffset, frame.capturedLength)
			).slice();
			send(
				{
					job,
					kind: "detail",
					token: request.token,
					frame,
					decoded: decode(bytes, frame.linkType),
					bytes,
				},
				[bytes.buffer],
			);
		}
	}
}
let queue = Promise.resolve();
const latest = new Map<string, number>();
self.onmessage = (event: MessageEvent<Request>) => {
	const request = event.data;
	if ("token" in request) latest.set(request.kind, request.token);
	queue = queue
		.then(() => {
			if ("token" in request && latest.get(request.kind) !== request.token)
				return;
			return handle(request);
		})
		.catch((error) => {
			send({
				job: request.job,
				kind: "error",
				message:
					error instanceof Error ? error.message : "Capture processing failed",
			});
		});
};
