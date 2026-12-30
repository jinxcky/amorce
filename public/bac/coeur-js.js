// Exécute du JavaScript d'élève. Partagé entre le bac à sable et les tests automatiques.
const Asynchrone = Object.getPrototypeOf(async function () {}).constructor;
const montrer = (v) => {
  if (typeof v === "string") return v;
  if (v instanceof Error) return v.name + ": " + v.message;
  try { const s = JSON.stringify(v); return s === undefined ? String(v) : s; } catch { return String(v); }
};
function consoleDe(lignes) {
  const dire = (...a) => { if (lignes.length < 2000) lignes.push(a.map(montrer).join(" ")); };
  return { log: dire, info: dire, warn: dire, error: dire, debug: dire };
}
const decrire = (e) => ({ type: (e && e.name) || "Erreur", message: String((e && e.message) || e), ligne: null, texte: "" });
async function executerJs(source) {
  const lignes = [];
  try { await new Asynchrone("console", '"use strict";\n' + source)(consoleDe(lignes)); return { sortie: lignes.join("\n"), erreur: null, attend: false }; }
  catch (e) { return { sortie: lignes.join("\n"), erreur: decrire(e), attend: false }; }
}
class Exigence extends Error {}
async function verifierJs(source, tests) {
  const bilan = [];
  for (const t of tests) {
    const lignes = [];
    const exiger = (ok, message) => { if (!ok) throw new Exigence(message || "Le résultat n'est pas celui attendu."); };
    try {
      const corps = '"use strict";\n' + source + "\n;const sortie = __lignes.join('\\n');\n" + t.code;
      await new Asynchrone("console", "exiger", "source", "__lignes", corps)(consoleDe(lignes), exiger, source, lignes);
      bilan.push({ nom: t.nom, ok: true, message: "" });
    } catch (e) {
      bilan.push({ nom: t.nom, ok: false, message: e instanceof Exigence ? e.message : `${e.name} : ${e.message}`, ...(!(e instanceof Exigence) && { erreur: decrire(e) }) });
    }
  }
  return bilan;
}
