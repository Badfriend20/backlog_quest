import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "dist-v5";
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const expected = process.env.VITE_BQ_VERSION ?? pkg.version;
assert.equal(pkg.version, lock.version);
assert.equal(pkg.version, lock.packages[""].version);
const read = f => readFileSync(join(root, f), "utf8");
const metadata = JSON.parse(read("version.json"));
const manifest = JSON.parse(read("manifest.webmanifest"));
const graph = JSON.parse(read(".vite/manifest.json"));
const index = read("index.html");
const worker = read("sw.js");
assert.deepEqual(metadata, { version: expected, schemaVersion: 6 });
assert.ok(manifest.description.includes(expected));
assert.equal(manifest.id, "./");
assert.equal(manifest.start_url, "./");
assert.equal(manifest.scope, "./");
assert.equal(manifest.display, "standalone");
assert.ok(index.includes("./" + graph["index.html"].file));
assert.ok(!index.includes("/src/main.tsx"));
assert.ok(read(graph["index.html"].file).includes(expected), "Runtime version mismatch");
for (const entry of Object.values(graph)) {
  assert.ok(statSync(join(root, entry.file)).isFile());
  for (const file of entry.css ?? []) assert.ok(statSync(join(root, file)).isFile());
}
for (const icon of manifest.icons) assert.ok(statSync(join(root, icon.src)).isFile());
assert.ok(worker.includes("backlog-quest-v6"));
assert.ok(!worker.includes('url:"version.json"'), "Version probe must not be precached");
const allowed =
  /^(?:index\.html|version\.json|manifest\.webmanifest|sw\.js|update-clients\.js|workbox-[a-z0-9]+\.js|\.vite\/manifest\.json|icons\/icon-(?:192|512)\.png|assets\/[\w.-]+\.(?:js|css))$/;
function verifyFiles(dir, prefix = "") {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (entry.isDirectory()) verifyFiles(join(dir, entry.name), path + "/");
    else assert.ok(entry.isFile() && allowed.test(path), "Unexpected release file: " + path);
  }
}
verifyFiles(root);
console.log("Release artifact verified: " + expected + " / schema v6; only expected public files.");
