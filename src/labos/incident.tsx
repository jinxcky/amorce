// Étapes manipulables des dossiers d'incident. Chaque étape est décrite dans le fichier du dossier.
import { useEffect, useMemo, useState } from "react";
import { executer } from "../coeur/bac";
import { lire, noter, useEtat } from "../coeur/etat";
import { aCorrectif, arretees, bilan, cout, fragile, minute, pointUnique, premierProbleme, propager, SANS, SCENARIOS, type Defense, type Scenario } from "../coeur/incident";
import { CODE_DOSSIERS, type Etape } from "../contenu/archives";
import { ExerciceVue } from "../ui/exercice";

interface P { e: Etape; cle: string; scenario: string; reussi: () => void; essai: (ok: boolean) => void }
const melange = <T,>(l: T[]) => l.map((x, i) => [((i + 1) * 7919) % 101, x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const s = (n: number, m: string, p = m + "s") => `${n} ${n > 1 ? p : m}`;

/** Le plan du réseau. Une croix et un mot doublent la couleur. */
export function Plan({ sc, tombees, arret, d, clic, choisie, cacher }: { sc: Scenario; tombees: string[]; arret: string[]; d: Defense; clic?: (id: string) => void; choisie?: string[]; cacher?: boolean }) {
  const L = 100 / sc.zones.length;
  return <div className="plan" style={{ gridTemplateColumns: `repeat(${sc.zones.length}, minmax(0, 1fr))` }}>{sc.zones.map((z) => <div key={z} className={"zone" + (d.cloisons ? " close" : "")} style={{ minWidth: 0 }} data-l={L}><h4>{z}</h4>{sc.machines.filter((m) => m.zone === z).map((m) => {
    const t = tombees.includes(m.id), a = !t && arret.includes(m.id), i = d.isolees.includes(m.id), etat = t ? (i ? "touchée, débranchée" : "touchée") : i ? "débranchée" : a ? "à l'arrêt" : "en marche";
    const dedans = <><strong>{m.nom}</strong><span>{t ? "✕ " : ""}{etat}</span>{!cacher && <small>mise à jour {m.maj}</small>}{!!m.depend.length && <small>a besoin de : {m.depend.map((x) => sc.machines.find((y) => y.id === x)!.court).join(", ")}</small>}</>;
    const c = "machine" + (t ? " tombee" : a ? " arret" : "") + (i ? " isolee" : "") + (choisie?.includes(m.id) ? " choisie" : "");
    return clic ? <button key={m.id} className={c} aria-pressed={choisie ? choisie.includes(m.id) : i} onClick={() => clic(m.id)}>{dedans}</button> : <div key={m.id} className={c}>{dedans}</div>;
  })}</div>)}</div>;
}

function Choix({ e, reussi, essai }: P) {
  const cases = useMemo(() => melange(e.cases), [e]), [pris, setPris] = useState<string[]>([]), [vu, setVu] = useState(false);
  const verifier = () => { const ok = cases.every((c) => !!c.juste === pris.includes(c.texte)); setVu(true); essai(ok); if (ok) reussi(); };
  return <><div className="choix">{cases.map((c) => { const p = pris.includes(c.texte), bon = p === !!c.juste; return <label key={c.texte} className={"coche" + (vu ? (bon ? " juste" : " faux") : "")}><input type="checkbox" checked={p} onChange={() => { setVu(false); setPris(p ? pris.filter((x) => x !== c.texte) : [...pris, c.texte]); }} />{c.texte}{vu && <small>{bon ? "Bien vu. " : p ? "À décocher. " : "À regarder de plus près. "}{(bon || p) && c.pourquoi}</small>}</label>; })}</div><button className="bouton fort" disabled={!pris.length} onClick={verifier}>Vérifier</button></>;
}
function Associer({ e, reussi, essai }: P) {
  const cases = useMemo(() => melange(e.cases), [e]), options = [...new Set(e.cases.map((c) => c.option!))], [r, setR] = useState<Record<string, string>>({}), [vu, setVu] = useState(false);
  return <><div className="pile" style={{ marginBottom: 16 }}>{cases.map((c) => <label key={c.texte} className="coche">{c.texte}<select value={r[c.texte] ?? ""} onChange={(x) => { setR({ ...r, [c.texte]: x.target.value }); setVu(false); }}><option value="">Choisir</option>{options.map((o) => <option key={o}>{o}</option>)}</select>{vu && <small className={r[c.texte] === c.option ? "bon" : "mal"}>{r[c.texte] === c.option ? "Juste. " + c.pourquoi : "Pas là. " + c.pourquoi}</small>}</label>)}</div><button className="bouton fort" disabled={cases.some((c) => !r[c.texte])} onClick={() => { const ok = cases.every((c) => r[c.texte] === c.option); setVu(true); essai(ok); if (ok) reussi(); }}>Vérifier</button></>;
}
function Ordre({ e, reussi, essai }: P) {
  const [l, setL] = useState(() => melange(e.cases).map((c) => c.id!)), [dit, setDit] = useState<{ ok: boolean; t: string } | null>(null), c = (id: string) => e.cases.find((x) => x.id === id)!, bouger = (i: number, d: number) => { const n = [...l]; [n[i], n[i + d]] = [n[i + d], n[i]]; setL(n); setDit(null); };
  const verifier = () => { const p = premierProbleme(l, Object.fromEntries(e.cases.map((x) => [x.id, x.besoins!]))), ok = !p; setDit(ok ? { ok, t: `Tout redémarre du premier coup. Durée dans cet exercice : ${e.cases.reduce((t, x) => t + x.heures!, 0)} heures.` } : { ok, t: `« ${c(p).texte} » ne démarre pas. Il lui manque : ${c(p).besoins!.filter((b) => l.indexOf(b) > l.indexOf(p)).map((b) => c(b).texte).join(", ")}.` }); essai(ok); if (ok) reussi(); };
  return <><ol className="ordre-l">{l.map((id, i) => <li key={id}><span>{c(id).texte}</span><span className="rang"><button className="bouton petit" disabled={!i} aria-label={"Monter : " + c(id).texte} onClick={() => bouger(i, -1)}>Monter</button><button className="bouton petit" disabled={i === l.length - 1} aria-label={"Descendre : " + c(id).texte} onClick={() => bouger(i, 1)}>Descendre</button></span></li>)}</ol><button className="bouton fort" onClick={verifier}>Redémarrer dans cet ordre</button><div aria-live="polite">{dit && <p className={dit.ok ? "bon" : "alerte"} style={{ marginTop: 14 }}>{dit.t}</p>}</div></>;
}
function Unique({ scenario, reussi, essai }: P) {
  const sc = SCENARIOS[scenario], [m, setM] = useState(""), a = m ? arretees(sc, [m]) : [], ok = m === pointUnique(sc);
  return <><Plan sc={sc} tombees={m ? [m] : []} arret={a} d={SANS} clic={(x) => { setM(x); const bon = x === pointUnique(sc); essai(bon); if (bon) reussi(); }} cacher /><p aria-live="polite" style={{ marginTop: 14 }}>{m && <>Sans <strong>{sc.machines.find((x) => x.id === m)!.nom}</strong>, {a.length > 1 ? `${s(a.length - 1, "autre machine s'arrête", "autres machines s'arrêtent")}.` : "rien d'autre ne s'arrête."} {ok ? "C'est elle, le point de défaillance unique. Il en faut une seconde, ailleurs." : "Une autre en bloque davantage."}</>}</p></>;
}
function Inventaire({ scenario, reussi, essai }: P) {
  const sc = SCENARIOS[scenario], [pris, setPris] = useState<string[]>([]), [vu, setVu] = useState(false), faux = sc.machines.filter((m) => pris.includes(m.id) === m.corrige);
  return <><div className="tableau" style={{ maxHeight: "none" }}><table><thead><tr><th>Machine</th><th>Zone</th><th>Dernière mise à jour</th><th>Sans correctif</th></tr></thead><tbody>{sc.machines.map((m) => <tr key={m.id}><td>{m.nom}</td><td>{m.zone}</td><td>{m.maj}</td><td><input type="checkbox" aria-label={m.nom + " n'a pas le correctif"} checked={pris.includes(m.id)} onChange={() => { setVu(false); setPris(pris.includes(m.id) ? pris.filter((x) => x !== m.id) : [...pris, m.id]); }} />{vu && (pris.includes(m.id) === m.corrige ? <span className="mal">à revoir</span> : <span className="bon">juste</span>)}</td></tr>)}</tbody></table></div><button className="bouton fort" style={{ marginTop: 14 }} disabled={!pris.length} onClick={() => { setVu(true); essai(!faux.length); if (!faux.length) reussi(); }}>Vérifier l'inventaire</button>{vu && <p role="status">{faux.length ? `${s(faux.length, "ligne")} à revoir. Compare chaque date au 14 mars 2017.` : "Inventaire juste. Une mise à jour faite avant la sortie du correctif ne le contient pas."}</p>}</>;
}
const lireDefense = (cle: string): Defense => ({ ...SANS, ...(lire(cle)?.defense as object) });
function Mesures({ sc, d, changer, budget }: { sc: Scenario; d: Defense; changer: (d: Defense) => void; budget: number }) {
  const tous = sc.machines.filter((m) => m.corrigeable).map((m) => m.id), l: [string, string, boolean, Defense, number][] = [["Installer les mises à jour", "Ferme la faille connue. La grue et la barrière les refusent : leurs systèmes sont trop anciens.", !!d.corrigees.length, { ...d, corrigees: d.corrigees.length ? [] : tous }, sc.jours.corriger], ["Cloisonner les zones", "Seuls les échanges utiles passent d'une zone à l'autre.", d.cloisons, { ...d, cloisons: !d.cloisons }, sc.jours.cloisons], ["Séparer les comptes administrateur", "Un compte volé dans un bureau n'ouvre plus les serveurs.", d.comptes, { ...d, comptes: !d.comptes }, sc.jours.comptes], ["Garder une copie hors ligne", "Débranchée, donc hors d'atteinte.", d.copie, { ...d, copie: !d.copie }, sc.jours.copie], ["Installer un second annuaire, ailleurs", "Il prend le relais si le premier tombe.", d.secours, { ...d, secours: !d.secours }, sc.jours.secours]];
  return <div className="choix">{l.map(([t, x, mis, suite, j]) => <label key={t} className="coche"><input type="checkbox" checked={mis} disabled={!mis && cout(sc, suite) > budget} onChange={() => changer(suite)} />{t}, {s(j, "jour")}<small>{x}</small></label>)}<p>Il te reste <strong>{s(budget - cout(sc, d), "jour")}</strong>.</p></div>;
}
function Reseau(p: P) {
  const { e, scenario, reussi, essai } = p, sc = SCENARIOS[scenario], racine = p.cle.split(":").slice(0, 2).join(":") + ":defense";
  const [d, setD] = useState<Defense>(() => (e.mode === "proteger" ? lireDefense(racine) : SANS)), [t, setT] = useState<string[]>(e.mode === "confiner" ? minute(sc, [sc.depart], SANS) : [sc.depart]), [n, setN] = useState(e.mode === "confiner" ? 1 : 0), [fin, setFin] = useState(false), [dit, setDit] = useState(""), [nouvelles, setNouvelles] = useState<string[]>([]);
  const relancer = (x = d) => { setT([sc.depart]); setN(0); setFin(false); setDit(""); setD(x); };
  if (e.mode === "comparer") return <Comparer sc={sc} d={lireDefense(racine)} reussi={reussi} />;
  if (e.mode === "corriger") {
    const reste = sc.machines.filter((m) => fragile(sc, m, d) && !d.isolees.includes(m.id));
    const agir = (id: string) => { const m = sc.machines.find((x) => x.id === id)!; setDit(""); if (aCorrectif(m, d)) return setDit(`${m.nom} a déjà le correctif.`); if (m.corrigeable) return setD({ ...d, corrigees: [...d.corrigees, id] }); if (d.isolees.includes(id)) return setD({ ...d, isolees: [] }); setDit(`${m.nom} : installation refusée, ce système n'est plus suivi. Tu peux en revanche l'isoler du reste.`); setNouvelles([id]); };
    return <><Plan sc={sc} tombees={[]} arret={[]} d={d} clic={agir} choisie={d.corrigees} /><p className="douce" style={{ marginTop: 10 }}>Clique sur une machine pour lancer sa mise à jour. {s(d.corrigees.length, "installée")}.</p>{dit && <p className="note" role="status">{dit}</p>}{nouvelles.map((id) => !d.isolees.includes(id) && <button key={id} className="bouton" style={{ marginRight: 8 }} onClick={() => { setD({ ...d, isolees: [id] }); setDit("Isolée. L'appareil marche toujours, mais plus rien ne peut l'atteindre par le réseau. Le risque est réduit, pas supprimé."); }}>Isoler l'appareil de radio</button>)}<button className="bouton fort" onClick={() => { const ok = !reste.length; essai(ok); setDit(ok ? `Contrôle terminé : aucune machine exposée. La même attaque ne touche plus que la machine de départ, déjà contaminée avant la correction : ${propager(sc, d).at(-1)!.length} sur ${sc.machines.length}. Elle sera réinstallée.` : `Contrôle terminé : ${s(reste.length, "machine encore exposée", "machines encore exposées")}. ${reste.map((m) => m.nom).join(", ")}.`); if (ok) reussi(); }}>Lancer le contrôle</button></>;
  }
  if (e.mode === "confiner") {
    const suite = minute(sc, t, d, 1), max = 4, perdu = t.length > max;
    const avancer = () => { setNouvelles([]); setT(suite); setN(n + 1); const stable = minute(sc, suite, d, 1).length === suite.length; if (suite.length > max) { setFin(true); essai(false); setDit(`${suite.length} machines touchées. Regarde qui propage : débrancher une machine saine ne calme pas celle qui est touchée.`); } else if (suite.length === t.length || stable) { setFin(true); essai(true); reussi(); setDit(`Incendie contenu : ${suite.length} machines touchées sur ${sc.machines.length}. On isole d'abord ce qui est touché, même si ça gêne le travail.`); } };
    return <><p>Minute {n}. {s(t.length, "machine touchée", "machines touchées")}. Tu peux encore en débrancher {2 - nouvelles.length}.</p><Plan sc={sc} tombees={t} arret={[]} d={d} choisie={nouvelles} clic={(id) => { if (fin || d.isolees.includes(id) || nouvelles.length >= 2) return; setNouvelles([...nouvelles, id]); setD({ ...d, isolees: [...d.isolees, id] }); }} /><div className="outils"><button className="bouton fort" disabled={fin} onClick={avancer}>Laisser passer une minute</button><button className="bouton discret" onClick={() => { setD(SANS); setT(minute(sc, [sc.depart], SANS)); setN(1); setNouvelles([]); setFin(false); setDit(""); }}>Recommencer</button></div>{dit && <p className={perdu ? "alerte" : "bon"} role="status">{dit}</p>}</>;
  }
  const garde = e.mode === "proteger", b = bilan(sc, d), avancer = () => {
    const x = minute(sc, t, d); if (x.length > t.length) { setT(x); setN(n + 1); if (minute(sc, x, d).length > x.length) return; }
    setFin(true); const ok = !garde || (b.tombees.length <= 2 && d.copie);
    essai(ok); if (garde) noter(racine, { defense: d }); if (ok) reussi();
    setDit(garde ? (ok ? `L'attaque s'arrête à ${s(b.tombees.length, "machine")}. L'annuaire a une copie saine, hors d'atteinte. Le second annuaire viendra plus tard : note-le dans les risques qui restent.` : b.tombees.length > 2 ? `${b.tombees.length} machines touchées. ${!d.comptes ? "Le compte administrateur ouvre encore toutes les portes, même celles des machines à jour." : !d.cloisons ? "La grue et la barrière ne peuvent pas être corrigées, et rien ne les sépare des bureaux." : !d.corrigees.length ? "Dans chaque zone, les machines sans correctif tombent encore." : "Cherche ce qui reste joignable et fragile."}` : "La propagation est contenue. Mais si l'annuaire tombe un jour, as-tu une copie saine ?") : `Plus rien ne bouge. ${x.length} machines touchées sur ${sc.machines.length}, ${arretees(sc, x).length} à l'arrêt.${sc.compteVole ? " Des machines à jour sont tombées aussi : elles acceptaient toutes le même compte administrateur." : " Regarde les machines intactes : ce sont celles qui avaient le correctif."}`);
  };
  return <>{garde && <Mesures sc={sc} d={d} budget={e.budget} changer={(x) => relancer(x)} />}<p>Minute {n}. {s(t.length, "machine touchée", "machines touchées")}, {arretees(sc, t).length} à l'arrêt.</p><Plan sc={sc} tombees={t} arret={arretees(sc, t)} d={d} /><div className="outils"><button className="bouton fort" disabled={fin} onClick={avancer}>Avancer d'une minute</button><button className="bouton discret" onClick={() => relancer()}>Recommencer</button></div>{dit && <p className="note" role="status">{dit}</p>}</>;
}
function Comparer({ sc, d, reussi }: { sc: Scenario; d: Defense; reussi: () => void }) {
  const a = bilan(sc, SANS), b = bilan(sc, d), vide = !cout(sc, d), L: [string, string | number, string | number][] = [["Machines touchées", a.tombees.length, b.tombees.length], ["Machines à l'arrêt", a.arret.length, b.arret.length], ["Annuaire à reconstruire de zéro", a.annuairePerdu ? "oui" : "non", b.annuairePerdu ? "oui" : "non"], ["Heures de reconstruction, dans cet exercice", a.heures, b.heures]];
  if (vide) return <p className="note">Choisis d'abord tes protections, à l'étape « Segmenter et protéger ». La comparaison se servira de ton réseau.</p>;
  return <><div className="tableau"><table><thead><tr><th></th><th>Avant</th><th>Avec tes mesures</th></tr></thead><tbody>{L.map(([n, x, y]) => <tr key={n}><th scope="row" style={{ position: "static", background: "none" }}>{n}</th><td>{x}</td><td>{y}</td></tr>)}</tbody></table></div><h3 style={{ marginTop: 18 }}>Ton réseau, après l'attaque</h3><Plan sc={sc} tombees={b.tombees} arret={b.arret} d={d} /><p style={{ marginTop: 14 }}>Les durées sont inventées pour l'exercice. L'écart, lui, vient de tes choix.</p><button className="bouton fort" onClick={reussi}>J'ai comparé</button></>;
}

const PAGE = `<?php\n// Modèle pédagogique d'une page du site fictif.\n$cle = "CLE-DE-DEMONSTRATION";\n$page = $_GET["page"] ?? 1;\necho "<h1>Article, page " . htmlspecialchars($page) . "</h1>";`;
const REQUETES: [string, string][] = [["?page=2", "page=2"], ["?top-40", "top-40"], ["?-s", "-s"], ["?+-s", " -s"], ["?%ADs", "\u00ads"]];
interface Passage { brut: string; options: string[]; fuite: boolean }
/** Le chemin d'une requête : navigateur, serveur, programme, réponse. Le tri des options est fait par le code Python de l'exercice. */
function Passerelle({ e, reussi, essai }: P) {
  const { carnet: c } = useEtat(), corrige = e.mode === "corrige", [an, setAn] = useState(corrige ? "2024" : "2012"), [v, setV] = useState<Record<string, Passage>>({}), [ici, setIci] = useState(""), [occupe, setOccupe] = useState(false), [panne, setPanne] = useState("");
  const code = (x: string) => corrige ? String(c["ar:php-2024"]?.code ?? "") : CODE_DOSSIERS.find((y) => y.id === (x === "2012" ? "php-2012" : "php-2024"))!.depart;
  const envoyer = async (l: [string, string][]) => {
    setOccupe(true); setPanne("");
    try {
      const r = await executer("python", code(an) + `\nimport json as _j\nprint(_j.dumps([preparer(x) for x in _j.loads(${JSON.stringify(JSON.stringify(l.map((x) => x[1])))})]))`);
      if (r.erreur) throw new Error("Ton correctif s'arrête sur une erreur : " + r.erreur.message);
      const o = JSON.parse(r.sortie.trim().split("\n").at(-1)!) as string[][], n = { ...v }; l.forEach(([b], i) => { const options = (o[i] ?? []).map(String); n[an + b] = { brut: b, options, fuite: options.some((x) => x.startsWith("-")) }; });
      setV(n); setIci(an + l.at(-1)![0]);
      const fuites = Object.values(n).filter((x) => x.fuite);
      if (corrige) { const ok = !fuites.length && n[an + "?top-40"]?.options[0] === "top-40" && l.length === REQUETES.length; essai(ok); if (ok) reussi(); } else if (Object.entries(n).some(([k, x]) => k.startsWith("2012") && x.fuite) && Object.entries(n).some(([k, x]) => k.startsWith("2024") && x.fuite)) reussi();
    } catch (x) { setPanne((x as Error).message); } finally { setOccupe(false); }
  };
  if (corrige && !c["ar:php-2024"]?.fait) return <p className="note">Termine d'abord le correctif de 2024. Cette étape rejoue les requêtes avec ton propre code.</p>;
  const p = v[ici];
  return <>{!corrige && <div className="rang" style={{ marginBottom: 14 }}>{[["2012", "Serveur de 2012, sans filtre"], ["2024", "Serveur Windows de 2024, avec le filtre de 2012"]].map(([k, t]) => <button key={k} className={"bouton petit" + (an === k ? " fort" : " discret")} aria-pressed={an === k} onClick={() => { setAn(k); setIci(""); }}>{t}</button>)}</div>}
    <details><summary>La page du site, en PHP</summary><pre className="brut">{PAGE}</pre></details>
    <div className="outils">{REQUETES.map((r) => <button key={r[0]} className="bouton" disabled={occupe} onClick={() => void envoyer([r])}><code>/article.php{r[0]}</code></button>)}{corrige && <button className="bouton fort" disabled={occupe} onClick={() => void envoyer(REQUETES)}>Tout rejouer</button>}</div>
    {panne && <p className="alerte">{panne}</p>}
    {p && <ol className="trajet" aria-live="polite"><li><h4>Le navigateur envoie</h4><pre className="brut">GET /article.php{p.brut}</pre></li><li><h4>Le serveur transmet à PHP</h4><pre className="brut">{p.brut.includes("=") ? "une donnée nommée, rangée dans $_GET" : "un texte sans signe =, donné au programme"}</pre></li><li className={p.fuite ? "mauvais" : ""}><h4>Le programme démarre</h4><pre className="brut">php-cgi {p.options.join(" ")} article.php</pre>{p.fuite && <p>Le texte du visiteur est devenu une option.</p>}</li><li className={p.fuite ? "mauvais" : ""}><h4>Le visiteur reçoit</h4><pre className="brut">{p.fuite ? PAGE : `<h1>Article, page ${/page=(\d+)/.exec(p.brut)?.[1] ?? 1}</h1>`}</pre>{p.fuite && <p>Le code source, avec la clé. L'option <code>-s</code> sert à afficher un programme. D'autres options étaient plus graves encore.</p>}</li></ol>}
    {corrige && Object.keys(v).length >= REQUETES.length && <p className={Object.values(v).some((x) => x.fuite) ? "alerte" : "bon"} role="status">{Object.values(v).some((x) => x.fuite) ? "Une requête passe encore." : "Cinq requêtes rejouées. Aucune donnée ne devient une option, et les pages normales répondent."}</p>}
    {!corrige && <p className="douce" style={{ marginTop: 12 }}>Trouve une requête dangereuse sur chacun des deux serveurs.</p>}</>;
}
function Code({ e, reussi }: P) {
  const x = CODE_DOSSIERS.find((y) => y.id === e.exo)!, fait = !!useEtat().carnet["ar:" + x.id]?.fait;
  useEffect(() => { if (fait) reussi(); }, [fait]);
  return <ExerciceVue key={x.id} exo={x} prefixe="ar:" guide="vigie" reussi={reussi} />;
}
export const VUES: Record<Etape["genre"], (p: P) => React.ReactNode> = { choix: Choix, associer: Associer, ordre: Ordre, unique: Unique, inventaire: Inventaire, reseau: Reseau, passerelle: Passerelle, code: Code };
