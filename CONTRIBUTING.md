# Contributing

Read AGENTS.md and docs/01–05. Follow the existing TypeScript package and worker boundaries. Use synthetic or authorized lab captures containing no private traffic. Include fixture provenance, expected observations and limitations. Capture bytes remain local.

Run the checks in README.md before submitting changes. Add a regression test for parser or analyzer changes, including exact packet and evidence ranges. Differential tests use TShark when installed. Keep generated captures, credentials, caches and release builds out of Git.

Document coverage and known gaps in PROGRESS.md. The project license is proposed Apache-2.0, pending owner confirmation before release.
