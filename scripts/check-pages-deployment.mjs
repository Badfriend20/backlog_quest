import { readFile } from "node:fs/promises";

const builtIndex = await readFile("dist/index.html", "utf8");
const source = JSON.parse(await readFile("public/version.json", "utf8"));
const release = JSON.parse(await readFile("dist/version.json", "utf8"));
const manifest = JSON.parse(await readFile("dist/manifest.webmanifest", "utf8"));
const navigation = await readFile("src/features/backlog/ui/AppNavigation.tsx", "utf8");

const checks = [
  {
    valid:
      source.version === release.version &&
      release.schemaVersion === 5 &&
      manifest.description.includes(source.version) &&
      navigation.includes("v" + source.version),
    message: "La versión legacy de PWA, interfaz y archivo público debe coincidir.",
  },
  {
    valid: !builtIndex.includes("main.tsx"),
    message: "dist/index.html no debe referenciar el punto de entrada TypeScript.",
  },
  {
    valid: /(?:src|href)="\.\/assets\//.test(builtIndex),
    message: "dist/index.html debe referenciar los assets compilados por Vite.",
  },
];

const failures = checks.filter(check => !check.valid);
if (failures.length > 0) {
  throw new Error(failures.map(check => check.message).join("\n"));
}

console.log(
  "Artefacto legacy de recuperación válido (dist, no publicado por el workflow principal)."
);
