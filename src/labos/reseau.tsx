import { useEffect, useState } from "react";
import { Cadre, reussir } from "./commun";

const N: Record<string, [number, number, string]> = { toi: [50, 130, "Ton PC"], box: [150, 130, "Box"], a: [270, 50, "Routeur A"], b: [270, 210, "Routeur B"], c: [390, 210, "Routeur C"], d: [420, 60, "Routeur D"], srv: [550, 130, "Serveur"] };
const L = [["toi", "box"], ["box", "a"], ["box", "b"], ["a", "d"], ["d", "srv"], ["b", "c"], ["c", "srv"], ["a", "b"]];
export function chemin(coupes: Set<number>) {
  const file = [["toi"]], vu = new Set(["toi"]);
  while (file.length) { const c = file.shift()!, n = c.at(-1)!; if (n === "srv") return c; L.forEach(([x, y], i) => { if (coupes.has(i)) return; const v = x === n ? y : y === n ? x : ""; if (v && !vu.has(v)) { vu.add(v); file.push([...c, v]); } }); }
  return null;
}
export function Paquets() {
  const [coupes, setCoupes] = useState<Set<number>>(new Set()), [perte, setPerte] = useState(false), [t, setT] = useState(-1), [journal, setJournal] = useState<string[]>([]), [vus, setVus] = useState<Set<string>>(new Set()), c = chemin(coupes), mots = ["BON", "JOUR", "LE", "PHARE"];
  // Le paquet 2 se perd au premier envoi si la liaison est mauvaise : il repart ensuite.
  const envois = perte ? [0, 1, 2, 3, 1] : [0, 1, 2, 3], ok = vus.has("detour") && vus.has("perte") && t < 0;
  useEffect(() => { if (ok) reussir("paquets"); }, [ok]);
  useEffect(() => {
    if (t < 0 || !c) return;
    const fin = (envois.length - 1) * 2 + c.length;
    if (t > fin) { setT(-1); setJournal((j) => [...j, perte ? "Message complet après un renvoi : BONJOUR LE PHARE" : "Message complet : BONJOUR LE PHARE"]); const v = new Set(vus); if (c.length > 5 || !c.includes("a")) v.add("detour"); if (perte) v.add("perte"); setVus(v); return; }
    const m = setTimeout(() => { envois.forEach((p, i) => { const pos = t - i * 2; if (perte && i === 1 && pos === 2) setJournal((j) => [...j, "Le paquet 2 s'est perdu. Aucun accusé de réception."]); if (pos === c.length - 1 && !(perte && i === 1)) setJournal((j) => [...j, `Paquet ${p + 1} reçu, accusé envoyé : « ${mots[p]} »`]); }); setT(t + 1); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 60 : 380);
    return () => clearTimeout(m);
  }, [t]);
  return <Cadre id="paquets" titre="Le voyage des paquets" qui="relais" ok={ok} mission={<p>Un message ne voyage jamais entier ! Il est découpé en paquets, paquets. Réussis deux choses : faire arriver le message par un autre chemin en coupant des câbles, puis le faire arriver malgré une perte.</p>}
    retenir={<p>Personne ne commande tout le réseau : chaque routeur connaît seulement la prochaine étape. Le protocole IP trouve le chemin, TCP numérote les paquets, attend les accusés de réception et renvoie ce qui manque. C'est pour cela qu'un câble coupé n'arrête pas internet.</p>}>
    <div className="deux"><div><svg className="reseau" viewBox="0 0 600 270">{L.map(([x, y], i) => <g key={i} role="button" tabIndex={0} aria-pressed={coupes.has(i)} aria-label={`Câble entre ${N[x][2]} et ${N[y][2]}, ${coupes.has(i) ? "coupé" : "branché"}`} style={{ cursor: "pointer" }} onClick={() => { if (t < 0) { const s = new Set(coupes); s.has(i) ? s.delete(i) : s.add(i); setCoupes(s); } }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.dispatchEvent(new MouseEvent("click", { bubbles: true })); } }}><line x1={N[x][0]} y1={N[x][1]} x2={N[y][0]} y2={N[y][1]} stroke="transparent" strokeWidth={26} /><line x1={N[x][0]} y1={N[x][1]} x2={N[y][0]} y2={N[y][1]} stroke={coupes.has(i) ? "#ff8a80" : "#7cc7f5"} strokeWidth={5} strokeDasharray={coupes.has(i) ? "4 14" : undefined} /></g>)}
      {Object.entries(N).map(([k, [x, y, n]]) => <g key={k} pointerEvents="none"><rect x={x - 20} y={y - 20} width={40} height={40} fill={k === "toi" || k === "srv" ? "#f5b83d" : "#6876a8"} /><text x={x} y={y + 38} textAnchor="middle" fontSize={15}>{n}</text></g>)}
      {t >= 0 && c && envois.map((p, i) => { const pos = t - i * 2; if (pos < 0 || pos >= c.length || (perte && i === 1 && pos > 2)) return null; const [x, y] = N[c[pos]]; return <g key={i}><rect x={x - 13} y={y - 13} width={26} height={26} fill="#58d3a8" /><text x={x} y={y + 6} textAnchor="middle" fontSize={17} fontWeight={700} style={{ fill: "#12182e" }}>{p + 1}</text></g>; })}</svg><p className="douce" style={{ marginTop: 8 }}>Clique sur un câble pour le couper ou le rebrancher.</p></div>
      <div className="pile"><label><input type="checkbox" checked={perte} disabled={t >= 0} onChange={() => setPerte(!perte)} />Liaison de mauvaise qualité</label><button className="bouton fort" disabled={t >= 0 || !c} onClick={() => { setJournal([`Route choisie : ${c!.map((x) => N[x][2]).join(", ")}`]); setT(0); }}>Envoyer le message</button>{!c && <p className="alerte">Plus aucun chemin ne mène au serveur.</p>}<pre className="console" aria-live="polite">{journal.join("\n") || "Aucun envoi."}</pre><p>{vus.has("detour") ? "Détour réussi. " : "Détour à faire. "}{vus.has("perte") ? "Perte réparée." : "Perte à réparer."}</p></div></div>
  </Cadre>;
}

const ANNUAIRES = { cache: ["La mémoire de ton PC", "Je n'ai jamais entendu ce nom."], racine: ["Le serveur racine", "Je ne connais pas l'adresse, mais ceux qui gèrent « .archipel » sont là-bas."], zone: ["Le serveur de .archipel", "phare.archipel ? Son propre serveur de noms te répondra."], autorite: ["Le serveur de noms du Phare", "phare.archipel, c'est 203.0.113.42."] } as const;
type Annuaire = keyof typeof ANNUAIRES;
export function Dns() {
  const [pas, setPas] = useState(0), [log, setLog] = useState<string[]>([]), [cache, setCache] = useState(false), [second, setSecond] = useState(false), ordre: Annuaire[] = ["cache", "racine", "zone", "autorite"];
  useEffect(() => { if (second) reussir("dns"); }, [second]);
  const demander = (k: Annuaire) => {
    if (k === "cache" && cache) { setLog((l) => [...l, "La mémoire de ton PC : 203.0.113.42, je l'ai gardée. Zéro serveur dérangé."]); setSecond(true); return; }
    const i = ordre.indexOf(k);
    if (i > pas) { setLog((l) => [...l, `${ANNUAIRES[k][0]} ? Personne ne t'a encore dit où le trouver.`]); return; }
    setLog((l) => [...l, `${ANNUAIRES[k][0]} : ${ANNUAIRES[k][1]}`]);
    if (i === pas) { setPas(pas + 1); if (k === "autorite") { setCache(true); setLog((l) => [...l, "La page s'ouvre. L'adresse est gardée en mémoire une heure."]); } }
  };
  return <Cadre id="dns" titre="L'annuaire du réseau" qui="relais" ok={second} mission={<p>Ton navigateur veut ouvrir <code>phare.archipel</code>. Les machines ne connaissent que des numéros. À qui demander, et dans quel ordre ? Trouve l'adresse, puis ouvre la page une seconde fois.</p>}
    retenir={<p>Le DNS est un annuaire découpé : personne ne sait tout, chacun sait qui interroger ensuite. Le cache évite de recommencer. Si quelqu'un falsifie une réponse, tu arrives sur le mauvais site avec la bonne adresse tapée : c'est pour cela que HTTPS vérifie aussi l'identité du site.</p>}>
    <div className="deux"><div className="choix">{(["zone", "cache", "autorite", "racine"] as Annuaire[]).map((k) => <button className="bouton" key={k} onClick={() => demander(k)}>{ANNUAIRES[k][0]}</button>)}</div><pre className="console" aria-live="polite" style={{ minHeight: 200 }}>{log.join("\n\n") || "Tu tapes phare.archipel."}</pre></div>
  </Cadre>;
}

const FLUX = [["Internet", "Web", 443, true, "Un lecteur ouvre le site"], ["Internet", "Base", 5432, false, "Une inconnue interroge la base"], ["Internet", "Web", 22, false, "Quelqu'un tente d'administrer le serveur"], ["Bureau", "Web", 22, true, "Awa administre le serveur"], ["Web", "Base", 5432, true, "Le site lit ses articles"], ["Bureau", "Base", 5432, false, "Un poste du bureau vise la base"], ["Internet", "Bureau", 3389, false, "Prise de contrôle à distance d'un poste"], ["Bureau", "Internet", 443, true, "La rédaction navigue"]] as const;
type Regle = { de: string; vers: string; port: string; ok: boolean };
export const filtrer = (r: Regle[], [de, vers, port]: readonly [string, string, number, ...unknown[]]) => r.find((x) => (x.de === "Tous" || x.de === de) && (x.vers === "Tous" || x.vers === vers) && (!x.port || Number(x.port) === port))?.ok ?? false;
export function PareFeu() {
  const [r, setR] = useState<Regle[]>([{ de: "Tous", vers: "Tous", port: "", ok: true }]), res = FLUX.map((f) => filtrer(r, f)), justes = res.filter((x, i) => x === FLUX[i][3]).length, ok = justes === FLUX.length, zones = ["Tous", "Internet", "Bureau", "Web", "Base"];
  useEffect(() => { if (ok) reussir("pare-feu"); }, [ok]);
  const maj = (i: number, x: Partial<Regle>) => setR(r.map((y, j) => (i === j ? { ...y, ...x } : y)));
  return <Cadre id="pare-feu" titre="Le pare-feu" qui="vigie" ok={ok} mission={<p>Une seule règle, et elle laisse tout passer. Écris les tiennes. Le pare-feu les lit de haut en bas et s'arrête à la première qui correspond. Si aucune ne correspond, il refuse.</p>}
    retenir={<p>La bonne méthode : tout refuser, puis ouvrir seulement ce qui sert. On appelle cela le moindre privilège. Même un poste du bureau n'a pas à parler à la base : s'il est piraté un jour, l'attaquant restera bloqué là.</p>}>
    <div className="bloc"><h2>Règles</h2>{r.map((x, i) => <div className="rang" key={i} style={{ marginBottom: 10, alignItems: "end" }}><label>De<select value={x.de} onChange={(e) => maj(i, { de: e.target.value })}>{[...zones].map((z) => <option key={z}>{z}</option>)}</select></label><label>Vers<select value={x.vers} onChange={(e) => maj(i, { vers: e.target.value })}>{zones.map((z) => <option key={z}>{z}</option>)}</select></label><label>Port<input inputMode="numeric" style={{ width: 100 }} placeholder="tous" value={x.port} onChange={(e) => maj(i, { port: e.target.value.replace(/\D/g, "").slice(0, 5) })} /></label><label>Action<select value={x.ok ? "1" : "0"} onChange={(e) => maj(i, { ok: e.target.value === "1" })}><option value="1">Autoriser</option><option value="0">Refuser</option></select></label><button className="bouton petit" disabled={!i} onClick={() => { const y = [...r]; [y[i - 1], y[i]] = [y[i], y[i - 1]]; setR(y); }}>Monter</button><button className="bouton petit" onClick={() => setR(r.filter((_, j) => j !== i))}>Retirer</button></div>)}<button className="bouton" disabled={r.length >= 12} onClick={() => setR([...r, { de: "Internet", vers: "Web", port: "", ok: true }])}>Ajouter une règle</button></div>
    <div className="tableau" style={{ maxHeight: "none" }}><table><thead><tr><th>Trafic</th><th>De</th><th>Vers</th><th>Port</th><th>Décision</th></tr></thead><tbody>{FLUX.map((f, i) => <tr key={i}><td>{f[4]}</td><td>{f[0]}</td><td>{f[1]}</td><td>{f[2]}</td><td className={res[i] === f[3] ? "bon" : "mal"}>{res[i] ? "passe" : "bloqué"}{res[i] !== f[3] && ", à revoir"}</td></tr>)}</tbody></table></div><p>{justes} décisions justes sur {FLUX.length}.</p>
  </Cadre>;
}
