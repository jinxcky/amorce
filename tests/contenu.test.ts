import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { pbkdf2Sync } from "node:crypto";
import { readFileSync } from "node:fs";
import { LECONS, EPREUVES, DEFIS, PROJETS, MISSIONS, tousLesExos } from "../src/contenu";
import { Terminal } from "../src/coeur/terminal";
import { CODE_DOSSIERS, CORRECTIFS } from "../src/contenu/archives";
import type { Exo } from "../src/coeur/format";
import { executerCompile, verifierCompile } from "./compile";

// Chaque solution doit réussir et chaque point de départ doit échouer : aucun exercice
// impossible, aucun exercice déjà résolu.
// MOTEUR=pc utilise le Python installé ; par défaut, c'est celui du navigateur qui juge.
const pc = process.env.MOTEUR === "pc";
const { loadPyodide } = await import("pyodide");
const py = pc ? null : await loadPyodide();
if (py) py.runPython(readFileSync("public/bac/harnais.py", "utf8"));
const python = (demandes: unknown[]): any[] => {
  if (py) { const servir = py.globals.get("servir"); return demandes.map((d) => JSON.parse(servir(JSON.stringify(d)))); }
  const p = spawnSync("python", ["tests/lot.py"], { input: JSON.stringify(demandes), encoding: "utf8", maxBuffer: 1e8, env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" } });
  if (p.status !== 0) throw new Error(p.stderr);
  return JSON.parse(p.stdout) as any[];
};
if (py) it("le calcul d'empreinte est le vrai", () => {
  for (const [m, s, n, l] of [["phare", "sel", 1, 32], ["une phrase bien plus longue que soixante-quatre octets, pour changer de branche", "x", 50, 40]] as const) {
    expect(py.runPython(`import hashlib; hashlib.pbkdf2_hmac("sha256", ${JSON.stringify(m)}.encode(), b"${s}", ${n}, ${l}).hex()`)).toBe(pbkdf2Sync(m, s, n, l, "sha256").toString("hex"));
  }
});
// Points de départ volontairement sans fin : le navigateur les coupe (vérifié dans usage.py), pas ce test.
const SANS_FIN = new Set(["g-04-guide"]);
const exos = [...tousLesExos(), ...DEFIS, ...CODE_DOSSIERS, ...CORRECTIFS];
const rate = (b: any[]) => b.filter((x) => !x.ok).map((x) => `${x.nom} : ${x.message}`).join(" / ");

describe("exercices Python et SQL", () => {
  const lot = exos.filter((e) => e.langage === "python" || e.langage === "sql");
  const demande = (e: Exo, source: string) => e.langage === "sql"
    ? { fonction: "verifier_sql", base: e.base, source, solution: e.solution, controle: e.controle || null }
    : { fonction: "verifier", source, tests: e.tests, fichiers: e.fichiers };
  const r = python(lot.flatMap((e) => [demande(e, e.solution), demande(e, SANS_FIN.has(e.id) ? "" : e.depart)]));
  lot.forEach((e, i) => it(e.id, () => {
    expect(rate(r[2 * i])).toBe("");
    expect(r[2 * i + 1].every((x: any) => x.ok), "le départ réussit déjà").toBe(false);
  }));
  const demos = [...LECONS.filter((l) => l.langage === "python").flatMap((l) => [[l.id + " démo", l.demo.code, l.demo.entrees], [l.id + " exemple", l.exemple, ["5", "5", "phare"]]]), ...exos.filter((e) => e.autre && e.langage === "python").map((e) => [e.id + " autre", e.autre!.code, e.entrees])] as [string, string, string[]][];
  const rd = python(demos.map(([, source, entrees]) => ({ fonction: "tracer", source, entrees: /phare/.test(source) ? ["phare"] : entrees })));
  demos.forEach(([n], i) => it(n, () => { expect(rd[i].erreur).toBeNull(); expect(rd[i].attend).toBe(false); expect(rd[i].etapes.length).toBeGreaterThan(0); }));
});

describe("exercices JavaScript", async () => {
  const { executerJs, verifierJs } = new Function(readFileSync("public/bac/coeur-js.js", "utf8") + "; return { executerJs, verifierJs };")();
  for (const e of exos.filter((x) => x.langage === "js")) it(e.id, async () => {
    expect(rate(await verifierJs(e.solution, e.tests))).toBe("");
    expect((await verifierJs(e.depart, e.tests)).every((x: any) => x.ok)).toBe(false);
  });
  for (const l of LECONS.filter((x) => x.langage === "js")) it(l.id + " exemples", async () => { for (const c of [l.demo.code, l.exemple]) expect((await executerJs(c)).erreur).toBeNull(); });
});

describe("exercices au terminal", () => {
  const jouer = (e: Exo, lignes: string) => {
    const t = new Terminal(e.initiaux), vus = new Set<string>();
    const regles = e.tests.flatMap((x) => x.code.split("\n"));
    for (const l of ["", ...lignes.split("\n")]) { if (l) t.executer(l); for (const r of regles) if (/^(sortie|commande) /.test(r) && t.satisfait(r)) vus.add(r); }
    return regles.filter((r) => !vus.has(r) && !t.satisfait(r));
  };
  for (const e of exos.filter((x) => x.langage === "terminal")) it(e.id, () => {
    expect(jouer(e, e.solution)).toEqual([]);
    expect(jouer(e, "").length).toBeGreaterThan(0);
  });
  for (const l of LECONS.filter((x) => x.langage === "terminal")) it(l.id + " démo", () => {
    const t = new Terminal(l.initiaux);
    for (const c of [...l.demo.code.split("\n"), ...l.exemple.split("\n")]) expect(t.executer(c)).not.toMatch(/introuvable|Aucun fichier|refusée|fatal/);
  });
});

describe("exercices compilés", () => {
  const compile = (l: string) => /^(c|cpp|java)$/.test(l);
  for (const e of exos.filter((x) => compile(x.langage))) it(e.id, async () => {
    expect(rate(await verifierCompile(e.langage, e.solution, e.tests))).toBe("");
    expect((await verifierCompile(e.langage, e.depart, e.tests)).every((x: any) => x.ok), "le départ réussit déjà").toBe(false);
  }, 60000);
  for (const l of LECONS.filter((x) => compile(x.langage))) it(l.id + " exemples", async () => {
    for (const code of [l.demo.code, l.exemple]) { const r: any = await executerCompile(l.langage, code, l.demo.entrees); expect(r.erreur ?? null).toBeNull(); expect(r.sortie).not.toBe(""); expect(r.alertes ?? []).toEqual([]); }
  }, 60000);
});

describe("missions du terrain", () => {
  const r = python(MISSIONS.flatMap((m) => [
    { fonction: "verifier_web", source: m.correction, base: m.base, tests: m.tests },
    { fonction: "verifier_web", source: m.reparation, base: m.base, tests: m.tests },
  ]));
  MISSIONS.forEach((m, i) => it(m.id, () => {
    expect(rate(r[2 * i])).toBe("");
    expect(r[2 * i + 1].every((x: any) => x.ok)).toBe(false);
  }));
  // L'attaque décrite doit marcher sur le serveur vulnérable.
  for (const m of MISSIONS.filter((x) => x.requetes)) it(m.id + " : l'attaque aboutit", () => {
    let pot: Record<string, string> = {}, corps = "";
    const faites: any[] = [];
    for (const l of m.requetes.split("\n")) {
      const [q, c] = l.split(" | "), [methode, chemin, form] = q.split(" ");
      if (c && !c.startsWith("@")) { const i = c.indexOf("="); pot = { ...pot, [c.slice(0, i)]: c.slice(i + 1) }; }
      faites.push({ methode, chemin, corps: Object.fromEntries(new URLSearchParams(form ?? "")), cookies: { ...pot } });
      let [rep] = python([{ fonction: "web", source: m.serveur, base: m.base, requetes: faites }]);
      let d = rep.reponses.at(-1); pot = { ...pot, ...d.cookies };
      if (d.statut === 303) { faites.push({ methode: "GET", chemin: d.entetes.Location, corps: {}, cookies: { ...pot } }); [rep] = python([{ fonction: "web", source: m.serveur, base: m.base, requetes: faites }]); d = rep.reponses.at(-1); }
      corps = d.corps;
    }
    expect(corps).toContain(m.preuve === "@script" ? "<script>alert" : m.preuve);
  });
});

describe("cohérence du contenu", () => {
  it("chaque question a exactement une bonne réponse et une explication", () => {
    for (const l of LECONS) { expect(l.questions.length).toBeGreaterThanOrEqual(3); for (const q of l.questions) { expect(q.choix.filter((c) => c.juste).length, q.id).toBe(1); expect(q.explication, q.id).not.toBe(""); } }
  });
  it("chaque exercice a une consigne, un indice ou plus et une explication", () => {
    for (const e of LECONS.flatMap((l) => [l.guide, l.solo, l.defi])) { expect(e.consigne, e.id).not.toBe(""); expect(e.indices.length, e.id).toBeGreaterThan(0); expect(e.pourquoi, e.id).not.toBe(""); }
  });
  it("identifiants uniques, aucun tiret long", () => {
    const ids = [...exos, ...MISSIONS].map((e) => e.id); expect(new Set(ids).size).toBe(ids.length);
    expect(JSON.stringify([LECONS, EPREUVES, DEFIS, PROJETS, MISSIONS])).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("parcours de Puce", async () => {
  const { ROBOTS, CHAPITRES, EQUIPEMENTS } = await import("../src/contenu/monde");
  const r = python(ROBOTS.flatMap((n) => [{ fonction: "robot", source: n.solution, carte: n.carte, max_lignes: n.lignes }, { fonction: "robot", source: n.depart, carte: n.carte, max_lignes: n.lignes }]));
  ROBOTS.forEach((n, i) => it(n.id, () => { expect(r[2 * i].message).toBe(""); expect(r[2 * i].ok).toBe(true); expect(r[2 * i + 1].ok).toBe(false); }));
  it("les chapitres citent des épreuves et des projets qui existent", () => {
    const ids = new Set([...EPREUVES, ...PROJETS].map((e) => e.id));
    for (const c of CHAPITRES.filter((x) => x.pret)) for (const x of [...c.projets, ...(c.boss?.epreuves ?? [])]) expect(ids.has(x), x).toBe(true);
    expect(JSON.stringify([CHAPITRES, EQUIPEMENTS])).not.toMatch(/[\u2013\u2014]/);
  });
});
