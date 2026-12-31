// Temps d'activité réelle : onglet visible et utilisé depuis moins de deux minutes. Une pause ne compte pas.
import { appareil, lire, noter } from "./etat";
import { domaineDe, genreDe } from "./analyse";
let actif = 0, dernier = 0, debut = 0, page = "", s = 0, d: Record<string, number> = {}, p: Record<string, number> = {}, g: Record<string, number> = {};
export const secondesActives = () => actif;
const PREFIXE: Record<string, string> = { lecon: "ex:", defi: "ex:", projet: "pj:", robot: "rb:", simulation: "lab:", terrain: "ms:", atelier: "at:", archives: "ar:", correctif: "co:" };
export const cleDePage = (c: string[]) => (c[0] === "boss" ? "ep:ep" + (Number(c[1]) - 1) : c[1] && PREFIXE[c[0]] ? PREFIXE[c[0]] + c[1] : "");
export const allerSur = (c: string[]) => { page = cleDePage(c); };
export function mesurer() {
  const vu = () => { dernier = Date.now(); }, ev = ["pointerdown", "keydown", "scroll", "pointermove"], PAS = 5;
  ev.forEach((e) => addEventListener(e, vu, { passive: true, capture: true })); vu();
  const sauver = () => { if (s) noter(`se:${debut}:${appareil}`, { s, d: { ...d }, p: { ...p }, g: { ...g } }); };
  const m = setInterval(() => {
    const t = Date.now(); if (document.hidden || t - dernier > 120000) return;
    // Après vingt minutes sans rien, c'est une nouvelle séance.
    const e = debut ? lire(`se:${debut}:${appareil}`) : undefined;
    if (!debut || (e && t - e.m > 20 * 60000)) { debut = t; s = 0; d = {}; p = {}; g = {}; }
    actif += PAS; s += PAS;
    if (page) { const dom = page.startsWith("at:") ? "Programmation" : domaineDe(page), ge = genreDe(page); d[dom] = (d[dom] ?? 0) + PAS; g[ge] = (g[ge] ?? 0) + PAS; if (/^(pj|at):/.test(page)) p[page] = (p[page] ?? 0) + PAS; } else d.Exploration = (d.Exploration ?? 0) + PAS;
    if (s % 30 === 0) sauver();
  }, PAS * 1000);
  const partir = () => { if (document.hidden) sauver(); }; addEventListener("visibilitychange", partir);
  return () => { sauver(); clearInterval(m); removeEventListener("visibilitychange", partir); ev.forEach((e) => removeEventListener(e, vu, { capture: true })); };
}
