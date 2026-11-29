import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  root: __dirname,
  base: "/",
  resolve: {
    alias: {
      "@regularcv/schema": path.resolve(__dirname, "../../packages/schema/src/index.ts"),
      "@regularcv/importers": path.resolve(__dirname, "../../packages/importers/src/index.ts"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2022",
  },
});
