// Analyse pédagogique. Indépendante de l'expérience de jeu, calculée uniquement à partir de faits enregistrés.
import { DEFIS, EPREUVES, LECONS, MISSIONS, PROJETS } from "../contenu";
import { CODE_DOSSIERS, CORRECTIFS, DOSSIERS } from "../contenu/archives";
import { COMPETENCES, DOMAINES, domaineDe, type Competence, type Domaine } from "../contenu/competences";
import { CHAPITRES, ROBOTS } from "../contenu/monde";
import type { Activite, Reglages } from "./etat";
import type { Carnet } from "./fusion";
import { chapitreFini, chapitreOuvert, noterRevision, xp } from "./progression";

const JOUR = 864e5;
const fait = (c: Carnet, k: string) => !!c[k]?.fait;
const sansAide = (c: Carnet, k: string) => (fait(c, k) && !c[k].vues && !c[k].indices) || fait(c, k.replace("ex:", "re:"));
export const NIVEAUX = ["Non découvert", "Découvert", "En apprentissage", "En consolidation", "Maîtrisé", "Autonome"];
export interface Critere { nom: string; ok: boolean; note?: string }
export interface Maitrise { c: Competence; niveau: number; criteres: Critere[]; fragile: string }

/** Six critères. L'expérience gagnée n'entre jamais dans le calcul. */
export function maitrise(c: Carnet, k: Competence, r: Reglages = {}, maintenant = Date.now()): Maitrise {
  const l = k.lecon && LECONS.find((x) => x.id === k.lecon), questions = l ? l.questions.map((q) => c["rv:" + q.id]) : [], toutes = [...k.exos, ...k.ailleurs, ...k.inedits];
  const reussi = k.exos.some((x) => fait(c, x)), seul = k.exos.some((x) => sansAide(c, x)), quiz = l ? fait(c, "qz:" + k.lecon) : reussi;
  const parle = l ? [`ex:${l.id}-solo`, `ex:${l.id}-defi`, `ex:${l.id}-guide`] : toutes, ecrit = parle.filter((x) => String(c[x]?.explication ?? "").trim().length >= 40 || (x.startsWith("ra:") && fait(c, x))), explique = ecrit.some((x) => r.explications?.[x] !== false), relu = ecrit.some((x) => r.explications?.[x]);
  const ailleurs = k.ailleurs.some((x) => fait(c, x) && !c[x].vues), inedit = k.inedits.some((x) => sansAide(c, x)) || (!!l && sansAide(c, `ex:${l.id}-defi`));
  const dates = toutes.filter((x) => fait(c, x)).map((x) => Date.parse(c[x].fait!)), stable = l ? questions.filter((q) => Number(q?.boite ?? 0) >= 2).length >= Math.min(2, l.questions.length) : dates.length > 1 && Math.max(...dates) - Math.min(...dates) > 3 * JOUR;
  const essaye = toutes.slice(0, k.exos.length).some((x) => c[x]) || (!!l && ["guide", "defi"].some((x) => c[`ex:${l.id}-${x}`])), vu = essaye || !!c["qz:" + k.id] || !!c["pos:" + k.lecon];
  const niveau = !vu ? 0 : !essaye ? 1 : !(reussi && quiz) ? 2 : !(seul && (stable || ailleurs)) ? 3 : !(ailleurs && inedit && stable && explique) ? 4 : 5;
  const ratees = questions.filter((q) => q && Number(q.boite) === 0 && Number(q.erreurs) > 0).length, retard = questions.some((q) => q && Number(q.prochain) < maintenant - 14 * JOUR);
  const fragile = !reussi && k.exos.some((x) => Number(c[x]?.essais ?? 0) >= 4) ? "plusieurs essais sans réussite" : reussi && !seul && niveau === 3 && k.exos.some((x) => c[x]?.vues) ? "réussi après avoir vu la solution" : ratees ? `${ratees} question${ratees > 1 ? "s" : ""} ratée${ratees > 1 ? "s" : ""} à la dernière révision` : niveau >= 3 && retard ? "pas revu depuis longtemps" : "";
  return { c: k, niveau, fragile, criteres: [{ nom: "Exercice réussi", ok: reussi }, { nom: "Réussi sans aide", ok: seul }, { nom: "Expliqué avec ses mots", ok: explique, note: explique ? (relu ? "relu par un parent" : "pas encore relu") : "" }, { nom: "Réutilisé dans un autre contexte", ok: ailleurs }, { nom: "Problème inédit résolu", ok: inedit }, { nom: "Stable dans le temps", ok: stable }] };
}
export const bilanCompetences = (c: Carnet, r?: Reglages, t?: number) => COMPETENCES.map((k) => maitrise(c, k, r, t));

/** Le carnet tel qu'il était à une date : réussites datées et révisions rejouées depuis le journal. */
export function carnetAu(c: Carnet, a: Activite[], t: number): Carnet {
  const r: Carnet = {};
  for (const [k, v] of Object.entries(c)) { if (k.startsWith("rv:") || k.startsWith("se:")) continue; if (v.fait ? Date.parse(v.fait) <= t : v.m <= t) r[k] = v; }
  for (const x of a) if (x.type === "question" && Date.parse(x.le) <= t) r["rv:" + x.cible] = { m: 0, ...noterRevision(r, x.cible, !!x.donnees.ok, Date.parse(x.le)) };
  return r;
}
export function courbes(c: Carnet, a: Activite[], depuis: number, maintenant = Date.now(), points = 14) {
  return Array.from({ length: points }, (_, i) => { const t = depuis + ((maintenant - depuis) * i) / (points - 1), d = carnetAu(c, a, t), b = bilanCompetences(d, {}, t); return { t, xp: xp(d), solides: b.filter((x) => x.niveau >= 4).length, acquises: b.filter((x) => x.niveau >= 3).length }; });
}

export interface Seance { debut: number; s: number; d: Partial<Record<Domaine | "Exploration", number>>; p: Record<string, number>; g: Record<string, number> }
export const seances = (c: Carnet): Seance[] => Object.entries(c).filter(([k]) => k.startsWith("se:")).map(([k, v]) => ({ debut: Number(k.split(":")[1]), s: Number(v.s ?? 0), d: (v.d as Seance["d"]) ?? {}, p: (v.p as Record<string, number>) ?? {}, g: (v.g as Record<string, number>) ?? {} })).sort((a, b) => a.debut - b.debut);
export const cumuler = (l: Record<string, number | undefined>[]) => { const r: Record<string, number> = {}; for (const o of l) for (const k in o) r[k] = (r[k] ?? 0) + (o[k] ?? 0); return r; };

export function titreDe(cle: string): string {
  const [t, id] = cle.split(":"); if (!id) return cle;
  if (t === "rb") return "Puce : " + (ROBOTS.find((x) => x.id === id)?.titre ?? id);
  if (t === "ms") return MISSIONS.find((x) => x.id === id)?.titre ?? id;
  if (t === "lab") return "Simulation : " + id.replaceAll("-", " ");
  if (t === "at") return "Création libre";
  if (t === "ar" || t === "ra") { const d = DOSSIERS.find((x) => x.id === id), etape = cle.split(":")[2]; return d ? (t === "ra" ? "Rapport : " : "Dossier ") + d.nom + (etape ? ", " + (d.etapes.find((x) => x.id === etape)?.titre ?? (etape === "trier" ? "tri des faits" : "question")) : "") : CODE_DOSSIERS.find((x) => x.id === id)?.titre ?? id; }
  if (t === "co") return CORRECTIFS.find((x) => x.id === id)?.titre ?? id;
  const e = [...DEFIS, ...EPREUVES, ...PROJETS].find((x) => x.id === id); if (e) return e.titre;
  const m = /^(\w-\d\d)(?:-(guide|solo|defi))?/.exec(id), l = LECONS.find((x) => x.id === m?.[1]);
  return l ? l.titre + (m![2] ? { guide: ", exercice guidé", solo: ", en autonomie", defi: ", mini-défi" }[m![2]] : "") : id;
}
export const genreDe = (cle: string) => { const [t, id = ""] = cle.split(":"); return t === "pj" || t === "at" ? "Projets" : t === "lab" ? "Simulations" : t === "ms" ? "Missions du Phare" : t === "ar" || t === "ra" ? "Dossiers d'incident" : t === "co" ? "Correctifs" : t === "rb" ? "Parcours de Puce" : t === "ep" ? "Boss" : id.startsWith("ctf") ? "Défis" : "Leçons"; };

export interface Bilan {
  essais: number; reussis: number; exercices: number; sansIndice: number; corriges: number; aCorriger: number; mediane: number; tempsMedian: number; erreurs: [string, number][]; durs: { cle: string; n: number; ok: boolean }[]; guides: number; seuls: number; parGenre: [string, number][]; questions: number; justes: number;
}
const mediane = (l: number[]) => { const t = [...l].sort((a, b) => a - b); return t.length ? t[Math.floor(t.length / 2)] : 0; };
export function analyserExercices(a: Activite[]): Bilan {
  const es = a.filter((x) => x.type === "essai"), par = new Map<string, Activite[]>(), err: Record<string, number> = {}, genre: Record<string, number> = {};
  for (const e of es) { par.set(e.cible, [...(par.get(e.cible) ?? []), e]); if (e.donnees.e) err[e.donnees.e] = (err[e.donnees.e] ?? 0) + 1; }
  const nb: number[] = [], temps: number[] = [], durs: Bilan["durs"] = []; let sansIndice = 0, resolus = 0, corriges = 0, aCorriger = 0; const premier = { guide: [0, 0], solo: [0, 0] };
  for (const [cle, l] of par) {
    const i = l.findIndex((x) => x.donnees.ok), n = i < 0 ? l.length : i + 1; genre[genreDe(cle)] = (genre[genreDe(cle)] ?? 0) + 1;
    if (i >= 0) { resolus++; nb.push(n); temps.push(l.slice(0, n).reduce((s, x) => s + (x.donnees.s ?? 0), 0)); if (!l[i].donnees.i && !l[i].donnees.v) sansIndice++; }
    if (n > 1 || i < 0) { aCorriger++; if (i > 0 && !l[i].donnees.v) corriges++; }
    if (n >= 3) durs.push({ cle, n, ok: i >= 0 });
    const g = /-(guide|solo)$/.exec(cle)?.[1] as "guide" | "solo" | undefined; if (g) { premier[g][1]++; if (i === 0) premier[g][0]++; }
  }
  const q = a.filter((x) => x.type === "question"), part = ([x, y]: number[]) => (y ? x / y : -1);
  return { essais: es.length, reussis: resolus, exercices: par.size, sansIndice, corriges, aCorriger, mediane: mediane(nb), tempsMedian: mediane(temps.filter(Boolean)), erreurs: Object.entries(err).sort((x, y) => y[1] - x[1]).slice(0, 6), durs: durs.sort((x, y) => y.n - x.n).slice(0, 6), guides: part(premier.guide), seuls: part(premier.solo), parGenre: Object.entries(genre).sort((x, y) => y[1] - x[1]), questions: q.length, justes: q.filter((x) => x.donnees.ok).length };
}
export const inacheves = (c: Carnet) => Object.entries(c).filter(([k, v]) => /^(ex|pj|rb|ms|ep|co):/.test(k) && !/:(attaque|lu)$/.test(k) && !v.fait && (Number(v.essais ?? 0) > 0 || v.code)).sort((a, b) => b[1].m - a[1].m).map(([k, v]) => ({ cle: k, le: v.m, essais: Number(v.essais ?? 0) }));

/** Erreurs traduites : le nom technique ne dit rien à un parent. */
export const NOM_ERREUR: Record<string, string> = { SyntaxError: "Faute d'écriture du code", IndentationError: "Décalage des lignes", NameError: "Nom inconnu ou mal orthographié", TypeError: "Mélange de types, texte et nombre", ValueError: "Valeur impossible à convertir", IndexError: "Position hors de la liste", KeyError: "Clé absente du dictionnaire", ZeroDivisionError: "Division par zéro", TempsDépassé: "Boucle sans fin", AttributeError: "Fonction qui n'existe pas sur cet objet", RecursionError: "Fonction qui s'appelle sans fin", ReferenceError: "Nom inconnu en JavaScript", SQL: "Requête mal écrite", Résultat: "Programme correct, résultat différent de la consigne" };

/** Chaque recommandation cite le fait qui la justifie. Sans données suffisantes, on n'en donne pas. */
export function recommander(c: Carnet, a: Activite[], r: Reglages = {}, maintenant = Date.now()): { texte: string; preuve: string; lien: string }[] {
  const m = bilanCompetences(c, r, maintenant), b = analyserExercices(a), out: { texte: string; preuve: string; lien: string }[] = [], bas = (s: string) => s[0].toLowerCase() + s.slice(1);
  const frag = m.filter((x) => x.fragile), sol = m.filter((x) => x.niveau >= 4 && !x.fragile);
  if (frag[0]) out.push({ texte: sol.length ? `« ${sol.at(-1)!.c.nom} » est solide, mais « ${frag[0].c.nom} » reste à consolider.` : `Revoir « ${frag[0].c.nom} » serait utile.`, preuve: "Constat : " + frag[0].fragile + ".", lien: frag[0].c.lien });
  const ch = CHAPITRES.findLast((x) => x.boss && chapitreOuvert(c, x.n, r) && !chapitreFini(c, x.n)), avant = ch && frag.slice(1).find((x) => LECONS.find((l) => l.id === x.c.lecon)?.niveau === ch.niveau);
  if (avant) out.push({ texte: `Une révision de « ${bas(avant.c.nom)} » serait pertinente avant d'affronter le gardien du chapitre « ${ch.titre} ».`, preuve: "Constat : " + avant.fragile + ".", lien: avant.c.lien });
  const nb = (t: string) => new Set(a.filter((x) => x.type === "essai" && x.cible.endsWith("-" + t)).map((x) => x.cible)).size;
  if (nb("guide") >= 4 && nb("solo") >= 4 && b.guides - b.seuls >= 0.25) out.push({ texte: "Les exercices guidés passent bien, ceux à faire seul demandent plus d'essais. Reprendre un exercice en autonomie, sans regarder la leçon, aiderait.", preuve: `Réussite au premier essai : ${Math.round(b.guides * 100)} % avec guide, ${Math.round(b.seuls * 100)} % en autonomie.`, lien: "#/revisions" });
  const pj = PROJETS.find((p) => !fait(c, "pj:" + p.id) && CHAPITRES.some((x) => x.projets.includes(p.id) && chapitreOuvert(c, x.n, r)) && COMPETENCES.filter((k) => k.ailleurs.includes("pj:" + p.id)).length > 0 && COMPETENCES.filter((k) => k.ailleurs.includes("pj:" + p.id)).every((k) => maitrise(c, k, r).niveau >= 3));
  if (pj) out.push({ texte: `Le projet « ${pj.titre} » est à sa portée.`, preuve: "Toutes les notions qu'il utilise ont été réussies : " + COMPETENCES.filter((k) => k.ailleurs.includes("pj:" + pj.id)).map((k) => bas(k.nom)).join(", ") + ".", lien: "#/projet/" + pj.id });
  const e = b.erreurs.find(([n, x]) => n !== "Résultat" && x >= 5); if (e) out.push({ texte: `Une erreur revient souvent : ${bas(NOM_ERREUR[e[0]] ?? e[0])}. La leçon sur le débogage donne une méthode.`, preuve: `${e[1]} fois sur la période.`, lien: "#/lecon/p-08" });
  return out.slice(0, 4);
}
export function parDomaine(m: Maitrise[]) { return DOMAINES.map((d) => { const l = m.filter((x) => x.c.domaine === d); return { d, total: l.length, solides: l.filter((x) => x.niveau >= 4).length, encours: l.filter((x) => x.niveau > 0 && x.niveau < 4).length, moyenne: l.reduce((s, x) => s + x.niveau, 0) / l.length }; }); }
export { domaineDe };
