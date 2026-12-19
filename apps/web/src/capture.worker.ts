import {
	indexCapture,
	type ByteSource,
	type CaptureIndex,
} from "../../../packages/capture";
import { decode } from "../../../packages/protocols";
import { FlowTracker, summarize } from "../../../packages/flows";
import { analyzeTcp, type Finding } from "../../../packages/analyzers/tcp";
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
			tracker.add(frame, d);
			application.add(frame, d);
			topology.add(frame, d);
			layers.push(d.layers.map((l) => l.name));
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
			const found = analyzeTcp(flow).findings;
			const remaining = 10000 - tcpFindings.length;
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
			application: applicationMetadata,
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
			const matches = index.frames.filter((f) =>
				predicate(f.id, layers[f.id - 1] ?? []),
			);
			for (const frame of matches.slice(
				request.start,
				request.start + PAGE_SIZE,
			)) {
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
				total: matches.length,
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
			send({
				job,
				kind: "story",
				token: request.token,
				story,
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
self.onmessage = (event: MessageEvent<Request>) => {
	const request = event.data;
	queue = queue
		.then(() => handle(request))
		.catch((error) => {
			send({
				job: request.job,
				kind: "error",
				message:
					error instanceof Error ? error.message : "Capture processing failed",
			});
		});
};
