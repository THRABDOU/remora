# REMORA

**Network Protocol Visualization Engine** · *Every packet tells a story.*

Local-first packet capture explorer and teaching tool for network technicians, students and engineers. Follow observed exchanges, inspect the bytes behind diagnostic findings and export the evidence.

![REMORA landing and capture picker](docs/screenshots/landing.png)

[ASCII](docs/screenshots/ascii.png) · [TCP replay](docs/screenshots/replay.png) · [Laptop](docs/screenshots/replay-laptop.png) · [Mobile](docs/screenshots/replay-mobile.png)

## Run locally

Use Node 24.12.0 and pnpm 10.34.10, as pinned in `.node-version` and `package.json`. From the repository root:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm build
corepack pnpm --filter @remora/web preview
```

Open the loopback URL printed by Vite. Choose a local `.pcap` or `.pcapng` file, or try the labeled synthetic TCP sample. Once the browser has cached the application shell, supported browsers can reload it offline. File data stays in memory and capture contents are never added to the service worker cache.

## Support and limits

| Area | Current behavior |
|---|---|
| Capture | Classic pcap, pcapng EPB, SPB, legacy Packet Block and mixed-endian sections. Ethernet and bounded VLAN stacks. |
| Decode | IPv4/IPv6, TCP/UDP, ARP, DNS, DHCP, ICMP/ICMPv6 neighbor discovery, visible TLS metadata, complete cleartext HTTP/1.1 headers. Unsupported link types and IP fragments produce warnings. |
| TCP | Inferred epochs, handshake/closure/reset, ACK interval changes, candidate retransmission/reordering/duplicate ACK and zero window. Selected-flow reassembly links original bytes for up to 64 HTTP/1.1 messages, DNS messages or TLS records per direction in the first 128 KiB of SYN-aligned contiguous data. HTTP skips fixed-length and chunked bodies. Gaps, conflicting bytes, uncertain framing and evidence limits stop decoding. TLS handshake fragments across records are unsupported. |
| Replay | Directional TCP lanes, capture-order timeline, scoped protocol observation replay, byte/bit evidence, local JSON/TXT/SVG/PNG exports. |
| Limits | 100 MiB input, 500,000 frame index, bounded observations/reassembly/expansion. Analysis limits are reported. Advanced multi-message stream analysis and full localization remain incomplete. |
| Platforms | Windows Chromium and offline browser workflow locally tested. Revision a1798cd passed Windows, Linux and macOS hosted checks. An unsigned [Tauri desktop preview](apps/desktop/README.md) is under test. Native platform compatibility and file associations remain unverified. |

Findings describe observations and qualified inferences. Captures may omit traffic. TLS encrypted content remains opaque. Link-layer topology displays observed communication only. Local exports may contain sensitive addresses and payload evidence.

The Lab includes five synthetic captures and quizzes. Teacher links preserve the language and reopen the bundled answer packet. Select a glossary term to see the corresponding bytes, or select a field in the inspector for its definition. English, French and Arabic are available for all five lessons, printable explanations and 88 field definitions. Protocol identifiers, command syntax, raw packet data and machine-readable exports preserve their original form. See the [M6 review guide](docs/M6-REVIEW.md) for learner, language and accessibility checks.

## Verify

```sh
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
corepack pnpm exec playwright install --only-shell chromium
corepack pnpm e2e
# With TShark on PATH
corepack pnpm exec vitest run --dir tests/differential
```

On Linux, an authorized controlled loopback fixture can be generated with `bash scripts/lab-capture.sh /tmp/remora-lab.pcap` (requires tcpdump, TShark, curl and Python). Set `REMORA_LAB_CAPTURE` to that file before differential tests. The script generates its own traffic, with a narrow loopback capture filter.

See [PROGRESS.md](PROGRESS.md), [AUDIT_REPORT.md](AUDIT_REPORT.md) and [release verification](docs/05-VERIFICATION.md) for measured coverage and outstanding release gates. **Development preview.** Production release remains on hold.

## Licensing

The original specification proposes Apache-2.0. The license text is prepared locally for owner confirmation before publication. Distributed dependencies retain their respective MIT, ISC and SIL OFL terms. [Third-party notices](THIRD_PARTY_NOTICES.md). [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md).
