import { Nouveaute, SerieBarre } from "./ui/serie";
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useChemin } from "./coeur/routeur";
import { enAttente, lire, lireEtat, noter, reessayer, useEtat } from "./coeur/etat";
import { allerSur, cleDePage, mesurer } from "./coeur/temps";
import { prechauffer } from "./coeur/bac";
import { Accueil, APropos, BandeDessinee, Histoire } from "./pages/accueil";
import { Base, Profil } from "./pages/base";
import { Boss, Chapitre, Defi, Defis, LeconVue, Revisions } from "./pages/parcours";
import { Titre } from "./ui/communs";
const paresseux = <P,>(f: () => Promise<{ default: React.ComponentType<P> }>) => lazy(f as never) as unknown as React.ComponentType<P>;
const Robot = paresseux<{ id: string }>(() => import("./pages/robot").then((m) => ({ default: m.Robot })));
const Laboratoire = paresseux<{ id?: string }>(() => import("./pages/laboratoire").then((m) => ({ default: m.Laboratoire })));
const Terrain = paresseux<{ id?: string }>(() => import("./pages/terrain").then((m) => ({ default: m.Terrain })));
const cr = () => import("./pages/creations");
const Projets = paresseux<object>(() => cr().then((m) => ({ default: m.Projets }))), ProjetVue = paresseux<{ id: string }>(() => cr().then((m) => ({ default: m.ProjetVue }))), Galerie = paresseux<object>(() => cr().then((m) => ({ default: m.Galerie }))), Atelier = paresseux<{ id?: string }>(() => cr().then((m) => ({ default: m.Atelier }))), GuideVue = paresseux<{ id: string }>(() => cr().then((m) => ({ default: m.GuideVue })));
const Archives = paresseux<{ id?: string; phase?: string }>(() => import("./pages/archives").then((m) => ({ default: m.Archives }))), Correctifs = paresseux<{ id?: string }>(() => import("./pages/archives").then((m) => ({ default: m.Correctifs })));
const Compte = paresseux<object>(() => import("./pages/compte").then((m) => ({ default: m.Compte }))), Parent = paresseux<object>(() => import("./pages/compte").then((m) => ({ default: m.Parent })));

const NAV: [string, string, string[]][] = [["base", "Ma base", ["base"]], ["histoire", "Aventure", ["histoire", "chapitre", "lecon", "boss", "bd"]], ["defis", "Défis", ["defis", "defi", "robot"]], ["laboratoire", "Laboratoire", ["laboratoire", "simulation", "terrain"]], ["archives", "Archives", ["archives", "correctifs", "correctif"]], ["projets", "Projets", ["projets", "projet", "galerie", "atelier", "guide"]], ["profil", "Profil", ["profil", "revisions"]]];
class Filet extends Component<{ children: ReactNode; cle: string }, { e: Error | null }> {
  state = { e: null as Error | null };
  static getDerivedStateFromError(e: Error) { return { e }; }
  componentDidUpdate(p: { cle: string }) { if (p.cle !== this.props.cle && this.state.e) this.setState({ e: null }); }
  render() { return this.state.e ? <div className="alerte"><h1>Un bloc est mal posé</h1><p>Cette page a rencontré une erreur. Ton travail est enregistré.</p><button className="bouton" onClick={() => location.reload()}>Recharger</button></div> : this.props.children; }
}
function Page({ c }: { c: string[] }) {
  const [p, a, b] = c;
  switch (p) {
    case "accueil": return <Accueil />; case "histoire": return <Histoire />; case "bd": return <BandeDessinee n={Number(a)} fin={b === "fin"} />; case "a-propos": return <APropos />;
    case "base": return <Base />; case "profil": return <Profil />; case "chapitre": return <Chapitre n={Number(a)} />; case "lecon": return <LeconVue key={a} id={a} />; case "boss": return <Boss n={Number(a)} />;
    case "defis": return <Defis />; case "defi": return <Defi id={a} />; case "robot": return <Robot key={a} id={a} />; case "revisions": return <Revisions />;
    case "laboratoire": return <Laboratoire />; case "simulation": return <Laboratoire id={a} />; case "terrain": return <Terrain id={a} />;
    case "archives": return <Archives id={a} phase={b} />; case "correctifs": return <Correctifs />; case "correctif": return <Correctifs id={a} />;
    case "projets": return <Projets />; case "projet": return <ProjetVue key={a} id={a} />; case "galerie": return <Galerie />; case "atelier": return <Atelier id={a} />; case "guide": return <GuideVue id={a} />;
    case "compte": return <Compte />; case "parent": return <Parent />;
    default: return <><Titre>Cette île n'est sur aucune carte</Titre><a className="bouton" href="#/accueil">Retour à l'accueil</a></>;
  }
}
/** Dit « Sauvegardé » uniquement après la réponse de la base de données. */
function Sauvegarde() {
  const e = useEtat(), [ouvert, setOuvert] = useState(false), heure = e.sauveLe ? new Date(e.sauveLe).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";
  const t = { local: "Sur cet appareil seulement", ok: `Sauvegardé à ${heure}`, envoi: "Envoi en cours", "hors-ligne": "Pas encore sauvegardé", echec: "Échec de la sauvegarde" }[e.sync], mal = e.sync === "echec" || e.sync === "hors-ligne";
  return <div className={"sync " + e.sync}><button onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}><span role="status">{t}</span></button>{ouvert && <div className="sync-detail">{e.sync === "local" ? <p>Sans compte, ton travail reste dans ce navigateur. Il disparaît si on efface ses données. <a href="#/compte" onClick={() => setOuvert(false)}>Se connecter</a></p> : mal ? <><p>{e.souci}</p><p>{enAttente()} élément{enAttente() > 1 ? "s" : ""} en attente. Un nouvel essai part tout seul.</p><button className="bouton petit" onClick={reessayer}>Réessayer maintenant</button></> : <p>{e.sync === "ok" ? "Le serveur a confirmé. Tu peux continuer sur un autre appareil." : "Le serveur n'a pas encore répondu."}</p>}</div>}</div>;
}
export function App() {
  const c = useChemin(), e = useEtat(), parent = e.profil?.role === "parent", cle = c.join("/");
  useEffect(() => { if (e.pret && !parent) return mesurer(); }, [e.pret, parent, e.profil?.id]);
  useEffect(() => {
    if (!e.pret) return; allerSur(c);
    if (cleDePage(c)) noter("reprise", { lien: "#/" + cle, y: 0 });
    // L'endroit exact de la page est noté quand on s'arrête de défiler.
    let m: ReturnType<typeof setTimeout>; const f = () => { clearTimeout(m); m = setTimeout(() => { if (cleDePage(c) && Math.abs(Number(lire("reprise")?.y ?? 0) - scrollY) > 150) noter("reprise", { lien: "#/" + cle, y: Math.round(scrollY) }); }, 1500); };
    addEventListener("scroll", f, { passive: true }); return () => { clearTimeout(m); removeEventListener("scroll", f); };
  }, [cle, e.pret]);
  const pref = e.carnet.pref; useEffect(() => { document.documentElement.style.fontSize = { grand: "112%", tresgrand: "125%" }[String(pref?.texte)] ?? ""; document.documentElement.classList.toggle("calme", !!pref?.calme); }, [pref]);
  useEffect(() => { const y = lireEtat().carnet.reprise; if (sessionStorage.getItem("retour") && y) { sessionStorage.removeItem("retour"); setTimeout(() => scrollTo(0, Number(y.y ?? 0)), 700); } else scrollTo(0, 0); document.getElementById("contenu")?.focus({ preventScroll: true }); if (["lecon", "robot", "projet", "boss", "defi", "chapitre", "correctif"].includes(c[0]) || cle.startsWith("archives/php-cgi")) void prechauffer(); }, [cle]);
  const nav = parent ? [["parent", "Espace parent", ["parent"]] as [string, string, string[]], ...NAV.filter((x) => !["base", "profil"].includes(x[0]))] : NAV;
  return <><a className="saut" href="#contenu" onClick={(x) => { x.preventDefault(); document.getElementById("contenu")?.focus(); }}>Aller au contenu</a>
    <header className="barre"><a className="marque" href="#/accueil">Amorce</a><nav aria-label="Principale">{nav.map(([h, t, p]) => <a key={h} href={"#/" + h} aria-current={p.includes(c[0]) ? "page" : undefined}>{t}</a>)}</nav>{e.pret && !parent && c[0] !== "accueil" && <><SerieBarre /><Sauvegarde /></>}<a className="compte-lien" href="#/compte">{e.profil ? "Compte" : "Se connecter"}</a></header>
    <main id="contenu" tabIndex={-1} style={{ outline: "none" }}><Nouveaute />{e.pret ? <Filet cle={cle}><Suspense fallback={<p>Chargement</p>}><Page c={c} /></Suspense></Filet> : <p>Chargement</p>}</main>
    <footer className="bas"><a href="#/a-propos">À propos et confidentialité</a><span>Terrain d'entraînement fictif. Ne teste jamais ces techniques sur un vrai site.</span></footer></>;
}
