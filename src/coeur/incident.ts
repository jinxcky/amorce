// Moteur des simulations d'incident : des machines, des zones et des règles. Aucun code d'attaque, aucun réseau.
export interface Machine { id: string; nom: string; court: string; zone: string; maj: string; corrige: boolean; corrigeable: boolean; depend: string[]; x: number; y: number }
export interface Scenario { id: string; organisation: string; depart: string; compteVole: boolean; zones: string[]; machines: Machine[]; utiles: [string, string][]; annuaire?: string; jours: Record<string, number> }
export interface Defense { corrigees: string[]; cloisons: boolean; comptes: boolean; copie: boolean; secours: boolean; isolees: string[] }
export const SANS: Defense = { corrigees: [], cloisons: false, comptes: false, copie: false, secours: false, isolees: [] };

const machine = (s: Scenario, id: string) => s.machines.find((m) => m.id === id)!;
export const aCorrectif = (m: Machine, d: Defense) => m.corrige || d.corrigees.includes(m.id);
/** Deux machines peuvent se parler si rien ne les sépare. Avec des cloisons, seuls les échanges utiles passent. */
export function joignable(s: Scenario, a: string, b: string, d: Defense) {
  if (d.isolees.includes(a) || d.isolees.includes(b)) return false;
  if (!d.cloisons) return true;
  return machine(s, a).zone === machine(s, b).zone || s.utiles.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}
/** Une machine tombe si elle n'a pas le correctif, ou si le même compte administrateur ouvre toutes les portes. */
export const fragile = (s: Scenario, m: Machine, d: Defense) => !aCorrectif(m, d) || (s.compteVole && !d.comptes);
/** À chaque minute, une machine touchée en atteint deux autres au plus, dans l'ordre du plan : le résultat est toujours le même. */
export function minute(s: Scenario, tombees: string[], d: Defense, rythme = 2): string[] {
  const t = new Set(tombees);
  for (const a of tombees) { let n = 0; for (const m of s.machines) if (n < rythme && !t.has(m.id) && joignable(s, a, m.id, d) && fragile(s, m, d)) { t.add(m.id); n++; } }
  return [...t];
}
export function propager(s: Scenario, d: Defense): string[][] {
  const etapes = [d.isolees.includes(s.depart) ? [] : [s.depart]];
  for (;;) { const n = minute(s, etapes.at(-1)!, d); if (n.length === etapes.at(-1)!.length) return etapes; etapes.push(n); }
}
/** Machines à l'arrêt : celles qui sont tombées, et celles qui en dépendent. */
export function arretees(s: Scenario, tombees: string[]): string[] {
  const a = new Set(tombees);
  for (let bouge = true; bouge; ) { bouge = false; for (const m of s.machines) if (!a.has(m.id) && m.depend.some((x) => a.has(x))) { a.add(m.id); bouge = true; } }
  return s.machines.filter((m) => a.has(m.id)).map((m) => m.id);
}
export const pointUnique = (s: Scenario) => s.machines.map((m) => [arretees(s, [m.id]).length, m.id] as const).sort((a, b) => b[0] - a[0])[0][1];
/** Heures de remise en route, avec des durées inventées pour l'exercice. */
export function bilan(s: Scenario, d: Defense) {
  const tombees = propager(s, d).at(-1)!, arret = arretees(s, tombees), annuairePerdu = !!s.annuaire && tombees.includes(s.annuaire) && !d.copie && !d.secours;
  return { tombees, arret, annuairePerdu, copiePerdue: !d.copie && tombees.some((x) => machine(s, x).zone === "Réserve"), heures: tombees.length * 8 + (annuairePerdu ? 120 : 0) };
}
export const cout = (s: Scenario, d: Defense) => (d.corrigees.length ? s.jours.corriger : 0) + (d.cloisons ? s.jours.cloisons : 0) + (d.comptes ? s.jours.comptes : 0) + (d.copie ? s.jours.copie : 0) + (d.secours ? s.jours.secours : 0);

const M = (id: string, court: string, nom: string, zone: string, maj: string, corrige: boolean, x: number, y: number, depend: string[] = [], corrigeable = true): Machine => ({ id, court, nom, zone, maj, corrige, corrigeable, depend, x, y });
export const SCENARIOS: Record<string, Scenario> = {
  marees: {
    id: "marees", organisation: "Compagnie des Marées", depart: "compta", compteVole: true, zones: ["Bureaux", "Siège", "Port", "Réserve"], annuaire: "annuaire",
    jours: { corriger: 2, cloisons: 3, comptes: 2, copie: 1, secours: 2 },
    machines: [
      M("compta", "Compta", "Poste de comptabilité", "Bureaux", "2017-06", true, 0, 0, ["annuaire"]), M("agence", "Agence", "Poste de l'agence du sud", "Bureaux", "2017-02", false, 0, 1, ["annuaire"]), M("bureau", "Bureau", "Poste de la direction", "Bureaux", "2017-05", true, 0, 2, ["annuaire"]),
      M("annuaire", "Annuaire", "Annuaire des comptes", "Siège", "2017-05", true, 1, 0), M("reservation", "Réserv.", "Réservation des conteneurs", "Siège", "2017-02", false, 1, 1, ["annuaire"]), M("messagerie", "Message", "Messagerie", "Siège", "2017-04", true, 1, 2, ["annuaire"]), M("vitrine", "Vitrine", "Site vitrine", "Siège", "2017-05", true, 1, 3),
      M("grue", "Grue", "Grue du terminal", "Port", "2016-11", false, 2, 0, ["reservation"], false), M("barriere", "Barrière", "Barrière des camions", "Port", "2017-01", false, 2, 1, ["reservation"], false), M("badges", "Badges", "Lecteur de badges", "Port", "2017-04", true, 2, 2, ["annuaire"]),
      M("copies", "Copies", "Serveur de sauvegarde", "Réserve", "2017-05", true, 3, 0),
    ],
    utiles: [["compta", "annuaire"], ["agence", "annuaire"], ["bureau", "annuaire"], ["compta", "messagerie"], ["agence", "reservation"], ["grue", "reservation"], ["barriere", "reservation"], ["badges", "annuaire"], ["copies", "annuaire"], ["copies", "reservation"]],
  },
  hopital: {
    id: "hopital", organisation: "Hôpital de l'Île", depart: "accueil", compteVole: false, zones: ["Accueil", "Soins", "Technique"],
    jours: { corriger: 2, cloisons: 3, comptes: 2, copie: 1, secours: 2 },
    machines: [
      M("accueil", "Accueil", "Poste de l'accueil", "Accueil", "2017-02", false, 0, 0, ["dossiers"]), M("affichage", "Écran", "Écran de la salle d'attente", "Accueil", "2016-08", false, 0, 1), M("bureaux", "Bureaux", "Postes des bureaux", "Accueil", "2017-04", true, 0, 2, ["dossiers"]),
      M("urgences", "Urgences", "Postes des urgences", "Soins", "2017-02", false, 1, 0, ["dossiers"]), M("radio", "Radio", "Appareil de radio, système abandonné", "Soins", "2013-12", false, 1, 1, [], false), M("labo", "Labo", "Laboratoire d'analyses", "Soins", "2017-03-28", true, 1, 2, ["dossiers"]), M("pharmacie", "Pharma", "Pharmacie", "Soins", "2017-01", false, 1, 3, ["dossiers"]),
      M("dossiers", "Dossiers", "Dossiers des patients", "Technique", "2017-03-02", false, 2, 0), M("telephone", "Téléph.", "Téléphonie", "Technique", "2017-05", true, 2, 1), M("copies", "Copies", "Serveur de sauvegarde", "Technique", "2017-02", false, 2, 2),
    ],
    utiles: [["accueil", "dossiers"], ["urgences", "dossiers"], ["labo", "dossiers"], ["pharmacie", "dossiers"], ["bureaux", "dossiers"], ["copies", "dossiers"], ["radio", "dossiers"]],
  },
};

/** Note de base CVSS 3.1, d'après la formule publiée par FIRST. */
export function cvss(vecteur: string): number {
  const v = Object.fromEntries(vecteur.split("/").map((x) => x.split(":"))), large = v.S === "C";
  const imp = (x: string) => ({ H: 0.56, L: 0.22, N: 0 })[x]!, iss = 1 - (1 - imp(v.C)) * (1 - imp(v.I)) * (1 - imp(v.A));
  const impact = large ? 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02) ** 15 : 6.42 * iss;
  const pr = ({ N: 0.85, L: large ? 0.68 : 0.62, H: large ? 0.5 : 0.27 } as Record<string, number>)[v.PR];
  const exp = 8.22 * ({ N: 0.85, A: 0.62, L: 0.55, P: 0.2 } as Record<string, number>)[v.AV] * ({ L: 0.77, H: 0.44 } as Record<string, number>)[v.AC] * pr * ({ N: 0.85, R: 0.62 } as Record<string, number>)[v.UI];
  if (impact <= 0) return 0;
  const x = Math.min((large ? 1.08 : 1) * (impact + exp), 10), n = Math.round(x * 100000);
  return n % 10000 === 0 ? n / 100000 : (Math.floor(n / 10000) + 1) / 10;
}
export const gravite = (n: number) => (n === 0 ? "aucune" : n < 4 ? "faible" : n < 7 ? "moyenne" : n < 9 ? "élevée" : "critique");
/** Un ordre est correct si chaque élément vient après tous ceux dont il a besoin. */
export const premierProbleme = (ordre: string[], besoins: Record<string, string[]>) => ordre.find((x, i) => besoins[x].some((b) => ordre.indexOf(b) > i));
