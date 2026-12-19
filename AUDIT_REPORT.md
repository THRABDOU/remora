# REMORA pre-release audit

**Candidate** `a02e62f` (local main, Windows, 2026-12-19). **Release hold.** The browser pipeline is functional, but two reproducible correctness defects affect the core diagnostic and evidence contracts. The M6 and M7 acceptance gates are also open. A private development-repository push is separate from release approval.

Reviewed AGENTS.md, START_PROMPT.md, README, PROGRESS and docs/01–06 against parser, analysis, worker, UI, tests and CI. Severity reflects the original release requirements. No application or production test code was changed.

## Verification

| Check | Observed result |
|---|---|
| Frozen offline install, lint, strict typecheck, production build | Pass. Initial JS 108.92 kB gzip. Vite emits Lucide client-directive warnings, build succeeds. |
| Integration/property tests | 33/33 pass |
| TShark 5.0.1 differential tests | 11/11 pass |
| Production Chromium tests | 12/12 pass, including cancellation, exports, sample privacy, malformed file recovery, keyboard and reduced motion |
| Additional audit fixtures | 11 targeted probes reproduced the stated behaviors (including one resource probe rerun with a 30 s timeout). Passing these probes means the behavior was reproduced. |
| Accessibility | Axe WCAG 2/2.1/2.2 A/AA tags: zero violations in checked desktop Overview, Flows, Packets, Topology, Findings, Terminal, Settings and Lab, and 390 px Arabic Lab. Existing tests also check landing, replay and mobile evidence. Actual screenshots reviewed. Manual keyboard focus defect below. |
| Security | Hostile HTTP header containing an HTML image and event handler appeared as text, with zero injected images, external requests or page errors in the tested path. Document CSP restricts connections. Terminal uses registered commands and exports escape XML. No known dependency advisories reported by pnpm audit. Limited tracked-file credential-pattern scan found no matches. Hosted Gitleaks/history scan unverified. |
| 50 MiB synthetic capture | 2,780 ms selection to index, zero observed page long tasks in that run. Page JS heap reported 10 MB, excludes worker. Hardware: i5-6300U, 8 GiB RAM. See P1 resource findings for different traffic shapes. |
| Browser portability | Firefox 162.0.1 downloaded into workspace. Both the normal headless launch and a dedicated workspace profile stalled before page load. The second timed out at 15 s. Browser compatibility remains unverified beyond Chromium. |
| GitHub Actions | Reviewed configuration. Hosted jobs unverified. No remote configured and GitHub authentication returned HTTP 401. An unauthenticated Git HTTPS lookup also failed with SEC_E_NO_CREDENTIALS. |

Historical audit screenshots and selected measurements are retained in ignored .local paths. The temporary expected-defect probes and generated captures were retired after adding corrected-behavior regressions in tests/integration/audit-regressions.test.ts and tests/visual/remediation.spec.ts. All probes used local synthetic traffic.

## Verified findings

### P0 — Release blockers

**P0-01 — Packet numbers diverge from the source capture.**

**Affected files** `packages/capture/index.ts:98,244`, worker detail/page lookup, analyzer display filters. The unsupported pcapng Packet Block (type 2) is skipped, then the next frame receives the next array index. To reproduce, create `pcapng(true, handshake())`, change the first EPB block type at byte 72 from 6 to 2 (interface ID 0 also encodes interface 0/drop count 0 in a Packet Block). TShark `-T fields -e frame.number -e tcp.flags` reports frames 1/SYN, 2/SYN-ACK, 3/ACK. REMORA displays 2 packets and #1/SYN-ACK despite correctly warning about a skipped block. Its advertised Wireshark filter for #1 would select SYN. **Fix.** retain original packet ordinals and an explicit ID lookup. Support or represent skipped packet-bearing blocks, or stop before them. **Verification.** differential count/ID/offset/filter checks for mixed EPB, SPB and Packet Block in both endiannesses.

**P0-02 — High-confidence TCP completion across a reset.**

**Affected files** `packages/analyzers/tcp.ts:159,195`, `packages/flows/index.ts`. To reproduce, use `pcap([handshake()[0], handshake()[1], tcpFrame(4,true,201), handshake()[2]])`. The actual replay shows #3 RST, then #4 “ACK completes the observed handshake”, “Handshake observed · high confidence”, with a completed-handshake summary and evidence omitting #3. The observation cannot establish an uninterrupted handshake because reset was observed before the ACK. **Fix.** terminate or invalidate the pending handshake at RST, account for ambiguity/sequence validity, and include contradictory evidence. **Verification.** ACK after reset, reset before SYN-ACK, fresh epoch, competing SYN and FIN/RST traces cannot assert unambiguous establishment from stale state.

**P0-03 — Full release acceptance is open.**

**Affected files** `docs/04-ROADMAP.md`, `docs/05-VERIFICATION.md`, `apps/web/index.html`, README, repository root. M7 requires offline PWA and tested native artifacts. Browser probe had zero service workers, no manifest and offline reload failed with `ERR_INTERNET_DISCONNECTED`. No desktop app, packaging/release workflow, confirmed LICENSE, SECURITY or CONTRIBUTING file, demo clip, external review or native test results exist. M6 learner and fluent-reader review is explicitly pending. **Fix.** complete these gates or obtain an explicit reduced preview scope from the owner. **Verification.** offline reload and sample/user-file smoke, Windows/macOS/Linux native and file-association tests, reviewed lessons/localizations, ten external testers target, license confirmation and release checklist. A development preview must be labeled with its actual scope.

### P1 — Major defects

**P1-01 — DNS/TCP/TLS association survives a dead TCP epoch.**

**Affected files** `packages/analyzers/protocols.ts:74–115,279–309`. To reproduce, start with the DNS lesson query/answer, change answer TTL at DNS offset 35 to 1 s. Append SYN, RST, then new SYN/SYN-ACK/ACK and ClientHello for example.com on the same tuple two seconds later. REMORA emits `dns-tcp-3` and `dns-tcp-tls-8`, linking #8 ClientHello to the expired DNS answer and old #3 SYN instead of new #5 SYN. The map is keyed by tuple and survives reset, new unmatched SYN and DNS expiration. **Fix.** scope associations to epochs, invalidate on reset/reuse/new SYN, expire candidate evidence and carry observed IP/port/flag ranges. **Verification.** stale, missing, duplicate and valid same-epoch associations with explicit names and timing.

**P1-02 — Malformed application bodies can be accepted as observations.**

**Affected files** `packages/protocols/application.ts:197,228–230`, `packages/protocols/index.ts:285–316`, `packages/analyzers/protocols.ts:220–233,265–273`. To reproduce, use TCP payload `16 03 03 00 04 01 00 00 00` (empty ClientHello). TShark with port 80 decoded as TLS marks malformed. REMORA warns about truncation yet publishes “Visible TLS handshake type 1”. ICMPv4 payload `03 01 00 00` (only four bytes) yields no decoder warning and a high-confidence error/control finding while TShark marks malformed. Changing Offer and ACK BOOTP op to 1 in the DHCP lesson still produces the four named DORA observations with no incomplete finding. **Fix.** commit application observations only after mandatory structure checks. Validate DHCP operation/direction and client/server/exchange semantics. Represent partial or malformed headers separately. **Verification.** malformed and valid messages against TShark, no completed exchange or confident semantic diagnosis from invalid bodies.

**P1-03 — Evidence does not fully prove several displayed claims.**

**Affected files** `packages/analyzers/tcp.ts` step evidence assembly, `packages/reassembly/index.ts`, `apps/web/src/BitInspector.tsx`. Add a three-byte TCP payload after handshake. “3 captured of 3 declared TCP payload bytes” links only Sequence, Acknowledgment, Flags and Window, omitting the IP length, TCP offset and captured-length/payload range needed to prove the count. Split a DNS-over-TCP response after five stream bytes (two-byte length prefix plus first three DNS bytes). Reassembled Response value is 1, but remapped evidence drops its one-bit range and UI highlights its full byte. **Fix.** attach claim-specific source ranges and packet metadata, preserve bit range when projecting reassembly ranges, identify derived fields. **Verification.** decode selected bytes/bits independently and reproduce each claim, including fragmented field ranges and DNS compression dependencies.

**P1-04 — Large stories stall the main thread; DNS expansion bypasses a useful memory bound.**

**Affected files** `apps/web/src/capture.worker.ts` story/complete response, `apps/web/src/export-story.ts:21`, `packages/protocols/application.ts:64–152`, `packages/analyzers/protocols.ts:149–197`. A 20,000-frame story (handshake plus 19,997 repeated one-byte TCP segments) opened in ~2 s with a 334 ms and 54 ms main-thread task. JSON export produced 72,092,808 bytes and a 1,041 ms task. Separately, 1,000 queries with distinct IDs, a 255-byte name and 255 questions using compression pointers to that name fit in 1,859,024 capture bytes. The DNS map retained 66,110,890 key characters (~35.6 characters/input byte. Independent of actual heap storage); Chromium took 8.8 s to index the fixture. A larger worst-case OOM is unverified. **Fix.** page story data/evidence and move export serialization out of render thread. Enforce aggregate per-file expansion/retention budgets, intern canonical question data, reject or mark capped analysis early, coalesce outstanding worker requests. **Verification.** many-small-frame, compressed DNS and 20k-step benchmarks with worker and page memory, cancellation latency, maximum main-thread task and visible partial coverage. Avoid deliberate process exhaustion.

**P1-05 — Required diagnostic and teaching functionality remains incomplete.**

**Affected files** `packages/analyzers/tcp.ts`, `packages/analyzers/protocols.ts`, `packages/reassembly/index.ts`, `apps/web/src/{App,StoryView,LabView}.tsx`. Source/UI inspection confirms replay only produces TCP stories, other protocols have flat observations, DNS→TCP→TLS association is limited, reassembly only decodes an initial contiguous prefix, no measured RTT-change rule, no actual RTT/window/throughput charts, incomplete flow duration/completeness display, glossary only lesson explanation, no complete FR/AR interface, lists paged instead of virtualized. These limits are partly recorded in PROGRESS. **Fix.** use original M2–M6 scope as backlog and label experimental coverage precisely. **Verification.** normal/failure/odd protocol-specific stories, diagnostic goldens, locale coverage and screen-reader review, bounded long lists. No hardcoded diagnostic result was found in the inspected pipeline. Bundled lessons are labeled synthetic.

**P1-06 — Test coverage cannot substantiate all supported protocols.**

**Affected files** `tests/differential/tshark.test.ts`, `tests/integration/capture.test.ts`, `tests/integration/application.test.ts`, `samples/normal/synthetic.ts`. All differential tests pass, but six compare variants of the same simple TCP handshake. Five only test TShark protocol recognition. Random bytes rarely reach valid deep protocol structures. Synthetic TCP reverse frames also reuse forward Ethernet source/destination bytes (verified first 12 bytes identical). The independent probes above are missing from the release suite. No authorized real-wire capture provenance or full normal/failure/odd golden matrix. **Fix.** correct fixture link-layer direction, add reproducible wire-capture provenance and structured mutation tests. Compare exact field values, offsets, frame count, time, directions, behavior and evidence against independent expectations. **Verification.** reproduce every P0/P1 defect as an expected-correctness regression and pass it with the full protocol matrix on CI.

### P2 — Quality issues

**P2-01 — Focus and view selection can be lost during navigation.**

File: `apps/web/src/App.tsx:134,194,770,1211`. At 390×844, open Workspace menu and press Enter on Packets. Active element becomes BODY when the nav hides. Select packet #2 and first open Replay. Replay returns to #1 with corresponding evidence. Native drawer Escape focus restoration itself passes. **Fix.** move focus to the new page heading or content after menu activation, preserve packet identity across first story opening when it belongs to that flow, and align terminal/table/story navigation. **Verification.** keyboard-only menu navigation, selection and back/forward tests, desktop and mobile, with screen reader.

**P2-02 — README and CI do not yet describe a reproducible release.**

**Affected files** `README.md`, `.github/workflows/ci.yml`, `PROGRESS.md`. Local install/build instructions work with pinned Node/pnpm and populated store. README still says all design/performance claims are targets, has a bootstrap “Start with Codex” section and only a proposed license. Stream-prefix reassembly makes the blanket single-packet application-decoding sentence inaccurate. CI has Windows/Linux core jobs, Linux Chromium, TShark and dependency/Gitleaks checks, but uses mutable action tags, distro-current TShark, shallow checkout + current-tree secret scan and no artifact deployment/native jobs. Hosted execution is unverified. **Fix.** update support matrix/limits and installation instructions, confirm licenses including redistributed font notices, pin action SHAs and oracle environment where feasible, scan full relevant history, add authorized release jobs. **Verification.** clean install and hosted matrix with archived reports, plus a first-time-user walkthrough.

### P3 — Optional improvement

**P3-01 — Automated visual baselines.**

**Affected files** `tests/visual/design.spec.ts`, `docs/screenshots/`. Browser screenshots, responsive assertions and Axe checks are useful. There are no automated screenshot comparisons. Add a small reduced-motion, fixed-viewport baseline with explicit update review if maintenance cost is acceptable.

## Suspected or unverified risk

- Full worker and peak process memory, extremely small-frame files near index limits, maximum pending analysis requests, compressed DNS exhaustion at the upper budget and aggregate application-field expansion need bounded stress measurements. Browser long tasks and retained key characters above are verified separately.
- Worker CSP is not supplied independently by the static preview response. The inspected worker performs local File reads and has no outbound request path. Verify deployed response headers and service-worker cache policy as part of M7. No exfiltration was observed.
- Real capture checksums/offload, IPv6 extension and VLAN combinations, unusual capture timestamp/interface options, sustained replay and export correctness across browser engines require wider oracle fixtures. Passing the current differential suite does not establish complete parser equivalence.
- Native platforms, offline install/reload, manual screen reader, Firefox/WebKit compatibility, fluent-reader review and hosted CI remain unverified or incomplete as noted above.

## Release recommendation

Fix P0-01 and P0-02 first, then P1 diagnostic/evidence/resource defects and their regression tests. Recheck the functional gates and complete M6/M7 before labeling a release compliant with the original specification. The fixes have identifiable code paths and verification criteria. Model escalation is not required at this audit stage.

## Remediation status — local candidate

| Finding | Status and evidence |
| --- | --- |
| P0-01 | Corrected. Legacy pcapng Packet Blocks are indexed with their 16-bit interface ID. Mixed legacy/enhanced fixtures pass in both endian modes, including TShark. |
| P0-02 | Corrected. Reset invalidates pending handshake inference, clears pending ACK intervals, and subsequent uncertain steps link the reset packet. Regression verifies medium confidence and incomplete handshake summary. |
| P0-03 | Open. Offline shell and reload work in local Chromium. Release docs and proposed license are prepared. Desktop/Tauri, native file association testing, external learner/fluent-reader review, manual screen reader and external tester gate remain pending. No Rust or MSVC toolchain or live capture driver is available locally. |
| P1-01 | Corrected. Clear DNS association on fresh SYN, FIN and RST, and enforce DNS expiry at SYN association. Positive full-handshake and reused-tuple regressions pass. |
| P1-02 | Corrected for reproduced cases. Mandatory TLS hello checks, ICMP minimum header, DHCP BOOTP/UDP direction and matching server/requested address. |
| P1-03 | Corrected for reproduced cases. TCP payload and length ranges, reassembly bit ranges and DNS compression target evidence. Broader oracle coverage remains pending. |
| P1-04 | Improved substantially. Full story evidence stays in worker, step evidence requested on demand, full JSON/text serialization in worker, superseded requests coalesced. Compressed DNS question cap and aggregate transaction-key budget mark partial coverage. 20k-step selection max page task 63 ms (was 334 ms); JSON export no observed page long task (was 1,041 ms). Full worker peak memory still unverified. |
| P1-05 | Partially remediated. Grouped protocol observation replay, ACK interval increase rule (same-direction comparison, >=4x and >=10 ms additive increase), raw window/payload rate charts, flow duration, additional French/Arabic UI text. Full multi-message application stream decoding, complete localization/glossary and associated external reviews remain open. Bounded pagination remains in place. |
| P1-06 | Improved. Reproduced audit defects are now expected-correctness regressions. Reverse Ethernet addresses fixed; TShark comparisons include mixed blocks and lesson evidence offsets/bytes. Controlled Linux loopback lab recipe and CI integration prepared, pending hosted execution. Full normal/failure/odd matrix and real-wire result remain open. |
| P2-01 | Corrected for reproduced cases. Mobile focus transfers to content and first TCP replay retains selected packet. Browser regression passes. |
| P2-02 | Improved. README, changelog, security/contributing docs, proposed Apache-2.0 text, bundled dependency notices, pinned Actions, full-history Gitleaks and expanded browser platform matrix. Owner confirmation and hosted verification of new configuration remain pending. |

Original audit artifacts are historical. The regression suite is now in tests/integration/audit-regressions.test.ts and tests/visual/remediation.spec.ts.

**Release decision remains hold.** Local browser-preview artifact can be used for review. Do not publish a release until the pending gates are satisfied.
