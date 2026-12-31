// L'assistant IA : visible seulement si le parent l'a ouvert, et sur l'hébergement qui le fait tourner.
import { useState } from "react";
import type { Exo } from "../coeur/format";
import { client, useEtat } from "../coeur/etat";
import { Md } from "./communs";
export function Assistant({ exo, cible, code, erreur }: { exo: Exo; cible: string; code: string; erreur: string }) {
  const { profil, reglages } = useEtat(), [q, setQ] = useState(""), [l, setL] = useState<[string, string][]>([]), [occupe, setOccupe] = useState(false), [souci, setSouci] = useState("");
  if (profil?.role !== "eleve" || reglages.mentor !== true || import.meta.env.BASE_URL !== "/") return null;
  const demander = async () => {
    setOccupe(true); setSouci("");
    try {
      const { data } = await client.auth.getSession(), r = await fetch("/api/mentor", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (data.session?.access_token ?? "") }, body: JSON.stringify({ cible, question: q.trim(), consigne: exo.consigne.slice(0, 2500), langage: exo.langage, code: code.slice(0, 6000), erreur: erreur.slice(0, 900) }) });
      const o = await r.json() as { reponse?: string; souci?: string }; if (o.reponse) { setL([...l, [q.trim(), o.reponse]]); setQ(""); } else setSouci(o.souci ?? "L'assistant ne répond pas.");
    } catch { setSouci("L'assistant ne répond pas. Les indices, eux, sont toujours là."); } finally { setOccupe(false); }
  };
  return <details className="bloc assistant"><summary>Poser une question à l'assistant</summary>
    <p className="douce">C'est une intelligence artificielle : elle peut se tromper, alors vérifie. Elle reçoit ta question et ton programme. Ton parent peut lire l'échange. N'écris ni nom, ni adresse, ni mot de passe.</p>
    <div aria-live="polite">{l.map(([a, b], i) => <div key={i}><p><strong>{a}</strong></p><div className="note"><Md>{b}</Md></div></div>)}</div>
    <form onSubmit={(e) => { e.preventDefault(); if (q.trim() && !occupe) void demander(); }}><label>Ta question<input value={q} maxLength={300} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label><div className="outils"><button className="bouton" disabled={occupe || !q.trim()}>{occupe ? "Il lit ton programme" : "Demander"}</button></div></form>{souci && <p className="alerte" role="status">{souci}</p>}</details>;
}
