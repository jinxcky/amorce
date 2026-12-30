// Copie Pyodide dans public/ : aucun code n'est chargé depuis un site tiers.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/moteurs", { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"])
  cpSync(`node_modules/pyodide/${f}`, `public/moteurs/${f}`);
