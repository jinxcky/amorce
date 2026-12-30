import type { ReactNode } from "react";
import { consigner, lire, noter, useEtat } from "../coeur/etat";
import type { Perso } from "../contenu/monde";
import { Bulle, Titre } from "../ui/communs";
export const reussir = (id: string) => { consigner("essai", "lab:" + id, { ok: true }); if (!lire("lab:" + id)?.fait) noter("lab:" + id, { fait: new Date().toISOString() }); };
export function Cadre({ id, titre, qui, mission, ok, retenir, children }: { id: string; titre: string; qui: Perso; mission: ReactNode; ok: boolean; retenir: ReactNode; children: ReactNode }) {
  const fait = !!useEtat().carnet["lab:" + id]?.fait;
  return <><Titre>{titre}</Titre><div className="pile"><Bulle qui={qui}>{mission}</Bulle>{children}<div aria-live="polite">{(ok || fait) && <div className="bloc"><p className="bon"><strong>{ok ? "Objectif atteint." : "Déjà réussi."}</strong></p>{retenir}<a className="bouton" href="#/laboratoire">Retour au laboratoire</a></div>}</div></div></>;
}
