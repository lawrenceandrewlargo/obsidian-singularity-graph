# Security policy

This is a personal-use, desktop Obsidian plugin with public source. Native plugins execute with application privileges: code-level safeguards are not an operating-system sandbox, and enabling community plugins still triggers Obsidian's trust warning.

## Runtime permissions

- Read current-vault Markdown paths and resolved link metadata.
- Open an existing note only after an explicit selection/open action.
- Store validated visual settings via Obsidian's plugin settings API.
- Read only the Graphify JSON file explicitly selected by the user; keep the normalized import in memory.

## Prohibited

No note content reads or writes, rename/delete, arbitrary path traversal, direct filesystem or shell APIs, runtime network calls, telemetry, external resources, dynamic remote code or auto-update. No persistence of imported graph data or note identities. Opening notes may change normal Obsidian workspace state.

## Verification and residual risk

Unit tests, source allowlist checks and browser integration tests are safeguards, not a formal independent security audit. Test in a disposable synthetic vault first; back up any real vault before installing. Verify the exact built artifact against the SHA-256 manifest. Do not install third-party community plugins merely to use this project.

Never commit actual vaults, Graphify exports, credentials, private paths or screenshots of real data. Report security issues without including secrets or note contents. Uninstall by disabling the plugin and removing its own plugin folder, not by deleting the vault.
