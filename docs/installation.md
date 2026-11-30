# Installation and safe preview

## Browser preview (recommended first)

After running npm run verify, open dist/preview/index.html directly in a browser. No server, Obsidian security setting or account is required. It uses synthetic data and an Obsidian API facade, not a real vault.

## Disposable Obsidian demo vault

On Windows, npm run package:windows generates a versioned Singularity-Demo-Vault folder under dist with fictional linked Markdown notes and the custom plugin already copied to its own plugin folder, disabled by default.

1. Open Obsidian's vault switcher, choose Open folder as vault, and select the generated demo folder.
2. Confirm you are in the disposable demo vault, not your personal vault.
3. Settings > Community plugins: if you accept the native-plugin trust warning for this disposable vault, enable community plugins. Enable only Singularity Graph.
4. Click the orbit ribbon icon or run the command Singularity Graph: Open graph.
5. Drag to rotate; Shift-drag to pan; mouse wheel to zoom. Select a star or search result, then choose Open note or Focus star. Double-click a vault node to open it. Click empty space or press Escape to clear selection and highlighted connections. Enable All connections in Appearance if desired.
6. Explore and Appearance tabs contain filtering, Graphify import and visual controls. Graphify import reads an explicitly selected graphify-out/graph.json file, without running Graphify.
7. Disable the plugin when finished. Restricted mode can be re-enabled.

## Personal vault installation (only after testing and backup)

Extract the generated obsidian-singularity-graph-<version>.zip. Copy the contained obsidian-singularity-graph folder, including main.js, manifest.json and styles.css, to the chosen vault's .obsidian/plugins directory. Do not replace existing configuration or any other plugins. Verify the checksum file. Repeat the explicit enable steps above.

Never install into a real vault without a backup and a deliberate choice to enable native plugins. No marketplace installation is required. No auto-updater. To uninstall, disable the plugin and remove only its plugin directory.
