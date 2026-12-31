// Le serveur est la source de vérité. L'appareil garde une copie de travail et une file d'attente :
// une coupure ne fait rien perdre, et l'écran ne dit « Sauvegardé » qu'après la réponse de la base.
import { useSyncExternalStore } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fusionner, identiques, type Carnet, type Entree } from "./fusion";

const URL_ = "https://bvogidysrqlvpjphvoch.supabase.co";
// Clé publique : elle ne donne aucun droit sans session, les règles de la base font le tri.
const CLE = "sb_publishable_1tTYrxLzvvOnBa4LalCSyg_agr6hSav";

export interface Profil { id: string; role: "parent" | "eleve"; identifiant: string; epoque: number }
export interface Reglages { nom?: string; chapitres?: number[]; terrain?: boolean; mentor?: boolean; serie?: boolean; rappel?: boolean; objectif?: number; motParent?: string; explications?: Record<string, boolean> }
export interface Activite { id: string; le: string; type: "essai" | "question" | "indice" | "solution" | "version"; cible: string; donnees: { ok?: boolean; s?: number; e?: string; r?: string[]; i?: number; v?: boolean; [k: string]: unknown } }
export interface Version { id: string; cle: string; le: string; note: string; code: string }
type Sync = "local" | "ok" | "envoi" | "hors-ligne" | "echec";
interface Etat { pret: boolean; profil: Profil | null; reglages: Reglages; carnet: Carnet; activites: Activite[]; sync: Sync; sauveLe: number; souci: string }

const VIDE = { profil: null, reglages: {}, activites: [], sync: "local" as Sync, sauveLe: 0, souci: "" };
let etat: Etat = { ...VIDE, pret: false, carnet: {} };
const ecouteurs = new Set<() => void>();
const poser = (e: Partial<Etat>) => { etat = { ...etat, ...e }; ecouteurs.forEach((f) => f()); };
export const lireEtat = () => etat;
export const useEtat = () => useSyncExternalStore((f) => (ecouteurs.add(f), () => ecouteurs.delete(f)), () => etat);

const memoire: Record<string, string> = {};
let stockPlein = false;
const stock = {
  lire: (k: string) => { try { return localStorage.getItem(k) ?? memoire[k] ?? null; } catch { return memoire[k] ?? null; } },
  ecrire: (k: string, v: string) => { try { localStorage.setItem(k, v); delete memoire[k]; stockPlein = false; } catch { memoire[k] = v; stockPlein = true; } },
  oter: (k: string) => { delete memoire[k]; try { localStorage.removeItem(k); } catch { /* interdit */ } },
};
const json = <T,>(k: string, d: T): T => { try { return JSON.parse(stock.lire(k) ?? "null") ?? d; } catch { return d; } };
export const client: SupabaseClient = createClient(URL_, CLE, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "amorce-session", storage: { getItem: stock.lire, setItem: stock.ecrire, removeItem: stock.oter } },
});
const qui = () => etat.profil?.id ?? "visiteur";
const K = { carnet: (id = qui()) => "amorce-carnet-" + id, file: (id = qui()) => "amorce-file-" + id, activites: (id = qui()) => "amorce-activites-" + id, reglages: (id = qui()) => "amorce-reglages-" + id };
export const appareil = (() => { let a = stock.lire("amorce-appareil"); if (!a) { a = crypto.randomUUID().slice(0, 8); stock.ecrire("amorce-appareil", a); } return a; })();

// File d'attente, gardée sur l'appareil : elle survit à la fermeture du navigateur.
interface File { cles: string[]; activites: Activite[]; versions: Version[] }
let file: File = { cles: [], activites: [], versions: [] };
const garderFile = () => stock.ecrire(K.file(), JSON.stringify(file));
const reste = () => file.cles.length + file.activites.length + file.versions.length;
const eleve = () => etat.profil?.role === "eleve";
let minuteur: ReturnType<typeof setTimeout> | undefined, echecs = 0;
const planifier = (ms: number) => { clearTimeout(minuteur); minuteur = setTimeout(() => void envoyer(), ms); };
const enFile = () => { if (!eleve()) file = { cles: [], activites: [], versions: [] }; garderFile(); if (eleve()) { if (etat.sync === "ok") poser({ sync: "envoi" }); if (!echecs) planifier(1200); } };

export function noter(k: string, valeur: Partial<Entree>) {
  if (etat.profil?.role === "parent") return; // un parent peut tout essayer, rien n'est compté
  const avant = etat.carnet[k], neuf: Entree = { ...avant, ...valeur, m: Date.now() };
  if (avant?.fait && valeur.fait) neuf.fait = avant.fait;
  const carnet = { ...etat.carnet, [k]: neuf };
  poser({ carnet }); stock.ecrire(K.carnet(), JSON.stringify(carnet));
  if (!file.cles.includes(k)) file.cles.push(k);
  enFile();
}
export const lire = (k: string): Entree | undefined => etat.carnet[k];

/** Une ligne du journal pédagogique : ce qui a été tenté, et ce qui s'est passé. */
export function consigner(type: Activite["type"], cible: string, donnees: Activite["donnees"] = {}) {
  if (etat.profil?.role === "parent") return;
  const a: Activite = { id: crypto.randomUUID(), le: new Date().toISOString(), type, cible, donnees }, activites = [...etat.activites, a].slice(-8000);
  poser({ activites }); stock.ecrire(K.activites(), JSON.stringify(activites));
  file.activites.push(a); enFile();
}
/** Garde une version du code, seulement si elle diffère de la dernière connue. */
export function garderVersion(cle: string, code: string, note = "") {
  if (etat.profil?.role === "parent" || !code.trim() || code.length > 16000) return false;
  const vues = json<Record<string, string>>("amorce-derniere-" + qui(), {});
  if (vues[cle] === code) return false;
  const v: Version = { id: crypto.randomUUID(), cle, le: new Date().toISOString(), note, code };
  stock.ecrire("amorce-derniere-" + qui(), JSON.stringify({ ...vues, [cle]: code }));
  if (!etat.profil) { const l = json<Version[]>("amorce-versions-visiteur", []); stock.ecrire("amorce-versions-visiteur", JSON.stringify([v, ...l].slice(0, 80))); }
  file.versions.push(v); enFile(); return true;
}
export async function lireVersions(cle: string, id = etat.profil?.id): Promise<Version[]> {
  const attente = file.versions.filter((v) => v.cle === cle);
  if (!id) return json<Version[]>("amorce-versions-visiteur", []).filter((v) => v.cle === cle);
  const { data, error } = await client.from("versions").select("id,cle,le,note,code").eq("eleve_id", id).eq("cle", cle).order("le", { ascending: false });
  if (error) throw new Error("L'historique n'a pas pu être lu. Vérifie ta connexion.");
  return [...attente, ...(data as Version[]).filter((v) => !attente.some((a) => a.id === v.id))].sort((a, b) => (a.le < b.le ? 1 : -1));
}

let envoi: Promise<void> | null = null;
export function envoyer(): Promise<void> {
  return (envoi ??= vider().catch((e: { message?: string; code?: string; status?: number }) => {
    // Le réseau peut revenir ; une session fermée ou une donnée refusée demande une action.
    echecs++;
    const auth = /JWT|session|401|42501/i.test(`${e?.code} ${e?.message}`);
    poser(auth ? { sync: "echec", souci: "Ta session est fermée. Reconnecte-toi pour envoyer ton travail." } : e?.code && !/^(PGRST0|57|53|08)/.test(e.code) ? { sync: "echec", souci: "Le serveur a refusé l'envoi. Ton travail reste gardé ici." } : { sync: "hors-ligne", souci: "Le serveur ne répond pas. Ton travail est gardé sur cet appareil." });
    planifier(Math.min(60000, 4000 * 2 ** Math.min(4, echecs - 1)));
  }).finally(() => { envoi = null; }));
}
async function vider() {
  while (eleve() && reste()) {
    const id = etat.profil!.id, lot = { cles: file.cles.slice(0, 60), activites: file.activites.slice(0, 200), versions: file.versions.slice(0, 10) }, envoyees = new Map(lot.cles.map((k) => [k, etat.carnet[k]]));
    poser({ sync: "envoi" });
    const { data, error } = await client.rpc("enregistrer", { p_epoque: etat.profil!.epoque, p_progres: lot.cles.filter((k) => etat.carnet[k]).map((k) => ({ cle: k, valeur: etat.carnet[k] })), p_activites: lot.activites, p_versions: lot.versions });
    if (error) throw error;
    if (etat.profil?.id !== id) return;
    if (data.refuse) { await adopterServeur(data.epoque); return; }
    // Le serveur renvoie ce qu'il a vraiment gardé : on s'aligne dessus, sauf si l'élève a écrit entre-temps.
    const carnet = { ...etat.carnet }, encore = new Set<string>();
    for (const { cle, valeur } of data.lignes as { cle: string; valeur: Entree }[]) if (carnet[cle] === envoyees.get(cle)) carnet[cle] = valeur; else encore.add(cle);
    file = { cles: file.cles.filter((k) => !envoyees.has(k) || encore.has(k)), activites: file.activites.filter((a) => !lot.activites.includes(a)), versions: file.versions.filter((v) => !lot.versions.includes(v)) };
    garderFile(); stock.ecrire(K.carnet(), JSON.stringify(carnet)); echecs = 0;
    poser({ carnet, sync: reste() ? "envoi" : "ok", sauveLe: Date.parse(data.le), souci: "" });
  }
}
/** Le parent a restauré une copie : ce que cet appareil croyait savoir n'est plus valable. */
async function adopterServeur(epoque: number) {
  const id = etat.profil!.id; file = { cles: [], activites: [], versions: [] }; garderFile();
  const carnet = await toutLire(id); stock.ecrire(K.carnet(), JSON.stringify(carnet));
  const profil = { ...etat.profil!, epoque }; stock.ecrire("amorce-profil", JSON.stringify(profil));
  poser({ profil, carnet, sync: "ok", souci: "" });
}

async function pages<T>(f: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const r: T[] = [];
  for (let de = 0; ; de += 1000) { const { data, error } = await f(de, de + 999); if (error) throw error; r.push(...data!); if (data!.length < 1000) return r; }
}
export async function toutLire(id: string): Promise<Carnet> { return Object.fromEntries((await pages<{ cle: string; valeur: Entree }>((a, b) => client.from("progres").select("cle,valeur").eq("eleve_id", id).order("cle").range(a, b))).map((l) => [l.cle, l.valeur])); }
export const toutesActivites = (id: string) => pages<Activite>((a, b) => client.from("activites").select("id,le,type,cible,donnees").eq("eleve_id", id).order("le").order("id").range(a, b));
export const toutesVersions = (id: string) => pages<Version>((a, b) => client.from("versions").select("id,cle,le,note,code").eq("eleve_id", id).order("le").order("id").range(a, b));

let derniere = 0;
export async function synchroniser() {
  const p = etat.profil; if (p?.role !== "eleve") return;
  derniere = Date.now();
  try {
    const [serveur, acts, { data: reg }, { data: prof, error }] = await Promise.all([toutLire(p.id), toutesActivites(p.id), client.from("reglages").select("valeur").eq("eleve_id", p.id).maybeSingle(), client.from("profils").select("id,role,identifiant,epoque").eq("id", p.id).single()]);
    if (error) throw error;
    if (etat.profil?.id !== p.id) return;
    if (reg) stock.ecrire(K.reglages(), JSON.stringify(reg.valeur));
    const reglages = (reg?.valeur as Reglages) ?? etat.reglages;
    if (prof.epoque !== etat.profil.epoque) { poser({ reglages }); await adopterServeur(prof.epoque); return; }
    // Seules les clés en attente viennent de l'appareil. Tout le reste vient du serveur.
    const carnet: Carnet = { ...serveur };
    for (const k of file.cles) if (etat.carnet[k]) carnet[k] = fusionner(etat.carnet[k], serveur[k]);
    file.cles = file.cles.filter((k) => !identiques(carnet[k], serveur[k]));
    const activites = [...new Map([...acts, ...file.activites].map((a) => [a.id, a])).values()].sort((a, b) => (a.le < b.le ? -1 : 1)).slice(-8000);
    stock.ecrire(K.carnet(), JSON.stringify(carnet)); stock.ecrire(K.activites(), JSON.stringify(activites)); garderFile();
    poser({ carnet, activites, reglages, ...(reste() ? { sync: "envoi" as Sync } : { sync: "ok" as Sync, souci: "", sauveLe: Date.now() }) });
    if (reste()) await envoyer();
  } catch { echecs++; poser({ sync: "hors-ligne", souci: "Le serveur ne répond pas. Ton travail est gardé sur cet appareil." }); planifier(15000); }
}

async function ouvrir(id: string) {
  let profil: Profil | null = null;
  try {
    const { data, error } = await client.from("profils").select("id,role,identifiant,epoque").eq("id", id).maybeSingle();
    if (error) throw error;
    // L'époque connue de l'appareil est conservée : c'est elle qui révèle une restauration.
    const connu = json<Profil | null>("amorce-profil", null); profil = data as Profil | null;
    if (profil && connu?.id === id && connu.epoque) profil.epoque = connu.epoque;
    if (profil) stock.ecrire("amorce-profil", JSON.stringify(profil));
  } catch { const p = json<Profil | null>("amorce-profil", null); if (p?.id === id) profil = p; }
  if (!profil) { visiter(); return; }
  const visiteur = json<Carnet>(K.carnet("visiteur"), {}), carnet = json<Carnet>(K.carnet(id), {});
  file = json<File>(K.file(id), { cles: [], activites: [], versions: [] });
  let activites = json<Activite[]>(K.activites(id), []);
  if (profil.role === "eleve" && Object.keys(visiteur).length) {
    // Le travail fait avant de se connecter rejoint le compte, puis quitte l'espace visiteur.
    for (const [k, v] of Object.entries(visiteur)) { carnet[k] = fusionner(carnet[k], v); if (!file.cles.includes(k)) file.cles.push(k); }
    const av = json<Activite[]>(K.activites("visiteur"), []); activites = [...activites, ...av]; file.activites.push(...av); file.versions.push(...json<Version[]>("amorce-versions-visiteur", []));
    stock.ecrire(K.carnet(id), JSON.stringify(carnet)); stock.ecrire(K.file(id), JSON.stringify(file)); stock.ecrire(K.activites(id), JSON.stringify(activites));
    ["amorce-carnet-visiteur", "amorce-activites-visiteur", "amorce-versions-visiteur", "amorce-file-visiteur", "amorce-derniere-visiteur"].forEach(stock.oter);
  }
  poser({ profil, carnet, activites, reglages: json<Reglages>(K.reglages(id), {}), sync: profil.role === "eleve" ? "envoi" : "local", souci: "" });
  await synchroniser();
}
function visiter() { poser({ ...VIDE, carnet: json<Carnet>(K.carnet("visiteur"), {}), activites: json<Activite[]>(K.activites("visiteur"), []) }); file = { cles: [], activites: [], versions: [] }; }

export async function demarrer() {
  const { data } = await client.auth.getSession();
  if (data.session) await ouvrir(data.session.user.id); else visiter();
  poser({ pret: true });
  addEventListener("online", () => { echecs = 0; void synchroniser(); });
  addEventListener("visibilitychange", () => { if (document.hidden) void envoyer(); else if (Date.now() - derniere > 60000) void synchroniser(); });
  // Sauvegarde périodique, puis relecture du serveur toutes les cinq minutes.
  setInterval(() => { if (document.hidden || !eleve()) return; if (Date.now() - derniere > 300000) void synchroniser(); else if (reste()) void envoyer(); }, 30000);
  addEventListener("beforeunload", (e) => { if (stockPlein && reste()) e.preventDefault(); });
}
export const reessayer = () => { echecs = 0; void synchroniser(); };
export const enAttente = reste;

export async function appelerCompte<T = Record<string, unknown>>(corps: Record<string, unknown>): Promise<T> {
  const { data: s } = await client.auth.getSession(); let r: Response;
  try { r = await fetch(`${URL_}/functions/v1/compte`, { method: "POST", headers: { "Content-Type": "application/json", apikey: CLE, ...(s.session && { Authorization: `Bearer ${s.session.access_token}` }) }, body: JSON.stringify(corps) }); } catch { throw new Error("Le serveur ne répond pas. Vérifie ta connexion internet."); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erreur ?? "Le serveur n'a pas pu répondre. Réessaie dans un instant.");
  return d as T;
}
type Session = { access_token: string; refresh_token: string };
export async function entrer(session: Session) { const { data, error } = await client.auth.setSession(session); if (error || !data.user) throw new Error("La session n'a pas pu s'ouvrir. Réessaie."); await ouvrir(data.user.id); }
export const connecter = async (identifiant: string, mot_de_passe: string) => entrer((await appelerCompte<{ session: Session }>({ action: "connexion", identifiant, mot_de_passe })).session);
export async function deconnecter() {
  if (eleve()) await envoyer();
  const id = etat.profil?.id, propre = !reste();
  await client.auth.signOut({ scope: "local" });
  // Ordinateur partagé : on ne laisse rien derrière soi, sauf un travail pas encore envoyé.
  if (id && propre) { [K.carnet(id), K.file(id), K.activites(id), K.reglages(id), "amorce-derniere-" + id, "amorce-profil"].forEach(stock.oter); }
  visiter();
}
export const nomAffiche = (e = etat) => e.reglages.nom?.trim() || String(e.carnet.moi?.nom ?? "") || "bâtisseur";
