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

// C, C++ et Java : un compilateur gardé en mémoire (un seul à la fois), un travailleur neuf par exécution.
let atelier = null;
const travailleur = async () => new Worker(await enBlob("compilateur.js", "atelier-compile.js"));
async function compiler({ langage, source, entrees, tests }, ms) {
  const famille = langage === "java" ? "java" : "c";
  if (atelier?.famille !== famille) {
    atelier?.w.terminate(); atelier = null;
    const w = await travailleur(), r = attendre(w); w.postMessage({ base, langage: famille, compiler: true }); await r; atelier = { famille, w };
  }
  const r = attendre(atelier.w); atelier.w.postMessage({ langage, source });
  let c; try { c = (await chrono(90000, r, () => {})).resultat; } catch (e) { atelier.w.terminate(); atelier = null; throw e.message === "TEMPS" ? new Error("La compilation n'a pas abouti. Réessaie.") : e; }
  if (c.erreur) return tests ? [{ nom: "Compilation", ok: false, message: c.erreur.message, erreur: c.erreur }] : { sortie: "", attend: false, erreur: c.erreur, alertes: c.alertes };
  const courir = async (entree) => {
    const w = await travailleur();
    try {
      let suite; const pret = new Promise((ok, non) => { suite = new Promise((ok2, non2) => { w.onmessage = ({ data }) => { if (data.panne) { non(new Error(data.panne)); non2(new Error(data.panne)); } else if (data.pret) ok(); else ok2(data.resultat); }; w.onerror = (e) => { non(new Error(e.message)); non2(new Error(e.message)); }; }); });
      suite.catch(() => {}); w.postMessage({ base, langage: famille, code: c.code, entree }); await pret;
      return await chrono(ms, suite, () => {});
    } catch (e) { if (e.message !== "TEMPS") throw e; return { sortie: "", attend: false, erreur: { type: "TempsDépassé", message: "Le programme tournait encore, je l'ai arrêté.", ligne: null, texte: "" } }; }
    finally { w.terminate(); }
  };
  if (tests) return juger(tests, source, courir);
  return { ...(await courir(entreeDe(entrees))), alertes: c.alertes };
}

let file = Promise.resolve();
addEventListener("message", (ev) => {
  if (ev.source !== parent) return;
  const { id, moteur, demande, ms = 6000 } = ev.data || {};
  if (!id) return;
  file = file.then(async () => {
    try {
      const r = moteur === "preparer" ? await preparer() : moteur === "js" ? await javascript(demande, ms) : moteur === "compiler" ? await compiler(demande, ms) : await python(demande, ms);
      parent.postMessage({ id, resultat: r ?? true }, "*");
    } catch (e) { parent.postMessage({ id, panne: e.message }, "*"); }
  });
});
parent.postMessage({ bac: "pret" }, "*");
