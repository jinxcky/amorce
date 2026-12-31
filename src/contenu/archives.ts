// Les dossiers d'incident. Ajouter un dossier = déposer un fichier .txt dans ./dossiers (voir docs/ARCHIVES.md).
import { attributs, decouper, lireExos, lireQuestion, type Exo, type Question } from "../coeur/format";
import co from "./correctifs.txt?raw";

export type Statut = "c" | "e" | "i" | "p";
export const STATUTS: Record<Statut, { nom: string; aide: string }> = {
  c: { nom: "Confirmé", aide: "Publié par une source identifiée, citée à côté." }, e: { nom: "Estimé ou attribué", aide: "Hypothèse, estimation ou récit. Crédible, sans preuve publique complète." },
  i: { nom: "Non connu", aide: "Personne ne l'a rendu public." }, p: { nom: "Explication", aide: "Simplifié pour comprendre. Ce n'est pas une pièce de l'enquête." },
};
export interface Fait { statut: Statut; sources: number[]; texte: string }
export interface Case { texte: string; juste?: boolean; option?: string; id?: string; besoins?: string[]; heures?: number; pourquoi: string }
export interface Etape { id: string; genre: "associer" | "choix" | "reseau" | "unique" | "inventaire" | "ordre" | "code" | "passerelle"; phase: 3 | 4 | 5; mode: string; equipe?: "rouge" | "bleue"; titre: string; consigne: string; cases: Case[]; exo?: string; budget: number }
export interface Dossier {
  id: string; nom: string; date: string; accroche: string; organisation: string; categories: string[]; difficulte: number; minutes: number; scenario: string; cve: string; charte: boolean; relu: string; resume: string;
  faits: Record<string, Fait[]>; sources: { n: number; editeur: string; titre: string; date: string; url: string }[]; trier: { statut: Statut; texte: string; pourquoi: string }[]; schema: { titre: string; texte: string }[]; questions: Question[]; etapes: Etape[];
}
export const RUBRIQUES: [string, string][] = [["contexte", "Le contexte"], ["systemes", "Les systèmes concernés"], ["versions", "Les versions concernées"], ["mecanisme", "Le mécanisme"], ["chronologie", "Le déroulement"], ["consequences", "Les conséquences"], ["erreurs", "Ce qui a facilité l'incident"], ["protections", "Ce qui aurait limité les dégâts"], ["correctifs", "Les correctifs"], ["lecons", "Ce qu'il faut retenir"], ["inconnu", "Ce qu'on ne sait pas"], ["aujourdhui", "Et aujourd'hui ?"]];

export function lireDossier(texte: string): Dossier {
  const [{ entete: [id, nom, date, accroche, att], sections }] = decouper(texte), a = attributs(att), s = (n: string) => sections.find((x) => x.nom === n)?.texte ?? "", lignes = (n: string) => s(n).split("\n").filter(Boolean);
  const d: Dossier = {
    id, nom, date, accroche, organisation: a.organisation, categories: a.categories.split(",").map((x) => x.trim()), difficulte: Number(a.difficulte), minutes: Number(a.minutes), scenario: a.scenario ?? "", cve: a.cve ?? "", charte: !!a.charte, relu: a.relu, resume: s("resume"), faits: {},
    sources: lignes("sources").map((l) => { const [n, editeur, titre, quand, url] = l.split("|").map((x) => x.trim()); return { n: Number(n), editeur, titre, date: quand, url }; }),
    trier: lignes("trier").map((l) => { const [statut, x, pourquoi] = l.split("::").map((y) => y.trim()); return { statut: statut as Statut, texte: x, pourquoi }; }),
    schema: lignes("schema").map((l) => { const [titre, x] = l.split("|").map((y) => y.trim()); return { titre, texte: x }; }), questions: [], etapes: [],
  };
  for (const x of sections) {
    if (x.nom === "faits") d.faits[x.arg] = x.texte.split("\n").filter(Boolean).map((l) => { const m = /^\[([ceip])([\d,]*)\] (.+)$/.exec(l); if (!m) throw new Error(`Fait illisible dans ${id} : ${l}`); return { statut: m[1] as Statut, sources: m[2] ? m[2].split(",").map(Number) : [], texte: m[3] }; });
    else if (x.nom === "question") d.questions.push(lireQuestion(`${id}-q${d.questions.length + 1}`, x.texte));
    else if (x.nom === "etape") {
      const [tete, reglages = "", titre = ""] = x.arg.split("|").map((y) => y.trim()), g = attributs(reglages);
      d.etapes.push({ id: g.cle ?? "e" + (d.etapes.length + 1), genre: tete as Etape["genre"], phase: Number(g.phase) as 3, mode: g.mode ?? "", equipe: g.equipe as "rouge", titre, consigne: x.texte, cases: [], exo: g.exo, budget: Number(g.budget ?? 0) });
    } else if (x.nom === "cases") {
      const e = d.etapes.at(-1)!;
      e.cases = x.texte.split("\n").filter(Boolean).map((l) => {
        if (e.genre === "ordre") { const [i, t, b, h] = l.split("|").map((y) => y.trim()); return { id: i, texte: t, besoins: b ? b.split(",").map((y) => y.trim()) : [], heures: Number(h), pourquoi: "" }; }
        const [t, pourquoi] = l.split(" :: "); if (e.genre === "associer") { const [q, option] = t.split(" => "); return { texte: q, option, pourquoi }; }
        return { texte: t.slice(2), juste: t[0] === "+", pourquoi };
      });
    }
  }
  return d;
}
export const DOSSIERS: Dossier[] = Object.entries(import.meta.glob("./dossiers/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, t]) => lireDossier(t));
const EXOS = lireExos(co);
/** Exercices de code cités par un dossier, et avis fictifs de l'atelier des correctifs. */
export const CODE_DOSSIERS: Exo[] = EXOS.filter((e) => e.attributs.labo), CORRECTIFS: Exo[] = EXOS.filter((e) => !e.attributs.labo);
export const CATEGORIES = ["Ransomware", "Attaques destructrices", "Exploitation de vulnérabilités", "Failles web", "Compromission de serveurs", "Attaques réseau", "Vol de données", "Chaîne d'approvisionnement", "Attaques contre les infrastructures", "Erreurs de configuration", "Vulnérabilités de logiciels et de frameworks"];
export const RAPPORT: [string, string, string][] = [["probleme", "Le problème identifié", "Quoi, où, depuis quand. Des faits, sans accuser personne."], ["consequences", "Les conséquences possibles", "Pour l'organisation, et pour les gens qui en dépendent."], ["cause", "La cause technique", "Pas seulement ce qui est tombé : pourquoi c'était possible."], ["correctif", "Le correctif appliqué", "Ce que tu as changé, dans quel ordre, et pourquoi ce choix."], ["tests", "Les tests réalisés", "Comment tu sais que ça marche, et que rien d'autre n'a cassé."], ["risques", "Les risques qui restent", "Il en reste toujours. Lesquels, et qui les surveille ?"]];
export const LEXIQUE: [string, string, string][] = [
  ["CVE", "Le numéro public d'une vulnérabilité. CVE-2024-4577 : l'année d'attribution, puis un numéro. Tout le monde parle ainsi de la même faille.", "https://www.cve.org/"],
  ["CWE", "Le catalogue des **types** de faiblesses. CWE-79 désigne toutes les failles où le texte d'un visiteur devient du code dans une page.", "https://cwe.mitre.org/"],
  ["CVSS", "Une note de 0 à 10 qui mesure la gravité technique. Elle ne dit pas si **ton** installation est exposée.", "https://www.first.org/cvss/"],
  ["KEV", "La liste, tenue par la CISA, des vulnérabilités réellement exploitées. On corrige souvent celles-là en premier.", "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"],
  ["SBOM", "La liste des composants d'un logiciel, comme les ingrédients sur un paquet. Elle dit en une minute si tu es concerné.", "https://www.cisa.gov/sbom"],
  ["Changelog", "Le journal des changements d'un logiciel. On y cherche la ligne qui parle de sécurité avant de mettre à jour.", "https://keepachangelog.com/fr/"],
  ["Non-régression", "Vérifier que ce qui marchait marche encore. Un correctif qui casse le site sera retiré le lendemain.", ""],
  ["Risque résiduel", "Ce qui reste possible après la correction. On l'écrit, on le surveille, on ne le cache pas.", ""],
];
