// Une entrée de progression, et la façon de réconcilier deux appareils.
export interface Entree { m: number; fait?: string; essais?: number; indices?: number; score?: number; erreurs?: number; s?: number; vues?: boolean; [k: string]: unknown }
export type Carnet = Record<string, Entree>;

/** Rien d'acquis ne se perd : on garde la première réussite et les plus grands compteurs. Le reste vient de la version la plus récente. */
export function fusionner(a: Entree | undefined, b: Entree | undefined): Entree {
  if (!a) return b!;
  if (!b) return a;
  const [vieux, neuf] = a.m <= b.m ? [a, b] : [b, a];
  const r: Entree = { ...vieux, ...neuf };
  if (a.fait && b.fait) r.fait = a.fait < b.fait ? a.fait : b.fait;
  for (const k of ["essais", "indices", "score", "erreurs", "s"] as const)
    if (a[k] !== undefined || b[k] !== undefined) r[k] = Math.max((a[k] as number) ?? 0, (b[k] as number) ?? 0);
  if (a.vues || b.vues) r.vues = true;
  return r;
}
export const identiques = (a: unknown, b: unknown): boolean => trier(a) === trier(b);
const trier = (x: unknown): string => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => (p < q ? -1 : 1))) : v));
