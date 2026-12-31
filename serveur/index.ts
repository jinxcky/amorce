// Seule partie du site qui tourne sur un serveur : le mentor IA. Tout le reste est un site statique.
// La base décide qui a le droit de demander (compte élève, ouvert par le parent, quota) avant que l'IA ne soit appelée.
import { AIDE, CONSIGNE, masquer, nettoyer, URGENT } from "./filtres";
interface Env { AI: { run(m: string, o: unknown): Promise<unknown> }; ASSETS: { fetch(r: Request): Promise<Response> } }
const BASE = "https://bvogidysrqlvpjphvoch.supabase.co/rest/v1/rpc/", CLE = "sb_publishable_1tTYrxLzvvOnBa4LalCSyg_agr6hSav"; // clé publique, déjà dans le site
const MODELE = "@cf/google/gemma-4-26b-a4b-it";
const dire = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const texte = (x: unknown, n: number) => (typeof x === "string" ? x.slice(0, n) : "");

async function mentor(r: Request, env: Env): Promise<Response> {
  if (r.method !== "POST") return dire({ souci: "Méthode refusée." }, 405);
  const jeton = r.headers.get("Authorization") ?? "", brut = await r.text();
  if (!/^Bearer [\w.-]{20,4000}$/.test(jeton)) return dire({ souci: "Connecte-toi d'abord." }, 401);
  if (brut.length > 24000) return dire({ souci: "Ton programme est trop long pour l'assistant." }, 413);
  let c: Record<string, unknown>; try { c = JSON.parse(brut) as Record<string, unknown>; } catch { return dire({ souci: "Demande illisible." }, 400); }
  const question = masquer(texte(c?.question, 300)).trim(), cible = texte(c?.cible, 120); if (!question || !cible) return dire({ souci: "Écris ta question." }, 400);
  const rpc = (f: string, o: unknown) => fetch(BASE + f, { method: "POST", headers: { apikey: CLE, Authorization: jeton, "Content-Type": "application/json" }, body: JSON.stringify(o) });
  const q = await rpc("mentor_demander", { p_cible: cible, p_question: question });
  if (!q.ok) { const e = (await q.json().catch(() => ({}))) as { code?: string }; return e.code === "54000" ? dire({ souci: "C'est assez de questions pour aujourd'hui. Les indices, eux, sont toujours là." }, 429) : q.status === 401 || q.status === 403 ? dire({ souci: "L'assistant n'est pas ouvert pour ce compte." }, 403) : dire({ souci: "L'assistant ne répond pas. Les indices, eux, sont toujours là." }, 502); }
  const id = (await q.json()) as string; let reponse = "";
  if (URGENT.test(question)) reponse = AIDE;
  else try {
    const s = await env.AI.run(MODELE, { max_tokens: 700, temperature: 0.3, chat_template_kwargs: { enable_thinking: false }, messages: [{ role: "system", content: CONSIGNE }, { role: "user", content: `Exercice : ${texte(c.consigne, 2500)}\nLangage : ${texte(c.langage, 20)}\n<travail>\n${masquer(texte(c.code, 6000)).replaceAll("</travail>", "")}\n</travail>\nCe que le site affiche : ${masquer(texte(c.erreur, 900)) || "rien pour l'instant"}\nQuestion de l'élève : ${question}` }] }) as { response?: string; choices?: { message?: { content?: string } }[] };
    reponse = nettoyer(s.response ?? s.choices?.[0]?.message?.content ?? "");
  } catch (e) { console.error("mentor", String(e).slice(0, 200)); }
  await rpc("mentor_repondre", { p_id: id, p_reponse: reponse || null });
  return reponse ? dire({ reponse }) : dire({ souci: "L'assistant ne répond pas pour l'instant. Les indices, eux, sont toujours là." }, 503);
}
export default { async fetch(r: Request, env: Env) { return new URL(r.url).pathname === "/api/mentor" ? mentor(r, env) : env.ASSETS.fetch(r); },
  // La base gratuite s'endort après sept jours sans activité. Cette tâche la réveille et ne lit rien.
  async scheduled() { const r = await fetch(BASE + "reveil", { method: "POST", headers: { apikey: CLE, "Content-Type": "application/json" }, body: "{}" }); if (!r.ok) throw new Error("réveil : " + r.status); },
};
