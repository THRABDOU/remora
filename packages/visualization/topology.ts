import type { Frame } from "../capture";
import type { Decoded } from "../protocols";
export interface Edge {
	id: string;
	interfaceId: string;
	source: string;
	destination: string;
	protocol: string;
	count: number;
	firstPacket: number;
}
export class TopologyTracker {
	private edges = new Map<string, Edge>();
	limited = false;
	add(frame: Frame, d: Decoded) {
		if (!d.source || !d.destination) return;
		const id = JSON.stringify([
			frame.interfaceId,
			d.vlan,
			d.source,
			d.destination,
			d.protocol,
		]);
		const edge = this.edges.get(id);
		if (edge) {
			edge.count++;
			return;
		}
		if (this.edges.size >= 10000) {
			this.limited = true;
			return;
		}
		this.edges.set(id, {
			id,
			interfaceId: frame.interfaceId,
			source: d.source,
			destination: d.destination,
			protocol: d.protocol,
			count: 1,
			firstPacket: frame.id,
		});
	}
	list() {
		return Array.from(this.edges.values());
	}
}
