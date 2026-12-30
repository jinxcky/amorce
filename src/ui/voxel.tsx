// Petit moteur de blocs en vue isométrique, dessiné sur un canvas. Textures générées ici, aucune image externe.
import { useEffect, useRef } from "react";
import type { Decor } from "../contenu/monde";
export type Bloc = [x: number, y: number, z: number, type: string];
const T = 16;
// dessus, face gauche, face droite, puis motif
const MATIERES: Record<string, [string, string, string, string?]> = {
  mousse: ["#4fae8c", "#39466f", "#2e3960", "herbe"], ardoise: ["#6876a8", "#4b5789", "#3c4673"], pierre: ["#8b97bf", "#66719b", "#535d85"],
  cuivre: ["#e08b56", "#bd6a3e", "#9a5230", "plaque"], vertdegris: ["#6cc7ad", "#479a86", "#377c6e", "plaque"], lumen: ["#ffe49a", "#f8c455", "#eaa93a", "lueur"],
  sable: ["#e6cf9c", "#c4a873", "#a88d5c"], eau: ["#3f7fc4", "#2f62a0", "#274f86", "onde"], bois: ["#a8764a", "#855a37", "#6d492c", "veine"], metal: ["#c3cce4", "#8f9ac0", "#737ea6", "plaque"],
  corail: ["#f58a72", "#cf6450", "#ae4f40"], violet: ["#b3a1f7", "#8672d2", "#6b59b3"], nuit: ["#2a3459", "#1f2747", "#181e39"], cristal: ["#a5f2dc", "#5fd9b8", "#3cb397", "lueur"],
  ecran: ["#2a3459", "#58d3a8", "#1f2747", "ecran"], portail: ["#cdbdff", "#a58bf7", "#8468dd", "lueur"], gold_block: ["#ffd95e", "#e8b437", "#c99526", "plaque"], verre: ["#cfe6ff66", "#a9ccf566", "#8fb8ea66"],
};
const cache = new Map<string, HTMLCanvasElement[]>();
const hasard = (n: number) => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 4294967296);
const nuancer = (c: string, k: number) => { const n = parseInt(c.slice(1, 7), 16); return `rgb(${[16, 8, 0].map((d) => Math.max(0, Math.min(255, Math.round(((n >> d) & 255) * k)))).join()})`; };
function matiere(nom: string) {
  let m = MATIERES[nom];
  if (!m) { // bloc inconnu (projet de l'élève) : une couleur stable tirée de son nom
    let h = 0; for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const teinte = (l: number) => { const f = (n: number) => { const k = (n + (h % 360) / 30) % 12; return Math.round(255 * (l - 0.4 * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }; return "#" + f(0) + f(8) + f(4); };
    m = [teinte(0.68), teinte(0.5), teinte(0.4)];
  }
  return m;
}
function textures(nom: string) {
  const deja = cache.get(nom); if (deja) return deja;
  const [a, b, c, motif] = matiere(nom);
  const r = [a, b, c].map((couleur, face) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = T;
    const x = cv.getContext("2d")!, alea = hasard(nom.length * 97 + nom.charCodeAt(0) * 13 + face * 7 + 5);
    if (couleur.length === 9) { x.fillStyle = couleur; x.fillRect(0, 0, T, T); return cv; }
    for (let i = 0; i < T; i += 2) for (let j = 0; j < T; j += 2) { x.fillStyle = nuancer(couleur, 0.93 + alea() * 0.14); x.fillRect(i, j, 2, 2); }
    const trait = (k: number, ...z: [number, number, number, number]) => { x.fillStyle = nuancer(couleur, k); x.fillRect(...z); };
    if (motif === "herbe" && face) { const v = matiere(nom)[0]; for (let i = 0; i < T; i += 2) { x.fillStyle = nuancer(v, face === 1 ? 0.82 : 0.68); x.fillRect(i, 0, 2, 4 + 2 * Math.floor(alea() * 3)); } }
    if (motif === "plaque") { trait(1.18, 0, 0, T, 1); trait(0.78, 0, T - 1, T, 1); trait(0.72, 2, 2, 2, 2); trait(0.72, 12, 2, 2, 2); trait(0.72, 2, 12, 2, 2); trait(0.72, 12, 12, 2, 2); }
    if (motif === "veine") for (let j = 3; j < T; j += 5) trait(0.8, 0, j, T, 1);
    if (motif === "onde" && !face) { trait(1.25, 2, 4, 6, 1); trait(1.25, 9, 10, 5, 1); }
    if (motif === "lueur") { trait(1.12, 4, 4, 8, 8); trait(1.2, 6, 6, 4, 4); }
    if (motif === "ecran" && face === 1) { x.fillStyle = "#12182e"; x.fillRect(1, 2, 14, 11); [[3, 4, 7], [3, 6, 4], [5, 8, 6], [3, 10, 5]].forEach(([i, j, l], k) => { x.fillStyle = ["#58d3a8", "#f5b83d", "#b09cf5", "#5cc8f0"][k]; x.fillRect(i, j, l, 1); }); }
    return cv;
  });
  cache.set(nom, r); return r;
}
const cle = (x: number, y: number, z: number) => x + "," + y + "," + z;
export function dessiner(ctx: CanvasRenderingContext2D, blocs: Bloc[], s: number, ox: number, oy: number) {
  const opaque = new Set(blocs.filter((b) => b[3] !== "verre").map((b) => cle(b[0], b[1], b[2])));
  ctx.imageSmoothingEnabled = false;
  const base = ctx.getTransform();
  for (const [x, y, z, t] of [...blocs].sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[2] - b[2] || a[0] - b[0])) {
    const px = ox + (x - y) * s, py = oy + (x + y) * (s / 2) - z * s, [haut, gauche, droite] = textures(t), k = s / T, e = 1.004;
    const face = (img: HTMLCanvasElement, a: number, b: number, c: number, d: number, i: number, j: number) => { ctx.setTransform(base); ctx.transform(a * e, b * e, c * e, d * e, i, j); ctx.drawImage(img, 0, 0); };
    if (!opaque.has(cle(x, y, z + 1))) face(haut, k, k / 2, -k, k / 2, px, py - s);
    if (!opaque.has(cle(x, y + 1, z))) face(gauche, k, k / 2, 0, k, px - s, py - s / 2);
    if (!opaque.has(cle(x + 1, y, z))) face(droite, k, -k / 2, 0, k, px, py);
  }
  ctx.setTransform(base);
}
export function cadrer(blocs: Bloc[]) {
  let [g, d, h, b] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, y, z] of blocs) { g = Math.min(g, x - y - 1); d = Math.max(d, x - y + 1); h = Math.min(h, (x + y) / 2 - z - 1); b = Math.max(b, (x + y) / 2 - z + 1); }
  return { g, h, l: d - g, t: b - h };
}
export function Voxel({ blocs, titre, className = "" }: { blocs: Bloc[]; titre: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const peindre = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (!r.width || !blocs.length) return;
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      const c = cadrer(blocs), s = Math.min(cv.width / (c.l + 0.5), cv.height / (c.t + 0.5));
      dessiner(cv.getContext("2d")!, blocs, s, (cv.width - c.l * s) / 2 - c.g * s, (cv.height - c.t * s) / 2 - c.h * s);
    };
    peindre();
    const o = new ResizeObserver(peindre); o.observe(cv);
    return () => o.disconnect();
  }, [blocs]);
  return <canvas ref={ref} role="img" aria-label={titre} className={"voxel " + className} />;
}

export const boite = (x: number, y: number, z: number, l: number, p: number, h: number, t: string): Bloc[] => {
  const r: Bloc[] = [];
  for (let i = 0; i < l; i++) for (let j = 0; j < p; j++) for (let k = 0; k < h; k++) r.push([x + i, y + j, z + k, t]);
  return r;
};
const fusion = (...l: Bloc[][]) => [...new Map(l.flat().map((b) => [cle(b[0], b[1], b[2]), b])).values()];
/** Une île flottante : un sol arrondi et sa racine de roche. */
function ile(rayon: number, sol: string, graine: number, trous = false): Bloc[] {
  const r: Bloc[] = [], alea = hasard(graine), c = rayon;
  for (let x = 0; x <= 2 * c; x++) for (let y = 0; y <= 2 * c; y++) {
    const d = Math.hypot(x - c, y - c) + alea() * 0.9;
    if (d > c + 0.2 || (trous && alea() < 0.16)) continue;
    r.push([x, y, 0, sol]);
    const fond = Math.floor((c - d) * 0.8 + alea() * 1.3);
    for (let z = 1; z <= fond; z++) r.push([x, y, -z, "ardoise"]);
  }
  return r;
}
const arbre = (x: number, y: number, t = "mousse"): Bloc[] => [...boite(x, y, 1, 1, 1, 2, "bois"), ...boite(x - 1, y - 1, 3, 3, 3, 1, t), [x, y, 4, t]];
const decors: Record<Decor, () => Bloc[]> = {
  plage: () => fusion(ile(5, "sable", 3), boite(0, 8, 0, 11, 3, 1, "eau"), arbre(3, 2), [[7, 4, 1, "cuivre"], [8, 4, 1, "vertdegris"], [7, 3, 1, "metal"], [7, 3, 2, "lumen"], [5, 7, 1, "corail"]]),
  forge: () => fusion(ile(5, "ardoise", 8), boite(2, 1, 1, 6, 1, 4, "cuivre"), boite(1, 2, 1, 1, 5, 4, "cuivre"), boite(3, 2, 1, 2, 2, 1, "pierre"), [[3, 2, 2, "lumen"], [4, 2, 2, "lumen"], [7, 4, 1, "metal"], [7, 5, 1, "metal"], [7, 4, 2, "metal"], [4, 7, 1, "bois"], [5, 1, 5, "vertdegris"], [5, 1, 6, "vertdegris"]]),
  atelier: () => fusion(ile(5, "mousse", 12), boite(2, 2, 1, 1, 1, 6, "cuivre"), boite(2, 2, 7, 6, 1, 1, "cuivre"), boite(7, 2, 5, 1, 1, 2, "vertdegris"), [[7, 2, 4, "lumen"]], boite(6, 5, 1, 2, 2, 2, "pierre"), boite(3, 6, 1, 2, 1, 1, "bois"), arbre(8, 8, "vertdegris")),
  cables: () => fusion(ile(5, "mousse", 21), boite(2, 3, 1, 1, 1, 6, "metal"), boite(8, 4, 1, 1, 1, 5, "metal"), boite(3, 3, 6, 5, 1, 1, "vertdegris"), [[2, 3, 7, "lumen"], [8, 4, 6, "corail"], [8, 3, 6, "vertdegris"]], boite(4, 6, 1, 2, 2, 2, "violet"), [[4, 7, 2, "ecran"], [5, 7, 2, "ecran"]]),
  cite: () => fusion(ile(5, "pierre", 34), boite(2, 2, 1, 2, 2, 5, "ardoise"), boite(5, 2, 1, 2, 2, 3, "pierre"), boite(2, 5, 1, 2, 2, 3, "nuit"), boite(6, 5, 1, 2, 2, 6, "ardoise"), [[3, 3, 5, "lumen"], [6, 6, 4, "lumen"], [7, 6, 6, "lumen"], [3, 6, 2, "lumen"], [6, 3, 3, "lumen"]]),
  tour: () => fusion(ile(4, "ardoise", 45), boite(3, 3, 1, 3, 3, 6, "violet"), boite(2, 2, 7, 5, 5, 1, "nuit"), boite(3, 3, 8, 3, 3, 1, "lumen"), boite(3, 3, 9, 3, 3, 1, "violet"), [[4, 5, 1, "nuit"], [4, 5, 2, "nuit"], [4, 5, 5, "lumen"]]),
  phare: () => fusion(ile(4, "mousse", 57), boite(3, 3, 1, 3, 3, 2, "metal"), boite(3, 3, 3, 3, 3, 2, "corail"), boite(3, 3, 5, 3, 3, 2, "metal"), boite(3, 3, 7, 3, 3, 1, "lumen"), boite(3, 3, 8, 3, 3, 1, "corail"), [[7, 5, 1, "bois"], [1, 6, 1, "ecran"]]),
  vide: () => fusion(ile(5, "ardoise", 71, true), [[2, 3, 3, "nuit"], [7, 2, 4, "ardoise"], [5, 6, 2, "portail"], [8, 7, 3, "nuit"], [3, 8, 4, "ardoise"]]),
};
const prets = new Map<string, Bloc[]>();
export function blocsDecor(d: Decor) { let b = prets.get(d); if (!b) prets.set(d, (b = decors[d]())); return b; }

/** La base personnelle : le sol grandit avec les pièces, chaque équipement a son modèle. */
const MEUBLES: Record<string, { p: [number, number]; m: Bloc[] }> = {
  lit: { p: [1, 1], m: [...boite(0, 0, 0, 3, 1, 1, "bois"), [0, 0, 1, "corail"]] },
  pc: { p: [1, 4], m: [...boite(0, 0, 0, 2, 1, 1, "bois"), [0, 0, 1, "ecran"], [1, 0, 1, "metal"]] },
  etabli: { p: [6, 1], m: [...boite(0, 0, 0, 3, 1, 1, "cuivre"), [0, 0, 1, "vertdegris"], [2, 0, 1, "lumen"]] },
  traceur: { p: [7, 4], m: [...boite(0, 0, 0, 2, 2, 1, "metal"), [0, 0, 1, "corail"]] },
  ram: { p: [11, 1], m: [[0, 0, 0, "vertdegris"], [0, 0, 1, "vertdegris"], [2, 0, 0, "vertdegris"], [2, 0, 1, "vertdegris"]] },
  cpu: { p: [14, 1], m: [...boite(0, 0, 0, 2, 2, 1, "metal"), [0, 0, 1, "cuivre"]] },
  gpu: { p: [11, 4], m: [...boite(0, 0, 0, 3, 1, 1, "nuit"), [0, 0, 1, "lumen"], [1, 0, 1, "nuit"], [2, 0, 1, "lumen"]] },
  enigma: { p: [15, 5], m: [[0, 0, 0, "bois"], [0, 0, 1, "violet"]] },
  arcade: { p: [1, 9], m: [[0, 0, 0, "corail"], [0, 0, 1, "ecran"], [0, 0, 2, "corail"], [2, 0, 0, "violet"], [2, 0, 1, "ecran"], [2, 0, 2, "violet"]] },
  serveur: { p: [6, 9], m: [...boite(0, 0, 0, 1, 1, 3, "nuit"), ...boite(2, 0, 0, 1, 1, 3, "nuit"), [0, 0, 1, "ecran"], [2, 0, 2, "ecran"]] },
  antenne: { p: [8, 12], m: [...boite(0, 0, 0, 1, 1, 4, "metal"), [0, 0, 4, "lumen"], [-1, 0, 3, "metal"], [1, 0, 3, "metal"]] },
  radar: { p: [11, 9], m: [...boite(0, 0, 0, 2, 2, 1, "violet"), [0, 0, 1, "metal"], [0, 0, 2, "cristal"]] },
  bouclier: { p: [15, 12], m: [[0, 0, 0, "cuivre"], [0, 0, 1, "cristal"], [0, 0, 2, "cristal"]] },
};
const PIECES: [string, number, number, string][] = [["Quartier général", 0, 0, "bois"], ["Atelier", 5, 0, "cuivre"], ["Laboratoire", 10, 0, "pierre"], ["Studio de jeux", 0, 8, "violet"], ["Salle des serveurs", 5, 8, "ardoise"], ["Centre de cybersécurité", 10, 8, "vertdegris"]];
export function blocsBase(eq: { id: string; piece: string; a: boolean }[]): Bloc[] {
  const r: Bloc[] = [];
  for (const [nom, x, y, sol] of PIECES) {
    const ouverte = eq.some((e) => e.piece === nom && e.a), l = x === 10 ? 7 : 5, p = y ? 6 : 7;
    for (let i = 0; i < l; i++) for (let j = 0; j < p; j++) r.push([x + i, y + j, 0, ouverte ? sol : "nuit"]);
    if (ouverte) for (let i = 0; i < l; i++) if (i % 2 === 0 || i === l - 1) r.push([x + i, y, 1, i === 0 ? "lumen" : "metal"]);
    if (y) for (let i = 0; i < l; i++) r.push([x + i, 7, 0, "nuit"]);
  }
  for (const e of eq) if (e.a) { const { p, m } = MEUBLES[e.id]; for (const [x, y, z, t] of m) r.push([p[0] + x, p[1] + y, z + 1, t]); }
  if (eq.find((e) => e.id === "bouclier")?.a) for (let i = 0; i < 17; i += 2) { r.push([i, 14, 1, "cristal"]); r.push([17, Math.min(13, i), 1, "cristal"]); }
  return fusion(r);
}
