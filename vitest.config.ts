import { defineConfig } from "vitest/config";

// Kept apart from vite.config.ts: the app's server plugins can't run inside vitest.
export default defineConfig({
  resolve: { alias: { "@": `${process.cwd()}/src` } },
  test: { include: ["src/**/*.test.ts", "tests/**/*.test.ts"] },
});
