# Singularity Graph for Obsidian

Privacy-first, offline orbital graph visualization for Obsidian.

## Status

Experimental M0 foundation: static 2D graph, search, note selection and metadata updates. Not approved for installation in a real vault. The cinematic 3D engine is not implemented yet.

## Build and test

Requires Node.js 24 (development baseline). No third-party npm dependencies.

    npm run verify

Build outputs main.js, manifest.json and styles.css in dist/. Do not install until synthetic-vault integration and security verification are complete.

See [SECURITY.md](SECURITY.md), [architecture](docs/architecture.md) and [M0 details](docs/m0.md).
