# Initial threat model

Assets: note contents, vault integrity, credentials, local filesystem and user privacy.

Threats: compromised dependencies, unsafe rendering inputs, accidental writes, unintended network requests, resource exhaustion and public repository disclosure.

Controls: minimal API surface, dependency review, no remote resources, synthetic tests, read-only adapter design, lifecycle cleanup and independent release audit.

Residual risk: Obsidian plugins execute with application privileges; code-level safeguards are not an OS security boundary.

Status: preliminary; controls are not yet implemented or verified.
