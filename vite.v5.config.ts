import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  root: "v5",
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        id: "./",
        name: "Backlog Quest 5",
        short_name: "Backlog Quest",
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
