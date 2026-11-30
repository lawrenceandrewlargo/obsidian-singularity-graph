# Agent instructions

- Read SECURITY.md and docs/architecture.md before making changes.
- Never read or modify a real vault for development or testing.
- Use synthetic fixtures only. Do not commit secrets or personal data.
- No runtime network, telemetry, shell commands or direct filesystem APIs.
- Use a separate graph view; do not patch Obsidian's internal graph renderer.
- Pin and review dependencies before installation; do not add a dependency without justification.
- Add tests and document limitations. Do not claim safety from tests alone.
- Do not deploy, install into a real vault, or publish releases without owner approval.
