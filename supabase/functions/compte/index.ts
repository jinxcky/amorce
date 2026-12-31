// Seule porte d'entrée pour créer un compte ou se connecter.
// L'adresse interne d'un compte est un UUID aléatoire : on ne peut donc pas viser
// directement l'API d'authentification en connaissant seulement l'identifiant.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const ORIGINES = ["https://amorce.portfolio-cdn.workers.dev", "https://jinxcky.github.io", "http://localhost:5173", "http://localhost:4173"];

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, SERVICE, options);

const hacher = async (texte: string) => {
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(SERVICE), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", cle, new TextEncoder().encode(texte));
  return [...new Uint8Array(s)].map((o) => o.toString(16).padStart(2, "0")).join("");
};
const sha256 = async (texte: string) => {
  const s = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte));
  return [...new Uint8Array(s)].map((o) => o.toString(16).padStart(2, "0")).join("");
};
const codeSecours = () => {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const o = crypto.getRandomValues(new Uint8Array(20));
  return [...o].map((x, i) => (i && i % 5 === 0 ? "-" : "") + alphabet[x % alphabet.length]).join("");
};

class Refus extends Error { constructor(public statut: number, message: string) { super(message); } }

const chaine = (v: unknown, max: number) => {
  if (typeof v !== "string" || v.length === 0 || v.length > max) throw new Refus(400, "Requête incomplète.");
  return v;
};
const lireIdentifiant = (v: unknown) => {
  const s = chaine(v, 40).trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,24}$/.test(s)) throw new Refus(400, "Identifiant : 3 à 24 caractères, lettres sans accent, chiffres, - ou _.");
  return s;
};
const lireMotDePasse = (v: unknown, min: number) => {
  const s = chaine(v, 72);
  if (s.length < min) throw new Refus(400, `Mot de passe : ${min} caractères au minimum.`);
  return s;
};
const limite = async (portee: string, max: number, minutes: number) => {
  const { data, error } = await admin.rpc("srv_limite", { p_portee: portee, p_max: max, p_minutes: minutes });
  if (error) throw error;
  if (!data) throw new Refus(429, "Trop d'essais. Attends quelques minutes avant de recommencer.");
};
const noter = (compte_id: string, evenement: string) => admin.from("journal").insert({ compte_id, evenement });

async function creerCompte(role: "parent" | "eleve", identifiant: string, motDePasse: string, parent: string | null, secours: string | null) {
  const { data: deja } = await admin.from("profils").select("id").eq("identifiant", identifiant).maybeSingle();
  if (deja) throw new Refus(409, "Cet identifiant est déjà pris.");
  const email = `${crypto.randomUUID()}@comptes.amorce.invalid`;
  const annonce = await admin.rpc("srv_annoncer", { p_email: email });
  if (annonce.error) throw annonce.error;
  const { data, error } = await admin.auth.admin.createUser({
    email, password: motDePasse, email_confirm: true,
  });
  if (error) {
    if (error.code === "weak_password") throw new Refus(400, "Ce mot de passe est trop facile à deviner.");
    throw error;
  }
  const { error: e2 } = await admin.rpc("srv_creer_profil", {
    p_id: data.user.id, p_role: role, p_identifiant: identifiant, p_parent: parent, p_secours: secours,
  });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    throw new Refus(409, e2.message.includes("plafond") ? "Six profils au maximum par compte parent." : "Cet identifiant est déjà pris.");
  }
  await noter(data.user.id, "compte créé");
  return data.user.id;
}

async function ouvrirSession(id: string, motDePasse: string) {
  const { data: u } = await admin.auth.admin.getUserById(id);
  if (!u.user?.email) return null;
  const { data, error } = await createClient(URL_, ANON, options).auth.signInWithPassword({ email: u.user.email, password: motDePasse });
  if (error || !data.session) return null;
  return { access_token: data.session.access_token, refresh_token: data.session.refresh_token };
}

async function parentConnecte(req: Request) {
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
  const { data } = await admin.auth.getUser(jeton);
  if (!data?.user) throw new Refus(401, "Reconnecte-toi pour continuer.");
  const { data: p } = await admin.from("profils").select("id,role").eq("id", data.user.id).maybeSingle();
  if (p?.role !== "parent") throw new Refus(403, "Action réservée au compte parent.");
  return p.id as string;
}
async function enfantDe(parent: string, id: unknown) {
  const { data } = await admin.from("profils").select("id").eq("id", chaine(id, 40)).eq("parent_id", parent).maybeSingle();
  if (!data) throw new Refus(404, "Profil introuvable.");
  return data.id as string;
}

async function traiter(req: Request, c: Record<string, unknown>) {
  const ip = await hacher("ip:" + (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?"));
  switch (c.action) {
    case "connexion": {
      const identifiant = lireIdentifiant(c.identifiant);
      const mdp = chaine(c.mot_de_passe, 72);
      const couple = `cnx:${identifiant}:${ip}`;
      await limite(couple, 5, 15);
      await limite(`cnx-ip:${ip}`, 40, 15);
      await limite(`cnx-id:${identifiant}`, 60, 60);
      const { data: p } = await admin.from("profils").select("id").eq("identifiant", identifiant).maybeSingle();
      const session = p ? await ouvrirSession(p.id, mdp) : null;
      if (!session) {
        if (p) await noter(p.id, "échec de connexion");
        throw new Refus(401, "Identifiant ou mot de passe incorrect.");
      }
      await admin.rpc("srv_oublier", { p_portee: couple });
      await noter(p!.id, "connexion");
      return { session };
    }
    case "creer_parent": {
      await limite(`inv:${ip}`, 8, 60);
      const identifiant = lireIdentifiant(c.identifiant);
      const mdp = lireMotDePasse(c.mot_de_passe, 12);
      const empreinte = await sha256(chaine(c.invitation, 60).trim().toUpperCase());
      const { data: ok } = await admin.rpc("srv_invitation", { p_hash: empreinte });
      if (!ok) throw new Refus(403, "Code d'invitation inconnu, expiré ou déjà utilisé.");
      const secours = codeSecours();
      try {
        const id = await creerCompte("parent", identifiant, mdp, null, await hacher("secours:" + secours));
        return { session: await ouvrirSession(id, mdp), secours };
      } catch (e) {
        await admin.rpc("srv_rendre_invitation", { p_hash: empreinte });
        throw e;
      }
    }
    case "secours": {
      const identifiant = lireIdentifiant(c.identifiant);
      await limite(`sec:${ip}`, 5, 60);
      await limite(`sec-id:${identifiant}`, 10, 60);
      const mdp = lireMotDePasse(c.mot_de_passe, 12);
      const nouveau = codeSecours();
      const { data: id } = await admin.rpc("srv_secours", {
        p_identifiant: identifiant,
        p_hash: await hacher("secours:" + chaine(c.code, 40).trim().toUpperCase()),
        p_nouveau: await hacher("secours:" + nouveau),
      });
      if (!id) throw new Refus(403, "Identifiant ou code de secours incorrect.");
      const { error } = await admin.auth.admin.updateUserById(id, { password: mdp });
      if (error) throw error;
      await noter(id, "mot de passe changé avec le code de secours");
      return { secours: nouveau };
    }
    case "creer_eleve": {
      const parent = await parentConnecte(req);
      const id = await creerCompte("eleve", lireIdentifiant(c.identifiant), lireMotDePasse(c.mot_de_passe, 10), parent, null);
      return { id };
    }
    case "mot_de_passe_eleve": {
      const enfant = await enfantDe(await parentConnecte(req), c.eleve_id);
      const { error } = await admin.auth.admin.updateUserById(enfant, { password: lireMotDePasse(c.mot_de_passe, 10) });
      if (error) throw error;
      await noter(enfant, "mot de passe changé par le parent");
      return { ok: true };
    }
    case "supprimer_eleve": {
      const enfant = await enfantDe(await parentConnecte(req), c.eleve_id);
      const { error } = await admin.auth.admin.deleteUser(enfant);
      if (error) throw error;
      return { ok: true };
    }
    case "supprimer_parent": {
      const parent = await parentConnecte(req);
      await limite(`sup:${parent}`, 5, 60);
      if (!(await ouvrirSession(parent, chaine(c.mot_de_passe, 72)))) throw new Refus(401, "Mot de passe incorrect.");
      const { data: enfants } = await admin.from("profils").select("id").eq("parent_id", parent);
      for (const e of enfants ?? []) await admin.auth.admin.deleteUser(e.id);
      await admin.auth.admin.deleteUser(parent);
      return { ok: true };
    }
    default: throw new Refus(400, "Action inconnue.");
  }
}

Deno.serve(async (req) => {
  const origine = req.headers.get("Origin") ?? "";
  const entetes: Record<string, string> = {
    "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin", "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST",
  };
  if (ORIGINES.includes(origine)) entetes["Access-Control-Allow-Origin"] = origine;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: entetes });
  const repondre = (statut: number, corps: unknown) => new Response(JSON.stringify(corps), { status: statut, headers: entetes });
  try {
    if (req.method !== "POST") throw new Refus(405, "Méthode refusée.");
    const brut = await req.text();
    if (brut.length > 2000) throw new Refus(413, "Requête trop longue.");
    let corps: unknown;
    try { corps = JSON.parse(brut); } catch { throw new Refus(400, "Requête illisible."); }
    if (typeof corps !== "object" || corps === null) throw new Refus(400, "Requête illisible.");
    return repondre(200, await traiter(req, corps as Record<string, unknown>));
  } catch (e) {
    if (e instanceof Refus) return repondre(e.statut, { erreur: e.message });
    console.error("compte", e instanceof Error ? e.message : JSON.stringify(e));
    return repondre(500, { erreur: "Le serveur n'a pas pu répondre. Réessaie dans un instant." });
  }
});
