import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";
import assert from "node:assert/strict";
const root = resolve("v5/src");
const layers = {
  domain: new Set(["domain"]),
  application: new Set(["application", "domain"]),
  persistence: new Set(["persistence", "application", "domain"]),
  platform: new Set(["platform"]),
  ui: new Set(["ui", "domain", "application", "platform", "persistence"]),
};
const walk = p =>
  readdirSync(p, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? walk(resolve(p, d.name)) : [resolve(p, d.name)]
  );
const graph = new Map();
for (const file of walk(root).filter(p => /\.tsx?$/.test(p) && !p.endsWith(".test.ts"))) {
  const layer = relative(root, file).split("/")[0];
  const src = readFileSync(file, "utf8");
  if (layer === "ui") {
    assert(!/\b(?:indexedDB|localStorage|sessionStorage|fetch)\b/.test(src), "UI I/O: " + file);
    assert(!/\.objectStore\(/.test(src), "DB details in UI: " + file);
  }
  if (layer === "domain" || layer === "application")
    assert(
      !/\b(?:window|document\.querySelector|indexedDB|localStorage|sessionStorage|fetch)\b/.test(
        src
      ),
      "Platform I/O in " + file
    );
  const deps = [];
  for (const match of src.matchAll(/(?:from\s+|import\s*)["'](\.[^"']+)["']/g)) {
    const target = resolve(dirname(file), match[1]);
    if (!target.startsWith(root + "/")) {
      assert(
        target.includes("/docs/transformation/contract/") && target.endsWith(".json"),
        "Legacy/external import: " + file + " → " + target
      );
      continue;
    }
    const next = relative(root, target).split("/")[0];
    if (layers[layer])
      assert(layers[layer].has(next), "Layer dependency: " + file + " → " + target);
    const resolved = [target, target + ".ts", target + ".tsx"].find(existsSync);
    if (resolved) deps.push(resolved);
  }
  graph.set(file, deps);
}
const active = new Set(),
  done = new Set();
function visit(f) {
  assert(!active.has(f), "Circular dependency: " + f);
  if (done.has(f)) return;
  active.add(f);
  for (const d of graph.get(f) ?? []) visit(d);
  active.delete(f);
  done.add(f);
}
for (const f of graph.keys()) visit(f);
console.log(
  "v5 architecture: " + graph.size + " modules, isolated imports, no circular dependencies"
);
