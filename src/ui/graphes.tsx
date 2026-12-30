// Graphiques : une seule teinte par graphique, valeurs lisibles au survol, au clavier et dans un tableau.
import { useId, useState } from "react";
const jour = (t: number) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
export function Courbe({ titre, points, unite, note }: { titre: string; points: { t: number; v: number }[]; unite: string; note?: string }) {
  const [i, setI] = useState<number | null>(null), id = useId(), L = 380, H = 180, g = 44, b = 26, max = Math.max(4, ...points.map((p) => p.v)), pas = Math.max(1, Math.ceil(max / 4 / 10 ** Math.floor(Math.log10(max / 4))) * 10 ** Math.floor(Math.log10(max / 4))), haut = Math.ceil(max / pas) * pas;
  const x = (k: number) => g + (k / Math.max(1, points.length - 1)) * (L - g - 14), y = (v: number) => 12 + (1 - v / haut) * (H - b - 12), sel = i ?? points.length - 1, p = points[sel];
  if (points.length < 2) return null;
  return <figure className="graphe"><figcaption id={id}>{titre}</figcaption><p className="valeur" aria-live="polite"><strong>{p.v}</strong> {unite}, {i === null ? "aujourd'hui" : "le " + jour(p.t)}</p>
    <svg viewBox={`0 0 ${L} ${H}`} role="slider" tabIndex={0} aria-labelledby={id} aria-valuemin={0} aria-valuemax={points.length - 1} aria-valuenow={sel} aria-valuetext={`${p.v} ${unite}, ${jour(p.t)}`} onKeyDown={(e) => { if (e.key === "ArrowLeft") { e.preventDefault(); setI(Math.max(0, sel - 1)); } if (e.key === "ArrowRight") { e.preventDefault(); setI(Math.min(points.length - 1, sel + 1)); } }} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(points.length - 1, Math.round((((e.clientX - r.left) / r.width) * L - g) / (L - g - 14) * (points.length - 1))))); }} onPointerLeave={() => setI(null)}>
      {Array.from({ length: haut / pas + 1 }, (_, k) => k * pas).map((v) => <g key={v}><line x1={g} x2={L - 14} y1={y(v)} y2={y(v)} stroke="#ffffff1f" /><text x={g - 8} y={y(v) + 5} textAnchor="end" fontSize={14}>{v}</text></g>)}
      <polyline points={points.map((q, k) => `${x(k)},${y(q.v)}`).join(" ")} fill="none" stroke="#7cc7f5" strokeWidth={2.5} strokeLinejoin="round" />
      <line x1={x(sel)} x2={x(sel)} y1={12} y2={H - b} stroke="#ffffff55" /><circle cx={x(sel)} cy={y(p.v)} r={5.5} fill="#7cc7f5" stroke="#283260" strokeWidth={2} />
      <text x={g} y={H - 6} fontSize={14}>{jour(points[0].t)}</text><text x={L - 14} y={H - 6} fontSize={14} textAnchor="end">{jour(points.at(-1)!.t)}</text></svg>
    {note && <p className="douce">{note}</p>}<Table tete={["Date", unite]} lignes={points.map((q) => [jour(q.t), q.v])} /></figure>;
}
export function BarresH({ titre, lignes, note }: { titre: string; lignes: { nom: string; v: number; texte: string; lien?: string }[]; note?: string }) {
  const max = Math.max(1, ...lignes.map((l) => l.v));
  if (!lignes.length) return <figure className="graphe"><figcaption>{titre}</figcaption><p className="douce">Pas encore de données sur cette période.</p></figure>;
  return <figure className="graphe"><figcaption>{titre}</figcaption><ul className="barres-h">{lignes.map((l) => <li key={l.nom}><span>{l.lien ? <a href={l.lien}>{l.nom}</a> : l.nom}</span><i aria-hidden="true"><b style={{ width: (l.v / max) * 100 + "%" }} /></i><span>{l.texte}</span></li>)}</ul>{note && <p className="douce">{note}</p>}</figure>;
}
/** Colonnes dans le temps. La partie pleine est ce qui a réussi, la partie rayée le reste des tentatives. */
export function Colonnes({ titre, items, noms, unite, note }: { titre: string; items: { nom: string; v: number; w?: number }[]; noms?: [string, string]; unite: string; note?: string }) {
  const [i, setI] = useState<number | null>(null), max = Math.max(1, ...items.map((x) => x.v + (x.w ?? 0))), s = i === null ? null : items[i], tv = items.reduce((a, x) => a + x.v, 0), tw = items.reduce((a, x) => a + (x.w ?? 0), 0);
  return <figure className="graphe"><figcaption>{titre}</figcaption><p className="valeur" aria-live="polite">{s ? `${s.nom} : ` : "Sur la période : "}<strong>{s ? s.v : tv}</strong> {noms ? noms[0] : unite}{noms && <>, <strong>{s ? s.w ?? 0 : tw}</strong> {noms[1]}</>}</p>{noms && <p className="legende"><i className="plein" />{noms[0]}<i className="raye" />{noms[1]}</p>}
    <div className="colonnes-t" onPointerLeave={() => setI(null)}>{items.map((x, k) => <button key={k} type="button" onPointerEnter={() => setI(k)} onFocus={() => setI(k)} onClick={() => setI(k)} aria-label={`${x.nom} : ${x.v} ${noms?.[0] ?? unite}${noms ? `, ${x.w ?? 0} ${noms[1]}` : ""}`}>{!!x.w && <i className="raye" style={{ height: ((x.w ?? 0) / max) * 100 + "%" }} />}<i className="plein" style={{ height: (x.v / max) * 100 + "%" }} /></button>)}</div><div className="axe"><span>{items[0]?.nom}</span><span>{items.at(-1)?.nom}</span></div>{note && <p className="douce">{note}</p>}<Table tete={["Période", noms?.[0] ?? unite, ...(noms ? [noms[1]] : [])]} lignes={items.map((x) => [x.nom, x.v, ...(noms ? [x.w ?? 0] : [])])} /></figure>;
}
function Table({ tete, lignes }: { tete: string[]; lignes: (string | number)[][] }) { return <details><summary>Voir les chiffres</summary><table className="simple"><thead><tr>{tete.map((t) => <th key={t}>{t}</th>)}</tr></thead><tbody>{lignes.map((l, i) => <tr key={i}>{l.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table></details>; }
/** Regroupe des dates par jour, par semaine ou par mois selon la durée affichée. */
export function decouperTemps(depuis: number, fin = Date.now()) {
  const n = (fin - depuis) / 864e5, pas = n <= 14 ? "jour" : n <= 120 ? "semaine" : "mois", r: { debut: number; fin: number; nom: string }[] = [], d = new Date(depuis); d.setHours(0, 0, 0, 0);
  if (pas === "semaine") d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); if (pas === "mois") d.setDate(1);
  while (+d <= fin) { const a = +d; if (pas === "jour") d.setDate(d.getDate() + 1); else if (pas === "semaine") d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1); r.push({ debut: a, fin: +d, nom: pas === "mois" ? new Date(a).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }) : (pas === "semaine" ? "sem. du " : "") + jour(a) }); }
  return r;
}
export const duree = (s: number) => (s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, "0")}`);
/** « 1 projet », « 3 projets » : accorde chaque mot donné. */
export const nb = (n: number, mots: string) => `${n} ${n > 1 ? mots.split(" ").map((m) => (/[sx]$/.test(m) ? m : m + "s")).join(" ") : mots}`;
