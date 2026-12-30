import { Fragment, useEffect, useState, type ReactNode } from "react";
import { PERSOS, type Perso } from "../contenu/monde";
import { nomAffiche, useEtat } from "../coeur/etat";
import { Sprite } from "./sprites";

/** Mini-markdown rendu en éléments React : jamais de HTML injecté. */
function enLigne(t: string): ReactNode[] {
  return t.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((x, i) => (x.length > 2 && x.startsWith("`") ? <code key={i}>{x.slice(1, -1)}</code> : x.length > 4 && x.startsWith("**") ? <strong key={i}>{x.slice(2, -2)}</strong> : <Fragment key={i}>{x}</Fragment>));
}
export function Md({ children }: { children: string }) {
  return <>{children.split(/\n\n+/).map((bloc, i) => {
    const l = bloc.split("\n"), k = l.findIndex((x) => x.startsWith("- "));
    if (k < 0) return <p key={i}>{enLigne(l.join(" "))}</p>;
    return <Fragment key={i}>{k > 0 && <p>{enLigne(l.slice(0, k).join(" "))}</p>}<ul>{l.slice(k).filter((x) => x.startsWith("- ")).map((x, j) => <li key={j}>{enLigne(x.slice(2))}</li>)}</ul></Fragment>;
  })}</>;
}
/** Un cours découpé : on avance paragraphe par paragraphe au lieu de faire défiler un mur de texte. */
export function Cartes({ texte }: { texte: string }) {
  const morceaux = texte.split(/\n\n+/).reduce<string[]>((r, b) => { const d = r[r.length - 1]; if (d && (d + b).length < 330 && !b.startsWith("- ")) r[r.length - 1] = d + "\n\n" + b; else if (d && b.startsWith("- ") && d.length < 330) r[r.length - 1] = d + "\n\n" + b; else r.push(b); return r; }, []);
  const [n, setN] = useState(1);
  return <div className="cartes">
    {morceaux.slice(0, n).map((m, i) => <div key={i} className="carte-cours"><Md>{m}</Md></div>)}
    {n < morceaux.length && <button className="bouton discret" onClick={() => setN(n + 1)}>Continuer ({morceaux.length - n} de plus)</button>}
  </div>;
}
export function Bulle({ qui, children, taille = 64 }: { qui: Perso; children: ReactNode; taille?: number }) {
  return <div className="bulle"><div className="bulle-portrait"><Sprite qui={qui} taille={taille} /></div><div className="bulle-texte"><strong style={{ color: PERSOS[qui].couleur }}>{PERSOS[qui].nom}</strong><div>{children}</div></div></div>;
}
export function Dit({ texte }: { texte: string }) { const e = useEtat(); const n = nomAffiche(e); return <>{texte.replace(/^\{nom\}/, n[0].toUpperCase() + n.slice(1)).replaceAll("{nom}", n)}</>; }
export function Jauge({ part, titre, couleur }: { part: number; titre: string; couleur?: string }) {
  const p = Math.round(Math.max(0, Math.min(1, part)) * 100);
  return <div className="jauge" role="progressbar" aria-label={titre} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}><div style={{ width: p + "%", background: couleur }} /></div>;
}
export function Verrou({ children }: { children: ReactNode }) { return <span className="verrou"><svg viewBox="0 0 8 8" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h4v1h1v2h1v5H0V3h1V1h1zM2 1v2h4V1zM3 5v2h2V5z" fillRule="evenodd" /></svg>{children}</span>; }
export function Titre({ children, sous }: { children: ReactNode; sous?: ReactNode }) {
  useEffect(() => { if (typeof children === "string") document.title = children + " - Amorce"; }, [children]);
  return <header className="titre"><h1>{children}</h1>{sous && <p>{sous}</p>}</header>;
}
export const attraper = (f: () => Promise<void>, dire: (m: string) => void) => { f().catch((e: Error) => dire(e.message)); };
