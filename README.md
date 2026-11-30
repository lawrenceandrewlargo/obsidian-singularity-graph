# Singularity Graph for Obsidian

A local-first, interactive knowledge atlas for desktop Obsidian, with an animated procedural black hole and six visualization modes.

**Version 1.2.0 — aligned orbits and cinematic black hole.** The browser preview, automated checks and isolated native Obsidian functional tests pass. Review the verification report before enabling the plugin in any real vault.

## Features

- Singularity (WebGL black-hole shader), Galaxy, Solar System, Constellation, Neural Network and Cyberspace.
- Coplanar notes, perspective orbital guides and a detailed procedural accretion disk with lensed plasma arcs; click empty space or press Escape to clear selected connections. All connections are optional in Appearance.
- 3D coordinate layouts projected with an interactive perspective camera, rotating orbits, drag/pan/zoom, camera focus, keyboard navigation, and note selection.
- Read-only live vault metadata, note search, folder filters, linked-neighbor details and click-to-open existing notes.
- Offline import of a user-selected Graphify node-link JSON export. Imported nodes never open files.
- Three capped graphics quality presets, animation/speed, glow/labels/connections, reduced-motion default, and local visual preferences.
- No third-party npm dependencies, remote textures, telemetry, automatic updater, or runtime network APIs.

## Quick preview (no Obsidian plugin required)

Open `dist/preview/index.html` after building. This uses 96 fictional notes and 288 directed links; no real vault is read.

## Build

Node.js 24 (development baseline).

    npm run verify
    npm run test:browser

The first command runs unit tests and builds the plugin. The browser smoke test uses a locally installed Chromium browser and an isolated temporary browser profile. Set OSG_CHROME if needed.

On Windows, `npm run package:windows` builds a three-file install ZIP, generates a disposable demo vault and writes SHA-256 checksums.

See [installation](docs/installation.md), [security](SECURITY.md), [architecture](docs/architecture.md), and [verification](docs/verification.md).

## Limits

Desktop only. Procedural visual effects are artistic approximations, not general-relativity simulations. Graph nodes are projected to a 2D overlay rather than rendered as physical 3D meshes. The quality settings limit rendered nodes/edges; all source counts remain visible. Graphify import supports common node-link JSON (nodes and links/edges), not live Graphify execution, hyperedge visualization, or automatic cross-vault discovery. No mobile build, cloud services or audio.

No public Marketplace release or license has been granted. Source visibility is public; real vault data must never be committed.
