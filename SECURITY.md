# Security policy

This project is a prototype. Do not install it in a real vault until a reviewed build exists.

Runtime design: no network access, shell execution, filesystem traversal outside the selected vault, remote code loading, telemetry, or vault content writes. Settings may be stored through Obsidian's plugin settings API only.

A native Obsidian plugin is not a sandbox. These are implementation and review requirements, not enforced OS permissions.

Use a synthetic test vault. Audit dependencies and bundled output; test for unexpected filesystem changes and outbound traffic. Require explicit owner approval before installation in a real vault.

Never commit private vault data, credentials, private paths, logs or screenshots containing personal information. Report security issues without including secrets or vault contents.
