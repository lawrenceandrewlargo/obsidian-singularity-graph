"use strict";
// Pure metadata projection: no app, DOM, filesystem, or network access.
function snapshot(paths, resolved) {
  const ids = [...new Set(paths.filter(p => typeof p === "string" && p.endsWith(".md")))].sort();
  const known = new Set(ids);
  const degrees = new Map(ids.map(id => [id, 0]));
  const edges = [];
  for (const source of ids) {
    const links = Object.hasOwn(resolved, source) ? resolved[source] : null;
    if (!links || typeof links !== "object") continue;
    for (const target of Object.keys(links).sort()) {
      if (!known.has(target) || target === source) continue;
      const weight = links[target];
      if (!Number.isSafeInteger(weight) || weight < 1) continue;
      edges.push({source, target, weight});
      degrees.set(source, degrees.get(source) + 1);
      degrees.set(target, degrees.get(target) + 1);
    }
  }
  const nodes = ids.map(id => ({id, label: id.split("/").pop().slice(0,-3),
    folder: id.includes("/") ? id.slice(0,id.lastIndexOf("/")) : "", degree: degrees.get(id)}));
  return {nodes, edges};
}
function layout(nodes, width, height) {
  const radius = Math.max(0, Math.min(width,height)/2 - 25);
  const sorted = [...nodes].sort((a,b) => b.degree-a.degree || a.id.localeCompare(b.id));
  const rings = Math.max(1, Math.ceil(Math.sqrt(sorted.length)));
  return sorted.map((node,i) => {
    const angle = i * Math.PI * (3-Math.sqrt(5));
    const fraction = 0.43 + 0.53 * Math.sqrt((i+1)/Math.max(1,sorted.length));
    const r = radius * fraction;
    return {...node,x:width/2+Math.cos(angle)*r,y:height/2+Math.sin(angle)*r,
      ring:Math.min(rings, Math.ceil(fraction*rings))};
  });
}
module.exports = {snapshot, layout};
