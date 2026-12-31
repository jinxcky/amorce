// Le rappel quotidien : l'élève l'active, choisit l'heure, et peut le couper.
import { useEffect, useState } from "react";
import { client, useEtat } from "../coeur/etat";
const CLE = "BAFfCmkULP5hzWoxTciTG-OsY5laWJw8yaLzXVwi9hRtXXjd5DIVlMCQIAfANBC9fbHNUcbstGnUCr4dqGfTN7s"; // clé publique d'envoi
const HEURES = Array.from({ length: 57 }, (_, i) => `${String(7 + Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`), dire = (h: string) => h.replace(":", " h ").replace(" h 00", " h");
const possible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export function Rappel() {
  const { profil, reglages } = useEtat(), [actif, setActif] = useState<string | null>(null), [heure, setHeure] = useState("17:00"), [occupe, setOccupe] = useState(false), [m, setM] = useState("");
  useEffect(() => { if (profil?.role === "eleve") void client.from("rappels").select("heure").eq("eleve_id", profil.id).maybeSingle().then(({ data }) => { if (data) { const h = String(data.heure).slice(0, 5); setActif(h); setHeure(h); } }); }, [profil?.id]);
  if (import.meta.env.BASE_URL !== "/" || reglages.rappel === false) return null;
  if (profil?.role !== "eleve") return <p className="douce">Avec un compte, tu peux aussi choisir l'heure d'un rappel.</p>;
  if (!possible()) return <p className="douce">Ce navigateur ne sait pas envoyer de rappel. Sur iPad ou iPhone, ajoute d'abord Amorce à l'écran d'accueil, puis ouvre-la depuis là.</p>;
  const regler = async () => {
    setOccupe(true); setM("");
    try {
      if ((await Notification.requestPermission()) !== "granted") { setM("Les notifications sont bloquées pour ce site. Tu peux les autoriser dans les réglages du navigateur."); return; }
      await navigator.serviceWorker.register("/rappel.js"); const r = await navigator.serviceWorker.ready;
      const a = (await r.pushManager.getSubscription()) ?? (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: CLE }));
      const { error } = await client.rpc("rappel_regler", { p_heure: heure, p_fuseau: Intl.DateTimeFormat().resolvedOptions().timeZone, p_adresse: a.endpoint }); if (error) throw error;
      setActif(heure); setM(`C'est réglé. Rappel vers ${dire(heure)} sur cet appareil, seulement si tu n'as pas encore joué.`);
    } catch { setM("Le rappel n'a pas pu être activé. Vérifie la connexion et réessaie."); } finally { setOccupe(false); }
  };
  const couper = async () => {
    setOccupe(true); setM(""); const { error } = await client.rpc("rappel_couper");
    if (error) setM("Le rappel n'a pas pu être coupé. Réessaie."); else { setActif(null); setM("Rappel coupé."); try { await (await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription())?.unsubscribe(); } catch { /* la base ne l'enverra plus, c'est l'essentiel */ } }
    setOccupe(false);
  };
  return <div className="rappel"><h3>Ton rappel</h3><p>{actif ? `Tous les jours vers ${dire(actif)}, si tu n'as pas encore joué.` : "Une notification par jour, à l'heure que tu veux. Rien si tu as déjà joué."}</p><div className="rang"><label>Heure<select value={heure} onChange={(x) => setHeure(x.target.value)}>{HEURES.map((h) => <option key={h} value={h}>{dire(h)}</option>)}</select></label><button className="bouton" disabled={occupe || heure === actif} onClick={() => void regler()}>{actif ? "Changer l'heure" : "Activer le rappel"}</button>{actif && <button className="bouton discret" disabled={occupe} onClick={() => void couper()}>Couper</button>}</div><p role="status">{m}</p></div>;
}
