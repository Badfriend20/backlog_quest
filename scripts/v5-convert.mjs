// Private command-line entry point; never shipped with v5, never reads a default backup.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, realpathSync, unlinkSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { convertV5 } from "./v5-conversion.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const json = value => JSON.stringify(value, null, 2) + "\n";

// Exercise exactly the source reader and destination import, application command and export.
// No browser storage or writes to the user's existing application.
export async function verifyConversion(source, document, checkLegacy = true) {
  const server = await createServer({
    root: repo,
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, watch: null },
    appType: "custom",
  });
  try {
    if (checkLegacy) {
      const legacy = await server.ssrLoadModule(
        "/src/features/backlog/infrastructure/spaceDocument.ts"
      );
      assert.deepEqual(
        legacy.encodeSpaceDocument(legacy.decodeSpaceDocument(source)),
        source,
        "Legacy round-trip must preserve every field"
      );
    }
    const commands = await server.ssrLoadModule("/v5/src/application/commands.ts");
    const { emptyWorkspace, assertWorkspace } = await server.ssrLoadModule(
      "/v5/src/application/workspace.ts"
    );
    const { compatibility } = await server.ssrLoadModule("/v5/src/domain/compatibility.ts");
    const w = emptyWorkspace();
    const preview = commands.previewImport(json(document), w);
    const imported = { revision: 1, ...commands.applyImport(w, preview, "preserve") };
    assertWorkspace(imported);
    const exported = commands.exportSpace(imported, false);
    assert.deepEqual(exported, JSON.parse(json(document)), "Canonical round-trip mismatch");
    // Reopen exported JSON with the same canonical reader; no historical adapter is added.
    const reloaded = commands.previewImport(json(exported), emptyWorkspace());
    assert.deepEqual(reloaded.source[0], exported);
    const blockedFixed = exported.planning.queue
      .filter(q => {
        if (q.assignment?.mode !== "fixed") return false;
        const a = exported.activities.find(x => x.id === q.activityId);
        const result = compatibility(exported, a, q.assignment.context ?? {});
        return !["allow", "notApplicable"].includes(result.kind);
      })
      .map(q => q.activityId);
    return { legacyRoundTrip: checkLegacy, canonicalRoundTrip: true, blockedFixed };
  } finally {
    await server.close();
  }
}

function outsideRepository(file) {
  const target = resolve(realpathSync(dirname(resolve(file))), file.split(/[\\/]/).at(-1));
  const rel = relative(repo, target);
  assert(
    rel.startsWith("..") && (rel === ".." || rel.startsWith("../")),
    "Private inputs/outputs must be outside repository"
  );
  return target;
}

async function main() {
  const [sourcePath, planPath, ...args] = process.argv.slice(2);
  assert(
    sourcePath && planPath && (args.length === 0 || (args.length === 3 && args[0] === "--write")),
    "Usage: node scripts/v5-convert.mjs <private-v5.json> <private-plan.json> [--write <new-v6.json> <private-audit.json>]"
  );
  const sourceFile = outsideRepository(sourcePath),
    planFile = outsideRepository(planPath);
  const bytes = readFileSync(sourceFile);
  const source = JSON.parse(bytes),
    plan = JSON.parse(readFileSync(planFile));
  const { document, audit } = convertV5(source, plan);
  audit.confirmedPlan = structuredClone(plan);
  audit.integrity = { ...(await verifyConversion(source, document)), sourceSha256: digest(bytes) };
  assert.equal(
    digest(readFileSync(sourceFile)),
    audit.integrity.sourceSha256,
    "Source was changed"
  );
  console.log(
    JSON.stringify(
      {
        counts: audit.mapped,
        reviewCount: audit.review.length,
        blockedFixed: audit.integrity.blockedFixed.length,
        canonicalRoundTrip: true,
        legacyRoundTrip: true,
      },
      null,
      2
    )
  );
  if (args.length === 0) return;
  assert(
    plan.confirmed === true,
    "Final conversion requires explicit confirmation of the private plan"
  );
  assert(
    !audit.review.length && !audit.integrity.blockedFixed.length,
    "Unresolved review or incompatible fixed assignment"
  );
  const output = outsideRepository(args[1]),
    report = outsideRepository(args[2]);
  assert(
    output !== report && !existsSync(output) && !existsSync(report),
    "Outputs must be new distinct files"
  );
  const created = [];
  try {
    writeFileSync(output, json(document), { flag: "wx", mode: 0o600 });
    created.push(output);
    writeFileSync(report, json(audit), { flag: "wx", mode: 0o600 });
    created.push(report);
    assert.equal(
      digest(readFileSync(sourceFile)),
      audit.integrity.sourceSha256,
      "Source was changed"
    );
  } catch (error) {
    for (const path of created) unlinkSync(path);
    throw error;
  }
  console.log("New private output and audit created; original unchanged.");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main().catch(error => {
    console.error("Conversion stopped:", error.message);
    process.exitCode = 1;
  });
}
