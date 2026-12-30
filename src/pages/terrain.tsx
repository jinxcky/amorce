import { useEffect, useRef, useState } from "react";
import { MISSIONS, type Mission } from "../contenu";
import { terrainOuvert } from "../coeur/progression";
import { consigner, lire, noter, useEtat } from "../coeur/etat";
import { secondesActives } from "../coeur/temps";
import { verifierWeb, web, type Bilan, type Reponse, type Requete, type Souci } from "../coeur/bac";
import { Apercu, Erreur, ListeBilan } from "../ui/sorties";
import { EditeurVue } from "../ui/exercice";
import { Bulle, Md, Titre } from "../ui/communs";

const REGLES = ["Je n'essaie ces techniques que sur le Phare, qui est fictif, ou sur une machine à moi.", "Tester le site ou le compte de quelqu'un sans son accord écrit est interdit par la loi, même sans rien abîmer.", "Si je trouve une vraie faille un jour, je n'y touche plus et j'en parle à un adulte.", "Je ne tape jamais un vrai mot de passe ici."];
function Charte() {
  const [ok, setOk] = useState<boolean[]>(REGLES.map(() => false));
  return <><Titre sous="Vigie ne laisse entrer personne sans ces quatre promesses.">La charte de la tour</Titre><Bulle qui="vigie"><p>Je vais t'apprendre à voir les failles. C'est un pouvoir réel. Lis avant de cocher.</p></Bulle><div className="bloc" style={{ marginTop: 20 }}>{REGLES.map((r, i) => <p key={r}><label><input type="checkbox" checked={ok[i]} onChange={() => setOk(ok.map((x, j) => (i === j ? !x : x)))} />{r}</label></p>)}<button className="bouton fort" disabled={ok.includes(false)} onClick={() => noter("charte", { fait: new Date().toISOString() })}>Je m'engage</button></div></>;
}
export function Terrain({ id }: { id?: string }) {
  const { carnet: c, reglages: r, profil } = useEtat();
  if (!terrainOuvert(c, r, !!profil)) return <><Titre>Le terrain du Phare</Titre><Bulle qui="vigie"><p>{r.terrain === false ? "Ton parent a choisi de garder cette zone fermée pour l'instant." : "Reviens quand tu auras battu l'Hydre Quadratique. Pour comprendre une faille, il faut savoir lire le programme qui la contient."}</p></Bulle><p style={{ marginTop: 18 }}>En attendant, les simulations du pare-feu, de l'hameçonnage et du bloqueur sont ouvertes.</p><a className="bouton" href="#/laboratoire">Aller au laboratoire</a></>;
  if (!c.charte?.fait) return <Charte />;
  const m = MISSIONS.find((x) => x.id === id);
  if (m) return <MissionVue key={m.id} m={m} />;
  return <><Titre sous="Un journal fictif, enfermé dans ton navigateur. Trouve la faille, comprends-la, puis répare-la.">Le terrain du Phare</Titre><div className="tuiles">{MISSIONS.map((x) => <a key={x.id} className={"tuile" + (c["ms:" + x.id]?.fait ? " faite" : "")} href={"#/terrain/" + x.id}><h3>{x.titre}</h3><p>{c["ms:" + x.id]?.fait ? "Réparé" : c[`ms:${x.id}:attaque`]?.fait ? "Faille trouvée, à réparer" : ["", "Pour commencer", "Moyen", "Corsé", "Le grand projet"][x.diff]}</p></a>)}</div></>;
}

interface Echange { q: Requete; r: Reponse }
/** Navigateur fictif. Chaque action rejoue tout l'historique : le serveur simulé donne toujours les mêmes jetons. */
export function LaboWeb({ m, serveur, preuve }: { m: Mission; serveur: string; preuve?: () => void }) {
  const [hist, setHist] = useState<Echange[]>([]), [pot, setPot] = useState<Record<string, string>>({}), [url, setUrl] = useState(m.depart || "/"), [vu, setVu] = useState(-1), [erreur, setErreur] = useState<Souci | null>(null), [panne, setPanne] = useState(""), [occupe, setOccupe] = useState(false), [cn, setCn] = useState("");
  const demander = async (q: Requete, base = hist, cookies = pot) => {
    setOccupe(true); setPanne("");
    try {
      let h = base, ck = cookies, prochaine: Requete | null = q;
      for (let saut = 0; prochaine && saut < 5; saut++) {
        const complete: Requete = { ...prochaine, cookies: { ...ck } }, r = await web(serveur, m.base, [...h.map((x) => x.q), complete]);
        if (r.erreur) { setErreur(r.erreur); return; }
        setErreur(null); const rep = r.reponses.at(-1)!;
        ck = { ...ck, ...rep.cookies }; for (const k in ck) if (ck[k] === "") delete ck[k];
        h = [...h, { q: complete, r: rep }].slice(-40); prochaine = rep.statut >= 300 && rep.statut < 400 && rep.entetes.Location ? { methode: "GET", chemin: rep.entetes.Location } : null;
        if (m.preuve && !m.preuve.startsWith("@") && rep.corps.includes(m.preuve) && m.id !== "http") preuve?.();
      }
      setHist(h); setPot(ck); setVu(h.length - 1); setUrl(h.at(-1)!.q.chemin);
    } catch (e) { setPanne((e as Error).message); } finally { setOccupe(false); }
  };
  useEffect(() => { setHist([]); setPot({}); void demander({ methode: "GET", chemin: m.depart || "/" }, [], {}); }, [serveur]);
  const e = hist[vu];
  return <div className="deux egal">
    <div><form className="url" onSubmit={(x) => { x.preventDefault(); void demander({ methode: "GET", chemin: url.startsWith("/") ? url : "/" + url }); }}><input value={url} onChange={(x) => setUrl(x.target.value)} aria-label="Adresse sur le site du Phare" spellCheck={false} autoComplete="off" /><button className="bouton petit" disabled={occupe}>Aller</button></form>
      <Apercu html={hist.at(-1)?.r.corps ?? ""} aller={(q) => void demander(q)} preuve={() => m.preuve === "@script" && preuve?.()} titre="Site fictif du Phare" />
      {panne && <p className="alerte">{panne}</p>}{erreur && <Erreur s={erreur} />}{e?.r.panne && <Erreur s={e.r.panne} />}</div>
    <div><h3>Inspecteur</h3><div className="rang" style={{ marginBottom: 8 }}>{hist.map((x, i) => i >= hist.length - 6 && <button key={i} className={"bouton petit" + (i === vu ? " fort" : " discret")} onClick={() => setVu(i)}>{x.q.methode} {x.q.chemin.slice(0, 22)} <strong>{x.r.statut}</strong></button>)}</div>
      {e && <pre className="brut" tabIndex={0}>{`${e.q.methode} ${e.q.chemin}\n${Object.keys(e.q.cookies ?? {}).length ? "Cookie: " + Object.entries(e.q.cookies!).map(([k, v]) => k + "=" + v).join("; ") + "\n" : ""}${e.q.corps ? "\n" + Object.entries(e.q.corps).map(([k, v]) => `${k}=${v}`).join("&") + "\n" : ""}\n--- réponse ---\nStatut: ${e.r.statut}\n${Object.entries(e.r.entetes).map(([k, v]) => `${k}: ${v}\n`).join("")}${Object.entries(e.r.cookies).map(([k, v]) => `Set-Cookie: ${k}=${v}\n`).join("")}\n${e.r.corps}`}</pre>}
      <h3 style={{ marginTop: 16 }}>Cookies du navigateur</h3>{Object.entries(pot).map(([k, v]) => <div className="url" key={k}><label style={{ flex: 1 }}>{k}<input value={v} onChange={(x) => setPot({ ...pot, [k]: x.target.value })} spellCheck={false} /></label><button className="bouton petit" style={{ alignSelf: "end" }} onClick={() => { const p = { ...pot }; delete p[k]; setPot(p); }}>Retirer</button></div>)}
      <form className="url" onSubmit={(x) => { x.preventDefault(); if (cn.trim()) { setPot({ ...pot, [cn.trim()]: "" }); setCn(""); } }}><input value={cn} onChange={(x) => setCn(x.target.value)} placeholder="Nom d'un nouveau cookie" aria-label="Nom d'un nouveau cookie" /><button className="bouton petit">Ajouter</button></form>
      <button className="bouton petit discret" onClick={() => { setHist([]); setPot({}); void demander({ methode: "GET", chemin: m.depart || "/" }, [], {}); }}>Redémarrer le site</button></div>
  </div>;
}
function MissionVue({ m }: { m: Mission }) {
  const { carnet: c } = useEtat(), k = "ms:" + m.id, attaque = m.construire || !!c[k + ":attaque"]?.fait, fini = !!c[k]?.fait;
  const [code, setCode] = useState<string>(() => (lire(k)?.code as string) ?? m.reparation), [actif, setActif] = useState(code), [bilan, setBilan] = useState<Bilan[] | null>(null), [occupe, setOccupe] = useState(false), [indices, setIndices] = useState(() => Number(lire(k)?.indices ?? 0)), [sol, setSol] = useState(false), [rep, setRep] = useState(""), [refus, setRefus] = useState(false), [panne, setPanne] = useState("");
  const depuis = useRef(secondesActives()), ecouler = () => { const s = secondesActives() - depuis.current; depuis.current = secondesActives(); return s; };
  const trouver = () => { if (!lire(k + ":attaque")?.fait) noter(k + ":attaque", { fait: new Date().toISOString(), indices }); consigner("essai", k + ":attaque", { ok: true, i: indices, s: ecouler() }); };
  const verifier = async () => {
    setOccupe(true); setPanne("");
    try { const b = await verifierWeb(code, m.base, m.tests); setBilan(b); setActif(code); { const rt = b.filter((x) => !x.ok); consigner("essai", k, { ok: !rt.length, i: indices, v: sol || !!lire(k)?.vues, s: ecouler(), ...(rt.length && { e: rt.find((x) => x.erreur)?.erreur?.type ?? "Résultat", r: rt.slice(0, 5).map((x) => x.nom.slice(0, 80)) }) }); } const e = lire(k); noter(k, { code, essais: Number(e?.essais ?? 0) + 1, ...(b.every((x) => x.ok) && { fait: e?.fait ?? new Date().toISOString() }) }); } catch (e) { setPanne((e as Error).message); } finally { setOccupe(false); }
  };
  return <><Titre>{m.titre}</Titre><div className="pile">
    <Bulle qui="nour"><Md>{m.situation}</Md></Bulle><div className="bloc"><h2>Objectif</h2><Md>{m.objectif}</Md></div>
    {!attaque && <><LaboWeb m={m} serveur={m.serveur} preuve={trouver} />
      {m.id === "http" && <form className="bloc" onSubmit={(e) => { e.preventDefault(); if (rep.trim().toLowerCase() === m.preuve) trouver(); else setRefus(true); }}><label>Le code de la réunion<input value={rep} onChange={(e) => { setRep(e.target.value); setRefus(false); }} autoComplete="off" /></label>{refus && <p className="mal">Ce n'est pas ce code.</p>}<button className="bouton fort" style={{ marginTop: 10 }}>Vérifier</button></form>}</>}
    {(!attaque || m.construire) && <div className="pile">{m.indices.slice(0, indices).map((x, i) => <div className="note" key={i}><strong>Indice {i + 1}</strong><Md>{x}</Md></div>)}{indices < m.indices.length && <button className="bouton discret" onClick={() => { setIndices(indices + 1); consigner("indice", k, { i: indices + 1 }); if (!fini) noter(k, { indices: indices + 1 }); }}>{indices ? "Un indice plus précis" : "Demander un indice"}</button>}</div>}
    {attaque && <>{!m.construire && <Bulle qui="vigie"><p>Voilà la faille. Trouver, c'est la moitié du travail. Maintenant, ferme-la sans casser le site.</p></Bulle>}
      <h2>{m.construire ? "Ton serveur" : "Réparer le serveur"}</h2><EditeurVue code={code} langage="python" changer={setCode} lancer={verifier} />
      <div className="outils"><button className="bouton fort" disabled={occupe} onClick={verifier}>{occupe ? "Vérification" : "Vérifier"}</button><button className="bouton discret" onClick={() => setActif(code)}>Essayer sur le site</button><button className="bouton discret" onClick={() => setCode(m.reparation)}>Repartir du début</button>{!fini && Number(c[k]?.essais ?? 0) >= 3 && !sol && <button className="bouton discret" onClick={() => { setSol(true); consigner("solution", k); noter(k, { vues: true }); }}>Voir une correction</button>}</div>
      {panne && <p className="alerte">{panne}</p>}{bilan && <ListeBilan b={bilan} />}
      {(sol || fini) && <details open={sol}><summary>Une correction possible</summary><pre className="brut">{m.correction}</pre></details>}
      <h2>Le site, avec ton code</h2><LaboWeb m={m} serveur={actif} /></>}
    {fini && <div className="bloc"><h2>Ce qu'il faut retenir</h2><Md>{m.explication}</Md><ul>{m.bilan.map((x) => <li key={x}>{x}</li>)}</ul><a className="bouton fort" href="#/terrain">Mission suivante</a></div>}
  </div></>;
}
