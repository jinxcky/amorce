"""Ouvre toutes les pages dans un vrai navigateur, avec tout débloqué. Usage : python tests/pages.py [url] [largeur] [filtre]"""
import json, sys, re, pathlib
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173/amorce/"
L = int(sys.argv[2]) if len(sys.argv) > 2 else 1280
R = pathlib.Path(__file__).parent
lire = lambda f: re.findall(r"^=== ([\w-]+)", (R / "../src/contenu" / f).read_text("utf8"), re.M)
lecons = [i for n in range(3) for i in lire(f"lecons/niveau{n}.txt")]
sims = re.findall(r'\{ id: "([\w-]+)", titre', (R / "../src/pages/laboratoire.tsx").read_text("utf8"))
F = "2026-12-20T10:00:00.000Z"
carnet = {k: {"m": 1, "fait": F} for k in [*(f"ex:{l}-solo" for l in lecons), *(f"qz:{l}" for l in lecons), *(f"ep:ep{n}-{x}" for n in range(3) for x in "abc"), *(f"rb:{r}" for r in lire("robot.txt")), *(f"pj:{p}" for p in lire("projets.txt")), *(f"lab:{s}" for s in sims), *(f"bd:{n}" for n in range(4)), "charte", *(f"ex:{d}" for d in lire("defis.txt"))]}
pages = ["accueil", "histoire", "base", "profil", "defis", "laboratoire", "projets", "galerie", "atelier", "revisions", "compte", "parent", "a-propos", "terrain", "inconnue",
  *(f"bd/{n}" for n in range(4)), "bd/1/fin", "bd/2/fin", "bd/3/fin", *(f"chapitre/{n}" for n in range(8)), *(f"boss/{n}" for n in (1, 2, 3)), *(f"lecon/{l}" for l in lecons), *(f"defi/{d}" for d in lire("defis.txt")),
  *(f"projet/{p}" for p in lire("projets.txt")), *(f"robot/{r}" for r in lire("robot.txt")), *(f"simulation/{s}" for s in sims), *(f"terrain/{m}" for m in lire("missions.txt")), *(f"guide/{g}" for g in ("datapack", "serveur", "bot", "mod"))]
if len(sys.argv) > 3: pages = [p for p in pages if re.search(sys.argv[3], p)]
soucis = []
with sync_playwright() as pw:
    nav = pw.chromium.launch()
    p = nav.new_context(viewport={"width": L, "height": 800}, reduced_motion="reduce").new_page()
    p.on("console", lambda m: soucis.append(f"{p.url.split('#')[-1]} console {m.type}: {m.text[:200]}") if m.type in ("error", "warning") else None)
    p.on("pageerror", lambda e: soucis.append(f"{p.url.split('#')[-1]} erreur: {e}"))
    p.goto(URL); p.evaluate("c => localStorage.setItem('amorce-carnet-visiteur', c)", json.dumps(carnet)); p.reload()
    for x in pages:
        p.evaluate("h => { location.hash = '/' + h }", x)
        try: p.wait_for_selector("main h1", timeout=8000)
        except Exception: soucis.append(x + " : pas de titre")
        p.wait_for_timeout(350 if "/" in x else 200)
        t = p.inner_text("main")
        if "mal posé" in t or ("sur aucune carte" in t) != (x == "inconnue") or "n'existe pas" in t: soucis.append(x + " : page en erreur")
        if p.evaluate("document.documentElement.scrollWidth > innerWidth + 1"): soucis.append(x + " : débordement horizontal " + str(p.evaluate("[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,2).map(e=>e.tagName+'.'+e.className)")))
        if x in ("accueil", "histoire", "base", "bd/0", "boss/2", "lecon/p-03", "robot/r-04", "simulation/paquets", "terrain/paywall", "projet/architecte", "profil"):
            p.screenshot(path=str(R / "_vues" / f"{L}-{x.replace('/', '-')}.png"), full_page=L < 500 and x == "base")
    nav.close()
print(f"{len(pages)} pages à {L} px, {len(soucis)} souci(s)"); print("\n".join(dict.fromkeys(soucis)))
sys.exit(bool(soucis))
