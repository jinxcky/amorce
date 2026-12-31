// Dialogue avec le bac à sable (public/bac). L'iframe a une origine opaque : elle ne voit
// ni la session, ni le stockage, ni la page.
import type { Exo, Test } from "./format";
export interface Souci { type: string; message: string; ligne: number | null; texte: string }
export interface Bilan { nom: string; ok: boolean; message: string; erreur?: Souci }
export type Trait = [number, number, number, number, string, number];
export interface Execution { sortie: string; erreur: Souci | null; attend: boolean; dessin?: Trait[]; colonnes?: string[]; lignes?: unknown[][]; vide?: boolean; fuites?: [number, number] | null; alertes?: { ligne: number; message: string }[] }
export interface Etape { ligne: number | null; globales: Record<string, string>; locales: Record<string, string>; fonction: string | null; sortie: string }

const RACINE = import.meta.env.BASE_URL;
let cadre: HTMLIFrameElement | null = null, pret: Promise<void> | null = null, numero = 0;
const attentes = new Map<number, { ok: (v: any) => void; non: (e: Error) => void }>();

function ouvrir() {
  return (pret ??= new Promise((ok, non) => {
    cadre = document.createElement("iframe");
    cadre.sandbox.add("allow-scripts");
    cadre.src = RACINE + "bac/index.html";
    cadre.title = "Bac à sable"; cadre.hidden = true;
    const trop = setTimeout(() => { pret = null; cadre?.remove(); non(new Error("Le bac à sable n'a pas répondu. Recharge la page.")); }, 20000);
    addEventListener("message", (ev) => {
      if (ev.source !== cadre?.contentWindow) return;
      if (ev.data?.bac === "pret") { clearTimeout(trop); ok(); return; }
      const a = attentes.get(ev.data?.id);
      if (!a) return;
      attentes.delete(ev.data.id);
      if (ev.data.panne) a.non(new Error(ev.data.panne === "TEMPS" ? "TEMPS" : "Le moteur n'a pas pu démarrer : " + ev.data.panne)); else a.ok(ev.data.resultat);
    });
    document.body.append(cadre);
  }));
}
async function demander<T>(moteur: "python" | "js" | "preparer" | "compiler", demande: unknown, ms?: number): Promise<T> {
  await ouvrir();
  const id = ++numero;
  return new Promise<T>((ok, non) => { attentes.set(id, { ok, non }); cadre!.contentWindow!.postMessage({ id, moteur, demande, ms }, "*"); });
}
const TEMPS: Souci = { type: "TempsDépassé", message: "Le programme tournait encore après 6 secondes, je l'ai arrêté.", ligne: null, texte: "" };
const garde = async <T,>(p: Promise<T>, secours: T) => p.catch((e: Error) => { if (e.message === "TEMPS") return secours; throw e; });

export const prechauffer = () => demander("preparer", null).catch(() => {});
/** Langages compilés dans le navigateur. Le compilateur ne se télécharge qu'à la première utilisation. */
export const compile = (l: string) => l === "c" || l === "cpp" || l === "java";
const charges = new Set<string>();
export const aTelecharger = (l: string) => (compile(l) && !charges.has(l === "java" ? l : "c") ? (l === "java" ? 5 : 27) : 0);
const compiler = <T,>(langage: string, plus: object) => demander<T>("compiler", { langage, ...plus }).then((r) => { charges.add(langage === "java" ? "java" : "c"); return r; });
export const executer = (langage: string, source: string, o: { entrees?: string[]; graine?: number; fichiers?: Record<string, string>; base?: string } = {}): Promise<Execution> =>
  compile(langage) ? compiler<Execution>(langage, { source, entrees: o.entrees ?? [] }) : garde<Execution>(langage === "js" ? demander("js", { source })
    : langage === "sql" ? demander<Execution>("python", { fonction: "executer_sql", base: o.base ?? "", source }).then((r) => ({ ...r, sortie: "", attend: false }))
    : demander("python", { fonction: "executer", source, entrees: o.entrees ?? [], graine: o.graine ?? 1, fichiers: o.fichiers ?? null }),
  { sortie: "", erreur: TEMPS, attend: false });
export const verifier = (e: Exo, source: string): Promise<Bilan[]> =>
  compile(e.langage) ? compiler<Bilan[]>(e.langage, { source, tests: e.tests }) : garde<Bilan[]>(e.langage === "js" ? demander("js", { source, tests: e.tests })
    : e.langage === "sql" ? demander("python", { fonction: "verifier_sql", base: e.base, source, solution: e.solution, controle: e.controle || null })
    : demander("python", { fonction: "verifier", source, tests: e.tests, fichiers: e.fichiers }, 9000),
  [{ nom: "Temps d'exécution", ok: false, message: TEMPS.message, erreur: TEMPS }]);
export const tracer = (source: string, entrees: string[] = [], fichiers?: Record<string, string>) =>
  garde(demander<{ etapes: Etape[]; sortie: string; erreur: Souci | null; attend: boolean }>("python", { fonction: "tracer", source, entrees, fichiers: fichiers ?? null }), { etapes: [], sortie: "", erreur: TEMPS, attend: false });
export interface ActionRobot { a: string; x: number; y: number; d: number; px?: number; py?: number }
export interface CourseRobot { actions: ActionRobot[]; sortie: string; erreur: Souci | null; ok: boolean; message: string; lignes: number; bloque: number | null }
export const courir = (source: string, carte: string[], max_lignes: number) =>
  garde(demander<CourseRobot>("python", { fonction: "robot", source, carte, max_lignes }), { actions: [], sortie: "", erreur: TEMPS, ok: false, message: "", lignes: 0, bloque: null });
export interface Requete { methode: string; chemin: string; corps?: Record<string, string>; cookies?: Record<string, string> }
export interface Reponse { statut: number; corps: string; cookies: Record<string, string>; entetes: Record<string, string>; panne?: Souci }
export const web = (source: string, base: string, requetes: Requete[]) =>
  garde(demander<{ reponses: Reponse[]; erreur: Souci | null }>("python", { fonction: "web", source, base, requetes }), { reponses: [], erreur: TEMPS });
export const verifierWeb = (source: string, base: string, tests: Test[]) =>
  garde<Bilan[]>(demander("python", { fonction: "verifier_web", source, base, tests }, 12000), [{ nom: "Temps d'exécution", ok: false, message: TEMPS.message }]);
