import type { CaptureIndex, Frame } from "../../../packages/capture";
import type { Decoded } from "../../../packages/protocols";
import type { Story, Finding, Evidence } from "../../../packages/analyzers/tcp";
import type { Edge } from "../../../packages/visualization/topology";
import type { summarize } from "../../../packages/flows";
import type { ProtocolResult } from "../../../packages/analyzers/protocols";

export interface Row {
	frame: Frame;
	source: string;
	destination: string;
	protocol: string;
	warning: boolean;
}
export type StoryPreview = Story & {
	findingCount: number;
	findingPackets: number[];
	rttCount: number;
};
export type Request =
	| { job: number; kind: "open"; file: File }
	| { job: number; kind: "page"; start: number; token: number; filter: string }
	| { job: number; kind: "detail"; id: number; token: number }
	| { job: number; kind: "story"; id: string; token: number }
	| { job: number; kind: "findings"; start: number; token: number }
	| {
			job: number;
			kind: "step-evidence";
			id: string;
			step: number;
			token: number;
	  }
	| { job: number; kind: "story-export"; id: string; format: "json" | "txt" };
export type Response =
	| { job: number; kind: "progress"; bytes: number; packets: number }
	| {
			job: number;
			kind: "complete";
			index: Omit<CaptureIndex, "frames">;
			count: number;
			protocols: Record<string, number>;
			first: bigint | null;
			last: bigint | null;
			warned: number;
			flows: ReturnType<typeof summarize>[];
			flowLimit: boolean;
			application: Omit<ProtocolResult, "findings">;
			findings: Finding[];
			findingCount: number;
			findingLimit: boolean;
			edges: Edge[];
			topologyLimit: boolean;
	  }
	| { job: number; kind: "story"; token: number; story: StoryPreview }
	| { job: number; kind: "findings"; token: number; rows: Finding[] }
	| { job: number; kind: "page"; token: number; rows: Row[]; total: number }
	| {
			job: number;
			kind: "detail";
			token: number;
			frame: Frame;
			decoded: Decoded;
			bytes: Uint8Array;
	  }
	| {
			job: number;
			kind: "step-evidence";
			token: number;
			id: string;
			step: number;
			evidence: Evidence[];
	  }
	| { job: number; kind: "story-export"; name: string; blob: Blob }
	| { job: number; kind: "error"; message: string };
export const PAGE_SIZE = 100;
