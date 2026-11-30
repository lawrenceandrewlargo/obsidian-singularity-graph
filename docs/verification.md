# Verification report — 1.0.0

## Final local evidence

- **12/12 Node automated tests passed.** Graph projection, adapter, restricted API heuristic, deterministic bundle, dependency count, Graphify validation, settings, filtering and all six layouts.
- **18/18 synthetic Chromium checks passed.** Bundled view, WebGL shader, search, mock note navigation, sidebar tabs, camera focus, six modes, Canvas fallback, Graphify import, literal labels, event refresh, settings, large-graph caps and close/reopen cleanup.
- Browser stress input: 2,500 synthetic nodes and 10,000 links. The Ultra preset correctly capped the scene at 2,200 nodes and at most 7,000 links; the import/render verification completed in 429 ms including an intentional 300 ms wait. This is not a measured FPS benchmark.
- **9/9 native Obsidian functional checks passed** on the final 1.0.0 artifact, using a fresh temporary desktop profile and a copy of the disposable demo vault. The exact temporary vault path was verified before interaction. The native trust dialog was accepted only in that test profile. The final run rendered WebGL, resolved 96 notes and 288 links, opened a real synthetic note, switched modes, persisted allowlisted preferences, detected creation/deletion of a temporary note, and closed/reopened the graph.
- All 96 original synthetic Markdown SHA-256 hashes remained unchanged.
- Zero page HTTP(S) request attempts and zero uncaught runtime exceptions were recorded during the final browser and native monitored test windows. This is not a system-wide network capture.
- Zero third-party npm dependencies. No real personal vault, real vault registry or existing Obsidian profile was accessed or modified.

Earlier test attempts exposed a Windows browser-port file lock race, a test-harness regex typo, and a native startup trust-dialog timing race; these were corrected and the tests rerun. Two prior native functional runs recorded an exception in Obsidian's own app.js status updater (webContents.getZoomFactor was not a function); it was not observed in the final native run.

## Reproduce

Run npm run verify, npm run test:browser, npm run package:windows and npm run test:obsidian. Set OSG_OBSIDIAN to the desktop executable if it is not in a standard install directory. The native test opens a temporary window and never attaches to an existing vault. Reports and screenshots are generated under ignored dist/; never commit real-vault artifacts.

## Remaining assurance

This is a tested first personal-use build, not a security certification. No independent external security audit has been performed. FPS values are target settings, not guaranteed measurements. Mobile, very large real vaults, extended hardware profiling, future Obsidian versions and Graphify schema variants have not been certified. Personal vault installation is deliberately left to the owner's chosen vault after backup and trust review.

The official custom-view lifecycle is documented at https://docs.obsidian.md/plugins/guides/lifecycle-management. Graphify's node-link exports use graphify-out/graph.json and links; see https://github.com/Graphify-Labs/graphify/blob/v8/graphify/export.py.

## 1.1.0 interaction update

13/13 unit tests, 21/21 browser checks and 9/9 isolated native Obsidian checks passed. Browser checks use actual mouse drag and empty-space clicks, inspect WebGL orientation uniforms and Canvas rotation, and verify selected-only connections, Escape deselection and opt-in all connections. The final browser and native checks observed zero page HTTP(S) requests or uncaught runtime exceptions; all 96 original synthetic note hashes remained unchanged. No existing personal vault was modified.
## 1.2.0 cinematic orbital disk update

14/14 unit tests and the Chromium smoke suite passed, including shared disk/orbit inclination, WebGL rendering, Canvas fallback, selection clearing, and the capped 2,500-node synthetic graph. All nine isolated native Obsidian checks passed; all 96 original synthetic Markdown hashes remained unchanged and zero HTTP(S) requests were observed. One native runtime exception originated in Obsidian's own status updater (`t.webContents.getZoomFactor is not a function`); the plugin continued functioning. No existing vault was modified. The procedural lensing is an artistic approximation, not a physical simulation. Package: `dist/obsidian-singularity-graph-1.2.0.zip`.
## 1.3.0 volumetric renderer

15 unit tests and 22 browser checks passed, including Cinematic rendering and the existing interaction and stress checks. The native smoke test initially timed out waiting for resolved graph metadata; a retry passed all nine checks with the same bundle. The native host reported one exception in Obsidian app.js (webContents.getZoomFactor), not the plugin. All 96 synthetic note hashes were unchanged. Zero observed page HTTP(S) requests. The effect is a procedural artistic approximation with finite-thickness emission sampling and approximate lensing, not a general-relativity ray tracer. Actual GPU frame rates have not been benchmarked.