import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const root = "dist-v5";
async function capture(dir = root, prefix = "") {
  const files = {};
  for (const item of await readdir(dir, { withFileTypes: true })) {
    // Vite's hidden graph is internal build evidence, not a public runtime file.
    if (item.name.startsWith(".")) continue;
    const path = prefix + item.name;
    assert.ok(item.isDirectory() || item.isFile());
    if (item.isDirectory()) Object.assign(files, await capture(join(dir, item.name), path + "/"));
    else files[path] = hash(await readFile(join(dir, item.name)));
  }
  return files;
}
if (process.argv[2] === "--capture") {
  const files = await capture();
  for (const path of ["index.html", "version.json", "manifest.webmanifest", "sw.js"])
    assert.ok(files[path], "Missing public file " + path);
  console.log(JSON.stringify(files));
} else {
  const url = new URL(process.env.BQ_PAGES_URL);
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  assert.ok(
    url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "127.0.0.1")
  );
  const expected = JSON.parse(process.env.BQ_RELEASE_FILES);
  const paths = Object.keys(expected);
  for (const key of ["index.html", "version.json", "manifest.webmanifest", "sw.js"])
    assert.ok(paths.includes(key));
  let mismatches = paths;
  // HTTP fetch from the runner bypasses the browser SW; CDN propagation can lag deploy.
  for (let attempt = 1; attempt <= 12; attempt++) {
    const results = await Promise.all(
      paths.map(async path => {
        assert.ok(/^[\w./-]+$/.test(path) && !path.split("/").includes(".."));
        try {
          const asset = new URL(path, url);
          asset.searchParams.set("bq-verify", expected[path].slice(0, 12));
          const response = await fetch(asset, {
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          });
          if (!response.ok || new URL(response.url).origin !== url.origin) return path;
          return hash(Buffer.from(await response.arrayBuffer())) === expected[path] ? null : path;
        } catch {
          return path;
        }
      })
    );
    mismatches = results.filter(Boolean);
    if (!mismatches.length) break;
    console.log("Publication verification", attempt, "unmatched:", mismatches.join(", "));
    if (attempt < 12) await new Promise(resolve => setTimeout(resolve, 5000));
  }
  assert.deepEqual(mismatches, [], "Published files differ from validated release");
  console.log("Verified live release:", paths.length, "files match SHA-256 at", url.href);
}
