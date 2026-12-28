import { readFileSync } from "node:fs";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const ortVersion = JSON.parse(
  readFileSync(new URL("./node_modules/onnxruntime-web/package.json", import.meta.url), "utf8"),
).version as string;

export default defineConfig(({ command }) => ({
  server: { host: true, port: 8080 },
  define: { __ORT_VERSION__: JSON.stringify(ortVersion) },
  css: { transformer: "lightningcss" },
  // Pre-bundling would separate @ffmpeg/ffmpeg from its worker file.
  optimizeDeps: { exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"] },
  resolve: {
    alias: { "@": `${process.cwd()}/src` },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  plugins: [
    tailwindcss(),
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // src/server.ts wraps the default server entry with our error page.
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    // Builds for Cloudflare Workers unless the host sets its own target.
    command === "build" && nitro({ defaultPreset: "cloudflare-module" }),
    react(),
    {
      // Loaded from a CDN instead, see src/lib/stt/browserWhisper.ts.
      name: "drop-speech-runtime",
      generateBundle(_options, bundle) {
        for (const file of Object.keys(bundle)) {
          if (/ort-wasm.*\.wasm$/.test(file)) delete bundle[file];
        }
      },
    },
  ],
}));
