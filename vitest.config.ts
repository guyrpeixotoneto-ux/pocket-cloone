import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@shared": path.resolve(import.meta.dirname, "shared") } },
  // Os testes de banco zeram o mesmo banco: um arquivo de cada vez.
  test: { include: ["tests/**/*.test.ts"], fileParallelism: false },
});
