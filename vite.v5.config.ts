import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const packageVersion = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8")
).version;
const version = process.env.VITE_BQ_VERSION ?? packageVersion;
if (!/^5\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  throw new Error("Invalid Backlog Quest 5 build version");
}

export default defineConfig({
  root: "v5",
  base: "./",
  define: { "import.meta.env.VITE_BQ_VERSION": JSON.stringify(version) },
  plugins: [
    react(),
    {
      name: "bq-release-metadata",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ version, schemaVersion: 6 }) + "\n",
        });
      },
    },
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        id: "./",
        name: "Backlog Quest 5",
        short_name: "Backlog Quest",
        description: "Backlog Quest " + version + ": planificación local de actividades.",
        lang: "es",
        start_url: "./",
        scope: "./",
        display: "standalone",
        theme_color: "#13111d",
        background_color: "#13111d",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      workbox: {
        cacheId: "backlog-quest-v6",
        importScripts: ["update-clients.js"],
        cleanupOutdatedCaches: false,
        navigateFallback: "index.html",
        globPatterns: ["**/*.{js,css,html,png,webmanifest}"],
        runtimeCaching: [],
      },
    }),
  ],
  build: { outDir: "../dist-v5", emptyOutDir: true, manifest: true },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
