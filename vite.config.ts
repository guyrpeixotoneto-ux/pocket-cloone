import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  root: "client",
  resolve: { alias: { "@shared": path.resolve(import.meta.dirname, "shared") } },
  build: { outDir: "../dist/client", emptyOutDir: true },
  server: {
    // A API roda ao lado (scripts/dev.mjs); o Replit expõe só a porta do app.
    proxy: { "/api": `http://localhost:${process.env.PORTA_DA_API ?? "5001"}`, "/e/": `http://localhost:${process.env.PORTA_DA_API ?? "5001"}` },
    allowedHosts: true,
  },
});
