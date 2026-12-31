// Travailleur : garde un compilateur chargé, ou exécute un seul programme puis disparaît.
let faire;
const gonfler = async (u, type) => { const r = await fetchVrai(u); if (!r.ok) throw new Error("fichier du compilateur introuvable"); return new Response(r.body.pipeThrough(new DecompressionStream("gzip")), { headers: { "Content-Type": type } }); };
const fetchVrai = self.fetch.bind(self);
const fermer = () => { for (const n of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "indexedDB", "caches"]) try { Object.defineProperty(self, n, { value: undefined }); } catch {} };
const octets = async (u) => new Int8Array(await (await fetchVrai(u)).arrayBuffer());
self.onmessage = async ({ data: { base, langage, compiler, code, entree, source } }) => {
  try {
    if (compiler) {
      const texte = async (f) => (await fetchVrai(base + "bac/" + f)).text(), c = base + "moteurs/c/", j = base + "moteurs/java/";
      if (langage === "java") {
        const [{ load }, wasm, sdk, lib, Sc, La] = await Promise.all([import(j + "teavm.js"), gonfler(j + "compilateur.bin", "application/wasm").then((r) => r.arrayBuffer()), octets(j + "compile-classlib-teavm.bin"), octets(j + "runtime-classlib-teavm.bin"), texte("Scanner.java"), texte("Lanceur.java")]);
        const { exports } = await load(new Int8Array(wasm));
        faire = atelierJava(() => { const k = exports.createCompiler(); k.setSdk(sdk); k.setTeaVMClasslib(lib); return k; }, { "Scanner.java": Sc, "Lanceur.java": La });
      } else {
        self.fetch = (u, o) => { const n = String(u?.url ?? u); return n.endsWith("llvm.core.wasm") ? gonfler(c + "llvm.core.bin", "application/wasm") : n.endsWith("llvm-resources.tar") ? gonfler(c + "llvm-resources.bin", "application/x-tar") : fetchVrai(u, o); };
        const [{ runClang }, suivi] = await Promise.all([import(c + "bundle.js"), texte("suivi.c")]);
        await runClang(); faire = (s, l) => compilerC(runClang, l, s, suivi);
      }
      self.postMessage({ pret: true });
    } else if (source !== undefined) self.postMessage({ resultat: await faire(source, langage) });
    else {
      const load = langage === "java" ? (await import(base + "moteurs/java/teavm.js")).load : null; fermer();
      self.postMessage({ pret: true });
      self.postMessage({ resultat: await (load ? executerJava(load, code, entree) : executerC(code, entree)) });
    }
  } catch (e) { self.postMessage({ panne: String((e && e.message) || e) }); }
};
