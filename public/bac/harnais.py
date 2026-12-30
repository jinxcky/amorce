"""Exécute, vérifie et trace le code de l'élève.

Le même fichier tourne dans le navigateur (Pyodide) et dans les tests automatiques
(CPython) : un exercice validé en intégration continue l'est aussi chez l'élève.
"""
import ast, builtins, contextlib, hashlib, html, io, json, math, os, random, shutil, sqlite3, sys, tempfile, traceback, types
from urllib.parse import parse_qsl, urlsplit

if not hasattr(hashlib, "pbkdf2_hmac"):
    # Python version navigateur n'a pas OpenSSL : même calcul, écrit ici, vérifié contre celui de CPython.
    def _pbkdf2(nom, mdp, sel, tours, dklen=None):
        bloc = hashlib.new(nom).block_size
        cle = hashlib.new(nom, mdp).digest() if len(mdp) > bloc else bytes(mdp)
        cle = cle.ljust(bloc, b"\0")
        dedans, dehors = hashlib.new(nom, bytes(x ^ 0x36 for x in cle)), hashlib.new(nom, bytes(x ^ 0x5C for x in cle))

        def hmac(m):
            a, b = dedans.copy(), dehors.copy()
            a.update(m)
            b.update(a.digest())
            return b.digest()

        taille, r, i = dklen or dedans.digest_size, b"", 1
        while len(r) < taille:
            u = hmac(bytes(sel) + i.to_bytes(4, "big"))
            t = int.from_bytes(u, "big")
            for _ in range(tours - 1):
                u = hmac(u)
                t ^= int.from_bytes(u, "big")
            r += t.to_bytes(dedans.digest_size, "big")
            i += 1
        return r[:taille]

    hashlib.pbkdf2_hmac = _pbkdf2

NOM = "<programme>"
LIMITE_SORTIE = 60_000
LIMITE_ETAPES = 300


class AttendEntree(BaseException):
    """Le programme demande une saisie qui n'a pas encore été donnée."""


class TropDeSortie(BaseException):
    pass


class Ecran(io.StringIO):
    def write(self, texte):
        if self.tell() > LIMITE_SORTIE:
            raise TropDeSortie()
        return super().write(texte)


def _tortue(traits):
    """Module « tortue » : chaque ordre ajoute un trait, le navigateur les dessine."""
    m = types.ModuleType("tortue")
    e = {"x": 0.0, "y": 0.0, "cap": 0.0, "pose": True, "couleur": "#12242e", "epaisseur": 2}

    def aller(x, y):
        if e["pose"]:
            if len(traits) >= 6000:
                raise RuntimeError("Le dessin dépasse 6000 traits.")
            traits.append([round(e["x"], 2), round(e["y"], 2), round(x, 2), round(y, 2), e["couleur"], e["epaisseur"]])
        e["x"], e["y"] = float(x), float(y)

    def avancer(d):
        a = math.radians(e["cap"])
        aller(e["x"] + d * math.cos(a), e["y"] + d * math.sin(a))

    m.aller, m.avancer = aller, avancer
    m.reculer = lambda d: avancer(-d)
    m.droite = lambda a: e.update(cap=e["cap"] - a)
    m.gauche = lambda a: e.update(cap=e["cap"] + a)
    m.lever = lambda: e.update(pose=False)
    m.poser = lambda: e.update(pose=True)
    m.couleur = lambda c: e.update(couleur=str(c)[:40])
    m.epaisseur = lambda n: e.update(epaisseur=max(1, min(60, float(n))))
    m.position = lambda: (round(e["x"], 2), round(e["y"], 2))
    for f in ("aller", "avancer", "reculer", "droite", "gauche", "lever", "poser", "couleur", "epaisseur", "position"):
        getattr(m, f).__name__ = f
    m.__all__ = ["aller", "avancer", "reculer", "droite", "gauche", "lever", "poser", "couleur", "epaisseur", "position"]
    return m


@contextlib.contextmanager
def _dossier(fichiers):
    avant, d = os.getcwd(), tempfile.mkdtemp()
    os.chdir(d)
    try:
        for nom, texte in (fichiers or {}).items():
            with open(nom, "w", encoding="utf-8") as f:
                f.write(texte)
        yield
    finally:
        os.chdir(avant)
        shutil.rmtree(d, ignore_errors=True)


def _decrire(e, source):
    lignes = source.split("\n")
    if isinstance(e, SyntaxError) and e.filename == NOM:
        n = e.lineno or 1
    else:
        reperes = [t.lineno for t in traceback.extract_tb(e.__traceback__) if t.filename == NOM]
        n = reperes[-1] if reperes else None
    return {
        "type": type(e).__name__, "message": str(getattr(e, "msg", None) or e), "ligne": n,
        "texte": lignes[n - 1].strip() if n and n <= len(lignes) else "",
    }


def _lancer(source, entrees=(), graine=1, traceur=None):
    """Renvoie (espace de noms, sortie, erreur, attend une saisie ?)."""
    ecran, reste = Ecran(), list(entrees)

    def saisir(invite=""):
        ecran.write(str(invite))
        if not reste:
            raise AttendEntree()
        v = str(reste.pop(0))
        ecran.write(v + "\n")
        return v

    base = dict(vars(builtins), input=saisir)
    noms = {"__name__": "__main__", "__builtins__": base}
    traits = []
    noms["__traits__"] = traits
    sys.modules["tortue"] = _tortue(traits)
    erreur, attend = None, False
    random.seed(graine)
    avant = sys.stdout
    sys.stdout = ecran
    try:
        code = compile(source, NOM, "exec")
        if traceur:
            sys.settrace(traceur(ecran, noms))
        exec(code, noms)
    except AttendEntree:
        attend = True
    except TropDeSortie:
        erreur = {"type": "TropDeSortie", "message": "Le programme affiche beaucoup trop de texte.", "ligne": None, "texte": ""}
    except SystemExit:
        pass
    except BaseException as e:
        erreur = _decrire(e, source)
    finally:
        sys.settrace(None)
        sys.stdout = avant
    return noms, ecran.getvalue(), erreur, attend


def executer(source, entrees=(), graine=1, fichiers=None):
    with _dossier(fichiers):
        noms, sortie, erreur, attend = _lancer(source, entrees, graine)
    return {"sortie": sortie, "erreur": erreur, "attend": attend, "dessin": noms["__traits__"]}


@contextlib.contextmanager
def _hasard_fixe(code):
    """Une ligne « # randint=42 » dans un test rend random.randint prévisible."""
    if not code.startswith("# randint="):
        yield
        return
    vrai, n = random.randint, int(code.split("\n")[0].split("=")[1])
    random.randint = lambda a, b: n
    try:
        yield
    finally:
        random.randint = vrai


def verifier(source, tests, fichiers=None):
    bilan = []
    for t in tests:
        with _dossier(fichiers), _hasard_fixe(t["code"]):
            noms, sortie, erreur, attend = _lancer(source, t.get("entrees") or [])
            if erreur:
                bilan.append({"nom": t["nom"], "ok": False, "message": f"{erreur['type']} ligne {erreur['ligne']} : {erreur['message']}", "erreur": erreur})
                continue
            if attend:
                bilan.append({"nom": t["nom"], "ok": False, "message": "Ton programme demande plus de saisies (input) que l'énoncé n'en prévoit."})
                continue
            noms.update(
                sortie=sortie, source=source, arbre=ast.parse(source),
                lignes=[l.rstrip() for l in sortie.strip().split("\n")],
                traits=noms["__traits__"],
                lancer=lambda *e: _lancer(source, e)[1],
                utilise=lambda *types: any(type(n).__name__ in types for n in ast.walk(ast.parse(source))),
            )
            noms["__builtins__"] = vars(builtins)
            muet = io.StringIO()
            try:
                with contextlib.redirect_stdout(muet):
                    exec(compile(t["code"], "<test>", "exec"), noms)
                bilan.append({"nom": t["nom"], "ok": True, "message": ""})
            except AssertionError as e:
                bilan.append({"nom": t["nom"], "ok": False, "message": str(e) or "Le résultat n'est pas celui attendu."})
            except NameError as e:
                bilan.append({"nom": t["nom"], "ok": False, "message": f"Je ne trouve pas « {e.name} » dans ton programme. Vérifie le nom demandé."})
            except BaseException as e:
                d = _decrire(e, source)
                bilan.append({"nom": t["nom"], "ok": False, "message": f"{d['type']} : {d['message']}", "erreur": d})
    return bilan


def tracer(source, entrees=(), fichiers=None):
    etapes = []

    def fabrique(ecran, globaux):
        def voir(d):
            r = {}
            for k, v in d.items():
                if k.startswith("__") or type(v).__name__ == "module":
                    continue
                if callable(v):
                    continue
                t = repr(v)
                r[k] = t if len(t) <= 80 else t[:77] + "..."
            return r

        def noter(ligne, cadre):
            local = cadre.f_locals if cadre.f_code.co_name != "<module>" else {}
            etapes.append({
                "ligne": ligne, "globales": voir(globaux), "locales": voir(local),
                "fonction": None if cadre.f_code.co_name == "<module>" else cadre.f_code.co_name,
                "sortie": ecran.getvalue(),
            })

        def suivre(cadre, evenement, _):
            if cadre.f_code.co_filename != NOM:
                return None
            if len(etapes) >= LIMITE_ETAPES:
                sys.settrace(None)
                return None
            if evenement == "line":
                noter(cadre.f_lineno, cadre)
            elif evenement == "return" and cadre.f_code.co_name == "<module>":
                noter(None, cadre)
            return suivre

        return suivre

    with _dossier(fichiers):
        _, sortie, erreur, attend = _lancer(source, entrees, traceur=fabrique)
    return {"etapes": etapes, "sortie": sortie, "erreur": erreur, "attend": attend}


# Robot : un monde de blocs que l'élève parcourt avec son programme.
class RobotBloque(Exception):
    pass


def robot(source, carte, max_lignes=0):
    grille = [list(l) for l in carte]
    actions = []
    e = {"x": 0, "y": 0, "d": 0}
    for y, l in enumerate(grille):
        for x, c in enumerate(l):
            if c == "D":
                e["x"], e["y"] = x, y
    PAS = [(1, 0), (0, 1), (-1, 0), (0, -1)]
    total = sum(l.count("c") for l in grille)

    def case(x, y):
        return grille[y][x] if 0 <= y < len(grille) and 0 <= x < len(grille[y]) else " "

    def noter(nom, **plus):
        if len(actions) >= 600:
            raise RobotBloque("Le robot a dépassé 600 actions. Ta boucle a-t-elle une condition d'arrêt ?")
        actions.append({"a": nom, **e, **plus})

    def cible():
        dx, dy = PAS[e["d"]]
        return e["x"] + dx, e["y"] + dy

    def avancer(n=1):
        for _ in range(n):
            x, y = cible()
            c = case(x, y)
            if c == "#":
                noter("choc")
                raise RobotBloque("Le robot a foncé dans un mur.")
            if c in " ~":
                e["x"], e["y"] = x, y
                noter("chute")
                raise RobotBloque("Le robot est tombé dans l'eau." if c == "~" else "Le robot est tombé dans le vide.")
            e["x"], e["y"] = x, y
            noter("avancer")

    def tourner(sens):
        def f():
            e["d"] = (e["d"] + sens) % 4
            noter("tourner")
        return f

    def ramasser():
        if case(e["x"], e["y"]) != "c":
            raise RobotBloque("Il n'y a pas de cristal sur cette case.")
        grille[e["y"]][e["x"]] = "."
        noter("ramasser")

    def poser():
        x, y = cible()
        if case(x, y) != "~":
            raise RobotBloque("On ne peut poser un bloc que sur l'eau, juste devant le robot.")
        grille[y][x] = "."
        noter("poser", px=x, py=y)

    noms_cases = {"#": "mur", " ": "vide", "~": "eau", "c": "cristal", "A": "arrivée"}
    m = types.ModuleType("robot")
    m.avancer, m.droite, m.gauche, m.ramasser, m.poser = avancer, tourner(1), tourner(-1), ramasser, poser
    m.devant = lambda: noms_cases.get(case(*cible()), "libre")
    m.sur_cristal = lambda: case(e["x"], e["y"]) == "c"
    m.arrive = lambda: case(e["x"], e["y"]) == "A"
    m.__all__ = ["avancer", "droite", "gauche", "ramasser", "poser", "devant", "sur_cristal", "arrive"]
    sys.modules["robot"] = m
    entete = "from robot import *\n"
    _, sortie, erreur, _ = _lancer(source if "import" in source and "robot" in source else entete + source)
    if erreur and entete not in source and erreur["ligne"] and not ("import" in source and "robot" in source):
        erreur["ligne"] -= 1
        erreur["texte"] = (source.split("\n") + [""])[erreur["ligne"] - 1].strip()
    reste = sum(l.count("c") for l in grille)
    lignes = sum(1 for l in source.split("\n") if l.strip() and not l.strip().startswith(("#", "from ", "import ")))
    if erreur:
        ok, message = False, erreur["message"] if erreur["type"] == "RobotBloque" else ""
    elif case(e["x"], e["y"]) != "A":
        ok, message = False, "Le programme est fini, mais le robot n'est pas sur le portail."
    elif reste:
        ok, message = False, f"Il reste {reste} cristal{'x' if reste > 1 else ''} sur {total}."
    elif max_lignes and lignes > max_lignes:
        ok, message = False, f"Le robot arrive, mais ta mémoire est limitée à {max_lignes} lignes. Tu en utilises {lignes}."
    else:
        ok, message = True, ""
    return {"actions": actions, "sortie": sortie, "erreur": None if erreur and erreur["type"] == "RobotBloque" else erreur,
            "ok": ok, "message": message, "lignes": lignes, "bloque": erreur["ligne"] if erreur else None}


# SQL : chaque exécution part d'une base neuve, en mémoire.
def _sql(base, source, controle=None):
    cx = sqlite3.connect(":memory:")
    try:
        cx.executescript(base)
        derniere = None
        reste = source
        while reste.strip():
            bout, reste = _premiere(reste)
            if not bout.strip():
                continue
            c = cx.execute(bout)
            if c.description:
                derniere = ([d[0] for d in c.description], [list(l) for l in c.fetchmany(200)])
        if controle:
            c = cx.execute(controle)
            derniere = ([d[0] for d in c.description], [list(l) for l in c.fetchall()])
        return derniere
    finally:
        cx.close()


def _premiere(texte):
    debut = 0
    while (i := texte.find(";", debut)) >= 0:
        if sqlite3.complete_statement(texte[: i + 1]):
            return texte[: i + 1], texte[i + 1:]
        debut = i + 1
    sans = "\n".join(l for l in texte.split("\n") if not l.strip().startswith("--"))
    return (texte if sans.strip() else ""), ""


def executer_sql(base, source):
    try:
        r = _sql(base, source)
        return {"colonnes": r[0] if r else [], "lignes": r[1] if r else [], "erreur": None, "vide": r is None}
    except sqlite3.Error as e:
        return {"colonnes": [], "lignes": [], "erreur": {"type": "SQL", "message": str(e), "ligne": None, "texte": ""}, "vide": True}


def verifier_sql(base, source, solution, controle=None):
    nom = "Résultat de la requête"
    try:
        obtenu = _sql(base, source, controle)
    except sqlite3.Error as e:
        return [{"nom": nom, "ok": False, "message": f"SQLite refuse la requête : {e}"}]
    attendu = _sql(base, solution, controle)
    dire = lambda ok, m="": [{"nom": nom, "ok": ok, "message": m}]
    if obtenu is None:
        return dire(False, "Ta requête ne renvoie aucun tableau. Commence par SELECT.")
    if len(obtenu[0]) != len(attendu[0]):
        return dire(False, f"{len(attendu[0])} colonne(s) attendue(s), {len(obtenu[0])} obtenue(s).")
    if len(obtenu[1]) != len(attendu[1]):
        return dire(False, f"{len(attendu[1])} ligne(s) attendue(s), {len(obtenu[1])} obtenue(s).")
    ordonne = "ORDER BY" in solution.upper()
    a, b = obtenu[1], attendu[1]
    if not ordonne:
        a, b = sorted(a, key=repr), sorted(b, key=repr)
    if a != b:
        memes = sorted(a, key=repr) == sorted(b, key=repr)
        return dire(False, "Les bonnes lignes sont là, mais pas dans le bon ordre." if memes else "Le nombre de lignes est bon, mais les valeurs diffèrent.")
    return dire(True)


# Serveur web miniature : l'élève lit, attaque puis corrige la fonction repondre().
# Toutes les requêtes d'une session sont rejouées sur un serveur neuf : le résultat
# est donc toujours reproductible.
class Reponse(dict):
    __getattr__ = dict.get


def _serveur(source, base):
    alea, compteur = random.Random(7), [0]
    db = sqlite3.connect(":memory:")
    db.executescript(base or "")

    def jeton():
        """Remplace secrets.token_hex(16) : ici le tirage est rejouable."""
        return "%032x" % alea.getrandbits(128)

    def reponse(corps="", statut=200, cookies=None, entetes=None):
        return {"corps": corps, "statut": statut, "cookies": cookies or {}, "entetes": entetes or {}}

    def essais():
        compteur[0] += 1
        return compteur[0]

    noms, sortie, erreur, _ = _lancer("", ())
    noms.update(
        db=db, jeton=jeton, reponse=reponse, echapper=lambda t: html.escape(str(t), quote=True), json=json,
        rediriger=lambda chemin, cookies=None: reponse("", 303, cookies, {"Location": chemin}),
        hacher=lambda mdp, sel: hashlib.pbkdf2_hmac("sha256", str(mdp).encode(), str(sel).encode(), 1000).hex(),
    )
    exec(compile(source, NOM, "exec"), noms)

    def demander(methode, chemin, corps=None, cookies=None):
        u = urlsplit(chemin)
        r = noms["repondre"]({
            "methode": methode, "chemin": u.path, "params": dict(parse_qsl(u.query, keep_blank_values=True)),
            "corps": dict(corps or {}), "cookies": dict(cookies or {}),
        })
        if not isinstance(r, dict) or "corps" not in r:
            raise TypeError("repondre() doit renvoyer reponse(...)")
        r = Reponse({"statut": 200, "cookies": {}, "entetes": {}, **r})
        r["corps"] = r["corps"] if isinstance(r["corps"], str) else json.dumps(r["corps"], ensure_ascii=False)
        r["cookies"] = {str(k): str(v) for k, v in r["cookies"].items()}
        return r

    demander.db = db
    return demander


def web(source, base, requetes):
    try:
        demander = _serveur(source, base)
    except Exception as e:
        return {"reponses": [], "erreur": _decrire(e, source)}
    sorties = []
    for q in requetes:
        try:
            sorties.append(demander(q["methode"], q["chemin"], q.get("corps"), q.get("cookies")))
        except Exception as e:
            d = _decrire(e, source)
            sorties.append({"statut": 500, "corps": "<h1>Erreur interne du serveur</h1>", "cookies": {}, "entetes": {}, "panne": d})
    return {"reponses": sorties, "erreur": None}


def verifier_web(source, base, tests):
    bilan = []
    for t in tests:
        try:
            demander = _serveur(source, base)
            exec(compile(t["code"], "<test>", "exec"), {"demander": demander, "db": demander.db, "json": json, "source": source})
            bilan.append({"nom": t["nom"], "ok": True, "message": ""})
        except AssertionError as e:
            bilan.append({"nom": t["nom"], "ok": False, "message": str(e) or "Le comportement n'est pas celui attendu."})
        except Exception as e:
            d = _decrire(e, source)
            bilan.append({"nom": t["nom"], "ok": False, "message": f"{d['type']} : {d['message']}", "erreur": d})
    return bilan


def servir(demande):
    """Point d'entrée unique, en JSON dans les deux sens."""
    d = json.loads(demande)
    f = {"executer": executer, "verifier": verifier, "tracer": tracer, "executer_sql": executer_sql, "verifier_sql": verifier_sql, "web": web, "robot": robot, "verifier_web": verifier_web}[d.pop("fonction")]
    return json.dumps(f(**d))
