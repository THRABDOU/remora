# Security

REMORA is a local-first development preview. Capture files are untrusted input. Parsing and analysis run in a Web Worker and are bounded by file, frame, flow, record and expansion limits. Capture data is transient. The offline service worker caches only the application shell and bundled assets.

Use local, authorized captures. Exports may contain sensitive data. Avoid attaching private capture files or secrets to public issues. Use a private channel to the repository owner or GitHub private vulnerability reporting if available. Include the revision, reproduction instructions, a minimal synthetic fixture and observed impact.

Report parser errors, resource exhaustion, incorrect evidence and privacy failures. The release audit and verification checklist record known limitations. No native security or compatibility claims are made before platform verification.
