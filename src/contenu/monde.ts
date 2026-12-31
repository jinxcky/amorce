// L'univers de l'archipel : chapitres, personnages, boss, équipements.
// {nom} est remplacé par le nom choisi dans le profil privé, jamais écrit dans le code.
import robotTexte from "./robot.txt?raw";
import { attributs, decouper } from "../coeur/format";

export type Perso = "ohm" | "taxa" | "relais" | "vigie" | "kilo" | "puce" | "nul" | "nour" | "boss0" | "boss1" | "boss2" | "boss3" | "boss4" | "boss5" | "boss6";
export const PERSOS: Record<Perso, { nom: string; role: string; couleur: string }> = {
  ohm: { nom: "Ohm", role: "Vieux robot de chantier, ton mentor. Il a tout construit et tout cassé.", couleur: "#f5b83d" },
  taxa: { nom: "Taxa", role: "Forgeronne de programmes. Une virgule de travers l'empêche de dormir.", couleur: "#f0806a" },
  relais: { nom: "Relais", role: "Messager des réseaux. Parle vite, répète deux fois, au cas où un mot se perdrait.", couleur: "#5cc8f0" },
  vigie: { nom: "Vigie", role: "Gardienne de la tour. Elle remarque ce que tout le monde regarde sans voir.", couleur: "#b09cf5" },
  kilo: { nom: "Kilo", role: "Ton rival. Il finit toujours avant toi. Enfin, pour l'instant.", couleur: "#ff6f91" },
  puce: { nom: "Puce", role: "Ton compagnon. Il exécute exactement ce que tu écris, même quand c'est une mauvaise idée.", couleur: "#58d3a8" },
  nul: { nom: "Nul", role: "Personne ne sait ce que c'est. Là où il passe, il reste un trou.", couleur: "#dfe5f7" },
  nour: { nom: "Nour", role: "Dirige l'équipe technique du Phare, le journal de l'archipel.", couleur: "#f2d06b" },
  boss0: { nom: "Le Sans-Ordre", role: "Il exécute tout, mais jamais dans le bon ordre.", couleur: "#e0905a" },
  boss1: { nom: "L'Hydre Quadratique", role: "Chaque tête en fait pousser dix. Plus il y a de données, plus elle grossit.", couleur: "#7ad06a" },
  boss2: { nom: "Le Passe-Muraille", role: "Il ne force aucune porte. Il demande, et les portes mal conçues disent oui.", couleur: "#a58bf7" },
  boss3: { nom: "La Fuite", role: "Elle grossit d'un octet par seconde. Personne ne la voit, puis tout s'arrête.", couleur: "#3f8fd0" },
  boss4: { nom: "Le Faussaire", role: "Il connaît ton nom, ta signature, et presque ton mot de passe.", couleur: "#d9553f" },
  boss5: { nom: "La Boîte Noire", role: "Elle refuse de dire ce qu'elle fait. À toi de lire ses traces.", couleur: "#6b77a3" },
  boss6: { nom: "Nul", role: "Une boucle que personne n'a pensé à arrêter. Il n'attend pas un vainqueur. Il attend une condition.", couleur: "#dfe5f7" },
};

export interface Replique { qui: Perso; dit: string; humeur?: "content" | "inquiet" }
export interface Planche { decor: Decor; repliques: Replique[] }
export type Decor = "plage" | "atelier" | "forge" | "cables" | "cite" | "tour" | "vide" | "phare";

export interface Chapitre {
  n: number; niveau: number; titre: string; lieu: string; decor: Decor; guide: Perso; resume: string;
  ouverture: Planche[]; victoire: Planche[]; boss?: { qui: Perso; provocations: string[]; armure: string[]; epreuves: string[] };
  competences: string[]; projets: string[]; criteres: string[]; duree: string; pret: boolean;
}

export const CHAPITRES: Chapitre[] = [
  {
    n: 0, niveau: 0, titre: "Le réveil", lieu: "La plage des blocs perdus", decor: "plage", guide: "ohm", duree: "Une heure ou deux", pret: true,
    resume: "Reprendre tes marques, prouver ce que tu sais déjà, et donner tes premiers ordres à Puce.",
    ouverture: [
      { decor: "plage", repliques: [{ qui: "ohm", dit: "Ah. Il respire. Puce, note : le nouveau respire." }, { qui: "ohm", dit: "Bienvenue sur l'archipel d'Amorce, {nom}. Je suis Ohm. Je résiste." }] },
      { decor: "plage", repliques: [{ qui: "ohm", dit: "Ici, chaque bloc est posé par un programme. Les îles, les ponts, les machines : du code qui tourne depuis toujours." }, { qui: "puce", dit: "Bip." }] },
      { decor: "vide", repliques: [{ qui: "ohm", dit: "Sauf que depuis un mois, il manque des morceaux. Pas cassés. Effacés. Il reste un trou bien propre.", humeur: "inquiet" }] },
      { decor: "vide", repliques: [{ qui: "nul", dit: "élément inutile. suppression. élément suivant." }, { qui: "ohm", dit: "On l'appelle Nul. Ne le suis pas. Pas encore." }] },
      { decor: "plage", repliques: [{ qui: "ohm", dit: "On m'a dit que tu sais monter un PC et que tu as déjà touché à Scratch. Je veux bien te croire. Mais je préfère voir.", humeur: "content" }] },
    ],
    victoire: [], competences: ["Donner une suite d'ordres", "Reconnaître un motif qui se répète", "Identifier les pièces d'un ordinateur"], projets: [], criteres: ["Trois parcours de Puce réussis", "Un ordinateur assemblé qui démarre"],
  },
  {
    n: 1, niveau: 0, titre: "L'atelier", lieu: "La forge de Taxa", decor: "forge", guide: "taxa", duree: "1 à 3 mois", pret: true,
    resume: "Tes premières vraies lignes de Python : ordres, variables, saisies, binaire, terminal.",
    ouverture: [
      { decor: "forge", repliques: [{ qui: "taxa", dit: "Tu as touché à quelque chose ? Non ? Bien. Ne touche à rien." }, { qui: "ohm", dit: "Taxa, voici {nom}. Taxa répare le code de l'archipel. Elle est charmante." }] },
      { decor: "forge", repliques: [{ qui: "taxa", dit: "Un programme fait ce que tu écris. Pas ce que tu penses. Retiens ça et on s'entendra." }] },
      { decor: "atelier", repliques: [{ qui: "kilo", dit: "C'est lui, le nouveau ? J'ai fini cet atelier en deux jours." }, { qui: "taxa", dit: "Et tu as laissé onze bugs, Kilo. Je les ai comptés.", humeur: "content" }] },
      { decor: "atelier", repliques: [{ qui: "taxa", dit: "La machine de tri est devenue folle. On l'appelle le Sans-Ordre. Apprends les bases, puis va la calmer." }] },
    ],
    victoire: [
      { decor: "forge", repliques: [{ qui: "taxa", dit: "Il s'est arrêté. Tu as remis ses instructions dans l'ordre, tout seul." }, { qui: "ohm", dit: "Regarde sa plaque. La dernière ligne de son programme a été effacée. Proprement.", humeur: "inquiet" }] },
      { decor: "atelier", repliques: [{ qui: "kilo", dit: "Deux jours, moi. Enfin, bravo quand même. Un peu." }] },
    ],
    boss: { qui: "boss0", epreuves: ["ep0-a", "ep0-b", "ep0-c"], armure: ["Le bras caisse", "Le bras traceur", "Le cœur horloge"], provocations: ["RÉSULTAT AVANT CALCUL. NORMAL.", "TU POSES LE TOIT, PUIS LES MURS ?", "ENCORE UN ESSAI. DANS LE DÉSORDRE."] },
    competences: ["Prévoir l'exécution d'une suite d'instructions", "Utiliser des variables et des types", "Lire et convertir une saisie", "Passer du décimal au binaire", "Se déplacer et ranger des fichiers au terminal"],
    projets: ["affiche", "calculatrice"], criteres: ["Les 6 leçons validées (exercice autonome et questions)", "Un projet terminé", "Le Sans-Ordre vaincu sans indice"],
  },
  {
    n: 2, niveau: 1, titre: "Les bâtisseurs", lieu: "Les chantiers suspendus", decor: "atelier", guide: "taxa", duree: "6 à 12 mois", pret: true,
    resume: "Décider, répéter, découper, chercher, trier. À la fin, tu écris de vrais logiciels, tu les testes et tu gardes leur historique.",
    ouverture: [
      { decor: "atelier", repliques: [{ qui: "ohm", dit: "Les Bâtisseurs ont construit l'archipel, puis ils sont partis. Il ne reste que leurs programmes, et personne pour les lire." }] },
      { decor: "atelier", repliques: [{ qui: "taxa", dit: "Personne ? Et moi, je suis une enclume ?" }, { qui: "ohm", dit: "Personne d'autre.", humeur: "content" }] },
      { decor: "vide", repliques: [{ qui: "nul", dit: "élément 48 211. inutile. suppression. élément suivant." }, { qui: "ohm", dit: "Il compte. Tu as entendu ? Il parcourt l'archipel case par case. Comme une boucle.", humeur: "inquiet" }] },
      { decor: "atelier", repliques: [{ qui: "kilo", dit: "Sur le chantier, une Hydre avale toutes nos machines. Je vais la battre avant toi." }] },
    ],
    victoire: [
      { decor: "atelier", repliques: [{ qui: "kilo", dit: "Comment tu as fait ? J'ai coupé quarante têtes, il en repoussait à chaque tour !" }, { qui: "taxa", dit: "Il n'a pas coupé plus vite. Il a coupé moins souvent. Ça s'appelle un algorithme.", humeur: "content" }] },
      { decor: "vide", repliques: [{ qui: "ohm", dit: "J'ai retrouvé ça dans les archives. Un bout du programme de Nul. Il commence par « tant que ». Et il n'y a rien après.", humeur: "inquiet" }] },
    ],
    boss: { qui: "boss1", epreuves: ["ep1-a", "ep1-b", "ep1-c"], armure: ["La tête qui répète", "La tête qui oublie", "La tête qui embrouille"], provocations: ["Deux têtes de plus. Tu recommences à zéro ?", "Encore une boucle dans une boucle... délicieux.", "Plus tu insistes, plus je grandis."] },
    competences: ["Conditions et logique booléenne", "Boucles et accumulateurs", "Textes, listes et dictionnaires", "Fonctions, récursivité et objets", "Déboguer avec méthode", "Fichiers et erreurs", "Complexité et dichotomie", "Historique avec Git"],
    projets: ["nombre-mystere", "architecte", "taches", "coffre-solidite", "detecteur-phishing", "petit-cerveau"], criteres: ["Les 13 leçons validées", "Deux projets terminés", "L'Hydre vaincue sans indice"],
  },
  {
    n: 3, niveau: 2, titre: "Les terres connectées", lieu: "Le port des câbles", decor: "cables", guide: "relais", duree: "9 à 15 mois", pret: true,
    resume: "Pages, interfaces, bases de données, API et mots de passe. Tu construis des sites et tu comprends ce qui circule entre deux machines.",
    ouverture: [
      { decor: "cables", repliques: [{ qui: "relais", dit: "Bonjour bonjour ! Paquet pour {nom}, paquet pour {nom}. Je dis tout deux fois, sur le réseau il y a des pertes." }] },
      { decor: "phare", repliques: [{ qui: "nour", dit: "Je suis Nour. Le Phare est le journal de l'archipel. Notre site a été écrit dans l'urgence, et ça se voit." }] },
      { decor: "phare", repliques: [{ qui: "nour", dit: "Quelqu'un entre dans nos comptes sans forcer une seule serrure. Apprends à construire un site. Ensuite, tu verras où le nôtre fuit." }, { qui: "vigie", dit: "Il s'appelle le Passe-Muraille. Il ne casse rien. Il demande poliment." }] },
    ],
    victoire: [
      { decor: "phare", repliques: [{ qui: "vigie", dit: "Il a demandé. Ton code a répondu non. C'est tout, et c'est énorme." }, { qui: "relais", dit: "Énorme ! Énorme !", humeur: "content" }] },
      { decor: "vide", repliques: [{ qui: "nul", dit: "élément 9 044 170. inutile ? ... inutile ?" }, { qui: "vigie", dit: "Il a hésité. C'est la première fois.", humeur: "inquiet" }] },
    ],
    boss: { qui: "boss2", epreuves: ["ep2-a", "ep2-b", "ep2-c"], armure: ["Le masque des tables", "Le manteau des pages", "La main sur le coffre"], provocations: ["Je voudrais juste passer. S'il te plaît.", "Moins trente pièces, c'est un montant, non ?", "Tu as vérifié ce que je dis, ou tu m'as cru ?"] },
    competences: ["Structurer et mettre en forme une page", "Programmer une interface en JavaScript", "Interroger et relier des tables SQL", "Concevoir une API", "Stocker un mot de passe correctement"],
    projets: ["page-perso", "jeu-raquette", "meteo", "moteur-recherche"], criteres: ["Les 8 leçons validées", "Deux projets terminés, dont un site", "Le Passe-Muraille vaincu sans indice"],
  },
  {
    n: 4, niveau: 3, titre: "La cité des systèmes", lieu: "La ville sous la pierre", decor: "cite", guide: "relais", duree: "12 à 18 mois", pret: true,
    resume: "Linux, réseaux, langage C, mémoire, processus. Ce qu'il y a sous les programmes.", ouverture: [
      { decor: "cite", repliques: [{ qui: "relais", dit: "On descend, on descend ! Sous l'archipel, il y a la ville. Sous la ville, il y a la machine." }, { qui: "taxa", dit: "Ici, personne ne range la mémoire à ta place. Tu prends, tu rends. C'est du C." }] },
      { decor: "cite", repliques: [{ qui: "kilo", dit: "J'ai laissé tourner un programme cette nuit. Ce matin, plus rien ne répondait." }, { qui: "relais", dit: "Une fuite, une fuite ! Elle boit la mémoire goutte à goutte.", humeur: "inquiet" }] },
      { decor: "vide", repliques: [{ qui: "nul", dit: "élément 9 044 171. vérification. vérification. élément suivant." }, { qui: "ohm", dit: "Avant, il ne vérifiait pas." }] },
    ],
    victoire: [
      { decor: "cite", repliques: [{ qui: "taxa", dit: "Zéro octet perdu. Je n'ai rien à dire. Note la date.", humeur: "content" }, { qui: "kilo", dit: "Tu m'apprends les pointeurs ? Je demande pour un ami." }] },
      { decor: "vide", repliques: [{ qui: "ohm", dit: "En bas, j'ai trouvé la machine qui fait tourner Nul. Elle est allumée depuis trente et un ans. Personne ne l'a jamais éteinte.", humeur: "inquiet" }] },
    ],
    boss: { qui: "boss3", epreuves: ["ep3-a", "ep3-b", "ep3-c"], armure: ["Le tampon débordé", "Le nœud de câbles", "La salle inondée"], provocations: ["Un octet de plus. Qui le remarquera ?", "Tu as réservé. Tu as rendu ?", "Demain, il n'y aura plus de place."] },
    competences: ["Administrer des fichiers Linux et leurs droits", "Enchaîner des commandes", "Écrire du C en gérant la mémoire à la main", "Construire une liste chaînée", "Écrire des classes en C++ et en Java", "Expliquer processus et fils", "Lire une adresse IP et suivre un chemin réseau"],
    projets: ["petit-shell", "resolveur", "mod-lumen"], criteres: ["Les 11 leçons validées", "Deux projets terminés", "La Fuite vaincue sans indice"],
  },
  {
    n: 5, niveau: 4, titre: "Les portes verrouillées", lieu: "La tour de Vigie", decor: "tour", guide: "vigie", duree: "12 mois", pret: true,
    resume: "Cryptographie, authentification, journaux, durcissement. Penser une défense avant de penser une attaque.", ouverture: [
      { decor: "tour", repliques: [{ qui: "vigie", dit: "Monte, {nom}. D'ici on voit toutes les portes. On voit surtout celles qu'on a oublié de fermer." }] },
      { decor: "tour", repliques: [{ qui: "nour", dit: "Quelqu'un a publié un article sous ma signature. Je ne l'ai pas écrit.", humeur: "inquiet" }, { qui: "vigie", dit: "Le Faussaire. Il ne casse pas les serrures, il imite les clés." }] },
      { decor: "tour", repliques: [{ qui: "vigie", dit: "On va apprendre à prouver. Qu'un message vient bien de toi, qu'un fichier n'a pas bougé, qu'une porte est vraiment close." }] },
    ],
    victoire: [
      { decor: "tour", repliques: [{ qui: "nour", dit: "Ma signature n'appartient plus qu'à moi. Merci, {nom}.", humeur: "content" }, { qui: "vigie", dit: "Tu as pensé à la défense avant de penser à l'attaque. Tu es prêt pour la suite." }] },
      { decor: "vide", repliques: [{ qui: "vigie", dit: "J'ai relu les journaux de Nul. Il ne choisit rien. Il applique une règle écrite par quelqu'un d'autre." }, { qui: "nul", dit: "élément 9 100 002. règle introuvable ?" }] },
    ],
    boss: { qui: "boss4", epreuves: ["ep4-a", "ep4-b", "ep4-c"], armure: ["Le sceau copié", "Le visage emprunté", "Le trousseau volé"], provocations: ["Je suis toi. Prouve le contraire.", "Ta signature ? J'en ai trois.", "Une étoile dans les règles, et tout s'ouvre."] },
    competences: ["Prouver qu'un fichier est intact", "Expliquer un chiffrement et ses pièges", "Échanger une clé en public", "Bâtir une alerte à partir d'un journal", "Modéliser les menaces", "Durcir un serveur", "Vérifier un double facteur"],
    projets: ["coffre-secrets", "tour-de-garde"], criteres: ["Les 7 leçons validées", "Les deux projets terminés", "Le Faussaire vaincu sans indice"],
  },
  {
    n: 6, niveau: 5, titre: "Le laboratoire interdit", lieu: "L'île sans carte", decor: "vide", guide: "vigie", duree: "12 à 24 mois", pret: true,
    resume: "Test d'intrusion en laboratoire, rétro-ingénierie défensive, forensique, CTF. Toujours isolé, toujours autorisé.", ouverture: [
      { decor: "vide", repliques: [{ qui: "vigie", dit: "Cette île n'est sur aucune carte, et c'est voulu. Tout ce qui s'y passe reste ici." }, { qui: "vigie", dit: "On ne touche à rien sans un accord écrit. Même ici. Surtout ici." }] },
      { decor: "tour", repliques: [{ qui: "relais", dit: "Colis, colis ! Une boîte noire, sans expéditeur. Elle fait un bruit régulier.", humeur: "inquiet" }, { qui: "taxa", dit: "Ne la lance pas. Lis-la." }] },
      { decor: "vide", repliques: [{ qui: "kilo", dit: "On y va ensemble ? À deux, on relit mieux." }] },
    ],
    victoire: [
      { decor: "vide", repliques: [{ qui: "kilo", dit: "La boîte contenait un journal. Trente et un ans de lignes, toutes pareilles." }, { qui: "vigie", dit: "Sauf la première. Regarde qui l'a signée.", humeur: "inquiet" }] },
      { decor: "plage", repliques: [{ qui: "ohm", dit: "C'est moi. J'ai écrit Nul. Il devait ranger l'archipel une nuit, une seule. Je suis parti dormir, et j'ai oublié la fin de la boucle." }] },
    ],
    boss: { qui: "boss5", epreuves: ["ep5-a", "ep5-b", "ep5-c"], armure: ["Le sceau d'accès", "Le langage des octets", "La mémoire des chemins"], provocations: ["Aucun accord. Aucune réponse.", "Mes longueurs mentent. Tu les as crues ?", "Qui a touché qui, et quand ?"] },
    competences: ["Respecter un périmètre écrit", "Dresser un inventaire et des priorités", "Lire un programme sans l'exécuter", "Reconstituer une chronologie", "Automatiser des contrôles", "Rédiger un rapport"],
    projets: ["inspecteur", "labo-maison"], criteres: ["Les 6 leçons validées", "Les deux projets terminés", "La Boîte Noire vaincue sans indice"],
  },
  {
    n: 7, niveau: 6, titre: "Le gardien du réseau", lieu: "Le noyau", decor: "vide", guide: "ohm", duree: "Sans limite", pret: true,
    resume: "Projets d'architecture, spécialisation au choix, et l'épreuve ultime : comprendre Nul.", ouverture: [
      { decor: "plage", repliques: [{ qui: "ohm", dit: "Je croyais qu'il fallait le détruire. J'ai attendu quelqu'un d'assez fort. J'aurais dû attendre quelqu'un qui sache lire." }] },
      { decor: "vide", repliques: [{ qui: "nul", dit: "élément 9 512 773. inutile ? ... fin ?" }, { qui: "puce", dit: "Bip." }, { qui: "vigie", dit: "Il cherche la dernière ligne de son programme.", humeur: "inquiet" }] },
      { decor: "vide", repliques: [{ qui: "taxa", dit: "Alors on va la lui écrire. Proprement, avec des tests." }] },
    ],
    victoire: [
      { decor: "vide", repliques: [{ qui: "nul", dit: "élément 9 512 774. proposition enregistrée. fin de la tâche. bonjour." }, { qui: "ohm", dit: "Bonjour, Nul.", humeur: "content" }] },
      { decor: "plage", repliques: [{ qui: "taxa", dit: "Il ne supprime plus. Il demande. Je peux enfin laisser traîner mes outils.", humeur: "content" }, { qui: "kilo", dit: "Et on fait quoi, maintenant ?" }] },
      { decor: "phare", repliques: [{ qui: "vigie", dit: "Maintenant, {nom}, quelqu'un va débarquer sur la plage sans rien savoir. Il lui faudra un guide." }, { qui: "ohm", dit: "Je résiste. Mais je me fais vieux." }] },
    ],
    boss: { qui: "boss6", epreuves: ["ep6-a", "ep6-b", "ep6-c"], armure: ["La boucle sans fin", "La mémoire perdue", "La question jamais posée"], provocations: ["élément suivant.", "règle introuvable. que faire ?", "attendre. demander ?"] },
    competences: ["Séparer un logiciel en couches", "Écrire des tests qui trouvent les fautes", "Contribuer proprement à un projet", "Prouver qu'une boucle s'arrête"],
    projets: ["registre-du-phare", "mini-langage"], criteres: ["Les 4 leçons validées", "Les deux projets terminés", "Nul compris, sans indice"],
  },
];

export interface NiveauRobot { id: string; titre: string; chapitre: number; notion: string; lignes: number; blocs: boolean; consigne: string; carte: string[]; depart: string; solution: string; indices: string[] }
export const ROBOTS: NiveauRobot[] = decouper(robotTexte).map(({ entete: [id, titre, , att], sections }) => {
  const a = attributs(att), s = (n: string) => sections.find((x) => x.nom === n)?.texte ?? "";
  const carte = s("carte").split("\n"), l = Math.max(...carte.map((x) => x.length));
  return { id, titre, chapitre: Number(a.chapitre), notion: a.notion, lignes: Number(a.lignes ?? 0), blocs: !!a.blocs, consigne: s("consigne"), carte: carte.map((x) => x.padEnd(l)), depart: s("depart"), solution: s("solution"), indices: sections.filter((x) => x.nom === "indice").map((x) => x.texte) };
});

// Équipements de la base. « gagne » est évalué sur la progression réelle (voir coeur/progression.ts).
export interface Equipement { id: string; nom: string; piece: string; comment: string; effet: string; ouvre?: string }
export const EQUIPEMENTS: Equipement[] = [
  { id: "lit", nom: "Hamac de fortune", piece: "Quartier général", comment: "Offert par Ohm", effet: "Un endroit où revenir, quand tu veux." },
  { id: "pc", nom: "Poste de travail", piece: "Quartier général", comment: "Assemble un ordinateur qui démarre", effet: "Ouvre l'atelier libre.", ouvre: "#/atelier" },
  { id: "etabli", nom: "Établi de Puce", piece: "Atelier", comment: "Réussis 3 parcours de Puce", effet: "Ouvre le premier chapitre de l'atelier.", ouvre: "#/chapitre/1" },
  { id: "traceur", nom: "Table traçante", piece: "Atelier", comment: "Valide « Donner des ordres à une machine »", effet: "Débloque l'affiche géométrique.", ouvre: "#/projet/affiche" },
  { id: "ram", nom: "Barrettes de mémoire", piece: "Laboratoire", comment: "Valide « Compter comme un ordinateur »", effet: "Ouvre la simulation de la mémoire.", ouvre: "#/simulation/memoire" },
  { id: "cpu", nom: "Processeur à nu", piece: "Laboratoire", comment: "Valide « Ce qui se passe dans la boîte »", effet: "Ouvre la simulation du processeur.", ouvre: "#/simulation/processeur" },
  { id: "gpu", nom: "Carte graphique lumen", piece: "Laboratoire", comment: "Termine un projet qui dessine", effet: "Ta base s'éclaire." },
  { id: "enigma", nom: "Machine à chiffrer", piece: "Laboratoire", comment: "Valide « Fouiller dans un texte »", effet: "Ouvre la simulation du chiffrement.", ouvre: "#/simulation/chiffrement" },
  { id: "arcade", nom: "Borne d'arcade", piece: "Studio de jeux", comment: "Termine un jeu", effet: "Ta borne garde tes jeux jouables.", ouvre: "#/galerie" },
  { id: "serveur", nom: "Baie de serveurs", piece: "Salle des serveurs", comment: "Bats l'Hydre Quadratique", effet: "Ouvre les missions du Phare.", ouvre: "#/terrain" },
  { id: "antenne", nom: "Antenne de Relais", piece: "Salle des serveurs", comment: "Valide « Construire une page web »", effet: "Ouvre les simulations du réseau.", ouvre: "#/simulation/paquets" },
  { id: "radar", nom: "Radar de Vigie", piece: "Centre de cybersécurité", comment: "Résous 4 défis", effet: "Ouvre la détection d'intrusions.", ouvre: "#/simulation/intrusions" },
  { id: "bouclier", nom: "Générateur de bouclier", piece: "Centre de cybersécurité", comment: "Répare 3 failles du Phare", effet: "La base est entourée d'un champ protecteur." },
];

export const GRADES = [
  { xp: 0, nom: "Naufragé" }, { xp: 150, nom: "Apprenti" }, { xp: 500, nom: "Assembleur" }, { xp: 1100, nom: "Bâtisseur" }, { xp: 2000, nom: "Artisan du code" },
  { xp: 3200, nom: "Mécanicien des réseaux" }, { xp: 4800, nom: "Éclaireur" }, { xp: 7000, nom: "Ingénieur" }, { xp: 10000, nom: "Gardien" }, { xp: 13500, nom: "Architecte" }, { xp: 17000, nom: "Gardien du réseau" },
];

export const BRAVOS: Record<string, string[]> = {
  ohm: ["Ça tient. Et quand Ohm dit que ça tient, on peut marcher dessus.", "Propre. Je n'aurais pas fait mieux. Enfin si, mais il y a trente ans.", "Tu vois ? La machine n'était pas contre toi."],
  taxa: ["Rien à redire. Ça m'agace un peu.", "Bon travail. Range tes outils.", "Je peux lire ton code sans soupirer. C'est rare."],
  relais: ["Reçu ! Reçu !", "Message arrivé entier, du premier au dernier octet.", "Ça passe, ça passe !"],
  vigie: ["Tu as regardé au bon endroit.", "Une porte de moins à surveiller.", "Bien vu. La plupart des gens passent devant."],
};
export const ENCOURAGEMENTS = ["Pas encore. Lis le premier message rouge, il en sait plus qu'il n'en a l'air.", "Raté, mais c'est un raté intéressant. Qu'est-ce qui a changé ?", "Change une seule chose, puis relance. Une seule.", "Même Taxa rate le premier essai. Ne lui dis pas que je te l'ai dit."];
