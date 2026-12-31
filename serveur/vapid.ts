// Signature demandée par les services de notification (norme VAPID, RFC 8292). Sans contenu, donc sans rien à chiffrer.
const b64 = (o: Uint8Array | string) => btoa(typeof o === "string" ? o : String.fromCharCode(...o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export async function jetonVapid(jwk: string, adresse: string, maintenant = Date.now()) {
  const j = JSON.parse(jwk) as JsonWebKey, cle = await crypto.subtle.importKey("jwk", j, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const corps = b64(JSON.stringify({ typ: "JWT", alg: "ES256" })) + "." + b64(JSON.stringify({ aud: new URL(adresse).origin, exp: Math.floor(maintenant / 1000) + 43200, sub: "https://amorce.portfolio-cdn.workers.dev" }));
  const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cle, new TextEncoder().encode(corps)));
  const brut = (x: string) => Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  return `vapid t=${corps}.${b64(signature)}, k=${b64(new Uint8Array([4, ...brut(j.x!), ...brut(j.y!)]))}`;
}
