import { useEffect, useRef, useState } from "react";
import { noter, useEtat } from "../coeur/etat";
import { PALIERS, serie, type Serie } from "../coeur/serie";
import { Rappel } from "./rappel";
import { Jauge } from "./communs";
const F = ["...a....", "...aa...", "..aaa.a.", ".aabaaa.", ".abbbaa.", "aabcbbaa", "aabccbaa", ".abccba.", "..aaaa.."];
const TEINTES = [["#f0956a", "#f5b83d", "#fff1b8"], ["#f5b83d", "#ffe08a", "#ffffff"], ["#58d3a8", "#a5f0d3", "#ffffff"], ["#7cc7f5", "#c3e8ff", "#ffffff"], ["#b9a8fa", "#e0d8ff", "#ffffff"]];
/** La flamme change de couleur à 7, 14, 30 et 100 jours. */
export function Flamme({ n, vive, taille = 28 }: { n: number; vive: boolean; taille?: number }) {
  const t = vive ? TEINTES[[7, 14, 30, 100].filter((p) => n >= p).length] : ["#5a6599", "#7a85b5", "#98a2cc"];
  return <svg className={vive ? "flamme vive" : "flamme"} viewBox="0 0 8 9" width={taille} height={taille * 1.125} shapeRendering="crispEdges" aria-hidden="true">{F.flatMap((l, y) => [...l].map((p, x) => p !== "." && <rect key={x + "-" + y} x={x} y={y} width="1.02" height="1.02" fill={t["abc".indexOf(p)]} />))}</svg>;
}
const j = (n: number) => `${n} jour${n > 1 ? "s" : ""}`;
const phrase = (s: Serie) => s.valide ? (s.n === 1 ? "Premier jour allumé. Reviens demain pour le deuxième." : `C'est bon pour aujourd'hui. Demain, ça fera ${s.n + 1}.`) : s.n ? `Encore ${s.reste} minute${s.reste > 1 ? "s" : ""} ou un exercice réussi, et ça fera ${s.n + 1}.` : `Cinq minutes ou un exercice réussi suffisent pour l'allumer.${s.record > 1 ? ` Ton record de ${s.record} jours reste à toi.` : ""}`;

/** Dans la barre du haut, avec un message au moment où le jour est validé. */
export function SerieBarre() {
  const { carnet, pret, reglages } = useEtat(), s = serie(carnet), avant = useRef<boolean | null>(null), [fete, setFete] = useState("");
  useEffect(() => {
    if (!pret) return; const etait = avant.current; avant.current = s.valide; if (etait !== false || !s.valide) return;
    setFete(PALIERS.includes(s.n) ? `${j(s.n)} de suite. Palier atteint !` : s.n === 1 ? "Flamme allumée !" : `${j(s.n)} de suite !`); const m = setTimeout(() => setFete(""), 7000); return () => clearTimeout(m);
  }, [s.valide, pret]);
  if (reglages.serie === false) return null;
  return <a className="serie-barre" href="#/base" aria-label={`Série : ${j(s.n)}. ${phrase(s)}`}><Flamme n={s.n} vive={s.valide} taille={22} /><strong>{s.n}</strong><span role="status">{fete && <span className="fete">{fete}</span>}</span></a>;
}
/** Annonce montrée une seule fois, à quelqu'un qui jouait déjà avant l'arrivée de la série. */
export function Nouveaute() {
  const { carnet: c, pret, profil, reglages } = useEtat(), s = serie(c);
  if (!pret || profil?.role === "parent" || reglages.serie === false || c["nv:rappel"]?.vu || !Object.keys(c).some((k) => /^(se|ex|rb|bd|lab):/.test(k))) return null;
  const connue = !!c["nv:serie"]?.vu, vu = () => { noter("nv:serie", { vu: true }); noter("nv:rappel", { vu: true }); };
  return <aside className="nouveaute" aria-label="Nouveauté"><Flamme n={Math.max(1, s.n)} vive taille={56} /><div><h2>{connue ? "Nouveau : ton rappel" : "Nouveau : ta flamme"}</h2><p>{connue ? "Tu peux recevoir une notification par jour pour ne pas oublier ta flamme. C'est toi qui choisis l'heure." : <>Chaque jour où tu joues cinq minutes ou réussis un exercice, elle grandit. {s.n ? `Tes jours déjà joués comptent : tu en es à ${s.n}.` : "Elle attend son premier jour."} Un oubli ? Un bouclier te protège. Tu peux aussi choisir l'heure d'un rappel.</>}</p><div className="rang"><a className="bouton fort" href="#/base" onClick={vu}>{connue ? "Choisir l'heure" : "Voir ma flamme"}</a><button className="bouton" onClick={vu}>Compris</button></div></div></aside>;
}
export function SerieBloc() {
  const { carnet, reglages } = useEtat(), s = serie(carnet); if (reglages.serie === false) return null;
  const bas = [0, ...PALIERS].findLast((p) => p <= s.n) ?? 0;
  return <section className="bloc serie"><div className="serie-tete"><Flamme n={s.n} vive={s.valide} taille={72} /><div><h2>{s.n ? `${j(s.n)} de suite` : "Allume ta flamme"}</h2><p>{phrase(s)}</p></div></div>
    <ol className="jours7">{s.semaine.map((x) => { const d = new Date(x.j + "T12:00"); return <li key={x.j} className={x.etat}><span>{d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</span><i aria-hidden="true">{x.etat === "fait" ? <Flamme n={s.n} vive taille={20} /> : x.etat === "bouclier" ? "B" : ""}</i><small className="lecteur">{{ fait: "validé", bouclier: "protégé par un bouclier", vide: "pas joué", aujourdhui: "à faire" }[x.etat]}</small></li>; })}</ol>
    <Jauge part={(s.n - bas) / (s.prochain - bas)} titre={`Vers ${s.prochain} jours`} couleur="var(--cuivre)" />
    <p className="douce" style={{ marginTop: 12 }}>Prochain palier : {s.prochain} jours. Record : {j(s.record)}. Boucliers : {s.boucliers} sur 2. Un bouclier protège un jour oublié, et tu en gagnes un tous les 5 jours.</p><Rappel /></section>;
}
