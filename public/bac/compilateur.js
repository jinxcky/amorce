// Compile du C, du C++ ou du Java dans le navigateur, puis exécute le résultat dans un travailleur jetable.
const COMPILES = ["c", "cpp", "java"];
const ligneDe = (source, n) => (n ? (source.split("\n")[n - 1] ?? "").trim() : "");
function lireDiagnostics(brut, fichier, source) {
  const t = brut.replace(/\x1b\[[0-9;]*m/g, ""), re = new RegExp("^" + fichier.replace(".", "\\.") + ":(\\d+):\\d+: (error|fatal error|warning): (.*)$", "gm"), l = [...t.matchAll(re)];
  const e = l.find((m) => m[2] !== "warning"), alertes = l.filter((m) => m[2] === "warning").map((m) => ({ ligne: Number(m[1]), message: m[3].replace(/ \[-W[^\]]*\]$/, "") }));
  if (e) return { erreur: { type: "Compilation", message: e[3], ligne: Number(e[1]), texte: ligneDe(source, Number(e[1])) }, alertes };
  const lien = /undefined symbol: (.*)/.exec(t); return { erreur: { type: "Liaison", message: lien ? "undefined symbol: " + lien[1].replace("__main_void", "main").replace("__main_argc_argv", "main") : t.trim().split("\n").slice(-2).join(" ").slice(0, 300), ligne: null, texte: "" }, alertes };
}
async function compilerC(runClang, langage, source, suivi) {
  const cpp = langage === "cpp", nom = cpp ? "main.cpp" : "main.c"; let err = ""; const dec = new TextDecoder();
  const args = [cpp ? "clang++" : "clang", nom, cpp ? "-O1" : "-O0", "-fno-exceptions", "-Wall", "-fsanitize=undefined", "-fsanitize-trap=undefined", "-Wl,-z,stack-size=1048576", "-o", "a.wasm", ...(cpp ? ["-std=c++20"] : ["-std=c17", "suivi.c", ...["malloc", "free", "calloc", "realloc"].map((f) => "-Wl,--wrap=" + f)])];
  try {
    const r = await runClang(args, cpp ? { [nom]: source + "\n" } : { [nom]: source + "\n", "suivi.c": suivi }, { stdout: () => {}, stderr: (o) => { if (o) err += dec.decode(o, { stream: true }); }, fetchProgress: () => {} });
    return { code: r["a.wasm"], alertes: lireDiagnostics(err, nom, source).alertes };
  } catch (e) { if (!err) throw e; return lireDiagnostics(err, nom, source); }
}
/** Garde le compilateur entre deux essais, et le remplace s'il se bloque : sa réutilisation échoue parfois. */
function atelierJava(neuf, aides) {
  let k = null;
  return async (source) => {
    for (let i = 0; ; i++) { try { return await compilerJava((k ??= neuf()), source, aides); } catch (e) { k = null; if (i) return { alertes: [], erreur: { type: "CompilateurBloqué", message: /array element/.test(e.message) ? "impossible array index" : "internal compiler error", ligne: null, texte: "" } }; } }
  };
}
async function compilerJava(k, source, aides) {
  const diag = []; k.clearSourceFiles(); k.clearOutputFiles();
  // Scanner est fourni par le bac : la ligne d'import est vidée, le numéro des lignes ne bouge pas.
  k.addSourceFile("Main.java", source.replace(/^[ \t]*import\s+java\.util\.Scanner\s*;/m, ""));
  for (const n in aides) k.addSourceFile(n, aides[n]);
  const a = k.onDiagnostic((d) => { let f = "", l = 0; try { f = d.fileName; l = d.lineNumber; } catch {} diag.push({ gravite: d.severity, f, l, message: String(d.message) }); });
  try {
    const bon = k.compile() && (await k.generateWebAssembly({ outputName: "app", mainClass: "Lanceur", obfuscated: false, asyncEnabled: false }));
    if (bon) return { code: k.getWebAssemblyOutputFile("app.wasm"), alertes: [] };
    const e = diag.find((d) => d.gravite === "error" && /Main\.java$/.test(d.f)) ?? diag.find((d) => d.gravite === "error"), ici = /Main\.java$/.test(e?.f ?? "");
    return { erreur: { type: "Compilation", message: ici || !/Lanceur/.test(e?.f ?? "") ? (e?.message ?? "erreur inconnue").replace(/\s*\n\s*/g, " ") : "class Main with a main method is required", ligne: ici ? e.l : null, texte: ici ? ligneDe(source, e.l) : "" }, alertes: [] };
  } finally { try { a.destroy(); } catch {} }
}
class Fin extends Error {}
const MAX = 200000;
const traduire = (message) => /unreachable/.test(message) ? { type: "OperationInterdite", message: "undefined behavior trapped" } : /call stack/i.test(message) ? { type: "PileDebordee", message: "stack overflow" } : /out of bounds/.test(message) ? { type: "AccesInterdit", message: "memory access out of bounds" } : { type: "Execution", message };
async function executerC(code, entree) {
  let sortie = "", err = "", attend = false, m, place = 0, trop = false; const donnees = new TextEncoder().encode(entree), d1 = new TextDecoder(), d2 = new TextDecoder(), vue = () => new DataView(m.buffer);
  const zero = () => 0, imports = {
    fd_write(fd, iov, n, ret) { const v = vue(); let t = 0; for (let i = 0; i < n; i++) { const p = v.getUint32(iov + 8 * i, true), l = v.getUint32(iov + 8 * i + 4, true), s = (fd === 2 ? d2 : d1).decode(new Uint8Array(m.buffer, p, l), { stream: true }); if (fd === 2) err += s; else sortie += s; t += l; } v.setUint32(ret, t, true); if (sortie.length > MAX) { trop = true; throw new Fin(); } return 0; },
    fd_read(fd, iov, n, ret) { if (place >= donnees.length) { attend = true; throw new Fin(); } const v = vue(); let t = 0; for (let i = 0; i < n && place < donnees.length; i++) { const p = v.getUint32(iov + 8 * i, true), l = v.getUint32(iov + 8 * i + 4, true); let k = 0; while (k < l && place < donnees.length) { const o = donnees[place++]; new Uint8Array(m.buffer)[p + k++] = o; if (o === 10) { i = n; break; } } t += k; } v.setUint32(ret, t, true); return 0; },
    fd_fdstat_get(fd, p) { const v = vue(); v.setUint8(p, 2); v.setUint16(p + 2, 0, true); v.setBigUint64(p + 8, ~0n & 0xffffffffffffffffn, true); v.setBigUint64(p + 16, 0n, true); return 0; },
    proc_exit() { throw new Fin(); }, fd_close: zero, fd_seek: () => 70, fd_prestat_get: () => 8, fd_prestat_dir_name: () => 8,
    args_sizes_get(a, b) { vue().setUint32(a, 0, true); vue().setUint32(b, 0, true); return 0; }, args_get: zero, environ_sizes_get(a, b) { vue().setUint32(a, 0, true); vue().setUint32(b, 0, true); return 0; }, environ_get: zero,
    clock_time_get(_, __, p) { vue().setBigUint64(p, BigInt(Date.now()) * 1000000n, true); return 0; }, random_get(p, l) { crypto.getRandomValues(new Uint8Array(m.buffer, p, l)); return 0; },
  };
  let erreur = null;
  try {
    const mod = await WebAssembly.compile(code), wasi = new Proxy(imports, { get: (o, n) => o[n] ?? (() => 52) }), i = await WebAssembly.instantiate(mod, { wasi_snapshot_preview1: Object.fromEntries(WebAssembly.Module.imports(mod).map((x) => [x.name, wasi[x.name]])) });
    m = i.exports.memory; i.exports._start();
  } catch (e) { if (!(e instanceof Fin)) erreur = { ...traduire(e.message), ligne: null, texte: "" }; }
  if (trop) erreur = { type: "TropDeSortie", message: "output limit", ligne: null, texte: "" };
  const a = /@@(.*)@/.exec(err), f = /@fuites (\d+) (\d+)/.exec(err);
  if (a) erreur = { type: a[1], message: a[1] === "DoubleFree" ? "free() on an invalid or already freed pointer" : "heap buffer overflow", ligne: null, texte: "" };
  const reste = err.replace(/@@.*@\n?|@fuites.*\n?/g, "");
  return { sortie: sortie.slice(0, MAX) + reste.slice(0, 5000), erreur, attend, fuites: f ? [Number(f[1]), Number(f[2])] : null };
}
async function executerJava(load, code, entree) {
  let sortie = "", err = "", erreur = null, trop = false; const ajouter = (o) => { sortie += String.fromCharCode(o); if (sortie.length > MAX) { trop = true; throw new Fin(); } };
  try {
    const p = await load(code, { installImports: (o) => { o.teavmConsole = { ...o.teavmConsole, putcharStdout: ajouter, putcharStderr: (c) => { err += String.fromCharCode(c); } }; } });
    await p.exports.main([entree]);
  } catch (e) { if (!trop) erreur = { ...traduire(e.message), ligne: null, texte: "" }; }
  if (trop) erreur = { type: "TropDeSortie", message: "output limit", ligne: null, texte: "" };
  const a = /@@([^@]*)@([^\n]*)/.exec(err); let attend = false;
  if (a && a[1] === "attend") attend = true; else if (a && !trop) erreur = { type: a[1].replace(/^java\.(lang|util)\./, ""), message: a[2] === "null" ? "" : a[2], ligne: null, texte: "" };
  return { sortie: sortie + err.replace(/@@.*\n?/g, ""), erreur, attend, fuites: null };
}
const entreeDe = (l) => (l?.length ? l.join("\n") + "\n" : "");
const lisse = (s) => s.replace(/\r/g, "").split("\n").map((x) => x.trimEnd()).join("\n").trim();
/** Un test contient la sortie attendue, ou des règles : « ~motif » obligatoire, « !~motif » interdit, « =fuites » aucune fuite. */
async function juger(tests, source, courir) {
  const nu = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""), r = [];
  for (const t of tests) {
    const l = t.code.split("\n"), regles = l.filter((x) => /^(~|!~|=fuites)/.test(x)), attendu = lisse(l.filter((x) => !regles.includes(x)).join("\n")); let message = "", erreur;
    for (const x of regles) if (x[0] === "~" || x[0] === "!") { const [motif, aide] = x.replace(/^!?~/, "").split(" ## "), trouve = new RegExp(motif, "m").test(nu); if (trouve !== (x[0] === "~")) { message = aide || (x[0] === "~" ? "Il manque un élément demandé." : "Un élément interdit est présent."); break; } }
    if (!message && (attendu || regles.includes("=fuites"))) {
      const e = await courir(entreeDe(t.entrees)), a = lisse(e.sortie), dit = t.entrees?.length ? `Avec ${t.entrees.join(", ")} : ` : "";
      if (e.erreur) { erreur = e.erreur; message = dit + (e.erreur.message || e.erreur.type); }
      else if (e.attend && (!attendu || a !== attendu)) message = dit + "ton programme demande plus de valeurs que prévu.";
      else if (attendu && a !== attendu) { const x = attendu.split("\n"), y = a.split("\n"), i = x.findIndex((z, n) => z !== y[n]); message = i < 0 ? dit + `une ligne en trop : « ${y[x.length]} ».` : dit + `ligne ${i + 1}, j'attendais « ${x[i]} », j'ai obtenu ${y[i] === undefined || (!a && !i) ? "rien" : `« ${y[i].slice(0, 200)} »`}.`; }
      else if (regles.includes("=fuites") && e.fuites) message = dit + `${e.fuites[0]} bloc(s) jamais libéré(s), ${e.fuites[1]} octets perdus.`;
    }
    r.push({ nom: t.nom, ok: !message, message, ...(erreur && { erreur }) });
  }
  return r;
}
