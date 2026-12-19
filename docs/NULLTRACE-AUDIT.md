# NULLTRACE interface audit

Inspected `E:\etc\nulltrace\web` read-only on 2026-12-19. Local main had no commit to cite. Ran the existing dist build (`index-_s4Esu57.js`, `index-BHs3_RLi.css`) in Chromium with reduced motion. Playwright served only local built assets at `/?demo=1`. No API or live infrastructure was used.

## What carries over

- **Hierarchy.** In `src/main.tsx`, App owns context and tab selection. Workspace composes the selected view and actions. A 70px bar puts the brand left, six icon-and-text tabs in the center and mode plus connection control right. The next row pairs site selection with export. Keep this context/action alignment for capture identity and actions. Use 03's nine-item rail, moving the active tab's 2px underline to the leading edge and retaining `aria-current`.
- **Density.** `src/style.module.css` centers a 93% shell capped at 1320px, with 22px top padding and 16px row gaps. The desktop overview pairs a wide topology panel with a narrower findings list (1.28fr/1fr). Thin rules, 3px corners, 10×15px control padding and 18px Lucide icons organize dense information. Retain aligned panel headers, fine separators and readable rows. Give replay lanes the remaining width beside the inspector.
- **Type.** Space Grotesk uses 16px body, 14px controls, 25px bold brand and 28–39px titles. IBM Plex Mono sets captions and evidence. Oxanium uses tabular digits for counters. Keep the hierarchy and stable digit widths with 03's Space Grotesk, Inter, JetBrains Mono and Arabic stack.
- **Evidence.** `src/Evidence.tsx` separates findings, diagnosis and sources. Rows pair a named status and icon with terse technical context and a detail affordance. Keep this path from story to packet to byte range. Use an inline desktop inspector and a native modal drawer on narrow screens. Retain visible focus and explicitly restore focus to the invoking row on close.
- **Identity and motion.** `src/Scene.tsx` combines an SVG dial and ASCII canvas with pause, visibility and motion preferences. Keep these controls and restrained grid detail. Replace the cyan gyroscope with RMR-01's lamellae and tapered silhouette. Reserve neon orange for selection and current motion, keeping the organism clear of evidence.

## Runtime checks

At 1440×900, 1280×720 and 390×844 the overview measured 1320, 1190 and 363px wide respectively, without page-level horizontal overflow. At 390px the tabs wrapped into two rows of three, metrics became two columns and panel headings dropped from 20 to 18px. REMORA collapses the rail instead. Enter activated Findings. Opening the synthetic VLAN mismatch showed a comparison and source jump. Escape dismissed the dialog, with focus observed on the document body. Test focus return separately in REMORA.
