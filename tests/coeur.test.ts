import { serie } from "../src/coeur/serie";
import { describe, expect, it } from "vitest";
import { fusionner, identiques } from "../src/coeur/fusion";
import { Terminal } from "../src/coeur/terminal";
import { conseiller, expliquer } from "../src/coeur/mentor";
import { chapitreFini, chapitreOuvert, etatLecon, grade, manqueBoss, noterRevision, aRevoir, suite, terrainOuvert, xp } from "../src/coeur/progression";
import { LECONS } from "../src/contenu";
import type { Carnet } from "../src/coeur/fusion";

const F = "2027-01-10T10:00:00.000Z";
describe("fusion entre appareils", () => {
  it("ne perd jamais une réussite et garde la plus ancienne", () => {
    const a = { m: 5, fait: "2027-01-02", essais: 3, code: "vieux" }, b = { m: 9, essais: 1, code: "neuf" };
    expect(fusionner(a, b)).toEqual({ m: 9, fait: "2027-01-02", essais: 3, code: "neuf" });
    expect(fusionner({ m: 1, fait: "2027-02-01" }, { m: 2, fait: "2027-01-01" }).fait).toBe("2027-01-01");
  });
  it("donne le même résultat dans les deux sens", () => {
    const a = { m: 5, essais: 3, x: 1 }, b = { m: 9, essais: 7, y: 2 };
    expect(identiques(fusionner(a, b), fusionner(b, a))).toBe(true);
  });
});
describe("série de jours", () => {
  const T = new Date("2027-01-20T18:00").getTime(), jours = (...l: number[]): Carnet => Object.fromEntries(l.map((d) => [`se:${new Date(`2027-01-${String(d).padStart(2, "0")}T17:00`).getTime()}:a`, { m: 1, s: 400 }]));
  it("compte le passé, sans exiger aujourd'hui", () => { expect(serie(jours(18, 19), T)).toMatchObject({ n: 2, valide: false }); expect(serie(jours(18, 19, 20), T)).toMatchObject({ n: 3, valide: true, prochain: 7 }); expect(serie({}, T)).toMatchObject({ n: 0, record: 0, reste: 5 }); });
  it("un bouclier couvre un oubli, pas deux", () => { expect(serie(jours(17, 19, 20), T)).toMatchObject({ n: 3, boucliers: 0 }); expect(serie(jours(15, 16, 19, 20), T)).toMatchObject({ n: 2, record: 2, boucliers: 1 }); });
  it("rend un bouclier tous les cinq jours et garde le record", () => { expect(serie(jours(11, 12, 13, 14, 15, 16, 20), T)).toMatchObject({ record: 6, n: 1 }); expect(serie(jours(16, 17, 18, 19, 20), T).boucliers).toBe(2); });
  it("valide avec un exercice réussi, pas avec trois minutes", () => { expect(serie({ "ex:p-01-solo": { m: 1, fait: new Date(T).toISOString() } }, T).valide).toBe(true); const c = jours(20); Object.values(c)[0].s = 180; expect(serie(c, T)).toMatchObject({ valide: false, reste: 2 }); });
});
describe("terminal simulé", () => {
  it("respecte les droits", () => {
    const t = new Terminal([{ chemin: "/etc/secret", contenu: "x\n", droits: 0o600, proprio: "root" }, { chemin: "/home/eleve/a.txt", contenu: "a\n" }]);
    expect(t.executer("cat /etc/secret")).toContain("Permission refusée");
    expect(t.executer("echo x > /etc/b")).toContain("Permission refusée");
    expect(t.executer("rm -r /etc")).toContain("Permission refusée");
    t.executer("chmod 000 a.txt"); expect(t.executer("cat a.txt")).toContain("Permission refusée");
    t.executer("chmod u+rw a.txt"); expect(t.executer("cat a.txt")).toBe("a");
  });
  it("enchaîne, redirige et cite", () => {
    const t = new Terminal([{ chemin: "/home/eleve/n", contenu: "b\na\nb\n" }]);
    expect(t.executer("sort n | uniq -c | sort -n -r | head -n 1").trim()).toBe("2 b");
    expect(t.executer("cat absent && echo non")).not.toContain("non\n");
    expect(t.executer("echo 'a | b' > 'mon fichier'; cat 'mon fichier'")).toBe("a | b");
    expect(t.executer("cat __proto__")).toContain("Aucun fichier");
    expect(t.completer("cat mon")).toBe("cat mon fichier ");
  });
});
describe("progression", () => {
  const valider = (c: Carnet, id: string, plus = {}) => { c[`ex:${id}-solo`] = { m: 1, fait: F, ...plus }; c["qz:" + id] = { m: 1, fait: F }; };
  it("une leçon lue ne vaut rien, une solution consultée ne valide pas", () => {
    const c: Carnet = {}, l = LECONS[0];
    expect(xp(c)).toBe(0); expect(etatLecon(c, l)).toBe("neuve");
    valider(c, l.id, { vues: true }); expect(etatLecon(c, l)).toBe("consolider");
    c[`re:${l.id}-solo`] = { m: 1, fait: F }; expect(etatLecon(c, l)).toBe("validee");
  });
  it("le boss exige leçons et projet, le chapitre suivant exige le boss", () => {
    const c: Carnet = {};
    for (const l of LECONS.filter((x) => x.niveau === 0)) valider(c, l.id);
    expect(manqueBoss(c, 1).pret).toBe(false);
    c["pj:affiche"] = { m: 1, fait: F }; expect(manqueBoss(c, 1).pret).toBe(true);
    expect(chapitreOuvert(c, 2)).toBe(false);
    for (const e of ["ep0-a", "ep0-b", "ep0-c"]) c["ep:" + e] = { m: 1, fait: F };
    expect(chapitreFini(c, 1)).toBe(true); expect(chapitreOuvert(c, 2)).toBe(true); expect(terrainOuvert(c)).toBe(false);
    expect(chapitreOuvert({}, 3, { chapitres: [3] })).toBe(true);
  });
  it("les indices coûtent un peu, la solution beaucoup", () => {
    const p = (o: object) => xp({ "ex:d-01-solo": { m: 1, fait: F, ...o } });
    expect(p({})).toBeGreaterThan(p({ indices: 1 })); expect(p({ indices: 9 })).toBeGreaterThan(p({ vues: true }));
    expect(grade(0).nom).toBe("Naufragé");
  });
  it("les révisions s'espacent et une erreur les rapproche", () => {
    const c: Carnet = {}; let t = 0;
    c["rv:d-01-q1"] = { m: 0, ...noterRevision(c, "d-01-q1", true, t) };
    const p1 = Number(c["rv:d-01-q1"].prochain); expect(aRevoir(c, p1).questions.length).toBe(1); expect(aRevoir(c, p1 - 1).questions.length).toBe(0);
    c["rv:d-01-q1"] = { m: 0, ...noterRevision(c, "d-01-q1", true, t = p1) }; expect(Number(c["rv:d-01-q1"].prochain) - t).toBeGreaterThan(p1);
    expect(noterRevision(c, "d-01-q1", false, 0)).toMatchObject({ boite: 0, erreurs: 1 });
  });
  it("il y a toujours une suite à proposer", () => { expect(suite({}).lien).toBe("#/bd/0"); expect(suite({}, { chapitres: [1, 2, 3] }).lien).toBeTruthy(); });
});
describe("mentor", () => {
  it("explique sans donner de code", () => {
    expect(expliquer({ type: "NameError", message: "name 'scor' is not defined", ligne: 1, texte: "" }).constat).toContain("scor");
    expect(expliquer({ type: "Inconnue", message: "", ligne: 1, texte: "" }).question).toBeTruthy();
    expect(conseiller([{ nom: "a", ok: true, message: "" }], 1)).toBeNull();
  });
});
