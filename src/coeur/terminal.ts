// Terminal simulé : un petit système de fichiers en mémoire et les commandes usuelles.
// Rien ici ne touche à l'ordinateur de l'élève.
export interface Noeud { dossier: boolean; contenu: string; droits: number; proprio: string; enfants: Record<string, Noeud>; date: string }
export interface FichierInitial { chemin: string; contenu: string; droits?: number; proprio?: string }
interface Depot { suivis: Record<string, string>; index: Record<string, string>; commits: { id: string; message: string; arbre: Record<string, string> }[] }

const MAISON = "/home/eleve";
const noeud = (dossier: boolean, contenu = "", droits = dossier ? 0o755 : 0o644, proprio = "eleve"): Noeud =>
  ({ dossier, contenu, droits, proprio, enfants: {}, date: "12 janv. 09:41" });

export const AIDE: Record<string, string> = {
  pwd: "pwd : affiche le dossier où tu te trouves.",
  ls: "ls [-l] [-a] [dossier] : liste le contenu. -l montre les détails, -a montre aussi les fichiers cachés (ceux qui commencent par un point).",
  cd: "cd dossier : change de dossier. « cd .. » remonte d'un niveau, « cd » seul revient à la maison (~).",
  cat: "cat fichier... : affiche le contenu d'un fichier.",
  echo: "echo texte : affiche un texte. Avec > on l'écrit dans un fichier, avec >> on l'ajoute à la fin.",
  mkdir: "mkdir [-p] dossier : crée un dossier. -p crée aussi les dossiers parents.",
  touch: "touch fichier : crée un fichier vide.",
  rm: "rm [-r] fichier : supprime. -r pour un dossier et tout son contenu. Il n'y a pas de corbeille.",
  cp: "cp [-r] source destination : copie.",
  mv: "mv source destination : déplace ou renomme.",
  head: "head [-n N] fichier : affiche les N premières lignes (10 par défaut).",
  tail: "tail [-n N] fichier : affiche les N dernières lignes (10 par défaut).",
  grep: "grep [-i] [-v] [-c] [-n] [-r] motif fichier... : garde les lignes qui contiennent le motif. -i ignore les majuscules, -v inverse, -c compte, -n numérote, -r fouille un dossier.",
  wc: "wc [-l] [-w] [-c] fichier : compte les lignes, les mots, les octets.",
  sort: "sort [-n] [-r] fichier : trie les lignes. -n par valeur numérique, -r à l'envers.",
  uniq: "uniq [-c] : fusionne les lignes identiques qui se suivent. -c les compte. S'utilise après sort.",
  cut: "cut -d 'séparateur' -f N fichier : extrait la colonne N de chaque ligne.",
  find: "find dossier [-name motif] [-type f|d] : cherche des fichiers dans toute une arborescence.",
  chmod: "chmod droits fichier : change les droits. Exemple : chmod 600 journal.txt, ou chmod u+x script.sh.",
  tr: "tr 'abc' 'xyz' : remplace chaque caractère du premier groupe par celui du second.",
  base64: "base64 [-d] fichier : encode, ou décode avec -d. C'est un encodage, pas un chiffrement.",
  file: "file fichier : devine le type d'un fichier d'après ses premiers octets, sans croire son extension.",
  whoami: "whoami : affiche ton nom d'utilisateur.",
  history: "history : liste les commandes déjà tapées.",
  man: "man commande : affiche l'aide d'une commande.",
  clear: "clear : vide l'écran.",
  git: "git init | status | add fichier | commit -m \"message\" | log : garde l'historique d'un projet.",
};

class Souci extends Error {}

export class Terminal {
  racine = noeud(true, "", 0o755, "root");
  ici = MAISON;
  historique: string[] = [];
  derniere = "";
  depots: Record<string, Depot> = {};

  constructor(fichiers: FichierInitial[] = []) {
    for (const d of ["/home", "/etc", "/var", "/var/log", "/tmp"]) this.creer(d, noeud(true, "", d === "/tmp" ? 0o777 : 0o755, "root"));
    this.creer(MAISON, noeud(true));
    for (const f of fichiers) {
      const dossier = f.chemin.endsWith("/");
      const c = this.absolu(dossier ? f.chemin.slice(0, -1) : f.chemin);
      const proprio = f.proprio ?? (c.startsWith(MAISON) ? "eleve" : "root");
      this.creer(c, noeud(dossier, f.contenu, f.droits, proprio));
    }
  }

  absolu(chemin: string) {
    const c = chemin.replace(/^~(?=\/|$)/, MAISON);
    const bouts: string[] = [];
    for (const b of (c.startsWith("/") ? c : `${this.ici}/${c}`).split("/")) {
      if (b === "..") bouts.pop(); else if (b && b !== ".") bouts.push(b);
    }
    return "/" + bouts.join("/");
  }
  trouver(chemin: string): Noeud | undefined {
    let n: Noeud | undefined = this.racine;
    for (const b of this.absolu(chemin).split("/").filter(Boolean)) {
      if (!n?.dossier || !Object.hasOwn(n.enfants, b)) return undefined;
      n = n.enfants[b];
    }
    return n;
  }
  private creer(chemin: string, n: Noeud) {
    let p = this.racine;
    const bouts = chemin.split("/").filter(Boolean);
    const nom = bouts.pop()!;
    for (const b of bouts) p = (p.enfants[b] ??= noeud(true, "", 0o755, chemin.startsWith(MAISON) ? "eleve" : "root"));
    p.enfants[nom] = n;
  }
  private peut(n: Noeud, bit: 4 | 2 | 1) { return ((n.proprio === "eleve" ? n.droits >> 6 : n.droits) & bit) !== 0; }
  private parent(chemin: string) {
    const a = this.absolu(chemin), i = a.lastIndexOf("/");
    return { dossier: this.trouver(a.slice(0, i) || "/"), nom: a.slice(i + 1) };
  }
  private traverser(chemin: string, cmd: string) {
    const bouts = this.absolu(chemin).split("/").filter(Boolean).slice(0, -1);
    let c = "";
    for (const b of bouts) { c += "/" + b; const n = this.trouver(c); if (n && !this.peut(n, 1)) throw new Souci(`${cmd}: ${chemin}: Permission refusée`); }
  }
  private lire(chemin: string, cmd: string) {
    this.traverser(chemin, cmd);
    const n = this.trouver(chemin);
    if (!n) throw new Souci(`${cmd}: ${chemin}: Aucun fichier ou dossier de ce nom`);
    if (n.dossier) throw new Souci(`${cmd}: ${chemin}: est un dossier`);
    if (!this.peut(n, 4)) throw new Souci(`${cmd}: ${chemin}: Permission refusée`);
    return n.contenu;
  }
  private ecrire(chemin: string, contenu: string, cmd: string, ajout = false) {
    this.traverser(chemin, cmd);
    const n = this.trouver(chemin);
    if (n?.dossier) throw new Souci(`${cmd}: ${chemin}: est un dossier`);
    if (n) {
      if (!this.peut(n, 2)) throw new Souci(`${cmd}: ${chemin}: Permission refusée`);
      n.contenu = ajout ? n.contenu + contenu : contenu;
      return;
    }
    const { dossier, nom } = this.parent(chemin);
    if (!dossier?.dossier) throw new Souci(`${cmd}: ${chemin}: Aucun fichier ou dossier de ce nom`);
    if (!this.peut(dossier, 2)) throw new Souci(`${cmd}: ${chemin}: Permission refusée`);
    dossier.enfants[nom] = noeud(false, contenu);
  }
  private marcher(chemin: string, n: Noeud, voir: (c: string, n: Noeud) => void) {
    voir(chemin, n);
    if (n.dossier && this.peut(n, 4)) for (const k of Object.keys(n.enfants).sort()) this.marcher(chemin === "/" ? "/" + k : `${chemin}/${k}`, n.enfants[k], voir);
  }

  invite() { return `eleve@amorce:${this.ici.replace(MAISON, "~")}$`; }

  executer(ligne: string): string {
    if (ligne.trim()) this.historique.push(ligne.trim());
    const sorties: string[] = [];
    let ok = true;
    for (const { texte, si } of this.sequences(ligne)) {
      if (si && !ok) continue;
      try { const s = this.tuyaux(texte); ok = true; if (s) sorties.push(s.replace(/\n$/, "")); }
      catch (e) { ok = false; if (!(e instanceof Souci)) throw e; sorties.push(e.message); }
    }
    return (this.derniere = sorties.join("\n"));
  }
  private sequences(ligne: string) {
    const r: { texte: string; si: boolean }[] = [];
    let c = "", g = "", si = false;
    for (let i = 0; i < ligne.length; i++) {
      const x = ligne[i];
      if (g) { if (x === g) g = ""; c += x; }
      else if (x === '"' || x === "'") { g = x; c += x; }
      else if (x === ";") { r.push({ texte: c, si }); c = ""; si = false; }
      else if (x === "&" && ligne[i + 1] === "&") { r.push({ texte: c, si }); c = ""; si = true; i++; }
      else c += x;
    }
    r.push({ texte: c, si });
    return r.filter((x) => x.texte.trim());
  }
  private mots(ligne: string) {
    const r: { t: string; op: boolean; brut: boolean }[] = [];
    let c = "", dans = false, brut = false, g = "";
    const finir = () => { if (dans) r.push({ t: c, op: false, brut }); c = ""; dans = brut = false; };
    for (let i = 0; i < ligne.length; i++) {
      const x = ligne[i];
      if (g) { if (x === g) g = ""; else if (x === "$" && g === '"') { const m = /^\$(\w+)/.exec(ligne.slice(i)); if (m) { c += this.variable(m[1]); i += m[0].length - 1; } else c += x; } else c += x; }
      else if (x === '"' || x === "'") { g = x; dans = brut = true; }
      else if (x === " " || x === "\t") finir();
      else if (x === "|" || x === ">" || x === "<") { finir(); if (x === ">" && ligne[i + 1] === ">") { r.push({ t: ">>", op: true, brut }); i++; } else r.push({ t: x, op: true, brut }); }
      else if (x === "$") { const m = /^\$(\w+)/.exec(ligne.slice(i)); dans = true; if (m) { c += this.variable(m[1]); i += m[0].length - 1; } else c += x; }
      else { c += x; dans = true; }
    }
    if (g) throw new Souci("Guillemet non fermé : il manque un " + g);
    finir();
    return r.flatMap((m) => (m.op || m.brut || !/[*?]/.test(m.t) ? [m] : this.joker(m)));
  }
  private variable(n: string) { return ({ HOME: MAISON, USER: "eleve", PWD: this.ici } as Record<string, string>)[n] ?? ""; }
  private motif(m: string) { return new RegExp("^" + m.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$"); }
  private joker(m: { t: string; op: boolean; brut: boolean }) {
    const i = m.t.lastIndexOf("/"), d = i < 0 ? "" : m.t.slice(0, i + 1);
    const n = this.trouver(d || "."), re = this.motif(m.t.slice(i + 1));
    const noms = Object.keys(n?.enfants ?? {}).filter((k) => re.test(k) && (!k.startsWith(".") || m.t.slice(i + 1).startsWith("."))).sort();
    return noms.length ? noms.map((k) => ({ ...m, t: d + k })) : [m];
  }
  private tuyaux(ligne: string) {
    const etapes: { args: string[]; vers?: string; ajout?: boolean }[] = [{ args: [] }];
    let entree: string | null = null;
    const mots = this.mots(ligne);
    for (let i = 0; i < mots.length; i++) {
      const m = mots[i], e = etapes[etapes.length - 1];
      if (!m.op) e.args.push(m.t);
      else if (m.t === "|") etapes.push({ args: [] });
      else {
        const cible = mots[++i];
        if (!cible || cible.op) throw new Souci(`Il manque un nom de fichier après ${m.t}`);
        if (m.t === "<") entree = this.lire(cible.t, "bash"); else { e.vers = cible.t; e.ajout = m.t === ">>"; }
      }
    }
    let flux: string | null = entree;
    for (const e of etapes) {
      if (!e.args.length) throw new Souci("Il manque une commande autour de |");
      let s = this.commande(e.args[0], e.args.slice(1), flux);
      if (s && !s.endsWith("\n")) s += "\n";
      if (e.vers) { this.ecrire(e.vers, s, "bash", e.ajout); s = ""; }
      flux = s;
    }
    return flux ?? "";
  }
  private options(args: string[], avecValeur = "") {
    const o: Record<string, string | true> = {}, reste: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (/^-[a-zA-Z]/.test(a)) for (let j = 1; j < a.length; j++) {
        if (avecValeur.includes(a[j])) { o[a[j]] = a.slice(j + 1) || args[++i] || ""; break; }
        o[a[j]] = true;
      } else reste.push(a);
    }
    return { o, reste };
  }
  private lignes(fichiers: string[], entree: string | null, cmd: string) {
    if (!fichiers.length && entree === null) throw new Souci(`${cmd}: indique un fichier, ou envoie du texte avec |`);
    const t = fichiers.length ? fichiers.map((f) => { const c = this.lire(f, cmd); return c && !c.endsWith("\n") ? c + "\n" : c; }).join("") : entree!;
    return t.replace(/\n$/, "").split("\n").filter((l, _, a) => a.length > 1 || l !== "");
  }

  private commande(nom: string, args: string[], entree: string | null): string {
    switch (nom) {
      case "pwd": return this.ici;
      case "whoami": return "eleve";
      case "id": return "uid=1000(eleve) gid=1000(eleve) groupes=1000(eleve)";
      case "clear": return "";
      case "history": return this.historique.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n");
      case "help": return "Commandes disponibles :\n" + Object.keys(AIDE).join("  ") + "\nTape « man commande » pour le détail.";
      case "man": if (!args[0]) throw new Souci("man: quelle commande ?"); if (!AIDE[args[0]]) throw new Souci(`Aucune page de manuel pour ${args[0]}`); return AIDE[args[0]];
      case "echo": return args[0] === "-n" ? args.slice(1).join(" ") : args.join(" ") + "\n";
      case "cd": {
        const c = args[0] ?? "~", n = this.trouver(c);
        this.traverser(c, "cd");
        if (!n) throw new Souci(`cd: ${c}: Aucun fichier ou dossier de ce nom`);
        if (!n.dossier) throw new Souci(`cd: ${c}: N'est pas un dossier`);
        if (!this.peut(n, 1)) throw new Souci(`cd: ${c}: Permission refusée`);
        this.ici = this.absolu(c); return "";
      }
      case "ls": {
        const { o, reste } = this.options(args);
        const blocs = (reste.length ? reste : ["."]).map((c) => {
          this.traverser(c, "ls");
          const n = this.trouver(c);
          if (!n) throw new Souci(`ls: impossible d'accéder à '${c}': Aucun fichier ou dossier de ce nom`);
          if (n.dossier && !this.peut(n, 4)) throw new Souci(`ls: impossible d'ouvrir '${c}': Permission refusée`);
          const el: [string, Noeud][] = n.dossier ? Object.entries(n.enfants).sort(([a], [b]) => a.localeCompare(b)) : [[c, n]];
          const vus: [string, Noeud][] = [...(o.a && n.dossier ? [[".", n], ["..", n]] as [string, Noeud][] : []), ...el.filter(([k]) => o.a || !n.dossier || !k.startsWith("."))];
          const t = o.l ? vus.map(([k, x]) => `${droitsTexte(x)} ${x.proprio.padEnd(5)} ${String(octets(x.contenu)).padStart(6)} ${x.date} ${k}`).join("\n")
            : vus.map(([k, x]) => (x.dossier && k !== "." && k !== ".." ? k + "/" : k)).join("  ");
          return reste.length > 1 && n.dossier ? `${c}:\n${t}` : t;
        });
        return blocs.join("\n");
      }
      case "cat": return args.length ? args.map((f) => this.lire(f, "cat")).join("") : (entree ?? "");
      case "touch": for (const f of args) if (!this.trouver(f)) this.ecrire(f, "", "touch"); return "";
      case "mkdir": {
        const { o, reste } = this.options(args);
        if (!reste.length) throw new Souci("mkdir: quel dossier créer ?");
        for (const f of reste) {
          if (this.trouver(f)) { if (o.p) continue; throw new Souci(`mkdir: '${f}' existe déjà`); }
          const { dossier } = this.parent(f);
          if (!dossier && !o.p) throw new Souci(`mkdir: '${f}': le dossier parent n'existe pas (essaie -p)`);
          if (dossier && !this.peut(dossier, 2)) throw new Souci(`mkdir: '${f}': Permission refusée`);
          this.creer(this.absolu(f), noeud(true));
        }
        return "";
      }
      case "rm": {
        const { o, reste } = this.options(args);
        for (const f of reste) {
          const n = this.trouver(f);
          if (!n) { if (o.f) continue; throw new Souci(`rm: '${f}': Aucun fichier ou dossier de ce nom`); }
          if (n.dossier && !o.r) throw new Souci(`rm: '${f}' est un dossier (il faut -r)`);
          const { dossier, nom: k } = this.parent(f);
          if (!dossier || !this.peut(dossier, 2) || this.absolu(f) === MAISON || this.absolu(f) === "/") throw new Souci(`rm: '${f}': Permission refusée`);
          delete dossier.enfants[k];
        }
        return "";
      }
      case "cp": case "mv": {
        const { o, reste } = this.options(args);
        if (reste.length < 2) throw new Souci(`${nom}: il faut une source et une destination`);
        const dest = reste.pop()!;
        for (const s of reste) {
          const n = this.trouver(s);
          if (!n) throw new Souci(`${nom}: '${s}': Aucun fichier ou dossier de ce nom`);
          if (nom === "cp" && n.dossier && !o.r) throw new Souci(`cp: '${s}' est un dossier (il faut -r)`);
          if (nom === "cp" && !this.peut(n, 4)) throw new Souci(`cp: '${s}': Permission refusée`);
          const source = this.parent(s);
          const cible = this.trouver(dest)?.dossier ? `${dest}/${source.nom}` : dest;
          const p = this.parent(cible);
          if (!p.dossier) throw new Souci(`${nom}: '${dest}': Aucun fichier ou dossier de ce nom`);
          if (!this.peut(p.dossier, 2) || (nom === "mv" && !this.peut(source.dossier!, 2))) throw new Souci(`${nom}: '${dest}': Permission refusée`);
          if ((this.absolu(cible) + "/").startsWith(this.absolu(s) + "/")) throw new Souci(`${nom}: source et destination se recouvrent`);
          p.dossier.enfants[p.nom] = nom === "cp" ? { ...structuredClone(n), proprio: "eleve" } : n;
          if (nom === "mv") delete source.dossier!.enfants[source.nom];
        }
        return "";
      }
      case "head": case "tail": {
        const { o, reste } = this.options(args.map((a) => (/^-\d+$/.test(a) ? "-n" + a.slice(1) : a)), "n");
        const n = o.n ? Number(o.n) : 10, l = this.lignes(reste, entree, nom);
        return (nom === "head" ? l.slice(0, n) : n ? l.slice(-n) : []).join("\n");
      }
      case "grep": {
        const { o, reste } = this.options(args);
        const motif = reste.shift();
        if (motif === undefined) throw new Souci("grep: quel motif chercher ?");
        let re: RegExp;
        try { re = new RegExp(motif, o.i ? "i" : ""); } catch { throw new Souci("grep: motif invalide"); }
        let sources: [string, string[]][];
        if (o.r) {
          sources = [];
          for (const d of reste.length ? reste : ["."]) {
            const n = this.trouver(d); if (!n) throw new Souci(`grep: ${d}: Aucun fichier ou dossier de ce nom`);
            this.marcher(d.replace(/\/$/, ""), n, (c, x) => { if (!x.dossier && this.peut(x, 4)) sources.push([c, x.contenu.replace(/\n$/, "").split("\n")]); });
          }
        } else sources = reste.length ? reste.map((f) => [f, this.lignes([f], null, "grep")]) : [["", this.lignes([], entree, "grep")]];
        const prefixe = sources.length > 1 || o.r;
        return sources.flatMap(([f, l]) => {
          const g = l.map((t, i) => [t, i] as const).filter(([t]) => re.test(t) !== !!o.v);
          const p = prefixe ? f + ":" : "";
          return o.c ? [p + g.length] : g.map(([t, i]) => p + (o.n ? `${i + 1}:` : "") + t);
        }).join("\n");
      }
      case "wc": {
        const { o, reste } = this.options(args);
        const t = reste.length ? reste.map((f) => this.lire(f, "wc")).join("") : entree;
        if (t === null) throw new Souci("wc: indique un fichier, ou envoie du texte avec |");
        const l = t === "" ? 0 : t.replace(/\n$/, "").split("\n").length, m = t.split(/\s+/).filter(Boolean).length, c = octets(t);
        const v = [o.l && l, o.w && m, o.c && c].filter((x) => x !== undefined );
        return (v.length ? v : [l, m, c]).join(" ") + (reste.length ? " " + reste.join(" ") : "");
      }
      case "sort": {
        const { o, reste } = this.options(args);
        const l = [...this.lignes(reste, entree, "sort")].sort((a, b) => (o.n ? (parseFloat(a) || 0) - (parseFloat(b) || 0) : 0) || (a < b ? -1 : a > b ? 1 : 0));
        if (o.r) l.reverse();
        return (o.u ? [...new Set(l)] : l).join("\n");
      }
      case "uniq": {
        const { o, reste } = this.options(args), r: [string, number][] = [];
        for (const l of this.lignes(reste, entree, "uniq")) { const d = r[r.length - 1]; if (d && d[0] === l) d[1]++; else r.push([l, 1]); }
        return r.map(([l, n]) => (o.c ? `${String(n).padStart(7)} ${l}` : l)).join("\n");
      }
      case "cut": {
        const { o, reste } = this.options(args, "df");
        const f = String(o.f ?? "").split(",").map(Number);
        if (!f[0]) throw new Souci("cut: précise la colonne avec -f, par exemple -f 1");
        const d = typeof o.d === "string" && o.d ? o.d : "\t";
        return this.lignes(reste, entree, "cut").map((l) => (l.includes(d) ? f.map((n) => l.split(d)[n - 1] ?? "").join(d) : l)).join("\n");
      }
      case "tr": {
        const etendre = (s: string) => s.replace(/(.)-(.)/g, (_, a: string, b: string) => { let r = ""; for (let i = a.charCodeAt(0); i <= b.charCodeAt(0); i++) r += String.fromCharCode(i); return r; });
        if (entree === null || args.length < 2) throw new Souci("tr: exemple : cat fichier | tr 'a-z' 'A-Z'");
        const a = etendre(args[0]), b = etendre(args[1]);
        return [...entree].map((x) => { const i = a.indexOf(x); return i < 0 ? x : b[Math.min(i, b.length - 1)]; }).join("");
      }
      case "base64": {
        const { o, reste } = this.options(args);
        const t = reste.length ? this.lire(reste[0], "base64") : entree ?? "";
        try { return o.d ? new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, "")), (x) => x.charCodeAt(0))) : btoa(String.fromCharCode(...new TextEncoder().encode(t))); }
        catch { throw new Souci("base64: ce texte n'est pas du base64 valide"); }
      }
      case "find": {
        const c = args[0] && !args[0].startsWith("-") ? args[0] : ".", n = this.trouver(c);
        if (!n) throw new Souci(`find: '${c}': Aucun fichier ou dossier de ce nom`);
        const val = (k: string) => { const i = args.indexOf(k); return i < 0 ? undefined : args[i + 1]; };
        const re = val("-name") ? this.motif(val("-name")!) : null, type = val("-type"), r: string[] = [];
        this.marcher(c === "/" ? "/" : c.replace(/\/$/, ""), n, (p, x) => {
          if ((!re || re.test(p.split("/").pop()!)) && (!type || (type === "d") === x.dossier)) r.push(p);
        });
        return r.join("\n");
      }
      case "chmod": {
        const [mode, ...f] = args;
        if (!mode || !f.length) throw new Souci("chmod: exemple : chmod 600 fichier");
        for (const c of f) {
          const n = this.trouver(c);
          if (!n) throw new Souci(`chmod: '${c}': Aucun fichier ou dossier de ce nom`);
          if (n.proprio !== "eleve") throw new Souci(`chmod: '${c}': Opération non permise (tu n'es pas propriétaire)`);
          if (/^[0-7]{3}$/.test(mode)) { n.droits = parseInt(mode, 8); continue; }
          const m = /^([ugoa]*)([+=-])([rwx]*)$/.exec(mode);
          if (!m) throw new Souci(`chmod: droits invalides : '${mode}'`);
          const bits = [...m[3]].reduce((s, x) => s | { r: 4, w: 2, x: 1 }[x as "r"]!, 0);
          for (const [q, d] of [["u", 6], ["g", 3], ["o", 0]] as const) if (!m[1] || m[1].includes("a") || m[1].includes(q)) {
            if (m[2] === "+") n.droits |= bits << d; else if (m[2] === "-") n.droits &= ~(bits << d); else n.droits = (n.droits & ~(7 << d)) | (bits << d);
          }
        }
        return "";
      }
      case "file": return args.map((f) => `${f}: ${typeDe(this.lire(f, "file"))}`).join("\n");
      case "git": return this.git(args);
      case "sudo": throw new Souci("eleve n'est pas dans le fichier sudoers. Tu n'as pas les droits d'administration ici.");
      case "ssh": case "curl": case "wget": case "ping": case "nmap": throw new Souci(`${nom}: ce terminal est simulé et n'a aucun accès au réseau.`);
      default: {
        if (nom.includes("/")) {
          const n = this.trouver(nom);
          if (!n) throw new Souci(`bash: ${nom}: Aucun fichier ou dossier de ce nom`);
          if (n.dossier || !this.peut(n, 1)) throw new Souci(`bash: ${nom}: Permission refusée`);
          return n.contenu.split("\n").filter((l) => l.trim() && !l.startsWith("#")).map((l) => this.tuyaux(l)).join("");
        }
        throw new Souci(`${nom}: commande introuvable. Tape « help » pour voir la liste.`);
      }
    }
  }

  private git(args: string[]): string {
    const [sous, ...a] = args;
    if (sous === "init") { if (this.depots[this.ici]) return "Dépôt Git existant réinitialisé"; this.depots[this.ici] = { suivis: {}, index: {}, commits: [] }; return `Dépôt Git vide initialisé dans ${this.ici}/.git/`; }
    const base = Object.keys(this.depots).filter((d) => (this.ici + "/").startsWith(d + "/")).sort((x, y) => y.length - x.length)[0];
    if (!base) throw new Souci("fatal: ce dossier n'est pas un dépôt Git (lance d'abord git init)");
    const d = this.depots[base], actuels: Record<string, string> = {};
    this.marcher(base, this.trouver(base)!, (c, n) => { if (!n.dossier) actuels[c.slice(base.length + 1)] = n.contenu; });
    const ignore = (actuels[".gitignore"] ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    for (const f of Object.keys(actuels)) if (ignore.some((i) => this.motif(i.replace(/\/$/, "")).test(f.split("/")[0]) || this.motif(i).test(f.split("/").pop()!))) delete actuels[f];
    switch (sous) {
      case "add": {
        if (!a.length) throw new Souci("git add: quel fichier ? (« git add . » pour tout prendre)");
        for (const f of a) {
          const rel = this.absolu(f) === base ? "" : this.absolu(f).slice(base.length + 1);
          const pris = Object.keys(actuels).filter((k) => !rel || k === rel || k.startsWith(rel + "/"));
          if (!pris.length && rel) throw new Souci(`fatal: '${f}' ne correspond à aucun fichier`);
          for (const k of pris) d.index[k] = actuels[k];
        }
        return "";
      }
      case "status": {
        const prets = Object.keys(d.index).filter((k) => d.index[k] !== d.suivis[k]);
        const modif = Object.keys(actuels).filter((k) => k in d.index && actuels[k] !== d.index[k]);
        const nouveaux = Object.keys(actuels).filter((k) => !(k in d.index));
        const bloc = (t: string, l: string[]) => (l.length ? `${t}\n${l.map((x) => "        " + x).join("\n")}\n` : "");
        return "Sur la branche main\n" + (bloc("Prêts à être validés :", prets) + bloc("Modifiés, pas encore ajoutés :", modif) + bloc("Fichiers non suivis :", nouveaux) || "Rien à valider, la copie de travail est propre");
      }
      case "commit": {
        const i = a.findIndex((x) => x === "-m" || x === "-am"), message = i < 0 ? "" : a[i + 1];
        if (!message) throw new Souci("git commit: ajoute un message avec -m \"ce que tu as changé\"");
        const n = Object.keys(d.index).filter((k) => d.index[k] !== d.suivis[k]);
        if (!n.length) throw new Souci("Rien à valider : utilise d'abord git add");
        d.suivis = { ...d.index };
        const id = empreinte(message + JSON.stringify(d.suivis) + d.commits.length);
        d.commits.unshift({ id, message, arbre: { ...d.suivis } });
        return `[main ${id}] ${message}\n ${n.length} fichier(s) modifié(s)`;
      }
      case "log": return d.commits.length ? d.commits.map((c) => `${c.id} ${c.message}`).join("\n") : "Aucun commit pour l'instant";
      default: throw new Souci(`git: '${sous ?? ""}' n'est pas géré ici. ${AIDE.git}`);
    }
  }

  completer(ligne: string): string {
    const m = /(\S*)$/.exec(ligne)![1], premier = ligne.trim() === m;
    const i = m.lastIndexOf("/"), n = this.trouver(i < 0 ? "." : m.slice(0, i + 1));
    const options = premier && i < 0 ? Object.keys(AIDE) : Object.entries(n?.enfants ?? {}).map(([k, x]) => k + (x.dossier ? "/" : ""));
    const c = options.filter((o) => o.startsWith(m.slice(i + 1)));
    if (!c.length) return ligne;
    let commun = c[0];
    for (const x of c) while (!x.startsWith(commun)) commun = commun.slice(0, -1);
    return ligne.slice(0, ligne.length - m.length) + m.slice(0, i + 1) + commun + (c.length === 1 && !commun.endsWith("/") ? " " : "");
  }

  /** Vérifie une ligne d'objectif : « existe chemin », « droits chemin 600 », « sortie texte »... */
  satisfait(regle: string): boolean {
    const [verbe, a, ...r] = regle.trim().split(" "), n = a ? this.trouver(a) : undefined, suite = r.join(" ");
    switch (verbe) {
      case "existe": return !!n && !n.dossier;
      case "dossier": return !!n?.dossier;
      case "absent": return !n;
      case "ici": return this.ici === this.absolu(a);
      case "contient": return !!n && n.contenu.includes(suite);
      case "droits": return !!n && n.droits === parseInt(suite, 8);
      case "sortie": return this.derniere.includes([a, ...r].join(" "));
      case "commande": return this.historique.some((h) => new RegExp([a, ...r].join(" ")).test(h));
      case "commits": return Object.values(this.depots).some((d) => d.commits.length >= Number(a));
      case "suivi": return Object.values(this.depots).some((d) => a in d.suivis);
      case "nonsuivi": return Object.values(this.depots).some((d) => d.commits.length > 0 && !(a in d.suivis));
      default: throw new Error("règle inconnue : " + regle);
    }
  }
}

const octets = (s: string) => new TextEncoder().encode(s).length;
export const droitsTexte = (n: Noeud) => (n.dossier ? "d" : "-") + [6, 3, 0].map((d) => { const b = (n.droits >> d) & 7; return (b & 4 ? "r" : "-") + (b & 2 ? "w" : "-") + (b & 1 ? "x" : "-"); }).join("");
const typeDe = (c: string) => c === "" ? "vide" : c.startsWith("\u0089PNG") ? "image PNG" : c.startsWith("%PDF") ? "document PDF" : c.startsWith("PK") ? "archive ZIP" : c.startsWith("MZ") ? "programme Windows (PE)" : c.startsWith("#!") ? "script exécutable, texte" : /^[A-Za-z0-9+/=\s]+$/.test(c) && c.trim().length % 4 === 0 && c.trim().length > 12 && !c.trim().includes(" ") ? "texte ASCII, peut-être du base64" : "texte UTF-8";
const empreinte = (s: string) => { let h = 2166136261; for (const x of s) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7); };
