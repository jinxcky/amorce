import { CODE_DOSSIERS, CORRECTIFS, DOSSIERS } from "../src/contenu/archives";
import { describe, expect, it } from "vitest";
import { analyserExercices, bilanCompetences, carnetAu, courbes, inacheves, maitrise, recommander, seances, titreDe } from "../src/coeur/analyse";
import { COMPETENCES } from "../src/contenu/competences";
import { DEFIS, EPREUVES, LECONS, MISSIONS, PROJETS } from "../src/contenu";
import { ROBOTS } from "../src/contenu/monde";
import type { Activite } from "../src/coeur/etat";
import type { Carnet } from "../src/coeur/fusion";
import { xp } from "../src/coeur/progression";

const T = Date.parse("2027-03-01T12:00:00Z"), J = 864e5, F = (n: number) => new Date(T - n * J).toISOString();
let n = 0; const act = (cible: string, ok: boolean, plus: object = {}, jours = 1, type: Activite["type"] = "essai"): Activite => ({ id: String(n++), le: F(jours), type, cible, donnees: { ok, ...plus } });
const k = COMPETENCES.find((c) => c.id === "p-03")!, q = LECONS.find((l) => l.id === "p-03")!.questions;
const mot = "Je répète tant que la condition reste vraie, puis je sors de la boucle.";

describe("maîtrise", () => {
  const niv = (c: Carnet) => maitrise(c, k, {}, T).niveau;
  it("monte seulement avec de nouvelles preuves", () => {
    const c: Carnet = {}; expect(niv(c)).toBe(0);
    c["pos:p-03"] = { m: 1 }; expect(niv(c)).toBe(1);
    c["ex:p-03-solo"] = { m: 1, essais: 2 }; expect(niv(c)).toBe(2);
    c["ex:p-03-solo"] = { m: 1, essais: 3, fait: F(9), indices: 1 }; c["qz:p-03"] = { m: 1, fait: F(9) }; expect(niv(c)).toBe(3);
    c["rb:r-05"] = { m: 1, fait: F(8) }; expect(niv(c)).toBe(3); // toujours pas réussi sans aide
    c["re:p-03-solo"] = { m: 1, fait: F(5) }; expect(niv(c)).toBe(4);
    c["rb:r-06"] = { m: 1, fait: F(4) }; expect(niv(c)).toBe(4);
    for (const x of q) c["rv:" + x.id] = { m: 1, boite: 2, prochain: T + J, erreurs: 0 }; expect(niv(c)).toBe(4);
    c["ex:p-03-solo"].explication = mot; expect(niv(c)).toBe(5);
    expect(maitrise(c, k, { explications: { "ex:p-03-solo": false } }, T).niveau).toBe(4); // le parent juge l'explication floue
  });
  it("beaucoup d'expérience ne fait pas une maîtrise", () => {
    const c: Carnet = {}; for (const l of LECONS) c[`ex:${l.id}-solo`] = { m: 1, fait: F(3), vues: true }; for (const l of LECONS) c["qz:" + l.id] = { m: 1, fait: F(3) };
    expect(xp(c)).toBeGreaterThan(300); expect(bilanCompetences(c, {}, T).every((m) => m.niveau <= 3)).toBe(true); expect(maitrise(c, k, {}, T).fragile).toContain("solution");
  });
  it("signale une question ratée et un oubli", () => {
    const c: Carnet = { "ex:p-03-solo": { m: 1, fait: F(40) }, "qz:p-03": { m: 1, fait: F(40) }, ["rv:" + q[0].id]: { m: 1, boite: 0, erreurs: 1, prochain: T + J } };
    expect(maitrise(c, k, {}, T).fragile).toContain("ratée"); c["rv:" + q[0].id] = { m: 1, boite: 1, erreurs: 0, prochain: T - 30 * J }; expect(maitrise(c, k, {}, T).fragile).toContain("longtemps");
  });
  it("ne cite que des activités qui existent", () => {
    const ids = new Set([...LECONS.flatMap((l) => ["guide", "solo", "defi"].map((x) => `ex:${l.id}-${x}`)), ...DEFIS.map((d) => "ex:" + d.id), ...EPREUVES.map((d) => "ep:" + d.id), ...PROJETS.map((d) => "pj:" + d.id), ...ROBOTS.map((d) => "rb:" + d.id), ...MISSIONS.map((d) => "ms:" + d.id), ...DOSSIERS.flatMap((d) => ["ra:" + d.id, ...d.etapes.map((e) => `ar:${d.id}:${e.id}`)]), ...CODE_DOSSIERS.map((x) => "ar:" + x.id), ...CORRECTIFS.map((x) => "co:" + x.id), ..."montage memoire processeur processus tri arbre paquets dns pare-feu hameconnage bloqueur chiffrement mots-de-passe intrusions".split(" ").map((x) => "lab:" + x)]);
    for (const c of COMPETENCES) for (const x of [...c.exos, ...c.ailleurs, ...c.inedits]) expect(ids.has(x), x).toBe(true); expect(COMPETENCES.filter((c) => c.lecon).length).toBe(LECONS.length);
  });
});
describe("exercices", () => {
  it("compte essais, aides, erreurs et corrections", () => {
    const b = analyserExercices([act("ex:p-01-solo", false, { e: "NameError", s: 60 }, 5), act("ex:p-01-solo", false, { e: "Résultat", s: 30 }, 4), act("ex:p-01-solo", true, { s: 30 }, 3), act("ex:p-01-solo", true, { s: 999 }, 2), act("ex:p-02-guide", true, { i: 1, s: 50 }), act("ex:p-04-solo", false, { e: "NameError" }), act("d-01-q1", true, {}, 1, "question"), act("d-01-q2", false, {}, 1, "question")]);
    expect(b).toMatchObject({ essais: 6, reussis: 2, exercices: 3, sansIndice: 1, corriges: 1, aCorriger: 2, questions: 2, justes: 1, guides: 1, seuls: 0 }); expect(b.erreurs[0]).toEqual(["NameError", 2]); expect(b.durs[0]).toMatchObject({ cle: "ex:p-01-solo", n: 3, ok: true }); expect(b.tempsMedian).toBe(120);
  });
  it("liste ce qui est commencé, pas ce qui est fini", () => expect(inacheves({ "ex:a": { m: 1, essais: 2 }, "ex:b": { m: 1, essais: 2, fait: F(1) }, "pos:c": { m: 1 } }).map((x) => x.cle)).toEqual(["ex:a"]));
});
describe("évolution et recommandations", () => {
  it("rejoue le passé sans inventer", () => {
    const c: Carnet = { "ex:d-01-solo": { m: T, fait: F(20) }, "qz:d-01": { m: T, fait: F(20) }, "pj:affiche": { m: T, fait: F(2) } }, p = courbes(c, [], T - 30 * J, T, 4);
    expect(p[0]).toMatchObject({ xp: 0, solides: 0 }); expect(p[2].xp).toBe(35); expect(p[3].xp).toBe(155); expect(p[3].solides).toBe(1);
    expect(carnetAu({}, [act("d-01-q1", true, {}, 10, "question")], T - 11 * J)).toEqual({});
  });
  it("se tait sans données, et cite toujours une preuve", () => {
    expect(recommander({}, [], {}, T)).toEqual([]);
    const a = ["p-01", "p-02", "p-03", "p-04"].flatMap((l) => [act(`ex:${l}-guide`, true), act(`ex:${l}-solo`, false), act(`ex:${l}-solo`, true)]), r = recommander({ "ex:p-01-solo": { m: 1, essais: 6 } }, a, {}, T);
    expect(r.length).toBeGreaterThan(1); expect(r.every((x) => x.preuve && x.lien)).toBe(true); expect(r.some((x) => x.preuve.includes("100 % avec guide, 0 %"))).toBe(true);
  });
  it("lit les séances et nomme les activités", () => { expect(seances({ "se:1000:ab": { m: 1, s: 90, d: { Web: 90 } } })[0]).toMatchObject({ debut: 1000, s: 90 }); expect(titreDe("ex:p-03-solo")).toContain("en autonomie"); });
});
