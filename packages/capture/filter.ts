export function parseFilter(
	input: string,
): (packetId: number, layers: string[]) => boolean {
	const query = input.trim().toLowerCase();
	if (!query || query === "all") return () => true;
	const id = /^frame\.number\s*==\s*([1-9]\d*)$/.exec(query);
	if (id) {
		const n = Number(id[1]);
		if (!Number.isSafeInteger(n)) throw Error("Invalid packet number");
		return (packet) => packet === n;
	}
	const protocols: Record<string, string> = {
		eth: "Ethernet",
		vlan: "VLAN",
		ip: "IPv4",
		ipv6: "IPv6",
		tcp: "TCP",
		udp: "UDP",
		arp: "ARP",
		dns: "DNS",
		dhcp: "DHCP",
		icmp: "ICMP",
		icmpv6: "ICMPv6",
		tls: "TLS",
		http: "HTTP/1.1",
	};
	const protocol = protocols[query];
	if (typeof protocol !== "string")
		throw Error(
			"Use all, a supported protocol (e.g. tcp), or frame.number == N",
		);
	return (_, layers) => layers.includes(protocol);
}
