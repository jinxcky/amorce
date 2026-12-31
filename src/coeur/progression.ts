// Tout est calculé à partir du carnet : XP, compétences, équipements. Rien n'est stocké deux fois,
// donc rien ne peut être gagné deux fois.
import { serie } from "./serie";
import { DEFIS, EPREUVES, LECONS, MISSIONS, PROJETS } from "../contenu";
import { CHAPITRES, EQUIPEMENTS, GRADES, ROBOTS } from "../contenu/monde";
import { CORRECTIFS, DOSSIERS } from "../contenu/archives";
import type { Lecon, Question } from "./format";
import type { Carnet } from "./fusion";
import type { Reglages } from "./etat";

export const SEUIL_QUIZ = 1; // toutes les questions justes, en autant de passages que nécessaire
const fait = (c: Carnet, k: string) => !!c[k]?.fait;
export const aide = (c: Carnet, id: string) => !!c["ex:" + id]?.vues; // solution consultée avant la réussite

export type EtatLecon = "neuve" | "commencee" | "consolider" | "validee";
export function etatLecon(c: Carnet, l: Lecon): EtatLecon {
  const solo = fait(c, `ex:${l.id}-solo`), quiz = fait(c, "qz:" + l.id);
  if (solo && quiz) return aide(c, `${l.id}-solo`) && !fait(c, `re:${l.id}-solo`) ? "consolider" : "validee";
  return ["guide", "solo", "defi"].some((x) => c[`ex:${l.id}-${x}`]) || c["qz:" + l.id] ? "commencee" : "neuve";
}
export const leconFaite = (c: Carnet, id: string) => { const l = LECONS.find((x) => x.id === id); return !!l && ["validee", "consolider"].includes(etatLecon(c, l)); };

export const robotsFaits = (c: Carnet) => ROBOTS.filter((r) => fait(c, "rb:" + r.id)).length;
export const epreuvesFaites = (c: Carnet, n: number) => (CHAPITRES[n].boss?.epreuves ?? []).filter((e) => fait(c, "ep:" + e)).length;
export function chapitreFini(c: Carnet, n: number) {
  const ch = CHAPITRES[n];
  if (n === 0) return robotsFaits(c) >= 3 && fait(c, "lab:montage");
  return !!ch.boss && epreuvesFaites(c, n) === ch.boss.epreuves.length;
}
export const chapitreOuvert = (c: Carnet, n: number, r: Reglages = {}) => n === 0 || (r.chapitres ?? []).includes(n) || chapitreFini(c, n - 1);
export const terrainOuvert = (c: Carnet, r: Reglages = {}, connecte = false) => (connecte ? r.terrain !== false : true) && (chapitreFini(c, 2) || (r.chapitres ?? []).includes(3));

/** Ce qui manque encore avant d'affronter le boss d'un chapitre. */
export function manqueBoss(c: Carnet, n: number) {
  const ch = CHAPITRES[n], l = LECONS.filter((x) => x.niveau === ch.niveau);
  const lecons = l.filter((x) => etatLecon(c, x) !== "validee");
  const projets = ch.projets.filter((p) => fait(c, "pj:" + p)).length;
  const voulus = n === 1 ? 1 : 2;
  return { lecons, projets: Math.max(0, voulus - projets), pret: !lecons.length && projets >= voulus };
}

export function xp(c: Carnet) {
  let t = 0;
  const compte = (id: string, plein: number) => {
    const e = c["ex:" + id];
    if (!e?.fait) return 0;
    return e.vues ? Math.round(plein * 0.2) : Math.max(Math.round(plein * 0.5), plein - (e.indices ?? 0) * Math.round(plein * 0.15));
  };
  for (const l of LECONS) { t += compte(l.id + "-guide", 10) + compte(l.id + "-solo", 25) + compte(l.id + "-defi", 40); if (fait(c, "qz:" + l.id)) t += 10; if (fait(c, `re:${l.id}-solo`)) t += 15; }
  for (const d of DEFIS) t += compte(d.id, 20 + 20 * Number(d.attributs.diff));
  for (const r of ROBOTS) if (fait(c, "rb:" + r.id)) t += 15 + 10 * r.chapitre;
  for (const p of PROJETS) if (fait(c, "pj:" + p.id)) t += 120;
  for (const e of EPREUVES) if (fait(c, "ep:" + e.id)) t += 100;
  for (const m of MISSIONS) { if (fait(c, "ms:" + m.id + ":attaque")) t += 20 * m.diff; if (fait(c, "ms:" + m.id)) t += c["ms:" + m.id].vues ? 15 : 40 * m.diff; }
  for (const k in c) if (k.startsWith("lab:") && c[k].fait) t += 30;
  for (const k in c) if (c[k].fait) t += k === "ar:charte" ? 0 : k.startsWith("ar:") ? 12 : k.startsWith("ra:") ? 60 : k.startsWith("co:") ? (k.endsWith(":lu") ? 5 : c[k].vues ? 10 : 50) : 0;
  return t;
}
export function grade(points: number) {
  const i = GRADES.findLastIndex((g) => points >= g.xp), suivant = GRADES[i + 1];
  return { ...GRADES[i], rang: i, suivant, part: suivant ? (points - GRADES[i].xp) / (suivant.xp - GRADES[i].xp) : 1 };
}

const defisFaits = (c: Carnet) => DEFIS.filter((d) => fait(c, "ex:" + d.id)).length;
export const missionsFaites = (c: Carnet) => MISSIONS.filter((m) => fait(c, "ms:" + m.id)).length;
const REGLES: Record<string, (c: Carnet) => boolean> = {
  lit: () => true, pc: (c) => fait(c, "lab:montage"), etabli: (c) => robotsFaits(c) >= 3,
  traceur: (c) => leconFaite(c, "d-01"), ram: (c) => leconFaite(c, "d-04"), cpu: (c) => leconFaite(c, "d-05"),
  gpu: (c) => ["affiche", "architecte", "jeu-raquette"].some((p) => fait(c, "pj:" + p)), enigma: (c) => leconFaite(c, "p-05"),
  arcade: (c) => ["nombre-mystere", "jeu-raquette"].some((p) => fait(c, "pj:" + p)), serveur: (c) => chapitreFini(c, 2),
  antenne: (c) => leconFaite(c, "w-01"), radar: (c) => defisFaits(c) >= 4, bouclier: (c) => missionsFaites(c) >= 3,
};
export const possede = (c: Carnet, id: string) => REGLES[id](c);
export const equipements = (c: Carnet) => EQUIPEMENTS.map((e) => ({ ...e, a: possede(c, e.id) }));

export interface Trophee { id: string; nom: string; preuve: string; a: boolean }
export function trophees(c: Carnet): Trophee[] {
  const sansAide = (ids: string[]) => ids.every((i) => fait(c, "ex:" + i) && !c["ex:" + i].vues && !c["ex:" + i].indices);
  const cat = (k: string) => DEFIS.filter((d) => d.attributs.cat === k).every((d) => fait(c, "ex:" + d.id));
  return [
    { id: "mains-nues", nom: "À mains nues", preuve: "Tous les exercices autonomes de l'atelier, sans indice", a: sansAide(LECONS.filter((l) => l.niveau === 0).map((l) => l.id + "-solo")) },
    { id: "pas-a-pas", nom: "Fin limier", preuve: "La leçon de débogage validée, mini-défi compris", a: leconFaite(c, "p-08") && fait(c, "ex:p-08-defi") },
    { id: "algo", nom: "Coupe-têtes", preuve: "L'Hydre Quadratique vaincue", a: chapitreFini(c, 2) },
    { id: "recursif", nom: "L'arbre infini", preuve: "L'arbre récursif dessiné sans voir la solution", a: fait(c, "ex:p-07-defi") && !aide(c, "p-07-defi") },
    { id: "crypto", nom: "Casseur de codes", preuve: "Tous les défis de cryptographie", a: cat("crypto") },
    { id: "linux", nom: "Rat de terminal", preuve: "Tous les défis Linux", a: cat("linux") },
    { id: "forensique", nom: "Rien ne se perd", preuve: "Tous les défis de forensique", a: cat("forensique") },
    { id: "gardien", nom: "Gardien du Phare", preuve: "Toutes les failles du Phare réparées", a: missionsFaites(c) === MISSIONS.length },
    { id: "archiviste", nom: "Archiviste", preuve: "Un rapport complet pour chaque dossier d'incident", a: DOSSIERS.every((d) => fait(c, "ra:" + d.id)) },
    { id: "reparateur", nom: "Réparateur", preuve: "Tous les avis de l'atelier corrigés", a: CORRECTIFS.every((x) => fait(c, "co:" + x.id)) },
    ...[7, 30, 100].map((n) => ({ id: "serie-" + n, nom: { 7: "Une semaine de feu", 30: "Un mois de feu", 100: "Cent jours de feu" }[n]!, preuve: `${n} jours de suite, au moins une fois`, a: serie(c).record >= n })),
    { id: "batisseur", nom: "Bâtisseur confirmé", preuve: "Six projets terminés", a: PROJETS.filter((p) => fait(c, "pj:" + p.id)).length >= 6 },
    { id: "memoire", nom: "Mémoire longue", preuve: "Vingt questions revues avec succès après plusieurs jours", a: Object.keys(c).filter((k) => k.startsWith("rv:") && Number(c[k].boite ?? 0) >= 2).length >= 20 },
  ];
}

// Révision espacée : une question réussie revient plus tard, une question ratée revient vite.
const JOURS = [1, 3, 8, 21, 60];
export function noterRevision(c: Carnet, q: string, juste: boolean, maintenant = Date.now()) {
  const e = c["rv:" + q], boite = juste ? Math.min(JOURS.length - 1, Number(e?.boite ?? 0) + (e ? 1 : 0)) : 0;
  return { boite, prochain: maintenant + JOURS[boite] * 864e5, erreurs: (e?.erreurs ?? 0) + (juste ? 0 : 1) };
}
export function aRevoir(c: Carnet, maintenant = Date.now()) {
  const questions: { q: Question; l: Lecon }[] = [];
  for (const l of LECONS) for (const q of l.questions) { const e = c["rv:" + q.id]; if (e && Number(e.prochain) <= maintenant) questions.push({ q, l }); }
  // Une solution consultée appelle un nouvel essai, à partir de zéro, deux jours plus tard.
  const exercices = LECONS.filter((l) => etatLecon(c, l) === "consolider" && maintenant - Date.parse(c[`ex:${l.id}-solo`].fait!) > 2 * 864e5);
  return { questions: questions.sort((a, b) => Number(c["rv:" + b.q.id].erreurs) - Number(c["rv:" + a.q.id].erreurs)), exercices };
}
export function lacunes(c: Carnet) {
  return LECONS.map((l) => ({
    l, poids: l.questions.reduce((s, q) => s + Number(c["rv:" + q.id]?.erreurs ?? 0), 0) + (etatLecon(c, l) === "consolider" ? 3 : 0) + (!fait(c, `ex:${l.id}-solo`) && Number(c[`ex:${l.id}-solo`]?.essais ?? 0) >= 4 ? 2 : 0),
  })).filter((x) => x.poids >= 2).sort((a, b) => b.poids - a.poids).slice(0, 4);
}

export function suite(c: Carnet, r: Reglages = {}): { titre: string; detail: string; lien: string } {
  if (!c["bd:0"]?.fait) return { titre: "Ouvrir les yeux", detail: "Chapitre 0, la plage des blocs perdus", lien: "#/bd/0" };
  for (const ch of CHAPITRES.filter((x) => x.pret)) {
    if (!chapitreOuvert(c, ch.n, r)) break;
    if (chapitreFini(c, ch.n)) continue;
    if (!c["bd:" + ch.n]?.fait) return { titre: ch.titre, detail: `Le chapitre ${ch.n} commence`, lien: `#/bd/${ch.n}` };
    if (ch.n === 0) {
      const p = ROBOTS.find((x) => x.chapitre === 0 && !fait(c, "rb:" + x.id));
      return p ? { titre: p.titre, detail: "Un parcours avec Puce", lien: "#/robot/" + p.id } : { titre: "Assembler un ordinateur", detail: "Montre ce que tu sais du matériel", lien: "#/simulation/montage" };
    }
    const l = LECONS.find((x) => x.niveau === ch.niveau && !["validee", "consolider"].includes(etatLecon(c, x)));
    if (l) return { titre: l.titre, detail: `Leçon, environ ${l.minutes} minutes`, lien: "#/lecon/" + l.id };
    const m = manqueBoss(c, ch.n);
    if (m.projets) { const p = PROJETS.find((x) => ch.projets.includes(x.id) && !fait(c, "pj:" + x.id))!; return { titre: p.titre, detail: "Un projet à construire", lien: "#/projet/" + p.id }; }
    if (m.lecons.length) return { titre: "Refaire sans filet", detail: m.lecons[0].titre, lien: "#/revisions" };
    return { titre: "Affronter le boss", detail: ch.titre, lien: "#/boss/" + ch.n };
  }
  return { titre: "Explorer les défis", detail: "Des énigmes de tous niveaux", lien: "#/defis" };
}
export function tempsParJour(c: Carnet) {
  const r: Record<string, number> = {};
  for (const k in c) if (k.startsWith("se:")) { const j = new Date(Number(k.split(":")[1])).toLocaleDateString("sv"); r[j] = (r[j] ?? 0) + Number(c[k].s ?? 0); }
  return r;
}
