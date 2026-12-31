import { useEffect, useState } from "react";
import { DEFIS, EPREUVES, LECONS, PROJETS } from "../contenu";
import { CHAPITRES, PERSOS, ROBOTS } from "../contenu/monde";
import { aRevoir, chapitreFini, chapitreOuvert, epreuvesFaites, etatLecon, manqueBoss, noterRevision, robotsFaits } from "../coeur/progression";
import { consigner, lire, lireEtat, noter, useEtat } from "../coeur/etat";
import type { Lecon, Question } from "../coeur/format";
import { Bulle, Cartes, Dit, Jauge, Md, Titre, Verrou } from "../ui/communs";
import { ExerciceVue, Essai } from "../ui/exercice";
import { TerminalVue } from "../ui/terminal";
import { Sprite } from "../ui/sprites";
import { aller } from "../coeur/routeur";

const LIBELLE = { neuve: "À découvrir", commencee: "Commencée", consolider: "À refaire sans filet", validee: "Validée" };
export function Ferme({ n }: { n: number }) {
  const ch = CHAPITRES[n];
  return <><Titre sous={ch.lieu}>{ch.titre}</Titre><Bulle qui={CHAPITRES[Math.max(0, n - 1)].guide}><p>Cette île est encore fermée. {n > 0 && CHAPITRES[n - 1].boss ? `Il faut d'abord vaincre ${PERSOS[CHAPITRES[n - 1].boss!.qui].nom}.` : "Termine d'abord le réveil : trois parcours de Puce et un ordinateur qui démarre."}</p></Bulle><p style={{ marginTop: 18 }}>Tu connais déjà ces notions ? Le boss du chapitre précédent peut se tenter à tout moment : si tu le bats, la porte s'ouvre.</p><a className="bouton" href={"#/chapitre/" + Math.max(0, n - 1)}>Aller au chapitre précédent</a></>;
}
export function Chapitre({ n }: { n: number }) {
  const { carnet: c, reglages: r } = useEtat(), ch = CHAPITRES[n];
  if (!ch) return <Titre>Ce chapitre n'existe pas</Titre>;
  const listes = <div className="colonnes" style={{ marginTop: 24 }}><div className="bloc"><h2>Ce que tu sauras faire</h2><ul>{ch.competences.map((x) => <li key={x}>{x}</li>)}</ul></div><div className="bloc"><h2>Pour passer à la suite</h2><ul>{ch.criteres.map((x) => <li key={x}>{x}</li>)}</ul><p className="douce">Durée indicative : {ch.duree.toLowerCase()}. Prends le temps qu'il faut.</p></div></div>;
  if (!ch.pret) return <><Titre sous={ch.lieu}>{ch.titre}</Titre><p>{ch.resume}</p><p className="note">Ce chapitre est en construction. Ses leçons ne sont pas encore écrites. Voici ce qu'il contiendra.</p>{listes}<div className="bloc" style={{ marginTop: 20 }}><h2>Projets prévus</h2><ul>{ch.projets.map((x) => <li key={x}>{x}</li>)}</ul></div></>;
  if (!chapitreOuvert(c, n, r)) return <Ferme n={n} />;
  if (n === 0) return <><Titre sous={ch.lieu}>{ch.titre}</Titre><Bulle qui="ohm"><p><Dit texte="Montre-moi deux choses, {nom} : que tu sais donner des ordres, et que tu sais monter une machine. Si c'est facile, tant mieux, on ira vite." /></p></Bulle>
    <h2 style={{ marginTop: 28 }}>Les parcours de Puce</h2><ListeRobots chapitre={0} /><h2 style={{ marginTop: 28 }}>Le poste de travail</h2><div className="tuiles"><a className={"tuile" + (c["lab:montage"]?.fait ? " faite" : "")} href="#/simulation/montage"><h3>Assembler un ordinateur</h3><p>{c["lab:montage"]?.fait ? "Il démarre" : "Des pièces, un schéma, une pièce de travers"}</p></a></div>
    {chapitreFini(c, 0) && <div style={{ marginTop: 24 }}><a className="bouton fort" href="#/bd/1">Suivre Ohm vers l'atelier</a></div>}{listes}</>;
  const lecons = LECONS.filter((l) => l.niveau === ch.niveau), faites = lecons.filter((l) => etatLecon(c, l) === "validee").length, m = manqueBoss(c, n), robots = ROBOTS.filter((x) => x.chapitre === n);
  return <><Titre sous={ch.lieu}>{ch.titre}</Titre><p>{ch.resume}</p>
    <div style={{ maxWidth: 520, margin: "0 0 26px" }}><Jauge part={faites / lecons.length} titre="Leçons validées" /><span className="douce">{faites} leçon{faites > 1 ? "s" : ""} validée{faites > 1 ? "s" : ""} sur {lecons.length}</span></div>
    <h2>Leçons</h2><div className="tuiles">{lecons.map((l) => { const e = etatLecon(c, l); return <a key={l.id} className={"tuile" + (e === "validee" ? " faite" : "")} href={"#/lecon/" + l.id}><h3>{l.titre}</h3><p>{LIBELLE[e]}, {l.minutes} min</p></a>; })}</div>
    {!!robots.length && <><h2 style={{ marginTop: 30 }}>Parcours de Puce</h2><ListeRobots chapitre={n} /></>}
    <h2 style={{ marginTop: 30 }}>Projets</h2><ListeProjets ids={ch.projets} />
    <h2 style={{ marginTop: 30 }}>Le gardien</h2><div className="bloc rang" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><Sprite qui={ch.boss!.qui} taille={96} /><div><h3>{PERSOS[ch.boss!.qui].nom}</h3><p>{PERSOS[ch.boss!.qui].role}</p>
      {!m.pret && !chapitreFini(c, n) && <p className="douce">Conseillé avant le combat : {m.lecons.length ? `${m.lecons.length} leçon${m.lecons.length > 1 ? "s" : ""}` : ""}{m.lecons.length && m.projets ? " et " : ""}{m.projets ? `${m.projets} projet${m.projets > 1 ? "s" : ""}` : ""}. Tu peux tenter ta chance quand même.</p>}
      <a className={"bouton" + (m.pret ? " fort" : "")} href={"#/boss/" + n}>{chapitreFini(c, n) ? "Revoir le combat" : "Affronter"}</a>{chapitreFini(c, n) && <> <a className="bouton discret" href={"#/bd/" + n + "/fin"}>Lire la suite de l'histoire</a></>}</div></div>{listes}</>;
}
export function ListeRobots({ chapitre }: { chapitre?: number }) {
  const { carnet: c } = useEtat();
  return <div className="tuiles">{ROBOTS.filter((x) => chapitre === undefined || x.chapitre === chapitre).map((x) => <a key={x.id} className={"tuile" + (c["rb:" + x.id]?.fait ? " faite" : "")} href={"#/robot/" + x.id}><h3>{x.titre}</h3><p>{c["rb:" + x.id]?.fait ? "Réussi" : x.notion}</p></a>)}</div>;
}
export function ListeProjets({ ids }: { ids?: string[] }) {
  const { carnet: c } = useEtat();
  return <div className="tuiles">{PROJETS.filter((p) => !ids || ids.includes(p.id)).map((p) => <a key={p.id} className={"tuile" + (c["pj:" + p.id]?.fait ? " faite" : "")} href={"#/projet/" + p.id}><h3>{p.titre}</h3><p>{c["pj:" + p.id]?.fait ? "Terminé, tu peux l'améliorer" : c["pj:" + p.id] ? "En chantier" : p.attributs.competences}</p></a>)}</div>;
}

function QuestionVue({ q, repondre }: { q: Question; repondre: (juste: boolean) => void }) {
  const [choix, setChoix] = useState<number | null>(null), [ordre] = useState(() => q.choix.map((_, i) => i).sort(() => Math.random() - 0.5));
  return <div><Md>{q.texte}</Md><div className="choix">{ordre.map((i) => <button key={i} className={"bouton " + (choix === null ? "" : q.choix[i].juste ? "juste" : i === choix ? "faux" : "")} aria-disabled={choix !== null} onClick={() => { if (choix === null) { setChoix(i); repondre(q.choix[i].juste); } }}><span><Md>{q.choix[i].texte}</Md></span></button>)}</div>
    {choix !== null && <p className="note" role="status"><strong className={q.choix[choix].juste ? "bon" : "mal"}>{q.choix[choix].juste ? "Oui. " : "Non. "}</strong>{q.explication}</p>}</div>;
}
export function Quiz({ l }: { l: Lecon }) {
  const [file, setFile] = useState(l.questions), [i, setI] = useState(0), [ratees, setRatees] = useState<Question[]>([]), [repondu, setRepondu] = useState(false), [tour, setTour] = useState(0), fini = i >= file.length;
  useEffect(() => { if (fini && !ratees.length) noter("qz:" + l.id, { fait: lire("qz:" + l.id)?.fait ?? new Date().toISOString() }); }, [fini]);
  if (fini && ratees.length) return <div className="bloc"><p>{ratees.length} question{ratees.length > 1 ? "s" : ""} à reprendre. Relis l'explication, puis réessaie.</p><button className="bouton fort" onClick={() => { setFile(ratees); setRatees([]); setI(0); setRepondu(false); setTour(tour + 1); }}>Reprendre</button></div>;
  if (fini) return <div className="bloc"><p className="bon"><strong>Toutes les réponses sont justes.</strong></p><p>Ces questions reviendront dans quelques jours, pour vérifier qu'elles sont bien rangées dans ta mémoire.</p></div>;
  const q = file[i];
  return <div className="bloc"><p className="douce">Question {i + 1} sur {file.length}</p><QuestionVue key={tour + q.id} q={q} repondre={(ok) => { setRepondu(true); if (!ok) setRatees([...ratees, q]); if (tour === 0) { consigner("question", q.id, { ok }); noter("rv:" + q.id, noterRevision(lireEtat().carnet, q.id, ok)); } }} />{repondu && <button className="bouton fort" onClick={() => { setI(i + 1); setRepondu(false); }}>Continuer</button>}</div>;
}

const ETAPES = ["Découvrir", "Essayer", "Avec un guide", "En autonomie", "Mini-défi", "Vérifier"];
export function LeconVue({ id }: { id: string }) {
  const l = LECONS.find((x) => x.id === id), { carnet: c, reglages: r } = useEtat(), [e, setE] = useState(() => Number(lire("pos:" + id)?.etape ?? 0));
  if (!l) return <Titre>Cette leçon n'existe pas</Titre>;
  const ch = CHAPITRES.find((x) => x.niveau === l.niveau && x.boss)!, rang = LECONS.indexOf(l), suivante = LECONS[rang + 1]?.niveau === l.niveau ? LECONS[rang + 1] : null;
  if (!chapitreOuvert(c, ch.n, r)) return <Ferme n={ch.n} />;
  const ok = [e > 0, e > 1, !!c[`ex:${id}-guide`]?.fait, !!c[`ex:${id}-solo`]?.fait, !!c[`ex:${id}-defi`]?.fait, !!c["qz:" + id]?.fait];
  const poser = (n: number) => { setE(n); noter("pos:" + id, { etape: n }); scrollTo(0, 0); };
  useEffect(() => { if (!lire("pos:" + id)) noter("pos:" + id, { etape: 0 }); }, [id]);
  const avancer = <button className="bouton fort" onClick={() => poser(e + 1)}>{ETAPES[e + 1]}</button>;
  return <><Titre sous={<Md>{l.objectif}</Md>}>{l.titre}</Titre>
    <ol className="fil" aria-label="Étapes de la leçon">{ETAPES.map((t, i) => <li key={t}><button aria-current={i === e ? "step" : undefined} className={ok[i] ? "ok" : ""} onClick={() => poser(i)}>{t}</button></li>)}</ol>
    {e === 0 && <div className="pile"><Cartes key={id} texte={l.cours} /><div className="rang">{avancer}<button className="bouton discret" onClick={() => poser(3)}>Je connais déjà, je passe à l'exercice</button></div></div>}
    {e === 1 && <div className="pile"><Md>{l.demo.note || "Lance, modifie, relance. Rien ne peut casser."}</Md>{l.langage === "terminal" ? <TerminalVue key={id} fichiers={l.initiaux} amorce={l.demo.code.split("\n").filter(Boolean)} /> : <Essai key={id} code={l.demo.code} langage={l.langage} base={l.base} />}{l.exemple && <div className="bloc"><h2>Dans la vraie vie</h2><pre className="brut" tabIndex={0}>{l.exemple}</pre></div>}{avancer}</div>}
    {e === 2 && <ExerciceVue key={id + "g"} exo={l.guide} guide={ch.guide} suite={avancer} />}
    {e === 3 && <ExerciceVue key={id + "s"} exo={l.solo} guide={ch.guide} suite={avancer} />}
    {e === 4 && <><ExerciceVue key={id + "d"} exo={l.defi} guide="kilo" suite={avancer} /><p style={{ marginTop: 18 }}>Le mini-défi est facultatif. <button className="bouton petit discret" onClick={() => poser(5)}>Passer aux questions</button></p></>}
    {e === 5 && <div className="pile"><Quiz key={id + "q"} l={l} />{ok[5] && (ok[3] ? <div className="bloc"><h2>Leçon {etatLecon(c, l) === "validee" ? "validée" : "terminée, à refaire sans filet dans deux jours"}</h2><p>Compétence travaillée : {l.competence}.</p><div className="rang">{suivante && <a className="bouton fort" href={"#/lecon/" + suivante.id} onClick={() => setE(0)}>{suivante.titre}</a>}<a className="bouton discret" href={"#/chapitre/" + ch.n}>Retour au chapitre</a></div></div> : <p className="note">Il reste l'exercice en autonomie. <button className="bouton petit" onClick={() => poser(3)}>Le faire</button></p>)}</div>}
  </>;
}

export function Boss({ n }: { n: number }) {
  const { carnet: c, reglages: r } = useEtat(), ch = CHAPITRES[n], b = ch?.boss, [touche, setTouche] = useState(false), [parole, setParole] = useState(0);
  if (!b) return <Titre>Aucun gardien ici</Titre>;
  if (!chapitreOuvert(c, n, r)) return <Ferme n={n} />;
  const faites = epreuvesFaites(c, n), fini = faites === b.epreuves.length, id = b.epreuves.find((x) => !c["ep:" + x]?.fait), exo = EPREUVES.find((x) => x.id === id), p = PERSOS[b.qui];
  return <><Titre sous={p.role}>{p.nom}</Titre>
    <div className={"arene" + (touche ? " touche" : "")}><div><Jauge part={1 - faites / b.epreuves.length} titre="Résistance du gardien" couleur="var(--rouge)" /><div className="plaques">{b.armure.map((a, i) => <span key={a} className={c["ep:" + b.epreuves[i]]?.fait ? "brisee" : ""}>{a}</span>)}</div><p style={{ fontFamily: "var(--pixel)", fontSize: "1.35rem", margin: 0 }} aria-live="polite">{fini ? "..." : b.provocations[parole % b.provocations.length]}</p></div><div style={fini ? { opacity: 0.35 } : undefined}><Sprite qui={b.qui} taille={190} inverse /></div></div>
    {fini ? <div className="bloc"><h2>Gardien vaincu</h2><p>Trois problèmes, trois programmes à toi, aucun indice. La suite est ouverte.</p><a className="bouton fort" href={`#/bd/${n}/fin`}>Lire la suite</a></div>
      : exo && <><p>Pas d'indice ici, et pas de limite d'essais non plus. Tu peux partir et revenir : les coups portés restent.</p><h2>{b.armure[faites]}</h2><ExerciceVue key={exo.id} exo={exo} prefixe="ep:" guide={ch.guide} sansAide reussi={() => { setTouche(true); setTimeout(() => setTouche(false), 900); }} rate={() => setParole((x) => x + 1)} /></>}
  </>;
}

const CATS: Record<string, string> = { linux: "Terminal", fichiers: "Fichiers", crypto: "Cryptographie", forensique: "Forensique", journaux: "Journaux", programmation: "Programmation" };
export function Defis() {
  const { carnet: c } = useEtat(), [cat, setCat] = useState("");
  return <><Titre sous="Des énigmes sans mode d'emploi. Certaines cachent une réponse de la forme AMORCE{...}.">Défis</Titre>
    <div className="rang" style={{ marginBottom: 18 }}>{["", ...Object.keys(CATS)].map((k) => <button key={k} className={"bouton petit" + (cat === k ? " fort" : " discret")} aria-pressed={cat === k} onClick={() => setCat(k)}>{CATS[k] ?? "Tous"}</button>)}</div>
    <div className="tuiles">{DEFIS.filter((d) => !cat || d.attributs.cat === cat).map((d) => <a key={d.id} className={"tuile" + (c["ex:" + d.id]?.fait ? " faite" : "")} href={"#/defi/" + d.id}><h3>{d.titre}</h3><p>{CATS[d.attributs.cat]}, {["", "facile", "moyen", "corsé", "redoutable"][Number(d.attributs.diff)]}</p></a>)}</div>
    <h2 style={{ marginTop: 34 }}>Parcours de Puce</h2>{robotsFaits(c) < 3 && <p>Les trois premiers servent d'échauffement.</p>}<ListeRobots /></>;
}
export function Defi({ id }: { id: string }) {
  const i = DEFIS.findIndex((x) => x.id === id), d = DEFIS[i];
  // Un défi à drapeau ne se vérifie qu'avec la réponse ; les autres se vérifient comme un exercice.
  if (!d) return <Titre>Ce défi n'existe pas</Titre>;
  const exo = d.attributs.drapeau === "1" ? d : { ...d, attributs: {} };
  return <><Titre>{d.titre}</Titre><ExerciceVue key={id} exo={exo} guide="vigie" suite={<a className="bouton fort" href={DEFIS[i + 1] ? "#/defi/" + DEFIS[i + 1].id : "#/defis"}>{DEFIS[i + 1] ? "Défi suivant" : "Tous les défis"}</a>} /></>;
}

export function Revisions() {
  const { carnet: c } = useEtat(), [lot] = useState(() => aRevoir(lireEtat().carnet)), [i, setI] = useState(0), [rep, setRep] = useState(false), x = lot.questions[i];
  const refaire = LECONS.filter((l) => etatLecon(c, l) === "consolider"), [exo, setExo] = useState<Lecon | null>(null);
  return <><Titre sous="Ce que tu as appris revient au bon moment, un peu avant que tu l'oublies.">Révisions</Titre>
    {x ? <div className="bloc"><p className="douce">Question {i + 1} sur {lot.questions.length}, leçon « {x.l.titre} »</p><QuestionVue key={x.q.id} q={x.q} repondre={(ok) => { setRep(true); consigner("question", x.q.id, { ok }); noter("rv:" + x.q.id, noterRevision(lireEtat().carnet, x.q.id, ok)); }} />{rep && <button className="bouton fort" onClick={() => { setI(i + 1); setRep(false); }}>Continuer</button>}</div> : <div className="bloc"><p>{lot.questions.length ? "C'est fait. Les questions ratées reviendront demain." : "Aucune question à revoir aujourd'hui."}</p></div>}
    <h2 style={{ marginTop: 30 }}>À refaire sans filet</h2>
    {!refaire.length && <p>Rien pour l'instant. Un exercice réussi après avoir vu la solution apparaît ici : il compte pour de bon quand tu le refais seul.</p>}
    <div className="tuiles">{refaire.map((l) => { const pret = lot.exercices.includes(l); return pret ? <button key={l.id} className="bouton" onClick={() => setExo(l)}>{l.solo.titre || l.titre}</button> : <div key={l.id} className="tuile fermee"><h3>{l.titre}</h3><p><Verrou>Laisse passer deux jours</Verrou></p></div>; })}</div>
    {exo && <div style={{ marginTop: 20 }}><h2>{exo.titre}</h2><ExerciceVue key={exo.id} exo={exo.solo} neuf prefixe="re:" reussi={() => noter(`re:${exo.id}-solo`, { fait: new Date().toISOString() })} /></div>}</>;
}
export const ouvrirSuite = (h: string) => aller(h);
