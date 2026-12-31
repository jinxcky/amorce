// Lecture des fichiers de contenu (.txt). Le format est décrit dans docs/ECRIRE_UN_COURS.md.
import type { FichierInitial } from "./terminal";
export type Langage = "python" | "js" | "html" | "sql" | "terminal" | "c" | "cpp" | "java";
export interface Test { nom: string; code: string; entrees?: string[] }
export interface Exo {
  id: string; langage: Langage; titre: string; consigne: string; depart: string; solution: string;
  tests: Test[]; indices: string[]; pourquoi: string; autre?: { note: string; code: string };
  fichiers: Record<string, string>; initiaux: FichierInitial[]; base: string; controle: string; entrees: string[];
  attributs: Record<string, string>;
}
export interface Question { id: string; texte: string; choix: { texte: string; juste: boolean }[]; explication: string }
export interface Lecon {
  id: string; titre: string; langage: Langage; minutes: number; competence: string; niveau: number;
  objectif: string; cours: string; demo: { code: string; entrees: string[]; note: string }; exemple: string;
  guide: Exo; solo: Exo; defi: Exo; questions: Question[]; base: string; initiaux: FichierInitial[];
}

interface Section { nom: string; arg: string; texte: string }
const propre = (s: string) => s.replace(/^\n+/, "").replace(/\s+$/, "");
export const attributs = (s: string) => Object.fromEntries([...s.matchAll(/(\w+)=("[^"]*"|\S+)/g)].map((m) => [m[1], m[2].replace(/^"|"$/g, "")]));

export function decouper(texte: string) {
  return texte.replace(/\r\n/g, "\n").split(/^=== /m).slice(1).map((bloc) => {
    const fin = bloc.indexOf("\n");
    const entete = bloc.slice(0, fin).split("|").map((x) => x.trim());
    const sections: Section[] = bloc.slice(fin + 1).split(/^--- /m).slice(1).map((s) => {
      const f = s.indexOf("\n"), l = f < 0 ? s : s.slice(0, f), e = l.trim().indexOf(" ");
      return { nom: e < 0 ? l.trim() : l.trim().slice(0, e), arg: e < 0 ? "" : l.trim().slice(e + 1).trim(), texte: f < 0 ? "" : propre(s.slice(f + 1)) };
    });
    return { entete, sections };
  });
}

const liste = (s: string) => (s ? s.split(";").map((x) => x.trim()) : []);
function initial(arg: string, texte: string): FichierInitial {
  const [chemin] = arg.split(" "), a = attributs(arg);
  return { chemin, contenu: texte ? texte + "\n" : "", droits: a.droits ? parseInt(a.droits, 8) : undefined, proprio: a.proprio };
}

export function lireExo(id: string, langage: Langage, titre: string, sections: Section[], att: Record<string, string> = {}, baseCommune = ""): Exo {
  const x: Exo = { id, langage, titre, consigne: "", depart: "", solution: "", tests: [], indices: [], pourquoi: "", fichiers: {}, initiaux: [], base: baseCommune, controle: "", entrees: [], attributs: att };
  for (const s of sections) switch (s.nom) {
    case "consigne": case "guide": case "solo": case "defi": x.consigne = s.texte; x.entrees = liste(attributs(s.arg).entrees ?? ""); break;
    case "depart": x.depart = s.texte; break;
    case "solution": x.solution = s.texte; break;
    case "indice": x.indices.push(s.texte); break;
    case "pourquoi": x.pourquoi = s.texte; break;
    case "autre": x.autre = { note: s.arg, code: s.texte }; break;
    case "fichier": x.fichiers[s.arg.split(" ")[0]] = s.texte + "\n"; x.initiaux.push(initial(s.arg, s.texte)); break;
    case "base": x.base = s.texte; break;
    case "controle": x.controle = s.texte; break;
    case "test": { const [nom, e] = s.arg.split("|").map((y) => y.trim()); x.tests.push({ nom, code: s.texte, ...(e !== undefined && { entrees: liste(e) }) }); break; }
    default: throw new Error(`Section inconnue « ${s.nom} » dans ${id}`);
  }
  return x;
}

export function lireQuestion(id: string, texte: string): Question {
  const q: Question = { id, texte: "", choix: [], explication: "" };
  for (const l of texte.split("\n")) {
    if (/^[+-] /.test(l)) q.choix.push({ texte: l.slice(2), juste: l[0] === "+" });
    else if (l.startsWith("> ")) q.explication += (q.explication ? " " : "") + l.slice(2);
    else q.texte += (q.texte ? "\n" : "") + l;
  }
  return q;
}

export function lireLecons(texte: string): Lecon[] {
  return decouper(texte).map(({ entete: [id, titre, langage, minutes, competence], sections }) => {
    const l = { id, titre, langage: langage as Langage, minutes: Number(minutes), competence, niveau: 0, objectif: "", cours: "", demo: { code: "", entrees: [], note: "" }, exemple: "", questions: [], base: "", initiaux: [] } as unknown as Lecon;
    const exos: Record<string, Section[]> = {};
    let courant = "";
    for (const s of sections) {
      if (s.nom === "guide" || s.nom === "solo" || s.nom === "defi") { courant = s.nom; exos[courant] = [s]; }
      else if (s.nom === "question") { courant = ""; l.questions.push(lireQuestion(`${id}-q${l.questions.length + 1}`, s.texte)); }
      else if (courant) exos[courant].push(s);
      else if (s.nom === "objectif") l.objectif = s.texte;
      else if (s.nom === "cours") l.cours = s.texte;
      else if (s.nom === "exemple") l.exemple = s.texte;
      else if (s.nom === "base") l.base = s.texte;
      else if (s.nom === "fichier") l.initiaux.push(initial(s.arg, s.texte));
      else if (s.nom === "demo") l.demo = { code: s.texte, entrees: liste(attributs(s.arg).entrees ?? ""), note: "" };
      else throw new Error(`Section inconnue « ${s.nom} » dans ${id}`);
    }
    for (const [k, t] of [["guide", "Exercice guidé"], ["solo", "Exercice autonome"], ["defi", "Mini-défi"]] as const) l[k] = lireExo(`${id}-${k}`, l.langage, t, exos[k], {}, l.base);
    return l;
  });
}
export const lireExos = (texte: string): Exo[] =>
  decouper(texte).map(({ entete: [id, titre, langage, att = ""], sections }) => lireExo(id, langage as Langage, titre, sections, attributs(att)));
