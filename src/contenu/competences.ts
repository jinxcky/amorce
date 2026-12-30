// Chaque compétence dit où elle s'apprend, où elle ressert, et où elle doit être mobilisée sans qu'on la nomme.
import { LECONS } from "./index";
export type Domaine = "Programmation" | "Données et algorithmes" | "Machine et système" | "Web" | "Réseau" | "Sécurité";
export interface Competence { id: string; nom: string; domaine: Domaine; lien: string; lecon?: string; exos: string[]; ailleurs: string[]; inedits: string[] }
type Ligne = [string, string, Domaine, string[], string[]];
const L: Ligne[] = [
  ["d-01", "Suite d'instructions", "Programmation", ["pj:affiche", "rb:r-02"], ["ep:ep0-b"]], ["d-02", "Variables", "Programmation", ["pj:calculatrice", "ep:ep0-a"], ["ep:ep0-c"]], ["d-03", "Saisies et conversions", "Programmation", ["pj:calculatrice", "ep:ep0-a"], ["ep:ep0-c"]],
  ["d-04", "Binaire", "Machine et système", ["lab:memoire", "ex:ctf-05"], ["ex:ctf-05"]], ["d-05", "Fonctionnement d'une machine", "Machine et système", ["lab:processeur", "lab:montage"], ["lab:processeur"]], ["d-06", "Terminal et fichiers", "Machine et système", ["ex:ctf-01", "ex:ctf-02"], ["ex:ctf-03", "ex:ctf-10"]],
  ["p-01", "Conditions", "Programmation", ["rb:r-04", "pj:nombre-mystere"], ["ep:ep1-c"]], ["p-02", "Logique booléenne", "Programmation", ["pj:coffre-solidite", "lab:pare-feu"], ["ep:ep1-c"]], ["p-03", "Boucle tant que", "Programmation", ["rb:r-05", "pj:nombre-mystere"], ["rb:r-06", "ep:ep1-a"]], ["p-04", "Boucle sur une suite", "Programmation", ["pj:architecte", "rb:r-07"], ["ep:ep1-a", "ex:ctf-08"]],
  ["p-05", "Textes", "Données et algorithmes", ["pj:detecteur-phishing", "ex:ctf-04"], ["ep:ep1-a", "ex:ctf-11"]], ["p-06", "Listes", "Données et algorithmes", ["pj:taches", "pj:petit-cerveau"], ["ep:ep1-b", "ex:ctf-09"]], ["p-07", "Fonctions", "Programmation", ["pj:architecte", "rb:r-07"], ["ep:ep1-b", "pj:moteur-recherche"]], ["p-08", "Débogage", "Programmation", ["ep:ep1-c"], ["ep:ep1-c"]],
  ["p-09", "Dictionnaires", "Données et algorithmes", ["pj:petit-cerveau", "pj:detecteur-phishing"], ["ep:ep1-b", "pj:moteur-recherche"]], ["p-10", "Fichiers et erreurs", "Programmation", ["pj:taches"], ["ex:ctf-12"]], ["p-11", "Algorithmes et coût", "Données et algorithmes", ["lab:tri", "lab:arbre", "pj:petit-cerveau"], ["ex:ctf-08", "ex:ctf-09"]], ["p-12", "Objets", "Programmation", ["pj:moteur-recherche"], ["pj:moteur-recherche"]], ["p-13", "Historique avec Git", "Machine et système", ["ex:ctf-10"], ["ex:ctf-10"]],
  ["w-01", "Structure d'une page", "Web", ["pj:page-perso"], ["pj:meteo"]], ["w-02", "Mise en forme", "Web", ["pj:page-perso"], ["pj:jeu-raquette"]], ["w-03", "JavaScript", "Web", ["pj:meteo", "ep:ep2-b"], ["ep:ep2-b", "pj:jeu-raquette"]], ["w-04", "Interface interactive", "Web", ["pj:meteo"], ["pj:jeu-raquette"]],
  ["w-05", "Requêtes SQL", "Données et algorithmes", ["ep:ep2-a"], ["ep:ep2-a"]], ["w-06", "Tables reliées", "Données et algorithmes", ["ep:ep2-a"], ["ms:abonnement"]], ["w-07", "API", "Web", ["ep:ep2-c", "pj:moteur-recherche"], ["ep:ep2-c"]], ["w-08", "Mots de passe", "Sécurité", ["lab:mots-de-passe"], ["ms:abonnement"]],
];
export const COMPETENCES: Competence[] = [
  ...L.map(([l, nom, domaine, ailleurs, inedits]) => ({ id: l, nom, domaine, lien: "#/lecon/" + l, lecon: l, exos: [`ex:${l}-solo`], ailleurs, inedits })),
  { id: "paquets", nom: "Trajet des paquets", domaine: "Réseau", lien: "#/simulation/paquets", exos: ["lab:paquets"], ailleurs: ["ms:http"], inedits: ["lab:pare-feu"] },
  { id: "noms", nom: "Noms de domaine", domaine: "Réseau", lien: "#/simulation/dns", exos: ["lab:dns"], ailleurs: ["lab:hameconnage"], inedits: ["lab:bloqueur"] },
  { id: "filtrage", nom: "Filtrage du trafic", domaine: "Réseau", lien: "#/simulation/pare-feu", exos: ["lab:pare-feu"], ailleurs: ["lab:bloqueur"], inedits: ["lab:bloqueur"] },
  { id: "tromperie", nom: "Repérer une tromperie", domaine: "Sécurité", lien: "#/simulation/hameconnage", exos: ["lab:hameconnage"], ailleurs: ["pj:detecteur-phishing"], inedits: ["pj:detecteur-phishing"] },
  { id: "crypto", nom: "Chiffrement", domaine: "Sécurité", lien: "#/simulation/chiffrement", exos: ["lab:chiffrement"], ailleurs: ["ex:ctf-04", "ex:ctf-05"], inedits: ["ex:ctf-11"] },
  { id: "journaux", nom: "Analyse de journaux", domaine: "Sécurité", lien: "#/simulation/intrusions", exos: ["lab:intrusions"], ailleurs: ["ex:ctf-07"], inedits: ["ex:ctf-07", "ex:ctf-12"] },
  { id: "acces", nom: "Contrôle d'accès", domaine: "Sécurité", lien: "#/terrain/paywall", exos: ["ms:paywall"], ailleurs: ["ms:idor", "ms:session"], inedits: ["ms:abonnement"] },
  { id: "entrees", nom: "Se méfier des entrées", domaine: "Sécurité", lien: "#/terrain/injection", exos: ["ms:injection"], ailleurs: ["ms:xss"], inedits: ["ms:abonnement"] },
  { id: "config", nom: "Configuration sûre", domaine: "Sécurité", lien: "#/terrain/configuration", exos: ["ms:configuration"], ailleurs: ["lab:pare-feu"], inedits: ["ms:abonnement"] },
];
export const DOMAINES = [...new Set(COMPETENCES.map((c) => c.domaine))];
/** Domaine d'une activité ou d'une page, pour compter le temps et les réussites. */
export function domaineDe(cle: string): Domaine {
  const [t, id = ""] = cle.split(":");
  if (/^(ex|qz|rv|re)$/.test(t)) { const l = COMPETENCES.find((c) => c.lecon && id.startsWith(c.lecon)); if (l) return l.domaine; return /^ctf-0[1-3]$|ctf-10/.test(id) ? "Machine et système" : /^ctf-0[89]/.test(id) ? "Données et algorithmes" : "Sécurité"; }
  if (t === "ms") return "Sécurité";
  if (t === "lab") return COMPETENCES.find((c) => !c.lecon && c.exos.includes(cle))?.domaine ?? (/tri|arbre/.test(id) ? "Données et algorithmes" : /bloqueur/.test(id) ? "Réseau" : /mots-de-passe/.test(id) ? "Sécurité" : "Machine et système");
  if (t === "ep") return id.startsWith("ep2") ? (id === "ep2-a" ? "Données et algorithmes" : "Web") : "Programmation";
  if (t === "pj") return ["page-perso", "jeu-raquette", "meteo", "moteur-recherche"].includes(id) ? "Web" : ["petit-cerveau", "taches", "detecteur-phishing"].includes(id) ? "Données et algorithmes" : "Programmation";
  return "Programmation";
}
export const titreLecon = (id: string) => LECONS.find((l) => l.id === id)?.titre ?? id;
