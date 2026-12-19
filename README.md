# REMORA
**Network Protocol Visualization Engine** · *Every packet tells a story.*

A local-first companion to Wireshark: open a capture, follow the conversation, understand the evidence. Students, teachers and technicians are the primary audience. The ocean is full of packets. Understand the current.

## M0 local checks
Use Node from `.node-version` and pnpm from `package.json` via Corepack. Run at the repository root.

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install --only-shell chromium
pnpm e2e
```

Open a local pcap or pcapng in the production app to inspect packet fields and captured bytes. Currently supported are Ethernet, bounded VLAN stacks, IPv4/IPv6 and TCP/UDP. Fragmented IP, unknown link types and other protocols are reported with limitations. The worker enforces a 100 MiB input cap and bounded indexes; partial captures show warnings. See [progress](PROGRESS.md).

## Start with Codex
Place this folder in a new REMORA repository. Provide Codex access to the NULLTRACE source (read-only). Paste START_PROMPT.md into Codex. Read AGENTS.md first; docs/01–05 define the product, engineering, visual system, roadmap and verification. references/ contains original static SVG design concepts. The original proposal is retained in docs/06-original-plan.md for context; newer specifications take precedence.

Proposed license Apache-2.0; confirm before publishing. Browser first, desktop later. No backend, account, analytics or upload. All design and performance claims are targets, not implemented features.
