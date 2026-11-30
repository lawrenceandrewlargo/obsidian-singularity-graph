# Release security self-review

Status: first-party source review and scoped verification, not an independent audit.

| Surface | Control | Residual risk |
| --- | --- | --- |
| Runtime imports | Fixed bundle modules; only external runtime import is Obsidian | Host executes native plugins with application privileges |
| Vault metadata | Read Markdown paths and resolved links; no note content APIs | Names and link metadata are sensitive in memory |
| Opening notes | Exact match against current vault Markdown files; imported nodes cannot open files | Obsidian may update normal workspace state |
| Graphify import | User-selected JSON only; size/node/edge caps; whitelist of fields; no raw HTML | Parsing and graph rendering consume memory; import not a formal sandbox |
| Settings | Allowlisted visual primitives via host saveData only | User settings persist under plugin data.json |
| Renderer | Local shader code and Canvas; no external assets; explicit disposal | GPU/driver defects and resource pressure remain possible |
| Network | No intended runtime network APIs; CDP observed zero page requests in synthetic checks | Obsidian itself may use network; no OS-wide denial or capture |
| Data integrity | Native tests compared all 96 original synthetic Markdown hashes | Real vaults and third-party plugins not tested |
| Build and distribution | No third-party npm dependencies; fixed module list; SHA-256 manifest | Checksums establish artifact identity, not trust in the host or every developer |
| Test profile | Fresh temporary profile and exact vault path guard; synthetic notes only | Obsidian's host behavior can change between versions |

Runtime review: graph, adapter, settings, importer, scene, gl, renderer, view and main are local modules. Node file/child-process APIs occur only in development/build/test scripts, not the plugin bundle. The runtime does not use arbitrary dynamic imports, eval, raw HTML, remote assets, direct filesystem operations, or shell execution.

An independent review remains recommended before enabling the plugin in high-value vaults. Back up notes first, verify the package and enable only this custom plugin in a disposable vault. Restricted mode can remain enabled if using the browser preview instead.
