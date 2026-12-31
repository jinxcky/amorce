// La série de jours. Calculée à partir du carnet : rien de nouveau n'est enregistré, le passé compte donc aussi.
// Choix assumés : le record ne se perd pas, un bouclier couvre un oubli, et aucun message ne culpabilise.
import type { Carnet } from "./fusion";
import { tempsParJour } from "./progression";
export const SEUIL = 300, PALIERS = [3, 7, 14, 30, 60, 100, 200, 365], BOUCLIERS = 2;
const jour = (t: number | string) => new Date(t).toLocaleDateString("sv"), plus = (j: string, n: number) => { const d = new Date(j + "T12:00"); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv"); };
export interface Serie { n: number; record: number; boucliers: number; valide: boolean; reste: number; prochain: number; semaine: { j: string; etat: "fait" | "bouclier" | "vide" | "aujourdhui" }[] }
export function serie(c: Carnet, maintenant = Date.now()): Serie {
  const temps = tempsParJour(c), faits = new Set(Object.keys(temps).filter((j) => temps[j] >= SEUIL)), auj = jour(maintenant);
  for (const k in c) if (c[k].fait && /^(ex|pj|rb|lab|ms|ep|qz|co|ra):/.test(k)) faits.add(jour(c[k].fait!));
  const proteges = new Set<string>(); let n = 0, record = 0, boucliers = 1;
  const debut = [...faits].filter((j) => j <= auj).sort()[0];
  if (debut) for (let j = debut; j <= auj; j = plus(j, 1)) {
    if (faits.has(j)) { n++; record = Math.max(record, n); if (n % 5 === 0) boucliers = Math.min(BOUCLIERS, boucliers + 1); }
    else if (j !== auj) { if (n && boucliers) { boucliers--; proteges.add(j); } else { n = 0; boucliers = 1; } }
  }
  const valide = faits.has(auj);
  return { n, record, boucliers, valide, reste: valide ? 0 : Math.max(1, Math.ceil((SEUIL - (temps[auj] ?? 0)) / 60)), prochain: PALIERS.find((p) => p > n) ?? n + 100,
    semaine: Array.from({ length: 7 }, (_, i) => { const j = plus(auj, i - 6); return { j, etat: faits.has(j) ? "fait" as const : proteges.has(j) ? "bouclier" as const : j === auj ? "aujourdhui" as const : "vide" as const }; }) };
}
