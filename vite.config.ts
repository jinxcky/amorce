import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
// Les fichiers du bac à sable sont lus depuis une origine opaque : il faut autoriser le partage.
const cors = { origin: "*" };
export default defineConfig({
  base: process.env.CIBLE === "cloudflare" ? "/" : "/amorce/",
  plugins: [react()],
  server: { cors }, preview: { cors },
  build: { target: "es2022", chunkSizeWarningLimit: 700 },
  test: { include: ["tests/**/*.test.ts"], testTimeout: 30000 },
});
