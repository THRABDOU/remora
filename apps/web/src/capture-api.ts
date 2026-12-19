import type { CaptureIndex, Frame } from "../../../packages/capture";
import type { Decoded } from "../../../packages/protocols";

export interface Row {
	frame: Frame;
	source: string;
	destination: string;
	protocol: string;
	warning: boolean;
}
export type Request =
	| { job: number; kind: "open"; file: File }
	| { job: number; kind: "page"; start: number; token: number }
	| { job: number; kind: "detail"; id: number; token: number };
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
	  }
	| { job: number; kind: "page"; token: number; rows: Row[] }
	| {
			job: number;
			kind: "detail";
			token: number;
			frame: Frame;
			decoded: Decoded;
			bytes: Uint8Array;
	  }
	| { job: number; kind: "error"; message: string };
export const PAGE_SIZE = 100;
