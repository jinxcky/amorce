import { attributs, decouper, lireExos, lireLecons, type Exo, type Lecon, type Test } from "../coeur/format";
import n0 from "./lecons/niveau0.txt?raw";
import n1 from "./lecons/niveau1.txt?raw";
import n2 from "./lecons/niveau2.txt?raw";
import n3 from "./lecons/niveau3.txt?raw";
import n4 from "./lecons/niveau4.txt?raw";
import n5 from "./lecons/niveau5.txt?raw";
import n6 from "./lecons/niveau6.txt?raw";
import ep from "./epreuves.txt?raw";
import df from "./defis.txt?raw";
import pj from "./projets.txt?raw";
import ms from "./missions.txt?raw";

export const LECONS: Lecon[] = [n0, n1, n2, n3, n4, n5, n6].flatMap((t, niveau) => lireLecons(t).map((l) => ({ ...l, niveau })));
export const EPREUVES: Exo[] = lireExos(ep);
export const DEFIS: Exo[] = lireExos(df);
export const PROJETS: Exo[] = lireExos(pj);
export const tousLesExos = (): Exo[] => [...LECONS.flatMap((l) => [l.guide, l.solo, l.defi]), ...EPREUVES, ...PROJETS];

export interface Mission {
  id: string; titre: string; niveau: number; diff: number; competence: string; construire: boolean;
  situation: string; objectif: string; depart: string; preuve: string; base: string; serveur: string; reparation: string; correction: string;
  requetes: string; indices: string[]; tests: Test[]; explication: string; bilan: string[];
}
export const MISSIONS: Mission[] = decouper(ms).map(({ entete: [id, titre, att], sections }) => {
  const a = attributs(att), s = (n: string) => sections.find((x) => x.nom === n)?.texte ?? "";
  return {
    id, titre, niveau: Number(a.niveau), diff: Number(a.diff), competence: a.competence, construire: !!a.construire,
    situation: s("situation"), objectif: s("objectif"), depart: s("depart"), preuve: s("preuve"), base: s("base"), serveur: s("serveur"),
    reparation: s("reparation") || s("serveur"), correction: s("correction"), requetes: s("requetes"),
    indices: sections.filter((x) => x.nom === "indice").map((x) => x.texte),
    tests: sections.filter((x) => x.nom === "test").map((x) => ({ nom: x.arg, code: x.texte })),
    explication: s("explication"), bilan: s("bilan").split("\n").filter(Boolean),
  };
});
