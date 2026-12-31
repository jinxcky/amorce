import { describe, expect, it } from "vitest";
import { masquer, nettoyer, URGENT } from "../serveur/filtres";
describe("filtres du mentor", () => {
  it("retire les données personnelles", () => { expect(masquer("écris à zoe.b@exemple.fr ou 06 12 34 56 78")).toBe("écris à [adresse retirée] ou [numéro retiré]"); expect(masquer("x = 1234567 * 10")).toBe("x = 1234567 * 10"); });
  it("coupe un programme complet et garde une ligne", () => { const r = nettoyer("Regarde.\n```python\na = 1\nb = 2\nprint(a)\n```"); expect(r).not.toContain("print(a)"); expect(r).toContain("retiré"); expect(nettoyer("Comme `x = 3`.")).toBe("Comme `x = 3`."); expect(nettoyer("```\nfor i in x:\n  y\n  z")).not.toContain("for i"); });
  it("retire les liens, les tirets longs et la réflexion", () => { expect(nettoyer("<think>secret</think>Va sur https://x.y \u2014 vite")).toBe("Va sur [lien retiré], vite"); });
  it("reste court", () => expect(nettoyer("Une phrase. ".repeat(200)).length).toBeLessThanOrEqual(900));
  it("repère les messages graves, sans confondre", () => { for (const t of ["on me harcèle au collège", "j'ai envie de mourir"]) expect(URGENT.test(t)).toBe(true); for (const t of ["comment tuer un processus", "ma boucle ne s'arrête pas", "le mot nu", "mon personnage peut mourir dans le jeu"]) expect(URGENT.test(t)).toBe(false); });
});
