import { expect, it } from "vitest";
import { jetonVapid } from "../serveur/vapid";
it("la signature des rappels est vérifiable", async () => {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair, e = await jetonVapid(JSON.stringify(await crypto.subtle.exportKey("jwk", k.privateKey)), "https://fcm.googleapis.com/fcm/send/abc");
  const [, t, pub] = /^vapid t=(\S+), k=(\S+)$/.exec(e)!, [a, b, s] = t.split("."), o = JSON.parse(Buffer.from(b, "base64url").toString());
  expect(o.aud).toBe("https://fcm.googleapis.com"); expect(Buffer.from(pub, "base64url").length).toBe(65);
  expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k.publicKey, Buffer.from(s, "base64url"), new TextEncoder().encode(a + "." + b))).toBe(true);
});
