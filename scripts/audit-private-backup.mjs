// Node 24: local validation of the final format. Never converts or prints private data.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const backupPath = process.argv[2];
if (!backupPath)
  throw new Error("Uso: node scripts/audit-private-backup.mjs /ruta/respaldo-v5.json");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bq-audit-"));
try {
  const result = spawnSync(
    process.execPath,
    [
      require.resolve("typescript/bin/tsc"),
      "--target",
      "ES2022",
      "--module",
      "commonjs",
      "--outDir",
      dir,
      "--rootDir",
      "src",
      "--skipLibCheck",
      "--strict",
      "src/features/backlog/infrastructure/spaceDocument.ts",
    ],
    { stdio: "inherit" }
  );
  if (result.status !== 0) throw new Error("No se pudo compilar el lector v5.");
  const { decodeSpaceDocument, serializeSpaceDocument } = require(
    path.join(dir, "features/backlog/infrastructure/spaceDocument.js")
  );
  const raw = JSON.parse(fs.readFileSync(backupPath, "utf8"));
  const first = JSON.parse(serializeSpaceDocument(decodeSpaceDocument(raw)));
  const second = JSON.parse(serializeSpaceDocument(decodeSpaceDocument(first)));
  // Use a generic error instead of leaking the private document.
  try {
    assert.deepStrictEqual(first, raw);
    assert.deepStrictEqual(second, first);
  } catch {
    throw new Error("El documento no conserva todos los hechos al recorrer el ciclo v5.");
  }
  console.log(
    "Auditoría local satisfactoria: formato v5, integridad y ciclo de lectura/escritura sin pérdida."
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
