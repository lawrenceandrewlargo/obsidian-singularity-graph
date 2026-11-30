"use strict";
const {snapshot} = require("./graph.cjs");
function readGraph(app) {
  return snapshot(app.vault.getMarkdownFiles().map(file => file.path), app.metadataCache.resolvedLinks || {});
}
async function openNote(app, id) {
  const file = app.vault.getMarkdownFiles().find(item => item.path === id);
  if (!file) return false;
  await app.workspace.getLeaf("tab").openFile(file);
  return true;
}
module.exports = {readGraph, openNote};
