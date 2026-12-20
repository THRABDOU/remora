# REMORA desktop preview

The Tauri app embeds a separate build of the React interface. The file picker, drag and drop, packet worker and synthetic lessons use the same code as the browser version. The desktop build does not register a service worker. Its only extra connection destinations are Tauri IPC endpoints.

## Build from the repository root

Use Node and pnpm as pinned in the root project. Install [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for the target OS. The desktop workflow uses Rust 1.100.1. On Windows use the MSVC toolchain and WebView2 for installer builds.

```sh
pnpm install --frozen-lockfile
pnpm desktop:assets
pnpm desktop:test
pnpm exec playwright install --only-shell chromium
pnpm desktop:e2e
pnpm desktop:build --no-bundle -- --locked
```

The executable is under `apps/desktop/src-tauri/target/release/`. Launch it with no arguments for the picker or supply one absolute local path to a regular .pcap or .pcapng file. On macOS, use Finder’s Open With action or `open -a REMORA /absolute/path/example.pcap` after installation.

For a platform-specific installer, replace the last command with `pnpm desktop:build --bundles nsis --ci -- --locked` on Windows. Use `deb` on Linux or `dmg` on macOS. Installer output goes to `target/release/bundle` under the Rust project. The manually triggered Desktop previews workflow retains private build artifacts for seven days. It has no signing, publication or deployment step.

## File handling

Windows and Linux supply a launch argument. On macOS the app also handles file-open events while running. Only the first file in an open request is used. The app rejects a final symlink, an empty file, a non-capture extension and inputs larger than 100 MiB. Launching a new capture replaces the current in-memory session.

The native side exposes three commands scoped to the main window. It accepts no path from JavaScript. It supplies a basename and size, then returns at most 1 MiB per read. A transfer ID prevents late reads or closes from affecting a newer transfer. The frontend collects the chunks into a File before worker indexing, so memory use includes that transfer. No shell, general filesystem plugin or capture upload is needed.

## Verification before distribution

- Run Rust tests for file handling and the desktop Playwright tests for the embedded frontend with simulated IPC.
- Install each bundle on its target OS and verify both file associations, including uppercase extensions, a path with spaces and a non-ASCII filename. Check the chosen handler with Open With before changing any defaults.
- Try the picker and offline lessons without a network connection. Inspect packet bytes and verify an exported story. Confirm that cancel, clear, malformed file recovery and reopening work.
- Confirm there is no stale evidence after a second open. Check that a second macOS open reaches the running window.
- Record OS, architecture, runtime, package hash and results in PROGRESS.md. Signing, native installer verification and third-party notice review remain release gates.
