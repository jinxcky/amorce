// Tout ce qui montre un résultat : console, dessin, blocs, page web, tableau, pas à pas.
import { useEffect, useMemo, useRef, useState } from "react";
import type { Bilan, Etape, Execution, Requete, Trait } from "../coeur/bac";
import { expliquer } from "../coeur/mentor";
import type { Test } from "../coeur/format";
import { Voxel, type Bloc } from "./voxel";

export function Dessin({ traits }: { traits: Trait[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const x = cv.getContext("2d")!, xs = traits.flatMap((t) => [t[0], t[2]]), ys = traits.flatMap((t) => [t[1], t[3]]);
    const min = [Math.min(...xs), Math.min(...ys)], max = [Math.max(...xs), Math.max(...ys)];
    const k = Math.min((cv.width - 40 * dpr) / Math.max(1, max[0] - min[0]), (cv.height - 40 * dpr) / Math.max(1, max[1] - min[1]), 2 * dpr);
    const px = (v: number) => cv.width / 2 + (v - (min[0] + max[0]) / 2) * k, py = (v: number) => cv.height / 2 - (v - (min[1] + max[1]) / 2) * k;
    x.lineCap = "round";
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches, pas = calme ? traits.length : Math.max(1, Math.ceil(traits.length / 70));
    let i = 0, id = 0;
    const suite = () => { for (const f = Math.min(traits.length, i + pas); i < f; i++) { const t = traits[i]; x.strokeStyle = t[4]; x.lineWidth = t[5] * Math.max(1, k * 0.7); x.beginPath(); x.moveTo(px(t[0]), py(t[1])); x.lineTo(px(t[2]), py(t[3])); x.stroke(); } if (i < traits.length) id = requestAnimationFrame(suite); };
    suite();
    return () => cancelAnimationFrame(id);
  }, [traits]);
  return <canvas ref={ref} className="dessin" role="img" aria-label={`Dessin de ${traits.length} traits`} />;
}
export function blocsDepuis(texte: string): Bloc[] {
  const r = new Map<string, Bloc>();
  for (const m of texte.matchAll(/^setblock ~(-?\d*) ~(-?\d*) ~(-?\d*) (?:minecraft:)?(\w+)/gm)) { if (r.size > 5000) break; const [x, y, z] = [m[1], m[2], m[3]].map((n) => Number(n || 0)); r.set(`${x},${y},${z}`, [x, z, y, m[4]]); }
  return [...r.values()];
}
export function Sortie({ r, entrees, saisir }: { r: Execution | null; entrees?: string[]; saisir?: (t: string) => void }) {
  const [t, setT] = useState(""), champ = useRef<HTMLInputElement>(null);
  const blocs = useMemo(() => blocsDepuis(r?.sortie ?? ""), [r]);
  useEffect(() => { if (r?.attend && entrees?.length) champ.current?.focus(); }, [r, entrees]);
  if (!r) return <pre className="console douce">Le résultat s'affichera ici.</pre>;
  return <div className="pile">
    {!!r.dessin?.length && <Dessin traits={r.dessin} />}
    {!!blocs.length && <div style={{ height: 320 }}><Voxel blocs={blocs} titre={`Construction de ${blocs.length} blocs`} /></div>}
    {r.colonnes ? !r.erreur && (r.vide ? <p className="note">Requête exécutée. Elle ne renvoie pas de tableau.</p> : <Tableau colonnes={r.colonnes} lignes={r.lignes!} />)
      : (r.sortie || (!r.erreur && !r.dessin?.length) || r.attend) && <pre className="console" aria-live="polite">{r.sortie || (r.attend ? "" : "Le programme est allé au bout, sans rien afficher.")}</pre>}
    {r.attend && saisir && <form className="saisie" onSubmit={(e) => { e.preventDefault(); saisir(t); setT(""); }}><input ref={champ} value={t} onChange={(e) => setT(e.target.value)} aria-label="Ta réponse au programme" placeholder="Ta réponse" autoComplete="off" /><button className="bouton">Entrer</button></form>}
    {!!r.alertes?.length && <div className="note"><strong>Le compilateur a un doute</strong><ul>{r.alertes.slice(0, 5).map((a, i) => <li key={i}>Ligne {a.ligne} : <span lang="en">{a.message}</span></li>)}</ul></div>}
    {r.fuites && !r.erreur && !r.attend && <p className="note"><strong>Fuite de mémoire.</strong> {r.fuites[0]} réservation{r.fuites[0] > 1 ? "s" : ""} sans <code>free</code>, soit {r.fuites[1]} octets perdus.</p>}
    {r.erreur && <Erreur s={r.erreur} />}
  </div>;
}
export function Erreur({ s }: { s: NonNullable<Execution["erreur"]> }) {
  const a = expliquer(s);
  return <div className="alerte" role="alert"><p><strong>{s.type}{s.ligne ? `, ligne ${s.ligne}` : ""}</strong> <span lang="en">{s.message}</span></p>{s.texte && <p><code>{s.texte}</code></p>}<p>{a.constat} <em>{a.question}</em></p></div>;
}
export function Tableau({ colonnes, lignes }: { colonnes: string[]; lignes: unknown[][] }) {
  return <div className="tableau" tabIndex={0}><table><thead><tr>{colonnes.map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody>{lignes.map((l, i) => <tr key={i}>{l.map((v, j) => <td key={j}>{v === null ? <em className="douce">NULL</em> : String(v)}</td>)}</tr>)}</tbody></table>{!lignes.length && <p style={{ padding: 12 }}>Aucune ligne.</p>}</div>;
}
export function ListeBilan({ b }: { b: Bilan[] }) {
  return <ul className="bilan" aria-live="polite">{b.map((x, i) => <li key={i} className={x.ok ? "ok" : ""}><strong className={x.ok ? "bon" : "mal"}>{x.ok ? "Réussi" : "À revoir"}</strong> {x.nom}{!x.ok && <small>{x.message}</small>}</li>)}</ul>;
}

export interface PriseApercu { verifier: (html: string, tests: Test[]) => Promise<Bilan[]> }
/** Page de l'élève, affichée dans une iframe isolée. Sert aussi à rendre les pages du terrain. */
export function Apercu({ html, prise, aller, preuve, titre = "Aperçu de la page", hauteur }: { html: string; prise?: React.RefObject<PriseApercu | null>; aller?: (r: Requete) => void; preuve?: (t: string) => void; titre?: string; hauteur?: number }) {
  const ref = useRef<HTMLIFrameElement>(null), [pret, setPret] = useState(false), [souci, setSouci] = useState(""), n = useRef(0);
  const attente = useRef<{ id: number; ok: (b: Bilan[]) => void } | null>(null), rappels = useRef({ aller, preuve });
  rappels.current = { aller, preuve };
  const envoyer = (h: string, tests?: Test[]) => { const id = ++n.current; setSouci(""); ref.current?.contentWindow?.postMessage({ id, html: h, tests }, "*"); return id; };
  useEffect(() => {
    const f = (ev: MessageEvent) => {
      if (ev.source !== ref.current?.contentWindow || !ev.data) return;
      const d = ev.data;
      if (d.bac === "pret") setPret(true);
      else if (d.id !== n.current) return;
      else if (d.incident) setSouci(String(d.incident));
      else if (d.aller) rappels.current.aller?.(d.aller);
      else if ("preuve" in d) rappels.current.preuve?.(d.preuve);
      else if (Array.isArray(d.resultat) && attente.current?.id === d.id) { attente.current!.ok(d.resultat); attente.current = null; }
    };
    addEventListener("message", f); return () => removeEventListener("message", f);
  }, []);
  useEffect(() => { if (!pret) return; const m = setTimeout(() => { if (!attente.current) envoyer(html); }, aller ? 0 : 350); return () => clearTimeout(m); }, [html, pret]);
  if (prise) prise.current = { verifier: (h, tests) => new Promise((ok) => {
    const lancer = () => { const id = envoyer(h, tests); attente.current = { id, ok }; setTimeout(() => { if (attente.current?.id === id) { attente.current = null; ok([{ nom: "Vérification", ok: false, message: "La page n'a pas répondu en 8 secondes. Une boucle infinie, peut-être ?" }]); } }, 8000); };
    if (pret) lancer(); else setTimeout(lancer, 1200);
  }) };
  return <div><iframe ref={ref} className="apercu" style={hauteur ? { height: hauteur } : undefined} sandbox="allow-scripts allow-forms" src={import.meta.env.BASE_URL + "bac/apercu.html"} title={titre} />{souci && <p className="alerte">Erreur dans la page : <span lang="en">{souci}</span></p>}</div>;
}

/** Pas à pas : ce que la machine retient après chaque ligne. */
export function PasAPas({ etapes, viser }: { etapes: Etape[]; viser: (l: number | null) => void }) {
  const [i, setI] = useState(0), [lecture, setLecture] = useState(false), e = etapes[i], avant = etapes[i - 1];
  useEffect(() => { setI(0); }, [etapes]);
  useEffect(() => { viser(etapes[i]?.ligne ?? null); }, [i, etapes]);
  useEffect(() => () => viser(null), []);
  useEffect(() => { if (!lecture) return; if (i >= etapes.length - 1) { setLecture(false); return; } const m = setTimeout(() => setI(i + 1), 850); return () => clearTimeout(m); }, [lecture, i, etapes]);
  if (!e) return null;
  const cases = (o: Record<string, string>, p?: Record<string, string>) => Object.entries(o).map(([k, v]) => <div key={k} className={!p || p[k] !== v ? "neuf" : ""}><b>{k}</b>{v}</div>);
  return <div className="pile">
    <div className="rang"><button className="bouton petit" disabled={!i} onClick={() => setI(i - 1)}>Reculer</button><button className="bouton petit" disabled={i >= etapes.length - 1} onClick={() => setI(i + 1)}>Avancer</button><button className="bouton petit discret" onClick={() => { if (i >= etapes.length - 1) setI(0); setLecture(!lecture); }}>{lecture ? "Pause" : "Lecture"}</button><span>Étape {i + 1} sur {etapes.length}{etapes.length >= 300 && " (arrêt à 300)"}</span></div>
    <input type="range" min={0} max={etapes.length - 1} value={i} onChange={(x) => setI(Number(x.target.value))} aria-label="Position dans l'exécution" />
    <p>{e.ligne ? <>La machine va exécuter la ligne <strong className="or">{e.ligne}</strong>{e.fonction && <> dans la fonction <code>{e.fonction}</code></>}.</> : "Le programme est terminé."}</p>
    <div><h3>Mémoire</h3><div className="memoire">{Object.keys(e.globales).length ? cases(e.globales, avant?.globales) : <span className="douce">Encore vide</span>}</div></div>
    {!!Object.keys(e.locales).length && <div><h3>Variables de {e.fonction}</h3><div className="memoire">{cases(e.locales, avant?.locales)}</div></div>}
    {e.sortie && <pre className="console">{e.sortie}</pre>}
  </div>;
}
