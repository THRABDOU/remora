# Roadmap and acceptance gates
Estimates are rough, ~24+ weeks at part-time solo pace; correctness gates override dates. Commit small coherent changes. Maintain PROGRESS.md with status, test commands/results, known gaps and next task.
- M0 (week 1): inspect NULLTRACE, record design audit, initialize workspace, lockfile, CI, tokens and architecture. Gate: clean install/build/test; no changes to NULLTRACE; design audit or explicit blocker.
- M1 (weeks 2–4, v0.1): pcap/pcapng, Ethernet/IP/TCP/UDP, worker, packet table and inspector. Gate: compare supported fields with TShark; malformed fixtures safe; 50 MB benchmark recorded; cancel works. First vertical slice can use a small real TCP sample.
- M2 (weeks 5–8): flow tracking, TCP sequence/reassembly/state inference and findings. Gate: normal, reset, retransmit, zero-window, midstream, truncated and reordered fixtures; evidence links and uncertainty correct.
- M3 (weeks 9–11, v0.2): deterministic replay, synchronized selection, bit inspector, orange shell and organism. Gate: seek/back consistent; keyboard and reduced motion; visual checks; real sample works end-to-end.
- M4 (weeks 12–16, v0.3–0.4): ARP/DNS/DHCP/ICMP/TLS/HTTP and IPv6 neighbor discovery; cross-protocol correlation. Gate: normal/failure/odd fixture per supported protocol; no invented correlations; partial streams safe.
- M5 (weeks 17–19): findings, topology, terminal, export, performance. Gate: filters and evidence correct, exports local, large lists virtualized, terminal allowlist.
- M6 (weeks 20–22, v0.5): lessons, quizzes, teacher links, glossary, EN/FR/AR. Gate: five lessons reviewed by learners, translations reviewed by fluent readers, RTL and accessibility checked.
- M7 (weeks 23–24+, v0.9 then v1.0): PWA offline, Tauri desktop, release artifacts, security review, docs, demo, external testers. Gate: offline smoke tests; native builds tested on target OS before claiming support; ten outside testers target; no unresolved critical issues.
Future: native live capture, capture comparison, incident replay, CLI, plugin SDK, QUIC metadata. Not MVP.

## First slice across gates
Use one authorized, labeled Ethernet/IPv4 TCP lab capture throughout. M1 indexes it in the worker and links a selected SYN-ACK to the exact flags bytes. Check packet ordinals, timestamps, endpoints, sequence, acknowledgment and flags against recorded TShark output. Repeat with a truncated copy and cancel during a batch, then open another file and reject stale results.

M2 uses the same packet IDs to verify direction and sequence acknowledgments before describing the handshake. Golden steps must resolve to those byte ranges. Remove the opening SYN and require explicit uncertainty. M3 replays the same story and checks that seeking back restores selection and evidence. This path supplements each full gate above. The older schedule and sample types in 06 are historical.
