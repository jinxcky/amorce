// Construit pour Cloudflare (site à la racine), publie, puis vérifie que la page servie est la bonne.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
const env = { ...process.env, CIBLE: "cloudflare" }, faire = (c) => execSync(c, { stdio: "inherit", env });
faire("npm run build");
if (!/src="\/assets\//.test(readFileSync("dist/index.html", "utf8"))) throw new Error("Chemins inattendus dans dist/index.html, publication arrêtée.");
faire("npx wrangler deploy");
const u = "https://amorce.portfolio-cdn.workers.dev/", js = readFileSync("dist/index.html", "utf8").match(/src="(\/assets\/[^"]+)"/)[1];
let r; for (let i = 0; i < 10 && !r?.ok; i++) { if (i) await new Promise((f) => setTimeout(f, 3000)); r = await fetch(new URL(js, u)); } // la nouvelle version met quelques secondes à se répandre
if (!r.ok) throw new Error(`Le site publié ne répond pas bien : ${r.status}`);
console.log("En ligne :", u);
