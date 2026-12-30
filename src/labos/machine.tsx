import { useEffect, useState } from "react";
import { Cadre, reussir } from "./commun";

const PIECES = {
  processeur: ["Aucun", "Vesta 5, socket S5, 65 W, sans circuit graphique", "Vesta 3, socket S4, 65 W, avec circuit graphique"], memoire: ["Aucune", "2 barrettes de 8 Go, DDR4", "2 barrettes de 8 Go, DDR5"], refroidisseur: ["Aucun", "Ventirad pour socket S4 et S5"],
  graphique: ["Aucune", "Carte graphique Lumen, 220 W"], alimentation: ["Aucune", "Bloc de 300 W", "Bloc de 650 W"], ecran: ["Débranché", "Sur la carte mère", "Sur la carte graphique"], demarrage: ["Disque SSD, vide", "Clé USB avec l'installateur du système"],
};
const NOMS: Record<keyof typeof PIECES, string> = { processeur: "Processeur", memoire: "Mémoire", refroidisseur: "Refroidissement", graphique: "Carte graphique", alimentation: "Alimentation", ecran: "Câble de l'écran", demarrage: "Démarrer d'abord sur" };
export function Montage() {
  const [p, setP] = useState<Record<string, number>>({}), [etat, setEtat] = useState<{ t: string; ok?: boolean } | null>(null), [essais, setEssais] = useState(0), v = (k: string) => p[k] ?? 0;
  const allumer = () => {
    setEssais(essais + 1);
    const s = !v("alimentation") ? "Rien. Pas une lumière, pas un bruit." : !v("processeur") ? "Les ventilateurs tournent. Aucune image, aucun bip. Il manque celui qui commande." : v("processeur") === 2 ? "Le processeur n'entre pas dans la carte mère : les encoches ne correspondent pas." : !v("memoire") ? "Trois bips longs, puis encore trois. La machine n'a nulle part où poser ses données." : v("memoire") === 1 ? "La barrette refuse de s'enclencher. L'encoche est décalée de quelques millimètres." : !v("refroidisseur") ? "Il démarre, puis s'éteint au bout de quatre secondes. Le processeur est brûlant." : !v("graphique") ? "Il démarre sans se plaindre, mais l'écran reste noir. Qui fabrique l'image, dans cette machine ?" : v("alimentation") === 1 ? "Il démarre, puis se coupe net dès que la carte graphique travaille." : v("ecran") !== 2 ? "Tout tourne, mais l'écran affiche « Aucun signal ». Le processeur choisi n'a pas de circuit graphique." : !v("demarrage") ? "Une image ! « Aucun système trouvé sur le disque. »" : "";
    if (s) setEtat({ t: s }); else { setEtat({ t: "Un bip court. L'installateur s'affiche : « Bienvenue. Choisissez un disque. »", ok: true }); reussir("montage"); }
  };
  return <Cadre id="montage" titre="Assembler un ordinateur" qui="ohm" ok={!!etat?.ok} mission={<p>La caisse vient d'une île effacée. Il y a trop de pièces, et elles ne vont pas toutes ensemble. Fais démarrer la machine sur l'installateur. La carte mère accepte le socket <strong style={{ background: "none", color: "inherit", padding: 0, font: "inherit", fontWeight: 700 }}>S5</strong> et la mémoire DDR5.</p>}
    retenir={<><p>Tu as fait comme un vrai dépanneur : lire un symptôme, changer <strong>une</strong> chose, réessayer. On débogue un programme exactement de la même façon.</p><p>Le processeur calcule, la mémoire garde ce qui sert maintenant, le disque garde ce qui doit durer. Tes programmes vont utiliser les trois.</p></>}>
    <div className="deux"><div className="bloc" style={{ display: "grid", gap: 12 }}>{(Object.keys(PIECES) as (keyof typeof PIECES)[]).map((k) => <label key={k}>{NOMS[k]}<select value={v(k)} onChange={(e) => { setP({ ...p, [k]: Number(e.target.value) }); setEtat(null); }}>{PIECES[k].map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label>)}<button className="bouton fort" onClick={allumer}>Appuyer sur le bouton</button></div>
      <div className="pile"><pre className="console" style={{ minHeight: 170, fontSize: "1.1rem" }} aria-live="polite">{etat?.t ?? "Machine éteinte."}</pre>{essais > 0 && <p className="douce">Essai {essais}. Un vrai montage en demande plusieurs aussi.</p>}</div></div>
  </Cadre>;
}

export function Memoire() {
  const [mot, setMot] = useState([67, 72, 65, 84]), [c, setC] = useState(2), n = mot[c], ok = String.fromCharCode(...mot) === "CHUT";
  useEffect(() => { if (ok) reussir("memoire"); }, [ok]);
  return <Cadre id="memoire" titre="La mémoire" qui="taxa" ok={ok} mission={<p>Ces quatre cases contiennent le mot CHAT. La machine, elle, n'y voit que des nombres, et des nombres que des 0 et des 1. Change une seule case pour écrire CHUT.</p>}
    retenir={<p>Une lettre est un nombre, un nombre est une suite de bits. A vaut 65, B vaut 66, et ainsi de suite : U vaut 85, soit 64 + 16 + 4 + 1. Une image, un son, un programme : dans la mémoire, tout est rangé de la même manière.</p>}>
    <div className="bloc"><div className="cellules" style={{ gridTemplateColumns: "repeat(4, minmax(60px, 120px))" }}>{mot.map((x, i) => <button key={i} className="bouton" style={i === c ? { background: "var(--lumen)", color: "#241a05", boxShadow: "none" } : undefined} aria-pressed={i === c} onClick={() => setC(i)}><span>case {i}<br /><strong style={{ fontSize: "1.6rem" }}>{x >= 32 && x < 127 ? String.fromCharCode(x) : "?"}</strong><br />{x}</span></button>)}</div>
      <h3 style={{ marginTop: 22 }}>Les 8 bits de la case {c}</h3><div className="bits">{[128, 64, 32, 16, 8, 4, 2, 1].map((b) => <button key={b} className={n & b ? "un" : ""} aria-label={`Bit de valeur ${b}, ${n & b ? "allumé" : "éteint"}`} onClick={() => setMot(mot.map((x, i) => (i === c ? x ^ b : x)))}>{n & b ? 1 : 0}<small>{b}</small></button>)}</div>
      <p style={{ marginTop: 14 }}>{[128, 64, 32, 16, 8, 4, 2, 1].filter((b) => n & b).join(" + ") || "0"} = <strong>{n}</strong></p></div>
  </Cadre>;
}

const PROG = "CHARGE 3\nboucle:\nAFFICHE\nRETIRE 1\nSAUTE_SI_POSITIF boucle\nSTOP";
export function executerCpu(source: string, max = 400) {
  const l = source.split("\n").map((x) => x.trim()), et: Record<string, number> = {}, etapes: { i: number; acc: number; ecran: number[] }[] = [];
  l.forEach((x, i) => { if (x.endsWith(":")) et[x.slice(0, -1)] = i; });
  let i = 0, acc = 0, ecran: number[] = [], erreur = "";
  while (i < l.length) {
    if (!l[i] || l[i].endsWith(":")) { i++; continue; }
    if (etapes.length >= max) { erreur = "Arrêt après 400 instructions : le programme boucle sans fin."; break; }
    const [op, a] = l[i].split(/\s+/), n = Number(a), ici = i; i++;
    if (["CHARGE", "AJOUTE", "RETIRE"].includes(op) && !/^-?\d+$/.test(a ?? "")) { erreur = `Ligne ${ici + 1} : ${op} attend un nombre.`; break; }
    if (op === "CHARGE") acc = n; else if (op === "AJOUTE") acc += n; else if (op === "RETIRE") acc -= n; else if (op === "AFFICHE") ecran = [...ecran, acc]; else if (op === "STOP") { etapes.push({ i: ici, acc, ecran }); break; }
    else if (op === "SAUTE" || op === "SAUTE_SI_POSITIF") { if (!(a in et)) { erreur = `Ligne ${ici + 1} : l'étiquette ${a ?? ""} n'existe pas.`; break; } if (op === "SAUTE" || acc > 0) i = et[a]; }
    else { erreur = `Ligne ${ici + 1} : le processeur ne connaît pas ${op}.`; break; }
    etapes.push({ i: ici, acc, ecran });
  }
  return { etapes, ecran, erreur };
}
export function Processeur() {
  const [src, setSrc] = useState(PROG), [k, setK] = useState(-1), [auto, setAuto] = useState(false), r = executerCpu(src), e = r.etapes[k], ok = k === r.etapes.length - 1 && r.ecran.join() === "2,4,6,8,10" && src.split("\n").filter((x) => x.trim().startsWith("AFFICHE")).length === 1;
  useEffect(() => { if (ok) reussir("processeur"); }, [ok]);
  useEffect(() => { if (!auto) return; if (k >= r.etapes.length - 1) { setAuto(false); return; } const m = setTimeout(() => setK(k + 1), 450); return () => clearTimeout(m); }, [auto, k]);
  return <Cadre id="processeur" titre="Le processeur" qui="taxa" ok={ok} mission={<p>Un processeur ne connaît qu'une poignée d'ordres très courts. Il n'a qu'un petit casier, l'accumulateur. Observe ce programme, puis transforme-le : l'écran doit montrer 2, 4, 6, 8, 10, avec un seul <code>AFFICHE</code>.</p>}
    retenir={<p>Ta boucle <code>while</code> en Python finit toujours ainsi : un calcul, un test, un saut en arrière. Comme SAUTE_SI_POSITIF compare seulement à zéro, il fallait ruser : retirer 11 pour savoir si l'on a dépassé 10, puis les rendre. Les vrais processeurs font cela des milliards de fois par seconde.</p>}>
    <div className="deux"><div><label>Programme<textarea rows={11} value={src} onChange={(x) => { setSrc(x.target.value.slice(0, 1200)); setK(-1); setAuto(false); }} spellCheck={false} style={{ fontFamily: "var(--mono)" }} /></label><div className="outils"><button className="bouton fort" onClick={() => { if (k >= r.etapes.length - 1) setK(-1); setAuto(!auto); }}>{auto ? "Pause" : "Lancer"}</button><button className="bouton" disabled={k >= r.etapes.length - 1} onClick={() => setK(k + 1)}>Une instruction</button><button className="bouton discret" onClick={() => { setSrc(PROG); setK(-1); }}>Repartir du début</button></div>{r.erreur && <p className="alerte">{r.erreur}</p>}
      <details><summary>Les ordres</summary><p><code>CHARGE n</code> met n dans le casier. <code>AJOUTE n</code> et <code>RETIRE n</code> calculent. <code>AFFICHE</code> montre le casier. <code>SAUTE étiquette</code> saute toujours, <code>SAUTE_SI_POSITIF étiquette</code> seulement si le casier est plus grand que zéro. <code>STOP</code> arrête.</p></details></div>
      <div className="pile"><div className="bloc"><p>Instruction : <strong className="or">{e ? src.split("\n")[e.i] : "en attente"}</strong></p><p style={{ fontSize: "2rem", fontFamily: "var(--mono)", margin: 0 }}>Accumulateur : {e?.acc ?? 0}</p></div><pre className="console" aria-label="Écran">{e?.ecran.join("\n") || "Écran vide"}</pre><div className="programme" style={{ fontFamily: "var(--mono)" }}>{src.split("\n").map((l, i) => <div key={i} className={e?.i === i ? "ligne-active" : ""} style={{ padding: "2px 8px" }}>{l || " "}</div>)}</div></div></div>
  </Cadre>;
}

/** Ordonnanceur : le processeur partage son temps entre les programmes. */
export function Processus() {
  const [q, setQ] = useState(60), prog = [["Jeu", 10, "var(--lumen)"], ["Musique", 10, "var(--vert)"], ["Antivirus", 400, "var(--bleu)"], ["Mise à jour", 400, "var(--violet)"]] as const, bascule = 2;
  const tour = prog.map(([, b]) => Math.min(q, b)), total = tour.reduce((a, b) => a + b + bascule, 0), attente = total - tour[0], perdu = (prog.length * bascule) / total, ok = attente <= 45 && perdu <= 0.15;
  useEffect(() => { if (ok) reussir("processus"); }, [ok]);
  return <Cadre id="processus" titre="Les processus" qui="relais" ok={ok} mission={<p>Un seul cœur, quatre programmes ! Le système donne à chacun un petit tour de rôle, si vite que tout paraît simultané. Règle la durée d'un tour : le jeu ne doit jamais attendre plus de 45 millisecondes, et moins de 15 % du temps doit se perdre en changements.</p>}
    retenir={<p>Trop long, le jeu saccade. Trop court, la machine passe sa vie à changer de programme. Tous les systèmes, Windows compris, cherchent ce compromis. Le gestionnaire des tâches te montre les vrais processus de ton ordinateur.</p>}>
    <div className="bloc"><label>Durée maximale d'un tour : <strong>{q} ms</strong><input type="range" min={1} max={120} value={q} onChange={(e) => setQ(Number(e.target.value))} /></label><div style={{ display: "flex", height: 60, margin: "18px 0", background: "var(--creux)" }} role="img" aria-label="Partage du temps entre les programmes">{prog.map(([n, , c], i) => <div key={n} style={{ display: "contents" }}><div style={{ width: (tour[i] / total) * 100 + "%", background: c, color: "#12182e", overflow: "hidden", padding: 4, fontSize: ".85rem" }}>{n}</div><div style={{ width: (bascule / total) * 100 + "%", background: "var(--rouge)" }} /></div>)}</div>
      <p>Le jeu attend <strong className={attente <= 45 ? "bon" : "mal"}>{attente} ms</strong>. Temps perdu en changements, en rouge : <strong className={perdu <= 0.15 ? "bon" : "mal"}>{Math.round(perdu * 100)} %</strong>.</p></div>
  </Cadre>;
}
