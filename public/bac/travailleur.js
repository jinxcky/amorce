// Travailleur isolé : il exécute le code de l'élève, et rien d'autre.
let servir;
async function preparer(base) {
  const { loadPyodide } = await import(base + "moteurs/pyodide.mjs");
  const py = await loadPyodide({ indexURL: base + "moteurs/", stdin: () => null });
  py.runPython(await (await fetch(base + "bac/harnais.py")).text());
  servir = py.globals.get("servir");
  // La politique CSP bloque déjà le réseau ; on retire aussi les outils.
  for (const n of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "indexedDB", "caches"])
    try { Object.defineProperty(self, n, { value: undefined, configurable: false }); } catch {}
}
self.onmessage = async ({ data }) => {
  try {
    if (data.preparer) { await preparer(data.preparer); self.postMessage({ pret: true }); return; }
    self.postMessage({ resultat: servir(JSON.stringify(data.demande)) });
  } catch (e) { self.postMessage({ panne: String(e && e.message || e) }); }
};
