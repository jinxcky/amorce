import { Assistant } from "./assistant";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Exo } from "../coeur/format";
import { aTelecharger, executer, tracer, verifier, type Bilan, type Etape, type Execution } from "../coeur/bac";
import { conseiller, questionCode } from "../coeur/mentor";
import { consigner, garderVersion, lire, noter, useEtat } from "../coeur/etat";
import { secondesActives } from "../coeur/temps";
import { Historique } from "./historique";
import { BRAVOS, ENCOURAGEMENTS, type Perso } from "../contenu/monde";
import { Apercu, ListeBilan, PasAPas, Sortie, type PriseApercu } from "./sorties";
import { TerminalVue } from "./terminal";
import { Bulle, Md } from "./communs";
const Editeur = lazy(() => import("./editeur"));
export const EditeurVue = (p: Parameters<typeof Editeur>[0]) => <Suspense fallback={<div className="console" style={{ minHeight: 180 }}>Ouverture de l'éditeur</div>}><Editeur {...p} /></Suspense>;

/** Lancer un programme et répondre à ses questions. Chaque réponse rejoue le programme avec la même graine de hasard. */
export function useExecution(langage: string, fichiers?: Record<string, string>, base?: string) {
  const [r, setR] = useState<Execution | null>(null), [occupe, setOccupe] = useState(false), [entrees, setEntrees] = useState<string[]>([]), [panne, setPanne] = useState("");
  const passage = useRef({ source: "", graine: 1 }), vivant = useRef(true);
  useEffect(() => { vivant.current = true; return () => { vivant.current = false; }; }, []);
  const jouer = async (source: string, e: string[], graine: number) => {
    passage.current = { source, graine }; setEntrees(e); setOccupe(true); setPanne("");
    try { const x = await executer(langage, source, { entrees: e, graine, fichiers, base }); if (vivant.current) setR(x); } catch (x) { if (vivant.current) setPanne((x as Error).message); } finally { if (vivant.current) setOccupe(false); }
  };
  return { r, occupe, entrees, panne, lancer: (s: string) => jouer(s, [], Math.floor(Math.random() * 1e9)), saisir: (t: string) => jouer(passage.current.source, [...entrees, t], passage.current.graine), effacer: () => setR(null) };
}
/** Exemple modifiable et exécutable. */
/** Prévient avant un gros téléchargement, puis se tait. */
export function Attente({ langage, occupe }: { langage: string; occupe: boolean }) { const mo = aTelecharger(langage); return mo && occupe ? <p className="note" role="status">Premier lancement : le vrai compilateur se charge ({mo} Mo). Ça peut prendre une minute, puis ce sera rapide.</p> : null; }
export function Essai({ code, langage, base, fichiers, titre }: { code: string; langage: string; base?: string; fichiers?: Record<string, string>; titre?: string }) {
  const [c, setC] = useState(code), x = useExecution(langage, fichiers, base);
  if (langage === "html") return <div className="deux"><EditeurVue code={c} langage="html" changer={setC} titre={titre} /><Apercu html={c} /></div>;
  return <div className="deux"><div><EditeurVue code={c} langage={langage} changer={setC} lancer={() => x.lancer(c)} titre={titre} /><div className="outils"><button className="bouton fort" disabled={x.occupe} onClick={() => x.lancer(c)}>{x.occupe ? "En cours" : "Lancer"}</button>{c !== code && <button className="bouton discret" onClick={() => setC(code)}>Remettre l'exemple</button>}</div></div>
    <div><Attente langage={langage} occupe={x.occupe} />{x.panne && <p className="alerte">{x.panne}</p>}<Sortie r={x.r} entrees={x.entrees} saisir={x.saisir} /></div></div>;
}

const drapeauDe = (e: Exo) => /AMORCE\{[^}]*\}/.exec(e.tests[0]?.code ?? "")?.[0] ?? e.tests[0]?.code.replace(/^sortie /, "") ?? "";
interface Props { exo: Exo; prefixe?: string; guide?: Perso; sansAide?: boolean; neuf?: boolean; reussi?: () => void; rate?: () => void; enPlus?: ReactNode; suite?: ReactNode }
export function ExerciceVue({ exo, prefixe = "ex:", guide = "ohm", sansAide, neuf, reussi, rate, enPlus, suite }: Props) {
  const k = prefixe + exo.id, { carnet } = useEtat(), e = carnet[k], ctf = "drapeau" in exo.attributs;
  const [code, setCode] = useState<string>(() => (neuf ? exo.depart : (lire(k)?.code as string) ?? exo.depart)), courant = useRef(code);
  const [bilan, setBilan] = useState<Bilan[] | null>(null), [occupe, setOccupe] = useState(false), [panne, setPanne] = useState(""), [etapes, setEtapes] = useState<Etape[] | null>(null), [ligne, setLigne] = useState<number | null>(null);
  const [indices, setIndices] = useState(neuf ? 0 : Number(e?.indices ?? 0)), [solution, setSolution] = useState(false), [gagne, setGagne] = useState(false), [essaisIci, setEssaisIci] = useState(0);
  const [drapeau, setDrapeau] = useState(""), [mot, setMot] = useState(""), [explication, setExplication] = useState((e?.explication as string) ?? ""), [vuesTerm, setVuesTerm] = useState<Set<string>>(new Set());
  const x = useExecution(exo.langage, exo.fichiers, exo.base), prise = useRef<PriseApercu>(null), minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  const depuis = useRef(secondesActives()), versionLe = useRef(Date.now()), versionne = prefixe === "pj:";
  const journal = (ok: boolean, b?: Bilan[]) => { const rates = (b ?? []).filter((y) => !y.ok); consigner("essai", k, { ok, s: secondesActives() - depuis.current, i: indices, v: solution || !!lire(k)?.vues, ...(rates.length && { e: rates.find((y) => y.erreur)?.erreur?.type ?? "Résultat", r: rates.slice(0, 5).map((y) => y.nom.slice(0, 80)) }) }); depuis.current = secondesActives(); if (versionne) { garderVersion(k, courant.current, ok ? "toutes les vérifications passent" : ""); versionLe.current = Date.now(); } };
  const regles = useMemo(() => (exo.langage === "terminal" ? exo.tests.map((t) => ({ nom: t.nom, r: t.code.split("\n") })) : []), [exo]);
  const garder = () => { clearTimeout(minuteur.current); if (!neuf && courant.current !== ((lire(k)?.code as string) ?? exo.depart) && courant.current.length < 16000) { noter(k, { code: courant.current }); if (versionne && Date.now() - versionLe.current > 300000) { garderVersion(k, courant.current, "automatique"); versionLe.current = Date.now(); } } };
  useEffect(() => () => garder(), []);
  const changer = (c: string) => { courant.current = c; setCode(c); clearTimeout(minuteur.current); minuteur.current = setTimeout(garder, 900); if (etapes) setEtapes(null); };
  const reussite = (b?: Bilan[]) => {
    garder(); journal(true, b); const premier = !lire(k)?.fait;
    noter(k, { fait: lire(k)?.fait ?? new Date().toISOString(), essais: Number(lire(k)?.essais ?? 0) + 1 });
    setGagne(true); setMot(BRAVOS[guide]?.[(exo.id.length + essaisIci) % 3] ?? BRAVOS.ohm[0]);
    if (premier || neuf) reussi?.();
  };
  const echec = (b?: Bilan[]) => { journal(false, b); noter(k, { essais: Number(lire(k)?.essais ?? 0) + 1 }); setEssaisIci(essaisIci + 1); setMot(ENCOURAGEMENTS[essaisIci % ENCOURAGEMENTS.length]); rate?.(); };
  const controler = async () => {
    garder(); setOccupe(true); setPanne(""); setGagne(false); setEtapes(null);
    try {
      const b = exo.langage === "html" ? await prise.current!.verifier(courant.current, exo.tests) : await verifier(exo, courant.current);
      setBilan(b); if (b.every((y) => y.ok)) reussite(b); else echec(b);
    } catch (y) { setPanne((y as Error).message); } finally { setOccupe(false); }
  };
  const pas = async () => { setOccupe(true); setPanne(""); try { const r = await tracer(courant.current, x.entrees.length ? x.entrees : exo.entrees, exo.fichiers); setEtapes(r.etapes); if (r.erreur && !r.etapes.length) await x.lancer(courant.current); } catch (y) { setPanne((y as Error).message); } finally { setOccupe(false); } };
  const conseil = bilan && !gagne ? conseiller(bilan, essaisIci) : null, dejaFait = !!e?.fait && !neuf;
  const peutVoir = !sansAide && !neuf && (indices >= exo.indices.length && (essaisIci >= 2 || Number(e?.essais ?? 0) >= 3) || dejaFait);
  const terminal = exo.langage === "terminal";
  return <div className="pile">
    <div className="bloc"><Md>{exo.consigne}</Md>
      {exo.base && <details><summary>Voir le schéma des tables</summary><pre className="brut">{exo.base}</pre></details>}
      {!terminal && !!Object.keys(exo.fichiers).length && <details><summary>Fichiers fournis</summary>{Object.entries(exo.fichiers).map(([n, t]) => <div key={n}><strong>{n}</strong><pre className="brut">{t}</pre></div>)}</details>}
      {dejaFait && !gagne && <p className="bon">Déjà réussi. Tu peux le refaire ou l'améliorer.</p>}{enPlus}</div>
    {terminal ? <>
      <TerminalVue fichiers={exo.initiaux} apres={(t) => {
        const v = new Set(vuesTerm); for (const { r } of regles) for (const y of r) if (/^(sortie|commande) /.test(y) && t.satisfait(y)) v.add(y); setVuesTerm(v);
        if (ctf) return;
        const b = regles.map(({ nom, r }) => ({ nom, ok: r.every((y) => v.has(y) || t.satisfait(y)), message: "Pas encore." })); setBilan(b); if (b.every((y) => y.ok) && !gagne) reussite();
      }} />
      {!ctf && <ListeBilan b={bilan ?? regles.map(({ nom }) => ({ nom, ok: false, message: "Pas encore." }))} />}
    </> : <div className="deux egal">
      <div><EditeurVue code={code} langage={exo.langage} changer={changer} lancer={() => (exo.langage === "html" ? controler() : x.lancer(courant.current))} ligne={ligne} />
        <div className="outils">
          {exo.langage !== "html" && <button className="bouton" disabled={x.occupe || occupe} onClick={() => { setEtapes(null); void x.lancer(courant.current); }}>{x.occupe ? "En cours" : "Lancer"}</button>}
          {exo.langage === "python" && <button className="bouton discret" disabled={x.occupe || occupe} onClick={pas}>Pas à pas</button>}
          {!ctf && <button className="bouton fort" disabled={occupe || x.occupe} onClick={controler}>{occupe ? "Vérification" : sansAide ? "Frapper" : "Vérifier"}</button>}
          <button className="bouton discret" onClick={() => { changer(exo.depart); setBilan(null); x.effacer(); }}>Repartir du début</button>
        </div></div>
      <div className="pile"><Attente langage={exo.langage} occupe={occupe || x.occupe} />{panne && <p className="alerte">{panne}</p>}{x.panne && <p className="alerte">{x.panne}</p>}
        {exo.langage === "html" ? <Apercu html={code} prise={prise} /> : etapes ? <PasAPas etapes={etapes} viser={setLigne} /> : <Sortie r={x.r} entrees={x.entrees} saisir={x.saisir} />}
        {bilan && <ListeBilan b={bilan} />}</div>
    </div>}
    {ctf && <form className="bloc" onSubmit={(y) => { y.preventDefault(); if (drapeau.trim() === drapeauDe(exo)) { setBilan([{ nom: "Réponse", ok: true, message: "" }]); reussite(); } else { setBilan([{ nom: "Réponse", ok: false, message: "Ce n'est pas ça. Vérifie chaque caractère." }]); echec(); } }}><label>Ta réponse<input value={drapeau} onChange={(y) => setDrapeau(y.target.value)} autoComplete="off" spellCheck={false} /></label><div className="outils"><button className="bouton fort">Envoyer la réponse</button></div>{bilan && terminal && <ListeBilan b={bilan} />}</form>}
    {!gagne && bilan && mot && !terminal && <Bulle qui={guide}><p>{mot}</p>{conseil && <p>{conseil.constat} <strong style={{ background: "none", color: "inherit", padding: 0, fontFamily: "inherit" }}>{conseil.question}</strong></p>}</Bulle>}
    {!sansAide && !neuf && !gagne && !!exo.indices.length && <div className="pile">
      {exo.indices.slice(0, indices).map((y, i) => <div className="note" key={i}><strong>Indice {i + 1}</strong><Md>{y}</Md></div>)}
      <div className="rang">{indices < exo.indices.length && <button className="bouton discret" onClick={() => { setIndices(indices + 1); consigner("indice", k, { i: indices + 1 }); if (!dejaFait) noter(k, { indices: indices + 1 }); }}>{indices ? "Un indice plus précis" : "Demander un indice"}</button>}
        {peutVoir && !solution && <button className="bouton discret" onClick={() => { setSolution(true); consigner("solution", k); if (!dejaFait) noter(k, { vues: true }); }}>Voir une solution expliquée</button>}</div>
    </div>}
    {!sansAide && !neuf && !gagne && <Assistant exo={exo} cible={k} code={code} erreur={(bilan ?? []).filter((y) => !y.ok).slice(0, 4).map((y) => `${y.nom} : ${y.erreur ? y.erreur.type + " " + (y.erreur.message ?? "") : y.message}`).join("\n") || (x.r?.erreur ? x.r.erreur.type + " " + x.r.erreur.message : "")} />}
    {versionne && <Historique cle={k} code={code} restaurer={(y) => { changer(y); garder(); setBilan(null); }} />}
    {(solution || gagne) && <div className="bloc" aria-live="polite">
      {gagne && <Bulle qui={guide}><p>{mot}</p></Bulle>}
      {exo.pourquoi && <><h3 style={{ marginTop: 18 }}>Pourquoi ça marche</h3><Md>{exo.pourquoi}</Md></>}
      {(solution || (gagne && !sansAide && !ctf)) && !!exo.solution && <details open={solution && !gagne}><summary>{gagne ? "Comparer avec une autre écriture" : "La solution"}</summary><pre className="brut">{exo.solution}</pre>{exo.autre && <><p>{exo.autre.note}</p><pre className="brut">{exo.autre.code}</pre></>}</details>}
      {solution && !gagne && !dejaFait && <p className="note">Lis-la, ferme-la, puis réécris-la de mémoire. L'exercice te sera reproposé, vide, dans deux jours : c'est lui qui prouvera que tu l'as comprise.</p>}
      {gagne && !terminal && !ctf && <label><strong>À toi d'expliquer. </strong>{questionCode(courant.current)}<textarea rows={3} maxLength={1500} value={explication} onChange={(y) => setExplication(y.target.value)} onBlur={() => explication.trim() && noter(k, { explication })} placeholder="Avec tes mots" /></label>}
      {gagne && suite && <div className="outils">{suite}</div>}
    </div>}
  </div>;
}
