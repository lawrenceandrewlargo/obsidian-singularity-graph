# Proposed architecture

Status: proposed, not implemented.

A separate native Obsidian graph view using a minimal adapter over the supported metadata cache and workspace APIs. The renderer receives a sanitized node/edge snapshot; the renderer must not access vault or filesystem APIs.

Components: metadata adapter, graph model, layout, renderer, settings, lifecycle/resource cleanup, security verification.

Black Hole mode is the initial visual goal. Three.js and TypeScript are candidate technologies; dependencies and versions remain subject to review. Provide a non-WebGL fallback and pause rendering when hidden.

Test in a disposable synthetic vault. Assess data integrity, network activity, dependency risk and memory/GPU performance before any real-vault installation.
