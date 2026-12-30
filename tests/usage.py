"""Vrais parcours dans le navigateur. Usage : python tests/usage.py <partie> [url]   parties : exercices, aventure, terrain, isolation, comptes"""
import json, os, re, subprocess, sys, pathlib, time
from playwright.sync_api import sync_playwright, expect
PARTIE = sys.argv[1]; URL = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:4173/amorce/"
R = pathlib.Path(__file__).parent; F = "2026-12-20T10:00:00.000Z"
def sections(f):
    r = {}
    for b in re.split(r"^=== ", (R / "../src/contenu" / f).read_text("utf8"), flags=re.M)[1:]:
        tete, reste = b.split("\n", 1); r[tete.split("|")[0].strip()] = (tete, [(s.split("\n", 1)[0].strip(), (s.split("\n", 1) + [""])[1].strip("\n").rstrip()) for s in re.split(r"^--- ", reste, flags=re.M)[1:]])
    return r
def premier(l, nom, depuis=0): return next(t for n, t in l[depuis:] if n.split(" ")[0] == nom)
bons, rates = 0, []
def ok(c, nom):
    global bons
    if c: bons += 1
    else: rates.append(nom)
def aller(p, h): p.evaluate("h => { location.hash = '/' + h }", h); p.wait_for_selector("main h1", timeout=15000); p.wait_for_timeout(250)
def ecrire(p, code):
    c = p.locator(".cm-content").first; c.wait_for(timeout=15000)
    # On passe par le modèle de l'éditeur : taper au clavier déclencherait la fermeture automatique des parenthèses.
    c.click(); p.keyboard.press("Control+A"); p.evaluate("t => { const d = new DataTransfer(); d.setData('text/plain', t); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }", code); p.wait_for_timeout(150)
def attendre(p, js, ms=30000):
    fin = time.time() + ms / 1000
    while time.time() < fin:
        if p.evaluate(js): return
        p.wait_for_timeout(100)
    raise TimeoutError("jamais vrai : " + js)
def bilan(p):
    attendre(p, "document.querySelector('.bilan li') && ![...document.querySelectorAll('button')].some(b => b.textContent === 'Vérification')", 60000); p.wait_for_timeout(120)
    return p.locator(".bilan li.ok").count() == p.locator(".bilan li").count()
def ouvrir(nav, carnet=None, **o):
    p = nav.new_context(viewport={"width": 1280, "height": 850}, reduced_motion="reduce", **o).new_page()
    p.on("pageerror", lambda e: rates.append("erreur JavaScript : " + str(e)))
    p.on("console", lambda m: rates.append("console : " + m.text[:200]) if m.type == "error" and "status of 4" not in m.text else None)
    p.goto(URL)
    if carnet is not None: p.evaluate("c => localStorage.setItem('amorce-carnet-visiteur', c)", json.dumps(carnet)); p.reload()
    p.wait_for_selector("main h1", timeout=15000); return p
fait = lambda *k: {x: {"m": 1, "fait": F} for x in k}
TOUT = fait("lab:montage", "rb:r-01", "rb:r-02", "rb:r-03", "charte", *(f"ep:ep{n}-{x}" for n in range(3) for x in "abc"), *(f"bd:{n}" for n in range(4)))

def exercices(nav):
    p = ouvrir(nav, TOUT)
    for i, (tete, l) in sections("lecons/niveau2.txt").items():
        if "| html |" not in tete: continue
        for n, nom in ((2, "guide"), (3, "solo"), (4, "defi")):
            ici = next(k for k, (a, _) in enumerate(l) if a.split(" ")[0] == nom)
            aller(p, "accueil"); aller(p, "lecon/" + i); p.locator(".fil button").nth(n).click(); p.wait_for_selector(".cm-content"); p.wait_for_timeout(300)
            p.get_by_role("button", name="Vérifier", exact=True).last.click(); ok(not bilan(p), f"{i}-{nom} : le départ passe déjà")
            ecrire(p, premier(l, "solution", ici)); p.get_by_role("button", name="Vérifier", exact=True).last.click(); ok(bilan(p), f"{i}-{nom} : la solution échoue : {p.locator('.bilan').inner_text()[:300]}")
    for f, h, pre in (("epreuves.txt", None, ""), ("projets.txt", "projet/", "")):
        for i, (tete, l) in sections(f).items():
            if "| html |" not in tete: continue
            if h: aller(p, h + i)
            else:
                n = int(i[2]) + 1; c = {k: v for k, v in TOUT.items() if k != "ep:" + i}; p.evaluate("c => localStorage.setItem('amorce-carnet-visiteur', c)", json.dumps(c)); p.reload(); aller(p, f"boss/{n}")
            bouton = "Vérifier" if h else "Frapper"
            p.wait_for_selector(".cm-content"); p.wait_for_timeout(300); p.get_by_role("button", name=bouton, exact=True).click(); ok(not bilan(p), f"{i} : le départ passe déjà")
            ecrire(p, premier(l, "solution")); p.get_by_role("button", name=bouton, exact=True).click()
            if h: ok(bilan(p), f"{i} : la solution échoue : {p.locator('.bilan').inner_text()[:300]}")
            else: p.wait_for_timeout(3000); ok("Gardien vaincu" in p.inner_text("main"), i + " : le boss ne tombe pas")

def aventure(nav):
    p = ouvrir(nav)
    p.get_by_role("link", name="Commencer l'aventure").click()
    while p.get_by_role("button", name="Case suivante").count(): p.get_by_role("button", name="Case suivante").click()
    p.get_by_role("button", name="Entrer dans le chapitre").click(); p.wait_for_selector("text=Les parcours de Puce"); ok(True, "")
    aller(p, "chapitre/1"); ok("encore fermée" in p.inner_text("main"), "le chapitre 1 devrait être fermé")
    # Premier parcours en blocs, comme un habitué de Scratch
    aller(p, "robot/r-01"); [p.locator(".palette").get_by_role("button", name="avancer", exact=True).click() for _ in range(2)]
    p.get_by_role("button", name="Envoyer à Puce").click(); p.wait_for_selector("text=pas sur le portail", timeout=40000)
    p.locator(".palette").get_by_role("button", name="avancer", exact=True).click(); p.get_by_role("button", name="Envoyer à Puce").click(); p.locator(".bulle", has_text="Ohm").wait_for(timeout=20000)
    for i, (_, l) in sections("robot.txt").items():
        if i > "r-03": break
        aller(p, "robot/" + i); p.wait_for_timeout(200)
        if p.get_by_role("button", name="En Python").count(): p.get_by_role("button", name="En Python").click()
        ecrire(p, premier(l, "solution")); p.get_by_role("button", name="Envoyer à Puce").click(); p.locator(".bulle", has_text="Ohm").wait_for(timeout=20000); ok(True, "")
    aller(p, "simulation/montage"); s = p.locator("select"); p.get_by_role("button", name="Appuyer").click(); ok("Rien" in p.inner_text(".console"), "montage : symptôme")
    for i, v in enumerate(("1", "2", "1", "1", "2", "2", "1")): s.nth(i).select_option(v)
    p.get_by_role("button", name="Appuyer").click(); ok("Objectif atteint" in p.inner_text("main"), "montage : ne démarre pas")
    aller(p, "chapitre/1"); ok("encore fermée" not in p.inner_text("main"), "le chapitre 1 ne s'ouvre pas")
    # Une leçon entière
    l = sections("lecons/niveau0.txt")["d-01"][1]; aller(p, "lecon/d-01"); fil = p.locator(".fil button"); fil.nth(1).click(); p.get_by_role("button", name="Lancer", exact=True).click(); attendre(p, "!document.querySelector('.console')?.textContent.includes('Le résultat')", 30000)
    fil.nth(3).click(); k = next(i for i, (a, _) in enumerate(l) if a.split(" ")[0] == "solo")
    ecrire(p, "print('oups'"); p.get_by_role("button", name="Vérifier", exact=True).last.click(); ok(not bilan(p), "un code faux passe"); ok("parenthèse" in p.locator(".bulle").last.inner_text(), "le mentor n'explique pas la parenthèse : " + p.locator(".bulle").last.inner_text())
    ecrire(p, premier(l, "solution", k)); p.get_by_role("button", name="Vérifier", exact=True).last.click(); ok(bilan(p), "d-01 solo échoue")
    fil.nth(5).click(); q = [t for a, t in l if a == "question"]; justes = {x[2:].replace("`", "").replace("**", "").strip() for t in q for x in t.split("\n") if x.startswith("+ ")}
    for _ in q:  # une question par écran
        for b in p.locator(".choix button").all():
            if b.inner_text().strip() in justes: b.click(); break
        p.get_by_role("button", name="Continuer").click()
    p.wait_for_selector("text=Leçon validée", timeout=5000); ok(True, "")
    aller(p, "base"); t = p.inner_text("main"); ok("points d'expérience" in t and "\n0 points" not in t, "XP nulle"); aller(p, "profil"); ok("Tes compétences" in p.inner_text("main"), "profil")
    p.reload(); p.wait_for_selector("main h1"); aller(p, "lecon/d-01"); p.locator(".fil button").nth(3).click(); p.wait_for_selector("text=Déjà réussi"); ok(True, "")
    # Saisie clavier d'un programme, puis boucle infinie arrêtée
    aller(p, "atelier"); p.get_by_role("button", name="Python").click(); ecrire(p, "n = input('Nom ? ')\nprint('Salut', n)"); p.get_by_role("button", name="Lancer", exact=True).click()
    p.get_by_label("Ta réponse au programme").fill("Zed"); p.get_by_role("button", name="Entrer").click(); p.wait_for_selector("text=Salut Zed", timeout=8000); ok(True, "")
    ecrire(p, "while True:\n    pass"); p.get_by_role("button", name="Lancer", exact=True).click(); p.wait_for_selector("text=je l'ai arrêté", timeout=15000); ok(True, "")
    ecrire(p, "print(6 * 7)"); p.get_by_role("button", name="Lancer", exact=True).click(); attendre(p, "document.querySelector('.console')?.textContent.trim() === '42'", 30000); ok(True, "")
    with p.expect_download() as d: p.get_by_role("button", name="Exporter").click()
    import zipfile; z = zipfile.ZipFile(d.value.path()); ok(z.testzip() is None and any(n.endswith("programme.py") for n in z.namelist()), "archive illisible")
    p = ouvrir(nav, {**TOUT, "pj:architecte": {"m": 1, "fait": F, "code": premier(sections("projets.txt")["architecte"][1], "solution")}}); aller(p, "projet/architecte")
    p.get_by_role("button", name="Lancer", exact=True).click(); p.wait_for_selector("canvas[aria-label*='84 blocs']", timeout=30000); ok(True, "")
    with p.expect_download() as d: p.get_by_role("button", name="Exporter en archive").click()
    z = zipfile.ZipFile(d.value.path()); ok(sum(1 for n in z.namelist() if n.endswith(".mcfunction")) == 2 and z.read(next(n for n in z.namelist() if n.endswith("function/construire.mcfunction"))).count(b"setblock") == 84, "datapack")

def terrain(nav):
    c = {k: v for k, v in TOUT.items() if k != "charte"}; p = ouvrir(nav, c); aller(p, "terrain")
    for x in p.locator("input[type=checkbox]").all(): x.check()
    p.get_by_role("button", name="Je m'engage").click(); p.wait_for_selector("text=Le mur de papier"); ok(True, "")
    M = sections("missions.txt"); site = lambda: p.frame_locator(".apercu").first.frame_locator("iframe")
    faille = lambda n: (p.wait_for_selector("text=Voilà la faille", timeout=12000), ok(True, n))
    def reparer(i):
        ecrire(p, premier(M[i][1], "correction")); p.get_by_role("button", name="Vérifier", exact=True).click(); ok(bilan(p), i + " : correction refusée " + p.locator(".bilan").first.inner_text()[:200]); ok("Ce qu'il faut retenir" in p.inner_text("main"), i + " : pas de bilan")
    aller(p, "terrain/http"); site().get_by_text("Équipe").click(timeout=40000); p.wait_for_selector("text=corail-19"); p.get_by_label("Le code de la réunion").fill("corail-19"); p.get_by_role("button", name="Vérifier", exact=True).click(); faille("http"); reparer("http")
    aller(p, "terrain/paywall"); p.get_by_label("Nom d'un nouveau cookie").fill("abonne"); p.get_by_role("button", name="Ajouter").click(); p.get_by_label("abonne", exact=True).fill("oui"); p.get_by_role("button", name="Aller", exact=True).click(); faille("paywall"); reparer("paywall")
    aller(p, "terrain/injection"); site().locator("[name=nom]").fill("nour' --"); site().locator("[name=mdp]").fill("x"); site().locator("button").click(); faille("injection"); reparer("injection")
    aller(p, "terrain/xss"); site().locator("[name=texte]").fill("<script>alert(1)</script>"); a = site().locator("[name=auteur]"); a.count() and a.fill("x"); site().locator("button").click(); faille("xss"); reparer("xss")
    aller(p, "terrain/configuration"); site().locator("[name=nom]").fill("admin"); site().locator("[name=mdp]").fill("admin"); site().locator("button").click(); faille("configuration"); reparer("configuration")
    aller(p, "terrain/abonnement"); reparer("abonnement")

def isolation(nav):
    p = ouvrir(nav, TOUT); dehors = []
    # Une requête bloquée par la politique de sécurité apparaît, puis échoue avec « csp » sans quitter la machine.
    p.context.on("response", lambda r: dehors.append(r.url) if "example.com" in r.url else None)
    p.context.on("requestfailed", lambda r: dehors.append(r.url + " " + str(r.failure)) if "example.com" in r.url and r.failure != "csp" else None)
    aller(p, "atelier"); p.get_by_role("button", name="Python").click()
    def essai(code):
        ecrire(p, code); p.get_by_role("button", name="Lancer", exact=True).click(); p.wait_for_timeout(600); attendre(p, "![...document.querySelectorAll('button')].some(b => b.textContent === 'En cours')", 40000); p.wait_for_timeout(300); return p.inner_text("main")
    t = essai("import js\ntry:\n    x = js.XMLHttpRequest.new()\n    x.open('GET', 'https://example.com/', False)\n    x.send()\n    print('FUITE', x.status)\nexcept Exception as e:\n    print('refus')"); ok("FUITE" not in t.split("Supprimer")[-1], "requête réseau possible depuis Python")
    t = essai("import js\ntry:\n    print('STOCK' + str(js.localStorage.length))\nexcept Exception as e:\n    print('refus')").split("Supprimer")[-1]; ok("STOCK" not in t, "stockage lisible depuis Python")
    aller(p, "atelier"); p.get_by_role("button", name="JavaScript").click()
    t = essai("try { fetch('https://example.com/?vol=1').then(() => console.log('FU'+'ITE')).catch(() => {}) } catch (e) { console.log('refus') }"); p.wait_for_timeout(800); ok("FUITE" not in p.inner_text("main"), "fetch depuis JS")
    aller(p, "atelier"); p.get_by_role("button", name="Page web").click()
    ecrire(p, "<img src='https://example.com/i.png'><script>try{document.title=parent.parent.localStorage.length}catch(e){document.body.append('bloqué')} fetch('https://example.com/f').catch(()=>{}); try{top.location='https://example.com/top'}catch(e){} ;try{window.open('https://example.com/pop')}catch(e){}</script>"); p.wait_for_timeout(2000)
    ok(p.url.startswith(URL), "la page de l'élève a déplacé le site"); ok(not dehors, "requêtes sorties : " + str(dehors[:3])); ok(len(p.context.pages) == 1, "fenêtre ouverte")
    rates[:] = [r for r in rates if not r.startswith(("console", "erreur JavaScript"))]  # les refus du navigateur s'y affichent, c'est attendu

def comptes(nav):
    inv = json.loads((R / "../prive/invitations.json").read_text("utf8"))["invitation_test"]; n = hex(int(time.time()))[-6:]; P, E, MP, ME = f"test-n{n}", f"test-m{n}", "phrase-de-test-parent", "phrase-de-test-eleve"
    a = ouvrir(nav); aller(a, "compte"); a.get_by_role("button", name="J'ai un code").click(); a.locator("[name=invitation]").fill(inv); a.locator("[name=identifiant]").fill(P); a.locator("[name=mdp]").fill(MP); a.get_by_role("button", name="Créer l'espace").click()
    a.wait_for_selector("text=Ton code de secours", timeout=20000); a.get_by_role("button", name="Je l'ai noté").click(); a.wait_for_selector("text=Créer un compte élève", timeout=15000); ok(True, "")
    try:
        a.locator("[name=identifiant]").fill(E); a.locator("[name=mdp]").first.fill(ME); a.get_by_role("button", name="Créer le compte").click(); a.wait_for_selector("text=Ce que suggèrent les données", timeout=20000); ok(True, ""); a.get_by_role("tab", name="Réglages").click()
        a.get_by_label("Nom utilisé par les personnages").fill("Zigzag"); a.keyboard.press("Tab"); a.wait_for_selector("text=Réglage enregistré", timeout=10000)
        def entrer(p, i, m): aller(p, "compte"); p.locator("[name=identifiant]").fill(i); p.locator("[name=mdp]").fill(m); p.get_by_role("button", name="Se connecter").first.click()
        b = ouvrir(nav, fait("rb:r-01")); entrer(b, E, "mauvais-mot-de-passe"); b.wait_for_selector("text=incorrect", timeout=15000); ok(True, "")
        entrer(b, E, ME); b.wait_for_selector("text=Ma base", timeout=15000); b.wait_for_selector("text=Zigzag", timeout=15000); ok("Zigzag" not in b.title() + b.url, "le nom fuit dans l'adresse ou le titre")
        aller(b, "atelier"); b.get_by_role("button", name="Python").click(); ecrire(b, "print('deux appareils')"); b.get_by_label("Nom").first.fill("Partage"); b.get_by_role("button", name="Enregistrer").click(); b.wait_for_selector(".sync.ok", timeout=15000)
        d = ouvrir(nav, None); entrer(d, E, ME); d.wait_for_selector("text=Zigzag", timeout=15000); aller(d, "galerie"); d.wait_for_selector("text=Partage", timeout=10000); aller(d, "chapitre/0"); ok("Réussi" in d.inner_text("main"), "le travail d'invité n'a pas suivi")
        # Panne réseau : rien ne doit prétendre être sauvegardé, puis tout repart
        b.context.set_offline(True); b.get_by_label("Nom").first.fill("Hors ligne"); b.get_by_role("button", name="Enregistrer").click(); b.wait_for_selector(".sync.hors-ligne", timeout=20000); ok("Pas encore sauvegardé" in b.inner_text(".sync") and "Sauvegardé à" not in b.inner_text(".sync"), "fausse confirmation hors ligne")
        b.context.set_offline(False); b.wait_for_selector(".sync.ok", timeout=30000); ok(True, "")
        # Panne du serveur : il répond une erreur
        b.route("**/rpc/enregistrer", lambda r: r.fulfill(status=500, content_type="application/json", body='{"message":"panne","code":"XX000"}')); b.get_by_label("Nom").first.fill("Apres panne"); b.get_by_role("button", name="Enregistrer").click(); b.wait_for_selector(".sync.echec", timeout=15000); ok(True, "")
        # Fermer le navigateur avec un travail en attente, puis revenir
        b.close(run_before_unload=False); b2 = b.context.new_page(); b2.goto(URL); b2.wait_for_selector("main h1"); aller(b2, "base"); b2.wait_for_selector(".sync.ok", timeout=30000); b = b2
        rates[:] = [r for r in rates if "ERR_INTERNET_DISCONNECTED" not in r and "status of 500" not in r]
        d.reload(); d.wait_for_selector("main h1"); aller(d, "galerie"); d.wait_for_selector("text=Apres panne", timeout=15000); ok(True, "")
        # Versions : modifier un projet sur un appareil, restaurer sur l'autre
        aller(d, "galerie"); d.get_by_text("Apres panne").click(); d.wait_for_selector(".cm-content"); ecrire(d, "print('version deux')"); d.get_by_role("button", name="Enregistrer").click(); d.wait_for_selector(".sync.ok", timeout=15000)
        aller(b, "galerie"); b.reload(); b.wait_for_selector("text=Apres panne"); b.get_by_text("Apres panne").click(); b.wait_for_selector(".cm-content"); ok("version deux" in b.inner_text(".cm-content"), "la modification n'est pas arrivée")
        b.get_by_text("Versions précédentes").click(); b.wait_for_selector(".versions li"); ok(b.locator(".versions li").count() == 2, "nombre de versions"); b.locator(".versions li").last.get_by_role("button", name="Restaurer").click(); b.wait_for_timeout(400); ok("deux appareils" in b.inner_text(".cm-content"), "version non restaurée"); b.wait_for_selector(".sync.ok", timeout=15000)
        # Une activité, et les statistiques bougent des deux côtés
        aller(a, "parent"); a.get_by_role("tab", name="Exercices").click(); avant = a.inner_text("#panneau")
        l = sections("lecons/niveau0.txt")["d-01"][1]; k = next(i for i, (x, _) in enumerate(l) if x.split(" ")[0] == "solo"); a.get_by_role("tab", name="Réglages").click(); a.get_by_label("L'atelier").click(); a.wait_for_selector("text=Réglage enregistré"); a.wait_for_timeout(800); ok(a.get_by_label("L'atelier").is_checked(), "réglage non gardé")
        b.reload(); b.wait_for_selector("main h1"); b.wait_for_selector(".sync.ok", timeout=15000); aller(b, "lecon/d-01"); b.locator(".fil button").nth(3).click(); b.wait_for_selector(".cm-content"); b.wait_for_timeout(300)
        ecrire(b, "print(oups)"); b.get_by_role("button", name="Vérifier", exact=True).last.click(); ok(not bilan(b), "un code faux passe"); ecrire(b, premier(l, "solution", k)); b.get_by_role("button", name="Vérifier", exact=True).last.click(); ok(bilan(b), "solution refusée")
        b.get_by_placeholder("Avec tes mots").fill("La machine lit les ordres un par un, de haut en bas, dans cet ordre exact."); b.keyboard.press("Tab"); b.wait_for_timeout(1600); b.wait_for_selector(".sync.ok", timeout=15000)
        a.get_by_role("button", name="Actualiser").click(); a.wait_for_timeout(1500); a.get_by_role("tab", name="Exercices").click(); apres = a.inner_text("#panneau")
        ok(avant != apres and "100 % (1 sur 1)" in apres and "Nom inconnu" in apres and "\nvaleur" not in apres, "statistiques parent : " + apres[:500]); a.screenshot(path=str(R / "_vues" / "parent-exercices.png"), full_page=True)
        a.get_by_role("tab", name="Compétences").click(); t = a.inner_text("#panneau"); ok("La machine lit les ordres" in t, "explication absente"); a.get_by_role("button", name="Il a compris").click(); a.wait_for_timeout(1200); a.screenshot(path=str(R / "_vues" / "parent-competences.png"), full_page=True)
        for o in ("Vue générale", "Habitudes", "Travaux"): a.get_by_role("tab", name=o).click(); a.wait_for_timeout(300); ok(len(a.inner_text("#panneau")) > 60, "onglet vide : " + o); a.screenshot(path=str(R / "_vues" / f"parent-{o.split(' ')[0]}.png"), full_page=True)
        aller(b, "profil"); t = b.inner_text("main"); ok("Suite d'instructions" in t and "Prochains objectifs" in t, "profil élève"); b.screenshot(path=str(R / "_vues" / "profil-eleve.png"), full_page=True)
        # Copie, nouveau travail, restauration : l'appareil de l'élève repart de la copie
        a.get_by_role("tab", name="Réglages").click(); a.get_by_role("button", name="Copier maintenant").click(); a.wait_for_selector("text=Copie enregistrée"); aller(b, "atelier"); b.get_by_role("button", name="SQL").click(); b.get_by_label("Nom").first.fill("A effacer"); b.get_by_role("button", name="Enregistrer").click(); b.wait_for_selector(".sync.ok", timeout=15000)
        with a.expect_download() as f: a.get_by_role("button", name="Exporter tout").click()
        exp = json.loads(pathlib.Path(f.value.path()).read_text("utf8")); ok(exp["format"] == "amorce-1" and len(exp["versions"]) >= 2 and len(exp["activites"]) >= 2, "export incomplet")
        a.get_by_role("button", name="Restaurer", exact=True).first.click(); a.get_by_role("button", name="Confirmer").click(); a.wait_for_selector("text=éléments restaurés", timeout=15000); b.reload(); b.wait_for_selector("main h1"); b.wait_for_selector(".sync.ok", timeout=15000); aller(b, "galerie"); t = b.inner_text("main"); ok("A effacer" not in t and "Apres panne" in t, "restauration côté élève : " + t[:300])
        a.locator("input[type=file]").set_input_files(f.value.path()); a.get_by_role("button", name="Remplacer sa progression").click(); a.wait_for_selector("text=depuis le fichier", timeout=15000); d.reload(); d.wait_for_selector("main h1"); aller(d, "galerie"); d.wait_for_selector("text=A effacer", timeout=15000); ok(True, "")
        aller(d, "parent"); ok("demande un compte parent" in d.inner_text("main"), "un élève voit l'espace parent")
        aller(d, "compte"); d.get_by_role("button", name="Se déconnecter").click(); d.wait_for_selector("text=Un monde construit"); ok("Apres panne" not in d.evaluate("JSON.stringify(localStorage)"), "traces après déconnexion")
    finally:
        a.reload(); a.wait_for_selector("main h1"); aller(a, "parent"); a.get_by_text("Supprimer mon espace parent").click(); a.locator("[name=mdp]").last.fill(MP); a.get_by_role("button", name="Tout supprimer").click(); a.wait_for_selector("text=Un monde construit", timeout=20000); ok(True, "")

with sync_playwright() as pw:
    nav = pw.chromium.launch()
    try: globals()[PARTIE](nav)
    except Exception as e: rates.append("arrêt : " + str(e)[:900])
    nav.close()
print(f"{PARTIE} : {bons} contrôles réussis, {len(rates)} souci(s)"); print("\n".join(dict.fromkeys(rates))); sys.exit(bool(rates))
