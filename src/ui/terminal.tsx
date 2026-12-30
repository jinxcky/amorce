import { useEffect, useRef, useState } from "react";
import { Terminal, type FichierInitial } from "../coeur/terminal";
export function TerminalVue({ fichiers, apres, accueil, amorce }: { fichiers: FichierInitial[]; apres?: (t: Terminal, commande: string) => void; accueil?: string; amorce?: string[] }) {
  const [tour, setTour] = useState(0), t = useRef<Terminal>(null), [l, setL] = useState<{ inv?: string; texte: string }[]>([]), [saisie, setSaisie] = useState(""), [h, setH] = useState(0), [k, setK] = useState(0);
  const champ = useRef<HTMLInputElement>(null), boite = useRef<HTMLDivElement>(null);
  if (!t.current) t.current = new Terminal(fichiers);
  useEffect(() => { boite.current?.scrollTo(0, 1e6); }, [l]);
  const lancer = (c: string) => {
    const x = t.current!, inv = x.invite();
    if (c.trim() === "clear") { x.executer(c); setL([]); } else { const s = x.executer(c); setL((p) => [...p, { inv, texte: c }, ...(s ? [{ texte: s }] : [])].slice(-400)); }
    setSaisie(""); setH(0); apres?.(x, c);
  };
  return <div>
    <div className="terminal" ref={boite} onClick={() => { if (!getSelection()?.toString()) champ.current?.focus({ preventScroll: true }); }}>
      <pre className="douce">{accueil ?? "Terminal simulé. Tape « help » pour la liste des commandes."}</pre>
      <div aria-live="polite">{l.map((x, i) => <pre key={i}>{x.inv && <span className="inv">{x.inv} </span>}{x.texte}</pre>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); lancer(saisie); }}><span className="inv">{t.current.invite()}</span>
        <input ref={champ} key={tour} value={saisie} onChange={(e) => setSaisie(e.target.value)} aria-label="Commande" autoComplete="off" autoCapitalize="off" spellCheck={false} onKeyDown={(e) => {
          const p = t.current!.historique;
          if (e.key === "Tab" && saisie && !e.shiftKey) { e.preventDefault(); setSaisie(t.current!.completer(saisie)); }
          if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); const n = Math.max(0, Math.min(p.length, h + (e.key === "ArrowUp" ? 1 : -1))); setH(n); setSaisie(n ? p[p.length - n] : ""); }
        }} /></form>
    </div>
    <div className="outils">{amorce && k < amorce.length && <button className="bouton petit" onClick={() => { lancer(amorce[k]); setK(k + 1); }}>Jouer : <code>{amorce[k]}</code></button>}
      <button className="bouton petit discret" onClick={() => { t.current = new Terminal(fichiers); setL([]); setTour(tour + 1); setK(0); }}>Remettre à zéro</button></div>
  </div>;
}
