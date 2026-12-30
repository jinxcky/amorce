import { useEffect, useState } from "react";
import { Cadre, reussir } from "./commun";

const D0 = [5, 2, 7, 1, 6, 3];
export const inversions = (t: number[]) => t.reduce((s, x, i) => s + t.slice(i + 1).filter((y) => y < x).length, 0);
export function etapesTri(t0: number[], fusion: boolean) {
  const t = [...t0], e: { t: number[]; v: number[]; c: number }[] = []; let c = 0;
  if (!fusion) for (let i = 0; i < t.length; i++) { let m = i; for (let j = i + 1; j < t.length; j++) { c++; if (t[j] < t[m]) m = j; e.push({ t: [...t], v: [m, j], c }); } [t[i], t[m]] = [t[m], t[i]]; }
  else for (let w = 1; w < t.length; w *= 2) for (let g = 0; g < t.length; g += 2 * w) { const a = t.slice(g, g + w), b = t.slice(g + w, g + 2 * w); for (let k = g; a.length || b.length; k++) { if (a.length && b.length) c++; const x = !b.length || (a.length && a[0] <= b[0]) ? a.shift()! : b.shift()!; t[k] = x; const r = [...a, ...b]; r.forEach((y, z) => (t[k + 1 + z] = y)); e.push({ t: [...t], v: [k], c }); } }
  e.push({ t: [...t], v: [], c }); return e;
}
export function Tri() {
  const [t, setT] = useState(D0), [n, setN] = useState(0), trie = t.every((x, i) => !i || t[i - 1] <= x), min = inversions(D0), ok = trie && n === min;
  const [algo, setAlgo] = useState<{ e: ReturnType<typeof etapesTri>; i: number } | null>(null), [taille, setTaille] = useState(32);
  useEffect(() => { if (ok) reussir("tri"); }, [ok]);
  useEffect(() => { if (!algo || algo.i >= algo.e.length - 1) return; const m = setTimeout(() => setAlgo({ ...algo, i: Math.min(algo.e.length - 1, algo.i + Math.ceil(algo.e.length / 160)) }), 30); return () => clearTimeout(m); }, [algo]);
  const jouer = (f: boolean) => { let g = 11; setAlgo({ i: 0, e: etapesTri(Array.from({ length: taille }, () => ((g = (g * 48271) % 2147483647) % 97) + 3), f) }); }, a = algo?.e[algo.i];
  return <Cadre id="tri" titre="Ranger vite" qui="kilo" ok={ok} mission={<p>Range ces six blocs du plus petit au plus grand, en échangeant seulement deux voisins à la fois. Moi, je l'ai fait en {min} échanges. On ne peut pas faire mieux. Vas-y, essaie.</p>}
    retenir={<p>Chaque échange ne corrige qu'une seule inversion, d'où ce minimum. Compare ensuite les deux machines : avec le double de blocs, le tri par sélection fait environ quatre fois plus de comparaisons, le tri fusion un peu plus du double seulement. C'est exactement l'arme qu'il te faut contre l'Hydre.</p>}>
    <div className="bloc"><div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 170 }}>{t.map((x, i) => <div key={i} style={{ flex: 1, height: x * 13 + "%", background: trie ? "var(--vert)" : "var(--bleu)", color: "#12182e", textAlign: "center", fontWeight: 700 }}>{x}</div>)}</div><div style={{ display: "flex", gap: 6, padding: "8px 8%" }}>{t.slice(1).map((_, i) => <button key={i} className="bouton petit" style={{ flex: 1, minWidth: 0, padding: "7px 2px 9px" }} aria-label={`Échanger ${t[i]} et ${t[i + 1]}`} onClick={() => { const y = [...t]; [y[i], y[i + 1]] = [y[i + 1], y[i]]; setT(y); setN(n + 1); }}>⇄</button>)}</div><p>{n} échange{n > 1 ? "s" : ""}. {trie && n > min && "Rangé, mais Kilo est encore devant."} <button className="bouton petit discret" onClick={() => { setT(D0); setN(0); }}>Recommencer</button></p></div>
    <div className="bloc"><h2>Deux machines, un même tas</h2><div className="rang"><label>Nombre de blocs<select value={taille} onChange={(e) => { setTaille(Number(e.target.value)); setAlgo(null); }}><option>16</option><option>32</option><option>64</option></select></label><button className="bouton" onClick={() => jouer(false)}>Tri par sélection</button><button className="bouton" onClick={() => jouer(true)}>Tri fusion</button></div>{a && <><div className="barres" style={{ marginTop: 16 }}>{a.t.map((x, i) => <div key={i} className={a.v.includes(i) ? "vif" : algo!.i === algo!.e.length - 1 ? "fini" : ""} style={{ height: x + "%" }} />)}</div><p>{a.c} comparaisons</p></>}</div>
  </Cadre>;
}

interface Noeud { v: number; g?: Noeud; d?: Noeud }
const inserer = (n: Noeud | undefined, v: number): Noeud => (!n ? { v } : v < n.v ? { ...n, g: inserer(n.g, v) } : v > n.v ? { ...n, d: inserer(n.d, v) } : n);
export const hauteur = (n?: Noeud): number => (n ? 1 + Math.max(hauteur(n.g), hauteur(n.d)) : 0);
export const planter = (l: number[]) => l.reduce<Noeud | undefined>((a, v) => inserer(a, v), undefined);
export function Arbre() {
  const [l, setL] = useState<number[]>([]), [ch, setCh] = useState<number | null>(null), tous = [10, 20, 30, 40, 50, 60, 70], a = planter(l), h = hauteur(a), ok = l.length === 7 && h === 3, vus = new Set<number>();
  if (ch !== null) for (let n = a; n; n = ch < n.v ? n.g : n.d) { vus.add(n.v); if (n.v === ch) break; }
  useEffect(() => { if (ok) reussir("arbre"); }, [ok]);
  const tracer = (n: Noeud, x: number, y: number, w: number): React.ReactNode => <g key={n.v}>{[[n.g, x - w], [n.d, x + w]].map(([f, fx], i) => f ? <line key={i} x1={x} y1={y} x2={fx as number} y2={y + 46} stroke="#6474b8" strokeWidth={3} /> : null)}{n.g && tracer(n.g, x - w, y + 46, w / 2)}{n.d && tracer(n.d, x + w, y + 46, w / 2)}<rect x={x - 17} y={y - 15} width={34} height={30} fill={vus.has(n.v) ? "#f5b83d" : "#6876a8"} /><text x={x} y={y + 6} fontSize={15} textAnchor="middle" style={{ fill: vus.has(n.v) ? "#12182e" : "#fff" }}>{n.v}</text></g>;
  return <Cadre id="arbre" titre="L'arbre de recherche" qui="taxa" ok={ok} mission={<p>Chaque bloc plus petit va à gauche, chaque bloc plus grand à droite. Place les sept blocs pour obtenir l'arbre le plus bas possible. L'ordre dans lequel tu les poses change tout.</p>}
    retenir={<p>Avec un arbre équilibré de trois étages, trois questions suffisent pour trouver un bloc parmi sept, vingt pour un million. Posés dans l'ordre croissant, les blocs forment une simple file et l'arbre ne sert plus à rien. Les bases de données utilisent des arbres qui se rééquilibrent tout seuls.</p>}>
    <div className="deux"><div className="pile"><div className="rang">{tous.map((v) => <button key={v} className="bouton" disabled={l.includes(v)} onClick={() => { setL([...l, v]); setCh(null); }}>{v}</button>)}</div><p>Hauteur : <strong>{h}</strong> étage{h > 1 ? "s" : ""}</p><button className="bouton discret" onClick={() => { setL([]); setCh(null); }}>Tout reprendre</button>{l.length === 7 && <div><p>Chercher un bloc :</p><div className="rang">{tous.map((v) => <button key={v} className="bouton petit" onClick={() => setCh(v)}>{v}</button>)}</div>{ch !== null && <p aria-live="polite">{vus.size} question{vus.size > 1 ? "s" : ""} pour trouver {ch}.</p>}</div>}</div><svg className="reseau" viewBox="0 0 560 350" role="img" aria-label={`Arbre de hauteur ${h}`}>{a ? tracer(a, 280, 30, 130) : <text x={280} y={170} textAnchor="middle" fontSize={17}>Pose un premier bloc</text>}</svg></div>
  </Cadre>;
}
