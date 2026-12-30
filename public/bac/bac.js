const base = new URL("../", location.href).href;
let py = null, pretPy = null;

const enBlob = async (...noms) => {
  const textes = await Promise.all(noms.map(async (n) => (await fetch(base + "bac/" + n)).text()));
  return URL.createObjectURL(new Blob(textes, { type: "text/javascript" }));
};
const attendre = (ouvrier) => new Promise((ok, non) => {
  ouvrier.onmessage = ({ data }) => (data.panne ? non(new Error(data.panne)) : ok(data));
  ouvrier.onerror = (e) => non(new Error(e.message || "Le moteur n'a pas démarré."));
});
function preparer() {
  return (pretPy ??= (async () => {
    py = new Worker(await enBlob("travailleur.js"));
    const r = attendre(py);
    py.postMessage({ preparer: base });
    await r;
  })().catch((e) => { pretPy = null; throw e; }));
}
const chrono = (ms, promesse, couper) => new Promise((ok, non) => {
  const m = setTimeout(() => { couper(); non(new Error("TEMPS")); }, ms);
  promesse.then((v) => { clearTimeout(m); ok(v); }, (e) => { clearTimeout(m); non(e); });
});
async function python(demande, ms) {
  await preparer();
  const r = attendre(py);
  py.postMessage({ demande });
  const { resultat } = await chrono(ms, r, () => { py.terminate(); pretPy = null; preparer().catch(() => {}); });
  return JSON.parse(resultat);
}
async function javascript(demande, ms) {
  const suite = `
self.onmessage = async ({ data }) => {
  const poster = self.postMessage.bind(self);
  for (const n of ["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","indexedDB","caches","postMessage"])
    try { Object.defineProperty(self, n, { value: undefined }); } catch {}
  poster({ resultat: data.tests ? await verifierJs(data.source, data.tests) : await executerJs(data.source) });
};`;
  const coeur = await (await fetch(base + "bac/coeur-js.js")).text();
  const w = new Worker(URL.createObjectURL(new Blob([coeur, suite], { type: "text/javascript" })));
  const r = attendre(w);
  w.postMessage(demande);
  try { return (await chrono(ms, r, () => {})).resultat; } finally { w.terminate(); }
}

let file = Promise.resolve();
addEventListener("message", (ev) => {
  if (ev.source !== parent) return;
  const { id, moteur, demande, ms = 6000 } = ev.data || {};
  if (!id) return;
  file = file.then(async () => {
    try {
      const r = moteur === "preparer" ? await preparer() : moteur === "js" ? await javascript(demande, ms) : await python(demande, ms);
      parent.postMessage({ id, resultat: r ?? true }, "*");
    } catch (e) { parent.postMessage({ id, panne: e.message }, "*"); }
  });
});
parent.postMessage({ bac: "pret" }, "*");
