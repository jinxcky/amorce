import { describe, expect, it } from "vitest";
import { CATEGORIES, CODE_DOSSIERS, CORRECTIFS, DOSSIERS, RUBRIQUES } from "../src/contenu/archives";
import { arretees, aCorrectif, bilan, cout, cvss, minute, pointUnique, premierProbleme, propager, SANS, SCENARIOS } from "../src/coeur/incident";

describe("dossiers d'incident", () => {
  for (const d of DOSSIERS) it(d.id, () => {
    for (const [r] of RUBRIQUES) expect(d.faits[r]?.length, r).toBeGreaterThan(0);
    const n = new Set(d.sources.map((s) => s.n));
    for (const f of Object.values(d.faits).flat()) { for (const s of f.sources) expect(n.has(s), f.texte).toBe(true); if (f.statut === "c") expect(f.sources.length, "fait confirmé sans source : " + f.texte).toBeGreaterThan(0); }
    for (const s of d.sources) { expect(s.url).toMatch(/^https:\/\//); expect(s.date).toMatch(/\d{4}|jour/); }
    for (const c of d.categories) expect(CATEGORIES).toContain(c);
    for (const q of d.questions) expect(q.choix.filter((c) => c.juste).length).toBe(1);
    for (const e of d.etapes) {
      expect(e.titre).not.toBe(""); expect([3, 4, 5]).toContain(e.phase);
      if (e.genre === "choix") { expect(e.cases.some((c) => c.juste)).toBe(true); expect(e.cases.some((c) => !c.juste)).toBe(true); expect(e.cases.every((c) => c.pourquoi)).toBe(true); }
      if (e.genre === "ordre") expect(premierProbleme(e.cases.map((c) => c.id!), Object.fromEntries(e.cases.map((c) => [c.id, c.besoins!])))).toBeUndefined();
      if (e.genre === "code") expect(CODE_DOSSIERS.some((x) => x.id === e.exo)).toBe(true);
      if (["reseau", "unique", "inventaire"].includes(e.genre)) expect(SCENARIOS[d.scenario]).toBeTruthy();
    }
    for (const p of [3, 4, 5]) expect(d.etapes.some((e) => e.phase === p)).toBe(true);
    expect(JSON.stringify(d)).not.toMatch(/[\u2013\u2014]/);
  });
  it("les avis de l'atelier sont fictifs et complets", () => { for (const c of CORRECTIFS) { expect(c.attributs.avis).toMatch(/^AMORCE-/); expect(c.attributs.cwe).toMatch(/^CWE-\d+$/); expect(cvss(c.attributs.vecteur)).toBeGreaterThan(0); expect(c.tests.some((t) => /régression/i.test(t.nom))).toBe(true); } });
});
describe("simulation", () => {
  const m = SCENARIOS.marees, h = SCENARIOS.hopital;
  it("sans défense, tout le réseau des Marées tombe", () => { expect(propager(m, SANS).at(-1)!.length).toBe(m.machines.length); expect(bilan(m, SANS).annuairePerdu).toBe(true); });
  it("l'annuaire est le point unique", () => { expect(pointUnique(m)).toBe("annuaire"); expect(arretees(m, ["annuaire"]).length).toBeGreaterThan(6); });
  it("le correctif seul ne suffit pas contre un compte volé", () => { expect(bilan(m, { ...SANS, corrigees: m.machines.map((x) => x.id) }).tombees.length).toBe(m.machines.length); });
  it("l'objectif est atteignable avec 8 jours, et exige de cloisonner", () => {
    const tous = m.machines.filter((x) => x.corrigeable).map((x) => x.id), ok: string[] = [];
    for (let i = 0; i < 32; i++) { const d = { corrigees: i & 1 ? tous : [], cloisons: !!(i & 2), comptes: !!(i & 4), copie: !!(i & 8), secours: !!(i & 16), isolees: [] }; if (cout(m, d) <= 8 && bilan(m, d).tombees.length <= 2 && d.copie) ok.push(String(i)); }
    expect(ok).toEqual(["15"]);
  });
  it("à l'hôpital, seules les machines sans correctif tombent", () => { expect(new Set(propager(h, SANS).at(-1))).toEqual(new Set(h.machines.filter((x) => !aCorrectif(x, SANS)).map((x) => x.id))); });
  it("corriger et isoler la radio arrête tout", () => { const d = { ...SANS, corrigees: h.machines.filter((x) => x.corrigeable).map((x) => x.id), isolees: ["radio"] }; expect(propager(h, d).at(-1)).toEqual(["accueil"]); });
  it("contenir à quatre machines est possible", () => {
    const essai = (t: string[], iso: string[]): number => { const n = minute(h, t, { ...SANS, isolees: iso }, 1); if (n.length === t.length) return t.length; if (n.length > 4) return 99; const ids = h.machines.map((x) => x.id).filter((x) => !iso.includes(x)); let r = 99; for (const a of ids) for (const b of ids) if (a < b && r > 4) r = Math.min(r, essai(n, [...iso, a, b])); return r; };
    expect(Math.min(...[["accueil", "urgences"], ["accueil", "affichage"], ["urgences", "affichage"]].map((i) => essai(minute(h, ["accueil"], SANS), i)))).toBe(4);
  });
  it("note CVSS identique à celle publiée", () => { expect(cvss("AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H")).toBe(9.8); expect(cvss("AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N")).toBe(6.1); expect(cvss("AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N")).toBe(7.5); expect(cvss("AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H")).toBe(8.8); });
});
