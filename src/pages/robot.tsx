import { useEffect, useMemo, useRef, useState } from "react";
import { BRAVOS, CHAPITRES, ROBOTS } from "../contenu/monde";
import { courir, type ActionRobot, type CourseRobot } from "../coeur/bac";
import { chapitreOuvert } from "../coeur/progression";
import { consigner, lire, noter, useEtat } from "../coeur/etat";
import { secondesActives } from "../coeur/temps";
import { cadrer, dessiner, type Bloc } from "../ui/voxel";
import { EditeurVue } from "../ui/exercice";
import { Erreur } from "../ui/sorties";
import { Bulle, Md, Titre } from "../ui/communs";
import { Ferme } from "./parcours";

type Ordre = { t: string; n?: number; dedans?: Ordre[] };
const NOMS: Record<string, string> = { avancer: "avancer", droite: "tourner à droite", gauche: "tourner à gauche", ramasser: "ramasser" };
export const enPython = (l: Ordre[], d = ""): string => l.map((o) => (o.t === "repeter" ? `${d}for i in range(${o.n}):\n${o.dedans!.length ? enPython(o.dedans!, d + "    ") : d + "    pass"}` : `${d}${o.t}()`)).join("\n");

function Scene({ carte, actions, i, plat }: { carte: string[]; actions: ActionRobot[]; i: number; plat: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const depart = useMemo(() => { const y = carte.findIndex((l) => l.includes("D")); return { a: "", x: carte[y].indexOf("D"), y, d: 0 }; }, [carte]);
  useEffect(() => {
    const cv = ref.current!;
    const peindre = () => {
      const passe = actions.slice(0, i), p = passe.at(-1) ?? depart, pris = new Set(passe.filter((a) => a.a === "ramasser").map((a) => a.x + "," + a.y)), ponts = new Set(passe.filter((a) => a.a === "poser").map((a) => a.px + "," + a.py));
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (!r.width) return;
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      const ctx = cv.getContext("2d")!, [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][p.d], chute = p.a === "chute";
      if (plat) {
        const l = carte[0].length, h = carte.length, s = Math.floor(Math.min((cv.width - 20) / l, (cv.height - 20) / h)), ox = (cv.width - s * l) / 2, oy = (cv.height - s * h) / 2;
        carte.forEach((ligne, y) => [...ligne].forEach((c, x) => {
          const k = x + "," + y; if (c === " ") return;
          ctx.fillStyle = c === "#" ? "#141a36" : ponts.has(k) ? "#a8764a" : c === "~" ? "#3f7fc4" : c === "A" ? "#a58bf7" : "#6876a8"; ctx.fillRect(ox + x * s + 1, oy + y * s + 1, s - 2, s - 2);
          if (c === "c" && !pris.has(k)) { ctx.fillStyle = "#a5f2dc"; ctx.fillRect(ox + (x + 0.35) * s, oy + (y + 0.35) * s, s * 0.3, s * 0.3); }
        }));
        const [cx, cy] = [ox + (p.x + 0.5) * s, oy + (p.y + 0.5) * s]; ctx.fillStyle = chute ? "#ff8a80" : "#f5b83d"; ctx.fillRect(cx - s * 0.32, cy - s * 0.32, s * 0.64, s * 0.64);
        ctx.fillStyle = "#12182e"; ctx.fillRect(cx + dx * s * 0.2 - s * 0.08, cy + dy * s * 0.2 - s * 0.08, s * 0.16, s * 0.16); return;
      }
      const blocs: Bloc[] = [];
      carte.forEach((ligne, y) => [...ligne].forEach((c, x) => { const k = x + "," + y; if (c === " ") return; blocs.push([x, y, 0, ponts.has(k) ? "bois" : c === "~" ? "eau" : c === "A" ? "portail" : "ardoise"]); if (c === "#") blocs.push([x, y, 1, "pierre"]); if (c === "c" && !pris.has(k) && !(p.x === x && p.y === y)) blocs.push([x, y, 1, "cristal"]); }));
      const tout: Bloc[] = [...blocs, [p.x, p.y, chute ? -1 : 1, "vertdegris"]], c = cadrer([...blocs, [0, 0, 2, "x"]]), s = Math.min(cv.width / (c.l + 1), cv.height / (c.t + 1), 60 * dpr), ox = (cv.width - c.l * s) / 2 - c.g * s, oy = (cv.height - c.t * s) / 2 - c.h * s;
      dessiner(ctx, tout, s, ox, oy);
      if (!chute) { const X = p.x + dx * 0.28, Y = p.y + dy * 0.28, px = ox + (X - Y) * s, py = oy + (X + Y) * (s / 2) - s * 1.5; ctx.fillStyle = "#12182e"; ctx.beginPath(); ctx.moveTo(px, py - s * 0.14); ctx.lineTo(px + s * 0.28, py); ctx.lineTo(px, py + s * 0.14); ctx.lineTo(px - s * 0.28, py); ctx.fill(); }
    };
    peindre(); const o = new ResizeObserver(peindre); o.observe(cv); return () => o.disconnect();
  }, [carte, actions, i, plat]);
  const p = actions[i - 1] ?? depart;
  return <canvas ref={ref} className="scene voxel" style={{ height: undefined }} role="img" aria-label={`Puce est en colonne ${p.x + 1}, ligne ${p.y + 1}, tourné vers ${["la droite", "le bas", "la gauche", "le haut"][p.d]}`} />;
}

function Blocs({ ordres, changer }: { ordres: Ordre[]; changer: (o: Ordre[]) => void }) {
  const [cible, setCible] = useState<number | null>(null);
  const ajouter = (o: Ordre) => { if (cible !== null && ordres[cible]?.dedans && o.t !== "repeter") changer(ordres.map((x, i) => (i === cible ? { ...x, dedans: [...x.dedans!, o] } : x))); else { changer([...ordres, o]); setCible(o.t === "repeter" ? ordres.length : null); } };
  return <div><div className="palette">{Object.keys(NOMS).map((t) => <button key={t} className="bouton petit" onClick={() => ajouter({ t })}>{NOMS[t]}</button>)}<button className="bouton petit fort" onClick={() => ajouter({ t: "repeter", n: 4, dedans: [] })}>répéter</button></div>
    <div className="programme">{!ordres.length && <span className="douce">Clique sur un ordre pour l'ajouter ici.</span>}{ordres.map((o, i) => o.t === "repeter" ? <div className="repete" key={i} style={cible === i ? { outline: "3px solid var(--lumen)" } : undefined}><div className="rang entre"><label>répéter <input style={{ display: "inline-block", width: 74, padding: "4px 8px" }} type="number" min={1} max={20} value={o.n} onChange={(e) => changer(ordres.map((x, j) => (j === i ? { ...x, n: Math.max(1, Math.min(20, Number(e.target.value) || 1)) } : x)))} /> fois</label><span className="rang"><button className="bouton petit" onClick={() => setCible(cible === i ? null : i)}>{cible === i ? "Fermer" : "Remplir"}</button><button className="bouton petit" aria-label="Retirer la répétition" onClick={() => { changer(ordres.filter((_, j) => j !== i)); setCible(null); }}>Retirer</button></span></div>
      <div className="dedans">{o.dedans!.map((d, k) => <div className="ordre" key={k}>{NOMS[d.t]}<button className="bouton petit" aria-label={"Retirer " + NOMS[d.t]} onClick={() => changer(ordres.map((x, j) => (j === i ? { ...x, dedans: x.dedans!.filter((_, m) => m !== k) } : x)))}>Retirer</button></div>)}</div></div>
      : <div className="ordre" key={i}>{NOMS[o.t]}<button className="bouton petit" aria-label={"Retirer " + NOMS[o.t]} onClick={() => changer(ordres.filter((_, j) => j !== i))}>Retirer</button></div>)}</div>
  </div>;
}

export function Robot({ id }: { id: string }) {
  const n = ROBOTS.find((x) => x.id === id), { carnet, reglages } = useEtat(), k = "rb:" + id;
  const [mode, setMode] = useState<"blocs" | "python">(() => (n?.blocs && !lire(k)?.code ? "blocs" : "python")), [ordres, setOrdres] = useState<Ordre[]>([]), [code, setCode] = useState<string>(() => (lire(k)?.code as string) ?? n?.depart ?? "");
  const depuis = useRef(secondesActives());
  const [r, setR] = useState<CourseRobot | null>(null), [i, setI] = useState(0), [occupe, setOccupe] = useState(false), [panne, setPanne] = useState(""), [indices, setIndices] = useState(() => Number(lire(k)?.indices ?? 0)), [plat, setPlat] = useState(() => !!n?.carte.some((l) => l.includes("#")));
  const arrive = !!r && i >= r.actions.length;
  useEffect(() => { if (!r || arrive) return; const calme = matchMedia("(prefers-reduced-motion: reduce)").matches; const m = setTimeout(() => setI(calme ? r.actions.length : i + Math.ceil(r.actions.length / 90)), 190); return () => clearTimeout(m); }, [r, i]);
  if (!n) return <Titre>Ce parcours n'existe pas</Titre>;
  if (!chapitreOuvert(carnet, n.chapitre, reglages)) return <Ferme n={n.chapitre} />;
  const source = mode === "blocs" ? enPython(ordres) : code;
  const lancer = async () => {
    setOccupe(true); setPanne("");
    try {
      const x = await courir(source, n.carte, n.lignes); setI(0); setR(x);
      const e = lire(k); consigner("essai", k, { ok: x.ok, i: indices, s: secondesActives() - depuis.current, ...(!x.ok && { e: x.erreur?.type ?? "Résultat" }) }); depuis.current = secondesActives();
      noter(k, { code: source, essais: Number(e?.essais ?? 0) + 1, ...(x.ok && { fait: e?.fait ?? new Date().toISOString(), record: Math.min(Number(e?.record ?? 999), x.lignes) }) });
    } catch (e) { setPanne((e as Error).message); } finally { setOccupe(false); }
  };
  const suivant = ROBOTS.find((x) => x.chapitre === n.chapitre && x.id > id), record = lire(k)?.record as number | undefined;
  return <><Titre sous={n.notion}>{n.titre}</Titre><div className="deux">
    <div className="pile"><div className="bloc"><Md>{n.consigne}</Md>{!!n.lignes && <p className="or">Mémoire de Puce : {n.lignes} lignes.</p>}{record && record < 999 && <p className="douce">Ton record : {record} ligne{record > 1 ? "s" : ""}.</p>}</div>
      {n.blocs && <div className="rang"><button className={"bouton petit" + (mode === "blocs" ? " fort" : " discret")} aria-pressed={mode === "blocs"} onClick={() => setMode("blocs")}>En blocs</button><button className={"bouton petit" + (mode === "python" ? " fort" : " discret")} aria-pressed={mode === "python"} onClick={() => { if (mode === "blocs" && ordres.length) setCode(enPython(ordres)); setMode("python"); }}>En Python</button></div>}
      {mode === "blocs" ? <><Blocs ordres={ordres} changer={setOrdres} />{!!ordres.length && <div><p className="douce" style={{ marginBottom: 4 }}>Le même programme, en Python :</p><pre className="console">{enPython(ordres)}</pre></div>}</> : <EditeurVue code={code} langage="robot" changer={setCode} lancer={lancer} ligne={arrive && !r!.ok ? r!.bloque : null} />}
      <div className="outils"><button className="bouton fort" disabled={occupe || !source.trim()} onClick={lancer}>{occupe ? "Puce se prépare" : "Envoyer à Puce"}</button>{indices < n.indices.length && <button className="bouton discret" onClick={() => { setIndices(indices + 1); consigner("indice", k, { i: indices + 1 }); if (!lire(k)?.fait) noter(k, { indices: indices + 1 }); }}>Demander un indice</button>}</div>
      {n.indices.slice(0, indices).map((x) => <div className="note" key={x}><Md>{x}</Md></div>)}
      <details><summary>Les ordres que Puce comprend</summary><ul><li><code>avancer()</code> ou <code>avancer(3)</code></li><li><code>droite()</code>, <code>gauche()</code> : tourner sur place</li><li><code>ramasser()</code>, <code>poser()</code></li><li><code>devant()</code> : ce qu'il y a devant lui</li><li><code>sur_cristal()</code>, <code>arrive()</code> : vrai ou faux</li></ul></details></div>
    <div className="pile"><div className="scene"><Scene carte={n.carte} actions={r?.actions ?? []} i={i} plat={plat} /></div>
      <div className="rang"><button className="bouton petit discret" onClick={() => setPlat(!plat)}>{plat ? "Vue en relief" : "Vue du dessus"}</button>{r && <button className="bouton petit discret" onClick={() => setI(0)}>Rejouer</button>}</div>
      {panne && <p className="alerte">{panne}</p>}
      <div aria-live="polite">{arrive && (r!.ok ? <Bulle qui="ohm"><p>{BRAVOS.ohm[n.titre.length % 3]}</p>{suivant ? <a className="bouton fort" href={"#/robot/" + suivant.id}>{suivant.titre}</a> : <a className="bouton fort" href={"#/chapitre/" + n.chapitre}>{CHAPITRES[n.chapitre].titre}</a>}</Bulle> : <Bulle qui="puce"><p>Bip. {r!.message || (r!.erreur ? "Je ne comprends pas ce programme." : "")}</p>{r!.bloque && <p>Je me suis arrêté à la ligne {r!.bloque}.</p>}</Bulle>)}</div>
      {arrive && r!.erreur && <Erreur s={r!.erreur} />}{arrive && r!.sortie && <pre className="console">{r!.sortie}</pre>}</div>
  </div></>;
}
