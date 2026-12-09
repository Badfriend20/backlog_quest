// Node 24: execute locally only. No upload and no private data in stdout.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const backupPath = process.argv[2];
if (!backupPath) throw new Error("Uso: node scripts/audit-private-backup.mjs /ruta/respaldo.json");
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
      "src/features/backlog/infrastructure/migration.ts",
      "src/shared/kernel/integrity.ts",
    ],
    { stdio: "inherit" }
  );
  if (result.status !== 0) throw new Error("No se pudo compilar el migrador.");
  const { normalizeBacklog } = require(
    path.join(dir, "features/backlog/infrastructure/migration.js")
  );
  const { inspectIntegrity } = require(path.join(dir, "shared/kernel/integrity.js"));
  const raw = JSON.parse(fs.readFileSync(backupPath, "utf8"));
  const migrated = normalizeBacklog(raw);
  const ids = data => ({
    games: data.games.map(g => g.id),
    copies: data.games.flatMap(g => g.copies.map(c => c.id)),
    journeys: data.games.flatMap(g => g.playthroughs.map(p => p.id)),
    missions: data.missions.map(m => m.id),
    queue: [...data.queue].sort((a, b) => a.position - b.position).map(q => [q.gameId, q.position]),
  });
  assert.ok(
    JSON.stringify(ids(raw)) === JSON.stringify(ids(migrated)),
    "La migración cambió identificadores u orden"
  );
  assert.ok(
    !inspectIntegrity(migrated).some(issue => issue.severity === "error"),
    "La migración dejó errores de integridad"
  );
  assert.ok(
    JSON.stringify(normalizeBacklog(migrated)) === JSON.stringify(migrated),
    "La migración no es idempotente"
  );
  console.log("Auditoría local satisfactoria: identificadores, orden, integridad e idempotencia.");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
