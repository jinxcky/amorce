// Affiche la page de l'élève dans une seconde iframe isolée, puis y lance les tests.
let courant = null, cadre = null;
const politique = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; form-action 'none'">`;
const outil = `
addEventListener("error", (e) => parent.postMessage({ incident: e.message }, "*"));
window.preuve = (t) => parent.postMessage({ preuve: String(t ?? "") }, "*");
window.alert = (t) => { window.preuve(t); };
addEventListener("submit", (e) => {
  if (e.defaultPrevented) return;
  e.preventDefault();
  const f = e.target, corps = Object.fromEntries([...new FormData(f, e.submitter)].map(([k, v]) => [k, String(v)]));
  const methode = (f.getAttribute("method") || "GET").toUpperCase(), action = f.getAttribute("action") || "/";
  parent.postMessage({ aller: methode === "GET" ? { methode, chemin: action + "?" + new URLSearchParams(corps) } : { methode, chemin: action, corps } }, "*");
});
addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a[href]"), h = a && a.getAttribute("href");
  if (!a || h.startsWith("#")) return;
  e.preventDefault();
  parent.postMessage({ aller: { methode: "GET", chemin: h } }, "*");
});
addEventListener("message", async (ev) => {
  if (ev.source !== parent || !ev.data.tests) return;
  const bilan = [];
  for (const t of ev.data.tests) {
    const exiger = (ok, m) => { if (!ok) { const e = new Error(m); e.exigence = true; throw e; } };
    const style = (s, p) => { const n = document.querySelector(s); exiger(n, "Je ne trouve pas l'élément " + s + "."); return getComputedStyle(n)[p]; };
    try { await (Object.getPrototypeOf(async function(){}).constructor)("exiger", "style", "source", t.code)(exiger, style, ev.data.source); bilan.push({ nom: t.nom, ok: true, message: "" }); }
    catch (e) { bilan.push({ nom: t.nom, ok: false, message: e.exigence ? e.message : e.name + " : " + e.message }); }
  }
  parent.postMessage({ bilan }, "*");
});`;
addEventListener("message", (ev) => {
  if (ev.source === parent && ev.data && ev.data.id) {
    const { id, html, tests } = ev.data;
    courant = id;
    cadre?.remove();
    cadre = document.createElement("iframe");
    cadre.sandbox = "allow-scripts allow-forms";
    cadre.title = "Résultat de ta page";
    cadre.srcdoc = `<!doctype html><html lang="fr"><head><meta charset="utf-8">${politique}<script>${outil}<\/script></head><body>${html}</body></html>`;
    cadre.onload = () => tests ? cadre.contentWindow.postMessage({ tests, source: html }, "*") : parent.postMessage({ id, resultat: true }, "*");
    document.body.append(cadre);
  } else if (cadre && ev.source === cadre.contentWindow && ev.data) {
    if (ev.data.bilan) parent.postMessage({ id: courant, resultat: ev.data.bilan }, "*");
    if (ev.data.aller) parent.postMessage({ id: courant, aller: ev.data.aller }, "*");
    if ("preuve" in ev.data) parent.postMessage({ id: courant, preuve: ev.data.preuve }, "*");
    if (ev.data.incident) parent.postMessage({ id: courant, incident: String(ev.data.incident) }, "*");
  }
});
parent.postMessage({ bac: "pret" }, "*");
