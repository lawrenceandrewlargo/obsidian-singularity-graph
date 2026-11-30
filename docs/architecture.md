# Architecture

## Runtime

A separate desktop Obsidian ItemView; the built-in Graph View is not patched. The adapter uses getMarkdownFiles and metadataCache.resolvedLinks and subscribes to metadata and create/delete/rename events. Existing note opening delegates to the workspace API.

The graph model projects paths and resolved directed links to plain nodes/edges. No note bodies or arbitrary file paths are read. A pure scene module creates deterministic 3D layouts, applies a perspective camera and caps rendered nodes and edges. The Canvas 2D overlay draws nodes, links, labels and focus cues. A separate WebGL 1 canvas renders the local procedural Singularity shader, with a Canvas 2D fallback. The renderer has no vault or workspace APIs.

The view handles search, folder/community filtering, imported JSON, camera navigation, settings, lifecycle, and resource cleanup. Imports are explicit user file selections and remain in memory. The parser keeps only validated IDs, labels, communities and edges; imported nodes cannot open files.

Visual preference persistence is through Obsidian loadData/saveData only. A strict schema excludes note data, import data, paths and unknown fields.

The build packages fixed local CommonJS modules. Obsidian is the only external runtime import. Node built-ins and browser devtools networking are development-only. No npm packages are installed.

## Limits and safeguards

- 8 MiB Graphify file cap, 10,000 imported nodes, 50,000 imported edges.
- Low / Balanced / Ultra render ceilings: 450/1,200/2,200 nodes and 1,000/3,500/7,000 edges; target 24/45/60 FPS and DPR 1/1.5/2. Targets are not guaranteed.
- RAF throttling; pause on document visibility or stage intersection loss; observers, event references and renderer resources disposed on close.
- No animation on a first run with an OS reduced-motion preference, unless a saved user choice overrides it.
- No raw HTML injection, external assets, arbitrary filesystem APIs, shell execution or runtime networking.
- Runtime restrictions are design and code-review requirements, not an OS sandbox.

See docs/verification.md for evidence and remaining release gates.
