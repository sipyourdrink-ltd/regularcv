import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  root: __dirname,
  base: "/",
  build: {
    rolldownOptions: {
      input: Object.fromEntries(["index.html", "ru/index.html", "zh-hans/index.html", "hi/index.html"].map(file => [file, path.resolve(__dirname, file)])),
    },
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2022",
  },
  resolve: {
    alias: {
      "@regularcv/schema": path.resolve(__dirname, "../../packages/schema/src/index.ts"),
      "@regularcv/importers": path.resolve(__dirname, "../../packages/importers/src/index.ts"),
    },
  },
});
