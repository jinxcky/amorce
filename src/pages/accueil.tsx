import { useEffect, useMemo, useState } from "react";
import { CHAPITRES, PERSOS, type Perso } from "../contenu/monde";
import { chapitreFini, chapitreOuvert, possede } from "../coeur/progression";
import { noter, useEtat } from "../coeur/etat";
import { blocsDecor, Voxel } from "../ui/voxel";
import { Dit, Titre, Verrou } from "../ui/communs";
import { Sprite } from "../ui/sprites";
import { aller } from "../coeur/routeur";

export function Accueil() {
  const e = useEtat();
  useEffect(() => { document.title = "Amorce, apprendre à programmer en reconstruisant un monde"; }, []);
  const commence = !!e.profil || !!e.carnet["bd:0"];
  return <>
    <section className="hero">
      <div><h1>Un monde construit en code. Il manque des morceaux.</h1>
        <p>Sur l'archipel d'Amorce, les îles, les ponts et les machines sont des programmes. Quelque chose les efface. Apprends à les lire, à les réparer, puis à les défendre.</p>
        <div className="rang"><a className="bouton fort" href={e.profil?.role === "parent" ? "#/parent" : commence ? "#/base" : "#/bd/0"}>{commence ? "Reprendre" : "Commencer l'aventure"}</a>{!e.profil && <a className="bouton discret" href="#/compte">Se connecter</a>}</div>
        <p className="douce" style={{ marginTop: 18, fontSize: "1rem" }}>Gratuit, sans publicité. On peut essayer sans compte.</p></div>
      <div className="hero-ile"><Voxel blocs={blocsDecor("atelier")} titre="Une île flottante avec une grue de cuivre" /></div>
    </section>
    <section className="etapes">
      <div><Voxel blocs={blocsDecor("forge")} titre="La forge" /><h2>Écrire du vrai code</h2><p>Python, JavaScript, HTML et SQL s'exécutent pour de bon dans la page, ligne par ligne si tu veux voir la mémoire changer.</p></div>
      <div><Voxel blocs={blocsDecor("phare")} titre="Le phare" /><h2>Comprendre les failles</h2><p>Un journal fictif, enfermé dans ton navigateur, a été mal programmé. Trouve par où il fuit, puis répare-le.</p></div>
      <div><Voxel blocs={blocsDecor("tour")} titre="La tour" /><h2>Garder ce qu'on construit</h2><p>Chaque chapitre laisse un jeu, un outil ou un site, qu'on exporte et qu'on rejoue. Cinq minutes par jour suffisent pour garder sa flamme allumée.</p></div>
    </section>
  </>;
}

export function Histoire() {
  const { carnet: c, reglages: r } = useEtat();
  return <><Titre sous="Chaque île s'ouvre quand tu as vaincu le gardien de la précédente.">L'archipel</Titre>
    <div className="archipel">{CHAPITRES.map((ch) => {
      const ouvert = ch.pret && chapitreOuvert(c, ch.n, r), fini = ch.pret && chapitreFini(c, ch.n);
      return <a key={ch.n} className={"ile" + (ouvert ? "" : " fermee")} href={"#/chapitre/" + ch.n}><Voxel blocs={blocsDecor(ch.decor)} titre={ch.lieu} /><h3>{ch.n}. {ch.titre}</h3><p>{fini ? <span className="bon">Terminé</span> : ouvert ? ch.lieu : <Verrou>{ch.pret ? "Verrouillé" : "En construction"}</Verrou>}</p></a>;
    })}</div>
    <h2>Ceux que tu croises</h2>
    <div className="tuiles">{(Object.keys(PERSOS) as Perso[]).filter((p) => !p.startsWith("boss") || possedeBoss(c, p)).map((p) => <div className="tuile rang" key={p} style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><Sprite qui={p} taille={64} /><div><h3>{PERSOS[p].nom}</h3><p>{PERSOS[p].role}</p></div></div>)}</div>
  </>;
}
const possedeBoss = (c: Parameters<typeof possede>[0], p: Perso) => CHAPITRES.some((x) => x.boss?.qui === p && chapitreFini(c, x.n));

/** Bande dessinée : on avance case par case, au rythme du lecteur. */
export function BandeDessinee({ n, fin }: { n: number; fin?: boolean }) {
  const ch = CHAPITRES[n], { carnet, reglages } = useEtat(), planches = fin ? ch?.victoire : ch?.ouverture, [vues, setVues] = useState(1);
  const cle = (fin ? "bf:" : "bd:") + n, permis = ch?.pret && (fin ? chapitreFini(carnet, n) : chapitreOuvert(carnet, n, reglages));
  useEffect(() => setVues(1), [cle]);
  const suite = fin ? (CHAPITRES[n + 1]?.pret ? "#/bd/" + (n + 1) : "#/base") : "#/chapitre/" + n;
  if (!permis || !planches?.length) return <><Titre>Page encore scellée</Titre><p>Cette partie de l'histoire se débloque en avançant.</p><a className="bouton" href="#/histoire">Voir l'archipel</a></>;
  const finir = () => { noter(cle, { fait: new Date().toISOString() }); aller(suite); };
  return <><Titre sous={ch.lieu}>{fin ? `${ch.titre}, dernière page` : ch.titre}</Titre>
    <div className="bd" aria-live="polite">{planches.slice(0, vues).map((p, i) => <div key={i} className={"case" + (p.decor === "vide" ? " vide" : "")}>
      <Voxel blocs={blocsDecor(p.decor)} titre="" />
      <div className="case-textes">{p.repliques.map((x, j) => <p key={j} className={(j % 2 ? "droite " : "") + (x.qui === "nul" ? "nul" : "")}><strong>{PERSOS[x.qui].nom}</strong><br /><Dit texte={x.dit} /></p>)}</div>
      <div className="case-persos">{[...new Set(p.repliques.map((x) => x.qui))].map((q, j) => <Sprite key={q} qui={q} taille={104} inverse={j % 2 === 1} />)}</div>
    </div>)}</div>
    <div className="outils" style={{ marginTop: 14 }}>{vues < planches.length ? <><button className="bouton fort" onClick={() => setVues(vues + 1)}>Case suivante</button><button className="bouton discret" onClick={finir}>Passer</button></> : <button className="bouton fort" onClick={finir}>{fin ? "Continuer" : "Entrer dans le chapitre"}</button>}</div></>;
}

export function APropos() {
  return <><Titre>À propos et confidentialité</Titre><div className="pile">
    <div className="bloc"><h2>Ce qui est gardé, et pourquoi</h2><ul><li>Un identifiant choisi par la famille et l'empreinte d'un mot de passe : pour ouvrir le compte.</li><li>La progression, le code écrit et ses versions : pour reprendre sur n'importe quel appareil.</li><li>Les essais, leur résultat, le type d'erreur, les indices demandés et la durée active : pour repérer une notion à revoir.</li><li>Si l'élève active le rappel : l'heure choisie et l'adresse d'envoi donnée par son navigateur. La notification passe par le service du navigateur (Google, Mozilla, Apple ou Microsoft) et ne contient rien de personnel.</li><li>L'heure des connexions : pour qu'un parent remarque un accès anormal.</li></ul><p>Pas d'adresse e-mail, d'âge, de photo ni de localisation. Aucune publicité, aucun outil de mesure d'audience. Les mouvements de souris et la frappe ne sont pas enregistrés.</p></div>
    <div className="bloc"><h2>Qui peut le voir</h2><p>L'élève et son parent, personne d'autre. Les données sont sur un serveur Supabase situé à Paris, et chaque requête vérifie le compte. Le parent peut tout exporter et tout supprimer depuis son espace, et la suppression emporte aussi les copies. L'élève peut exporter ses données depuis son profil.</p><p>Sans compte, tout reste dans le navigateur.</p></div>
    <div className="bloc"><h2>Où le code s'exécute</h2><p>Les programmes tournent dans le navigateur, dans une zone isolée qui n'a accès ni au réseau, ni aux fichiers de l'ordinateur, ni à la session. Un programme trop long est arrêté au bout de quelques secondes.</p></div>
    <div className="bloc"><h2>Le terrain de cybersécurité</h2><p>Les sites attaqués ici sont fictifs et n'existent que dans la page ouverte. Aucune requête ne part vers un vrai service. Essayer ces techniques sur un système réel sans autorisation écrite est un délit, même pour rire et même sans rien casser.</p></div>
    <div className="bloc"><h2>Le mentor</h2><p>Ohm et les autres personnages suivent des règles écrites à la main : ils lisent les erreurs, posent des questions et donnent des indices. Ce n'est pas une intelligence artificielle.</p><p>Un assistant IA existe aussi, fermé par défaut. Seul le parent peut l'ouvrir. La question, l'exercice et le programme sont alors envoyés à Cloudflare, sans nom ni identifiant de compte. Cloudflare indique ne pas conserver ces contenus et ne pas entraîner de modèle avec. L'échange est gardé trente jours sur le compte, où l'élève et son parent peuvent le lire, puis il est effacé. Une réponse d'IA peut être fausse.</p></div>
    <div className="bloc"><h2>Univers et licences</h2><p>L'archipel, ses personnages et ses images sont originaux, dessinés par le code du site. Polices Atkinson Hyperlegible et Pixelify Sans, sous licence libre SIL. Python fonctionne grâce à Pyodide, l'éditeur grâce à CodeMirror. C et C++ sont compilés par Clang, Java par TeaVM et le compilateur d'OpenJDK. Minecraft et Scratch appartiennent à leurs propriétaires, qui ne sont pas liés à ce site.</p></div>
  </div></>;
}
export const useDecor = (d: Parameters<typeof blocsDecor>[0]) => useMemo(() => blocsDecor(d), [d]);
