# Architecture

M0: a separate desktop Obsidian graph view using supported metadata cache and workspace APIs. The renderer receives a node/edge snapshot and does not access vault or filesystem APIs.

Components: metadata adapter, graph model, deterministic layout, Canvas 2D renderer and view lifecycle. The only external runtime import is Obsidian. Build uses Node built-ins and a fixed local module allowlist.

Black Hole mode is the initial visual goal. Three.js and TypeScript remain candidate technologies for later milestones; dependency selection must be reviewed. The current static Canvas 2D renderer has no animation loop.

Test in a disposable synthetic vault. Assess data integrity, network activity, dependency risk and memory/GPU performance before any real-vault installation. See m0.md for limitations.
