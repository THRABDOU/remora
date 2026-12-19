# Remora — Build Plan

Lanpus · December 18, 2026

## The product in one sentence

Drop in a packet capture and watch the conversation play out as an animated, step-by-step story that explains **what each packet is doing and why**.

Wireshark shows packets. Remora shows **meaning**: “The client says hello (SYN). The server agrees (SYN-ACK). The connection is open.” It is a learning tool first, and a very good debugging companion second.

## Who it is for

- **Students** learning TCP, DNS, DHCP, ARP and TLS who need to *see* it.
- **Teachers** who want to show a handshake without fighting Wireshark’s interface.
- **Junior technicians** who understand a capture better when it reads like a story.
- **Anyone** with a capture and a question: “why was this connection slow?”

## The stack decision: not the same stack

Short answer: **no, use TypeScript this time**. A tool is only worth using if it is easy to reach, and the visualizer is mostly animation and interaction, which is the browser’s home turf.

| Question | Go (flight recorder) | TypeScript in the browser (this project) |
| --- | --- | --- |
| Users need to install something | Yes | **No, open a link** |
| Capture files leave the user’s machine | Only if you build a server | **Never, parsing is local** |
| Animation and interaction | Needs a web UI anyway | **Native** |
| Parsing speed on big files | Excellent | Good enough in a Web Worker |
| You already know the tools | Learning curve | React and Vite are familiar |
| Works offline | Yes | Yes, as a PWA |

Why not Go compiled to WebAssembly? The output files are large, `gopacket` was not designed for that target, and a pcap parser in TypeScript is small and simple. Keep Go for the recorder.

The two tools can still meet later: if the recorder exports `.pcapng` files, this tool can open them as incident replays.

| Need | Choice |
| --- | --- |
| Language | TypeScript, strict mode |
| UI | React and Vite |
| Parsing | Own pcap and pcapng parser, run in a Web Worker |
| Animation | A small custom timeline engine, rendered as SVG (Canvas for huge views) |
| State | A small store such as Zustand |
| Styling | CSS variables, plain CSS modules or Tailwind |
| Tests | Vitest, Playwright, fast-check for fuzzing |
| Hosting | Static hosting such as GitHub Pages or Cloudflare Pages |
| Languages | English, French and Arabic (right-to-left) from day one |

Check library versions and licenses when you install them, and prefer writing the parsers yourself: they are the core of what you learn.

## Core idea: the Story model

The big design decision is that **analyzers produce a story and the UI only draws it**. That keeps protocol logic testable without any screen.

```ts
type Packet = {
  id: number;
  time: number;          // seconds since capture start
  bytes: Uint8Array;     // original, never modified
  layers: Layer[];       // decoded headers with byte offsets
};

type Step = {
  id: string;
  packets: number[];     // packet ids behind this step
  from: string;          // lane: "client", "router", "server"
  to: string;
  title: string;         // "Client asks to connect"
  explain: string;       // i18n key, with parameters
  state?: string;        // e.g. TCP state after this step
  flags?: Annotation[];  // retransmission, reset, slow reply...
};

type Story = {
  kind: "tcp" | "dns" | "dhcp" | "arp" | "tls" | "http" | "icmp";
  actors: Actor[];
  steps: Step[];
  summary: string;
};
```

Pipeline:

```
 file -> Worker: parse -> Packet list -> Flow builder -> Analyzers -> Stories
                                                                  |
                              Timeline engine <- Story <----------+
                                      |
                  Sequence diagram, topology view, inspector, explain panel
```

Rules that keep it correct:

- Original bytes are never altered. Every explanation points to the packets and byte ranges behind it.
- An analyzer that is unsure says so. It never invents a story.
- The same capture always yields the same story, so snapshot tests are possible.

## What it will do

**Views**

1. **Sequence diagram:** lanes for each host, arrows for packets, time down the page.
2. **Topology animation:** packets travelling between devices, in a tiny map.
3. **Explain panel:** plain-language text for the current step, with RFC references.
4. **Packet inspector:** headers drawn as bit boxes, each field linked to its bytes.
5. **Charts:** RTT, throughput, TCP window, retransmissions.

**Controls:** play, pause, step forward and back, speed, scrub, jump to the next problem.

**Protocols**

| Protocol | What the story shows |
| --- | --- |
| ARP | Who-has and is-at, duplicate or conflicting replies |
| DHCP | Discover, Offer, Request, Acknowledge, and what each field gave the client |
| DNS | Query, answer, caching, NXDOMAIN, timeouts, retries |
| TCP | Handshake, data, state machine, relative sequence and ack numbers, window, close or reset |
| TLS | Handshake messages, version, server name, no decryption |
| HTTP/1.1 | Request and response (clear text only) |
| ICMP | Ping and traceroute, hop by hop |
| IPv6 | Neighbor discovery and basic ICMPv6 |

**Automatic annotations:** retransmission, duplicate ack, out-of-order packet, zero window, reset, slow server response, large RTT jump, unanswered DNS query.

## Quality bar

- **Correct before pretty.** A wrong explanation teaches the wrong thing and kills trust.
- **Private by design.** No upload, no analytics, and a banner saying so.
- **Handles real files.** Streaming parse, a virtualized packet list, and a clear message instead of a crash when a file is too large.
- **Accessible.** Keyboard control, respects reduced-motion settings, color-blind-safe palette, and a text transcript of every story for screen readers.
- **Honest about limits.** Encrypted payloads stay encrypted, and the tool says so.

Performance goals to measure, not assume: first load under about 200 KB of compressed JavaScript, a 50 MB capture parsed in seconds without freezing the page, and 60 fps animation.

## Repository layout

```
src/parse/        pcap, pcapng, link types
src/decode/       Ethernet, ARP, IP, ICMP, UDP, TCP, DNS...
src/flows/        conversation tracking, reassembly
src/analyze/      one analyzer per protocol -> Story
src/timeline/     playback engine
src/views/        sequence, topology, inspector, charts
src/explain/      text templates, i18n (en, fr, ar)
src/lessons/      guided lessons and quizzes
samples/          captures you generated yourself
tests/            golden snapshots, fuzz, visual tests
```

## Milestone 1 — Parse and understand packets (about 3 weeks)

**Goal:** a capture file goes in, a clean list of decoded packets comes out.

**Build**

- pcap and pcapng readers, both endiannesses, timestamp resolutions, and the common link types (Ethernet first).
- Decoders for Ethernet, VLAN, ARP, IPv4, IPv6, ICMP, UDP and TCP, each with byte offsets for every field.
- Flow builder that groups packets into conversations (addresses, ports, protocol).
- Web Worker pipeline with progress reporting.
- A basic packet table and a basic sequence diagram, with no animation yet.
- Test setup: golden files, fuzz tests, CI.
- A script that generates your own sample captures (a lab with `tcpdump`, `curl`, `dig`, `ping`).

**Done when**

- Your own captures decode identically to Wireshark’s output on a comparison table you check by hand.
- Fuzzed and truncated files never crash the parser.
- A 50 MB file loads without freezing the page.

## Milestone 2 — The playback engine and the TCP story (about 4 weeks)

**Goal:** one protocol told perfectly, with animation that feels good.

**Build**

- Timeline engine driven by one clock, so play, pause, scrub, step back and speed all work the same way.
- Sequence diagram with animated arrows and a highlighted current step.
- Explain panel with the first set of templates.
- Packet inspector with bit-level header diagrams, hover linked to raw bytes.
- TCP analyzer: handshake, data transfer, close, reset, TCP state machine shown live, relative sequence and ack numbers.
- TCP annotations: retransmission, duplicate ack, out-of-order, zero window.
- Charts for RTT and window.
- Design system: colors per layer, typography, dark mode, and touch-friendly controls that work from phone to desktop.

**Done when**

- A classmate watches a TCP handshake and close and can explain them afterwards without help.
- Every step opens the exact packets and bytes behind it.
- Scrubbing forward and backward always lands on a consistent state.

## Milestone 3 — Protocol depth (about 4 weeks)

**Goal:** the protocols students meet every day.

**Build**

- ARP, DHCP (the four-step exchange and the options in each message), and DNS (queries, answers, record types, failures).
- TLS handshake metadata: versions, server name, protocol negotiation, certificate sizes. No decryption.
- HTTP/1.1 in clear text, ICMP echo and traceroute, basic IPv6 neighbor discovery.
- Conversation picker: pick a flow and get its story.
- Automatic “things worth looking at” list across the whole file.
- Topology animation, built from observed addresses and MAC addresses.
- Stretch: UDP-based QUIC shown at header level only.

**Done when**

- Each protocol has at least three sample captures (normal, failure, odd case) with a snapshot test.
- The “worth looking at” list finds the planted fault in each lab capture.
- No analyzer crashes on malformed or partial conversations.

## Milestone 4 — The teaching layer (about 3 weeks)

**Goal:** from a viewer to something a course can be built on.

**Build**

- Guided lessons: short interactive tours such as “What happens when you open a website?”, built on your sample captures.
- Predict-the-next-packet quizzes, with hints.
- Glossary and a “why does this field exist?” popover on every header field.
- Full French and Arabic translations with right-to-left layout.
- Teacher mode: a shareable link that opens a bundled sample at a chosen step, with no capture file inside the link.
- Printable one-page “cheat sheets” generated from a story.

**Done when**

- Five lessons are complete and tested by people who have not seen the tool.
- A teacher can set up a class activity in under five minutes.
- A French-speaking and an Arabic-speaking reader both find the text natural, not machine-translated.

## Milestone 5 — Polish, platforms and launch (about 4 weeks)

**Goal:** make it feel finished and trustworthy.

**Build**

- Performance pass: virtualized lists, Canvas fallback for very large diagrams, memory limits, helpful errors.
- Accessibility audit with a screen reader and keyboard only.
- Installable offline PWA with the samples included, plus a Tauri desktop app for Windows, macOS and Linux with file association and native open dialogs.
- Export: SVG and PNG of the diagram, animated GIF or short video of a story, and an embed mode for blogs and slides.
- Visual regression tests, a security review (hostile input, no remote code, strict content security policy), and documentation.
- Launch kit: a 30-second demo clip, a short write-up on how the parsers work, a contributing guide, an open license.

**Done when**

- A first-time visitor understands a conversation within a minute.
- Ten outside testers have used it and their confusing moments are fixed.
- The core flows work offline, and the desktop app opens a .pcap by double-click on Windows, macOS and Linux.

## Roadmap summary

| Milestone | Weeks | Result |
| --- | --- | --- |
| 1 Parse and understand | 1–3 | Decoded packets and flows |
| 2 Playback and TCP | 4–7 | A beautiful, correct TCP story |
| 3 Protocol depth | 8–11 | ARP, DHCP, DNS, TLS, HTTP, ICMP |
| 4 Teaching layer | 12–14 | Lessons, quizzes, French and Arabic |
| 5 Polish, platforms and launch | 15–18 | Fast, accessible, installable everywhere |

These are rough numbers for about 10 hours a week of solo work. Move them as you learn.

## Risks

| Risk | Answer |
| --- | --- |
| Wrong or oversimplified explanations | Link every claim to packets and RFCs, review with a teacher |
| Animation that hides the data | Always allow a plain table view beside the animation |
| Huge captures | Streaming parse, summaries first, hard limits with clear messages |
| Encrypted traffic gives little to show | Teach what metadata reveals, and say what it cannot |
| Sample captures with private or licensed data | Generate all samples yourself in a lab |
| Scope creep | Finish TCP before any other protocol |

## Start this week

1. Create the repository, Vite, TypeScript and CI.
2. Write the pcap reader and print the packet count of one small file.
3. Decode Ethernet, IPv4 and TCP, and compare three packets with Wireshark by hand.
4. Capture your own `curl` request as the first sample.
