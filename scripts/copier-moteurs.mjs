// Copie les moteurs dans public/ : aucun code n'est chargé depuis un site tiers.
import { cpSync, createReadStream, createWriteStream, existsSync, mkdirSync, statSync } from "node:fs";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";
for (const d of ["", "/c", "/java"]) mkdirSync("public/moteurs" + d, { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) cpSync(`node_modules/pyodide/${f}`, `public/moteurs/${f}`);
const clang = "node_modules/@yowasp/clang/gen/";
for (const f of ["bundle.js", "llvm.core2.wasm", "llvm.core3.wasm", "llvm.core4.wasm"]) cpSync(clang + f, "public/moteurs/c/" + f);
// Compressés : l'hébergeur refuse les fichiers de plus de 25 Mo.
for (const [f, n] of [["llvm.core.wasm", "llvm.core.bin"], ["llvm-resources.tar", "llvm-resources.bin"]]) {
  const s = "public/moteurs/c/" + n;
  if (!existsSync(s) || statSync(s).mtimeMs < statSync(clang + f).mtimeMs) await pipeline(createReadStream(clang + f), createGzip({ level: 9 }), createWriteStream(s));
  if (statSync(s).size > 25 * 2 ** 20) throw new Error(n + " dépasse 25 Mo");
}
cpSync("moteurs-tiers/teavm", "public/moteurs/java", { recursive: true });
