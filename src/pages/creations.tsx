import { DOSSIERS, RAPPORT } from "../contenu/archives";
import { useMemo, useState } from "react";
import { PROJETS } from "../contenu";
import { CHAPITRES } from "../contenu/monde";
import { GUIDES } from "../contenu/guides";
import type { Exo } from "../coeur/format";
import { chapitreOuvert } from "../coeur/progression";
import { executer } from "../coeur/bac";
import { garderVersion, lire, noter, useEtat } from "../coeur/etat";
import { Historique } from "../ui/historique";
import { telecharger, zipper } from "../coeur/zip";
import { Md, Titre } from "../ui/communs";
import { Attente, EditeurVue, Essai, ExerciceVue, useExecution } from "../ui/exercice";
import { Apercu, Sortie } from "../ui/sorties";
import { ListeProjets } from "./parcours";
import { aller } from "../coeur/routeur";

const EXT: Record<string, string> = { python: "py", js: "js", html: "html", sql: "sql", c: "c", cpp: "cpp", java: "java" };
const page = (t: string, c: string) => `<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${t.replace(/[<&]/g, "")}</title>\n</head>\n<body>\n${c}\n</body>\n</html>\n`;
async function exporter(titre: string, langage: string, code: string, notes: Record<string, string>, consigne = "") {
  const nom = titre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "creation", f: Record<string, string> = {}, fichier = langage === "html" ? "index.html" : langage === "java" ? "Main.java" : "programme." + EXT[langage];
  f[`${nom}/${fichier}`] = langage === "html" ? page(titre, code) : code + "\n";
  f[`${nom}/LISEZMOI.md`] = `# ${titre}\n\n${notes.description || consigne.split("\n")[0]}\n\n## Lancer\n\n${langage === "html" ? "Ouvre `index.html` dans un navigateur." : langage === "python" ? "Avec Python installé : `python programme.py`" : langage === "c" ? "Avec un compilateur : `gcc -Wall programme.c -o programme`, puis `./programme`" : langage === "cpp" ? "Avec un compilateur : `g++ -std=c++20 programme.cpp -o programme`, puis `./programme`" : langage === "java" ? "Avec un JDK installé : `java Main.java`" : "Voir le fichier `" + fichier + "`."}\n\n## Difficultés rencontrées\n\n${notes.difficultes || "À compléter."}\n\n## Prochaine version\n\n${notes.ameliorations || "À compléter."}\n\n## Garder l'historique avec Git\n\n\`\`\`\ngit init\ngit add .\ngit commit -m "Première version"\n\`\`\`\n\nAvant de publier quoi que ce soit en ligne, montre-le à un parent, et vérifie qu'il n'y a ni nom, ni adresse, ni mot de passe dans les fichiers.\n`;
  if (langage === "python" && code.includes("setblock")) {
    const r = await executer("python", code), l = [...new Set(r.sortie.split("\n").filter((x) => /^setblock ~-?\d* ~-?\d* ~-?\d* [\w:]+$/.test(x)))].slice(0, 60000).join("\n") + "\n";
    f[`${nom}/datapack/pack.mcmeta`] = JSON.stringify({ pack: { pack_format: 48, supported_formats: [4, 200], min_format: 4, max_format: 200, description: "Construit avec Python" } }, null, 2);
    for (const d of ["function", "functions"]) f[`${nom}/datapack/data/amorce/${d}/construire.mcfunction`] = l;
  }
  telecharger(nom + ".zip", zipper(f), "application/zip");
}

function Fiche({ cle, titre, langage, code, consigne }: { cle: string; titre: string; langage: string; code: string; consigne?: string }) {
  const e = lire(cle), [n, setN] = useState({ description: (e?.description as string) ?? "", difficultes: (e?.difficultes as string) ?? "", ameliorations: (e?.ameliorations as string) ?? "" });
  return <div className="bloc"><h2>Ta fiche de projet</h2>{([["description", "Décris ton projet à quelqu'un qui ne l'a jamais vu"], ["difficultes", "Ce qui t'a bloqué, et comment tu as fait"], ["ameliorations", "Ce que tu ajouteras ensuite"]] as const).map(([k, l]) => <label key={k} style={{ marginBottom: 12 }}>{l}<textarea rows={2} maxLength={1200} value={n[k]} onChange={(x) => setN({ ...n, [k]: x.target.value })} onBlur={() => noter(cle, n)} /></label>)}<button className="bouton" onClick={() => void exporter(titre, langage, (lire(cle)?.code as string) ?? code, n, consigne)}>Exporter en archive</button></div>;
}
export function Projets() {
  const { carnet: c, reglages: r } = useEtat();
  return <><Titre sous="Ce que tu construis reste à toi. Tout s'exporte.">Projets</Titre><div className="rang" style={{ marginBottom: 26 }}><a className="bouton fort" href="#/galerie">Ma galerie</a><a className="bouton" href="#/atelier">Atelier libre</a></div>
    {CHAPITRES.filter((x) => x.boss).map((ch) => <section key={ch.n} style={{ marginBottom: 28 }}><h2>{ch.titre}</h2>{chapitreOuvert(c, ch.n, r) ? <ListeProjets ids={ch.projets} /> : <p className="douce">Ces projets arrivent avec le chapitre {ch.n}.</p>}</section>)}
    <h2>Sur ton ordinateur</h2><p>Ces projets se font en dehors du site. Il t'accompagne, mais il ne peut pas vérifier le résultat.</p><div className="tuiles">{GUIDES.map((g) => <a key={g.id} className="tuile" href={"#/guide/" + g.id}><h3>{g.titre}</h3><p>{g.pour}</p></a>)}</div></>;
}
export function GuideVue({ id }: { id: string }) {
  const g = GUIDES.find((x) => x.id === id), { carnet } = useEtat(), k = "gd:" + id, faits = (carnet[k]?.etapes as number[]) ?? [];
  if (!g) return <Titre>Ce guide n'existe pas</Titre>;
  return <><Titre sous={g.pour}>{g.titre}</Titre><div className="pile">{g.adulte && <p className="alerte">{g.adulte}</p>}<div className="bloc"><h2>Objectif</h2><p>{g.objectif}</p></div><div className="bloc"><h2>Étapes</h2>{g.etapes.map((e, i) => <label key={i} style={{ display: "flex", gap: 6, marginBottom: 8 }}><input type="checkbox" checked={faits.includes(i)} onChange={() => noter(k, { etapes: faits.includes(i) ? faits.filter((x) => x !== i) : [...faits, i] })} /><span><Md>{e}</Md></span></label>)}</div><div className="bloc"><h2>Pour aller plus loin</h2><Md>{g.aller}</Md>{g.liens.map(([t, u]) => <p key={u}><a href={u} target="_blank" rel="noopener noreferrer">{t}</a> (site extérieur)</p>)}</div></div></>;
}
export function ProjetVue({ id }: { id: string }) {
  const p = PROJETS.find((x) => x.id === id), { carnet: c, reglages: r } = useEtat(), ch = CHAPITRES.find((x) => x.projets.includes(id));
  if (!p) return <Titre>Ce projet n'existe pas</Titre>;
  if (ch && !chapitreOuvert(c, ch.n, r)) return <><Titre>{p.titre}</Titre><p>Ce projet s'ouvre avec le chapitre « {ch.titre} ».</p><a className="bouton" href="#/projets">Retour aux projets</a></>;
  const fini = !!c["pj:" + id]?.fait;
  return <><Titre sous={"Compétences : " + p.attributs.competences}>{p.titre}</Titre><ExerciceVue key={id} exo={p} prefixe="pj:" guide={ch?.guide ?? "ohm"} enPlus={fini && <p className="note"><strong>Aller plus loin. </strong>{p.attributs.suite}</p>} suite={<a className="bouton fort" href="#/galerie">Voir dans ma galerie</a>} />{fini && <div style={{ marginTop: 20 }}><Fiche cle={"pj:" + id} titre={p.titre} langage={p.langage} code={p.depart} consigne={p.consigne} /></div>}</>;
}
function Oeuvre({ p, code }: { p: Exo; code: string }) {
  const [ouvert, setOuvert] = useState(false), e = lire("pj:" + p.id)!;
  return <article className="bloc"><div className="rang entre"><h2>{p.titre}</h2><div className="rang"><button className="bouton fort" onClick={() => setOuvert(!ouvert)}>{ouvert ? "Fermer" : "Essayer"}</button><a className="bouton discret" href={"#/projet/" + p.id}>Améliorer</a><button className="bouton discret" onClick={() => void exporter(p.titre, p.langage, code, e as unknown as Record<string, string>, p.consigne)}>Exporter</button></div></div><p>{(e.description as string) || <span className="douce">Ajoute une description depuis la page du projet.</span>}</p><p className="douce">Terminé le {new Date(e.fait!).toLocaleDateString("fr-FR")}. Compétences : {p.attributs.competences}.</p>{ouvert && (p.langage === "html" ? <Apercu html={code} hauteur={460} /> : <Essai code={code} langage={p.langage} fichiers={p.fichiers} />)}</article>;
}
const LANGS: [string, string, string][] = [["python", "Python", 'print("Bonjour")\n'], ["html", "Page web", "<h1>Ma page</h1>\n<style>\nh1 { color: teal; }\n</style>\n<script>\n\n</script>\n"], ["js", "JavaScript", 'console.log("Bonjour");\n'], ["sql", "SQL", "SELECT * FROM heros WHERE niveau > 3;\n"],
  ["c", "C", '#include <stdio.h>\n\nint main(void) {\n    printf("Bonjour\\n");\n    return 0;\n}\n'], ["cpp", "C++", '#include <iostream>\n\nint main() {\n    std::cout << "Bonjour" << std::endl;\n}\n'], ["java", "Java", 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Bonjour");\n    }\n}\n']];
const BASE = "CREATE TABLE heros (id INTEGER PRIMARY KEY, nom TEXT, niveau INTEGER, ile TEXT);\nINSERT INTO heros (nom, niveau, ile) VALUES ('Taxa', 9, 'Forge'), ('Relais', 5, 'Port'), ('Vigie', 8, 'Tour'), ('Puce', 2, 'Plage');";
export function Galerie() {
  const { carnet: c } = useEtat(), finis = PROJETS.filter((p) => c["pj:" + p.id]?.fait), rapports = DOSSIERS.filter((d) => c["ra:" + d.id]?.fait), libres = Object.entries(c).filter(([k, v]) => k.startsWith("at:") && !v.ote);
  return <><Titre sous="Visible seulement par toi et ton parent. Rien n'est publié.">Ma galerie</Titre><div className="pile">{!finis.length && !libres.length && !rapports.length && <div className="bloc"><p>Ta galerie est vide. Ton premier projet peut tenir en dix lignes.</p><a className="bouton fort" href="#/projets">Choisir un projet</a></div>}{finis.map((p) => <Oeuvre key={p.id} p={p} code={(c["pj:" + p.id].code as string) ?? p.depart} />)}</div>
    {!!rapports.length && <><h2 style={{ marginTop: 30 }}>Rapports d'incident</h2><div className="pile">{rapports.map((d) => { const t = c["ra:" + d.id].texte as Record<string, string>; return <details className="bloc" key={d.id}><summary>{d.nom}</summary>{RAPPORT.map(([k, n]) => <div key={k}><h3>{n}</h3><p style={{ whiteSpace: "pre-wrap" }}>{t[k]}</p></div>)}<a href={`#/archives/${d.id}/6`}>Reprendre ce rapport</a></details>; })}</div></>}
    {!!libres.length && <><h2 style={{ marginTop: 30 }}>Créations libres</h2><div className="tuiles">{libres.map(([k, v]) => <a key={k} className="tuile" href={"#/atelier/" + k.slice(3)}><h3>{String(v.nom)}</h3><p>{LANGS.find((l) => l[0] === v.langage)?.[1]}</p></a>)}</div></>}</>;
}
export function Atelier({ id }: { id?: string }) {
  const { carnet: c } = useEtat(), e = id ? c["at:" + id] : undefined;
  const creer = (l: string, code: string) => { const n = crypto.randomUUID().slice(0, 8); noter("at:" + n, { nom: "Sans titre", langage: l, code }); aller("#/atelier/" + n); };
  if (e && !e.ote) return <AtelierVue key={id} k={"at:" + id} />;
  return <><Titre sous="Pas de consigne, pas de note. Essaie ce qui te passe par la tête.">Atelier libre</Titre><div className="tuiles">{LANGS.map(([l, n, code]) => <button key={l} className="bouton" style={{ minHeight: 90 }} onClick={() => creer(l, code)}>{n}</button>)}</div><p style={{ marginTop: 20 }}>Astuce : en Python, <code>print("setblock ~0 ~0 ~0 stone")</code> pose un bloc en relief, et <code>from tortue import *</code> permet de dessiner.</p><a href="#/galerie">Retrouver mes créations</a></>;
}
function AtelierVue({ k }: { k: string }) {
  const e = lire(k)!, langage = String(e.langage), [code, setCode] = useState(String(e.code)), [nom, setNom] = useState(String(e.nom)), [garde, setGarde] = useState(true), x = useExecution(langage, undefined, langage === "sql" ? BASE : undefined), base = useMemo(() => langage === "sql", [langage]);
  const sauver = () => { if (code.length > 16000) return; noter(k, { code, nom: nom.trim() || "Sans titre" }); garderVersion(k, code); setGarde(true); };
  return <><Titre>{nom || "Sans titre"}</Titre><div className="rang" style={{ marginBottom: 14 }}><label>Nom<input value={nom} maxLength={60} onChange={(y) => { setNom(y.target.value); setGarde(false); }} /></label></div>
    {base && <details><summary>Table disponible</summary><pre className="brut">{BASE}</pre></details>}
    <Historique cle={k} code={code} restaurer={(y) => { setCode(y); noter(k, { code: y }); setGarde(true); }} />
    <div className="deux egal"><div><EditeurVue code={code} langage={langage} changer={(y) => { setCode(y); setGarde(false); }} lancer={() => { sauver(); if (langage !== "html") void x.lancer(code); }} /><div className="outils">{langage !== "html" && <button className="bouton fort" disabled={x.occupe} onClick={() => { sauver(); void x.lancer(code); }}>{x.occupe ? "En cours" : "Lancer"}</button>}<button className="bouton" disabled={garde || code.length > 16000} onClick={sauver}>{garde ? "À jour" : "Enregistrer"}</button><button className="bouton discret" onClick={() => void exporter(nom, langage, code, {})}>Exporter</button><button className="bouton discret" onClick={() => { noter(k, { ote: true, code: "" }); aller("#/atelier"); }}>Supprimer</button></div>{code.length > 16000 && <p className="alerte">Ce programme est trop long pour être enregistré ici. Exporte-le.</p>}</div>
      <div>{langage === "html" ? <Apercu html={code} /> : <><Attente langage={langage} occupe={x.occupe} />{x.panne && <p className="alerte">{x.panne}</p>}<Sortie r={x.r} entrees={x.entrees} saisir={x.saisir} /></>}</div></div></>;
}
