import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = "dist-v5";
const read = path => readFileSync(join(root, path));
const manifest = JSON.parse(read(".vite/manifest.json"));
const sw = read("sw.js").toString();
const precached = new Set([...sw.matchAll(/url:"([^"]+)"/g)].map(m => m[1]));
assert.ok(precached.has("index.html"), "No offline HTML entry");
for (const entry of Object.values(manifest)) {
  assert.ok(precached.has(entry.file), "Offline chunk missing: " + entry.file);
  for (const file of entry.css ?? [])
    assert.ok(precached.has(file), "Offline CSS missing: " + file);
}
const initial = new Set();
const css = new Set();
const visited = new Set();
function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  const x = manifest[key];
  assert.ok(x, "Missing manifest entry " + key);
  initial.add(x.file);
  for (const f of x.css ?? []) css.add(f);
  for (const ref of x.imports ?? []) visit(ref);
}
visit("index.html");
const js = [...initial].reduce((n, f) => n + read(f).length, 0);
const gzip = [...initial].reduce((n, f) => n + gzipSync(read(f)).length, 0);
// Shell is the entry closure plus styles, HTML, manifest, icons, SW and the
// update client; the complete offline cache also includes noninitial routes.
const shellFiles = new Set([
  ...initial,
  ...css,
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  ...readdirSync(root).filter(f => f.startsWith("workbox-") && f.endsWith(".js")),
  ...[...precached].filter(
    f =>
      f.startsWith("icons/") || f.startsWith("assets/workbox-window") || f === "update-clients.js"
  ),
]);
const shell = [...shellFiles].reduce((n, f) => n + read(f).length, 0);
const offline = [...precached].reduce((n, f) => n + read(f).length, 0);
const kib = n => +(n / 1024).toFixed(2);
console.log("B6.04 build size KiB", {
  initialJS: kib(js),
  initialGzip: kib(gzip),
  shell: kib(shell),
  offlinePrecache: kib(offline),
  cachedFiles: precached.size,
});
assert.ok(js <= 450 * 1024, "Initial JS budget exceeded");
assert.ok(gzip <= 150 * 1024, "Initial gzip budget exceeded");
assert.ok(shell <= 500 * 1024, "Initial shell budget exceeded");
assert.ok(offline <= 600 * 1024, "Complete offline assets budget exceeded");
