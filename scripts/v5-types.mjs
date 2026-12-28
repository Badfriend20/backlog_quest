import { readFileSync, writeFileSync } from "node:fs";
const schema = JSON.parse(
  readFileSync(new URL("../docs/transformation/contract/space-v6.schema.json", import.meta.url))
);
const file = new URL("../v5/src/domain/model.ts", import.meta.url);
const name = key => key[0].toUpperCase() + key.slice(1);
function type(node) {
  if (node.$ref) return name(node.$ref.split("/").at(-1));
  if ("const" in node) return JSON.stringify(node.const);
  if (node.enum) return node.enum.map(v => JSON.stringify(v)).join(" | ");
  if (!node.type && (node.oneOf || node.anyOf))
    return (node.oneOf ?? node.anyOf).map(type).join(" | ");
  if (node.type === "object")
    return (
      "{ " +
      Object.entries(node.properties ?? {})
        .map(
          ([k, v]) =>
            JSON.stringify(k) + (node.required?.includes(k) ? "" : "?") + ": " + type(v) + ";"
        )
        .join(" ") +
      " }"
    );
  if (node.type === "array") return "Array<" + type(node.items) + ">";
  if (node.type === "integer") return "number";
  if (Array.isArray(node.type)) return node.type.join(" | ");
  if (node.type) return node.type;
  throw Error("Unrecognized schema node: " + JSON.stringify(node));
}
const output =
  "// Generated from space-v6.schema.json; do not edit.\n" +
  Object.entries(schema.$defs)
    .map(([k, v]) => "export type " + name(k) + " = " + type(v) + ";")
    .join("\n") +
  "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== output)
    throw Error("Model is stale; run node scripts/v5-types.mjs");
} else writeFileSync(file, output);
