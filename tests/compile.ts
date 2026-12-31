// Le même code que dans le bac à sable (public/bac/compilateur.js), avec les moteurs lus sur le disque.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { setFlagsFromString } from "node:v8";
import type { Test } from "../src/coeur/format";
setFlagsFromString("--experimental-wasm-exnref"); setFlagsFromString("--no-wasm-loop-unrolling"); setFlagsFromString("--no-wasm-loop-peeling"); // défaut de l'optimiseur de Node, absent de Chromium
const F = new Function(readFileSync("public/bac/compilateur.js", "utf8") + "; return { compilerC, atelierJava, executerC, executerJava, juger, entreeDe };")();
const T = "moteurs-tiers/teavm/", oct = (b: Buffer) => new Int8Array(b), suivi = readFileSync("public/bac/suivi.c", "utf8"), aides = Object.fromEntries(["Scanner.java", "Lanceur.java"].map((n) => [n, readFileSync("public/bac/" + n, "utf8")]));
let java: any, load: any, clang: any;
async function fabriquer(langage: string, source: string) {
  if (langage !== "java") { clang ??= (await import("@yowasp/clang")).runClang; return F.compilerC(clang, langage, source, suivi); }
  if (!java) { ({ load } = await import(new URL("../moteurs-tiers/teavm/teavm.js", import.meta.url).href)); const { exports } = await load(oct(gunzipSync(readFileSync(T + "compilateur.bin")))); java = F.atelierJava(() => { const k = exports.createCompiler(); k.setSdk(oct(readFileSync(T + "compile-classlib-teavm.bin"))); k.setTeaVMClasslib(oct(readFileSync(T + "runtime-classlib-teavm.bin"))); return k; }, aides); }
  return java(source);
}
const lancer = (l: string, code: Uint8Array, e: string) => (l === "java" ? F.executerJava(load, code, e) : F.executerC(code, e));
export async function executerCompile(langage: string, source: string, entrees: string[] = []) { const c = await fabriquer(langage, source); return c.erreur ? { sortie: "", ...c } : { ...(await lancer(langage, c.code, F.entreeDe(entrees))), alertes: c.alertes }; }
export async function verifierCompile(langage: string, source: string, tests: Test[]) { const c = await fabriquer(langage, source); return c.erreur ? [{ nom: "Compilation", ok: false, message: c.erreur.message, erreur: c.erreur }] : F.juger(tests, source, (e: string) => lancer(langage, c.code, e)); }
