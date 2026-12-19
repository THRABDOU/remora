# Product specification
## Positioning
REMORA explains observable packet conversations; it is not a replacement for Wireshark or a live network scanner. NULLTRACE diagnoses infrastructure and VLAN links; REMORA interprets protocol behavior. Primary audience students, teachers, junior technicians; secondary audience engineers investigating captures.
## User journey
Open local .pcap/.pcapng or labeled bundled sample → parse with progress and cancel → overview → choose conversation → replay → inspect evidence → export findings. Unsupported or incomplete data must be clearly identified. No account required.
## Workspace
- Overview: actual packet counts, time range, interfaces, protocol distribution, warnings.
- Flows: sortable/filterable conversations, endpoints, duration, packet counts, observed completeness.
- Replay: sequence lanes, directional arrows, play/pause, step both ways, speed, scrub, loop, next finding; actual capture time and optional compressed idle gaps.
- Packets: virtualized table, protocol tree, bit-field diagram, hex/ASCII view; bidirectional field-to-byte selection.
- Topology: observed endpoints and communication edges only; never imply physical links or unseen routers.
- Findings: severity, confidence, explanation, alternatives, packet evidence, limitations and copyable Wireshark filter when supported.
- Lab: real generated samples, guided lessons, predict-next-packet quizzes, glossary, teacher links to bundled samples, printable explanations.
- Terminal: registered commands only, no arbitrary shell; open invokes picker; help, capture info, flows list, flow inspect, replay start/pause, packet inspect, filter, findings list, story export, theme ascii, clear.
- Settings: theme, reduced motion, fish toggle, language, resource limits, clear local data.
Selection is synchronized across all views by stable packet/flow IDs. Back/forward navigation retains workspace state. Empty, loading, partial, canceled, error and unsupported states are first-class.
## Protocols
Ethernet/VLAN, IPv4/IPv6, TCP/UDP, ARP, DNS, DHCP, ICMP/ICMPv6, TLS observable metadata, HTTP/1.1 cleartext. QUIC header-level later. TCP first. TLS encrypted messages and ECH-hidden names remain unknown; never promise decryption. Correlate DNS→TCP→TLS only with sufficient evidence; ARP may be absent, cached DNS and QUIC change sequences.
## Findings
TCP retransmission candidates, duplicate ACKs, out-of-order candidates, zero window, RST, incomplete handshake, measured RTT changes; DNS errors/unanswered queries; DHCP incomplete exchanges; ARP conflicts; ICMP errors; visible TLS alerts. Absence of evidence is not evidence of failure. Distinguish observation, inference and uncertainty. Severity separate from confidence. No AI dependency.
## Exports
JSON evidence/story schema with version, text transcript, SVG/PNG diagrams, printable lesson; GIF/video later. Warn that exports may contain sensitive addresses or payloads; no automatic sharing. Teacher links never contain user capture bytes.
