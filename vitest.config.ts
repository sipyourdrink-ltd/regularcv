import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "packages/schema/src/**/*.test.ts",
      "packages/importers/src/**/*.test.ts",
      "packages/templates/src/**/*.test.ts",
      "worker/src/**/*.test.ts",
      "apps/builder/src/**/*.test.ts",
    ],
    environment: "node",
  },
});
