// Le mentor lit les erreurs et pose des questions. Ce n'est pas une IA générative :
// il applique des règles écrites à la main, donc il ne peut ni inventer ni donner la réponse.
import type { Bilan, Souci } from "./bac";
export interface Avis { constat: string; question: string }

const REGLES: [RegExp, (s: Souci, m: RegExpMatchArray) => Avis][] = [
  [/^TempsDépassé/, () => ({ constat: "Ton programme ne s'arrêtait pas.", question: "Quelle ligne, dans ta boucle, finit par rendre la condition fausse ?" })],
  [/^TropDeSortie/, () => ({ constat: "Ton programme affiche du texte sans fin.", question: "Le print doit-il vraiment être dans la boucle ? Et la boucle, quand s'arrête-t-elle ?" })],
  [/^IndentationError.*(expected an indented)/, () => ({ constat: "Après une ligne qui finit par deux-points, Python attend un bloc décalé.", question: "Quelles lignes doivent appartenir à ce bloc ? Décale-les de quatre espaces." })],
  [/^IndentationError|^TabError/, () => ({ constat: "Le décalage de cette ligne ne correspond à aucun bloc.", question: "Compare le début de cette ligne avec celle du dessus. Sont-elles dans le même bloc ?" })],
  [/^SyntaxError expected ':'/, () => ({ constat: "Il manque deux-points à la fin de cette ligne.", question: "Quels mots de Python ouvrent un bloc ? if, else, for, while, def... tous se terminent pareil." })],
  [/^SyntaxError .*(was never closed)/, () => ({ constat: "Une parenthèse, un crochet ou une accolade est resté ouvert.", question: "Compte les ouvertures et les fermetures sur cette ligne. Laquelle est seule ?" })],
  [/^SyntaxError .*unterminated/, () => ({ constat: "Un texte commence par un guillemet qui ne se referme pas.", question: "Où devrait se terminer ce texte ? Utilises-tu le même guillemet des deux côtés ?" })],
  [/^SyntaxError .*(Maybe you meant '=='|cannot assign)/, () => ({ constat: "Tu utilises un seul signe égal dans une question.", question: "Veux-tu ranger une valeur, ou comparer deux valeurs ?" })],
  [/^SyntaxError/, () => ({ constat: "Python n'arrive pas à lire cette ligne.", question: "Relis-la caractère par caractère, et regarde aussi la ligne juste au-dessus : l'oubli vient souvent de là." })],
  [/^NameError name '(\w+)'/, (_, m) => ({ constat: `Python ne connaît pas « ${m[1]} ».`, question: /^[a-zà-ÿ]+$/.test(m[1]) ? "Est-ce le nom d'une variable déjà créée, écrit exactement pareil ? Ou un texte auquel il manque des guillemets ?" : "Vérifie les majuscules et l'orthographe : où ce nom a-t-il été créé ?" })],
  [/^UnboundLocalError|^NameError/, () => ({ constat: "Cette variable est utilisée avant d'avoir reçu une valeur.", question: "Que contient-elle au premier passage ? Où devrait-elle être créée ?" })],
  [/^TypeError .*(can only concatenate|unsupported operand).*('str'|str)/, () => ({ constat: "Tu mélanges un texte et un nombre.", question: "D'où vient chaque valeur ? Rappelle-toi ce que renvoie toujours input()." })],
  [/^TypeError .*NoneType/, () => ({ constat: "Une valeur vide (None) se promène dans ton calcul.", question: "Une de tes fonctions affiche-t-elle le résultat au lieu de le renvoyer avec return ?" })],
  [/^TypeError .*(missing|takes)/, () => ({ constat: "Le nombre d'arguments ne correspond pas à la définition de la fonction.", question: "Combien de paramètres la fonction attend-elle ? Combien en donnes-tu ?" })],
  [/^TypeError .*not callable/, () => ({ constat: "Tu mets des parenthèses après quelque chose qui n'est pas une fonction.", question: "As-tu donné à une variable le même nom qu'une fonction ?" })],
  [/^TypeError/, () => ({ constat: "Cette opération n'existe pas entre ces types de valeurs.", question: "Affiche type(...) de chaque valeur de la ligne. Laquelle te surprend ?" })],
  [/^IndexError/, () => ({ constat: "Tu demandes une position qui n'existe pas dans la liste.", question: "Une liste de 5 éléments s'arrête à la position 4. Que vaut ton indice à ce moment-là ?" })],
  [/^KeyError/, () => ({ constat: "Cette clé n'existe pas dans le dictionnaire.", question: "Que doit faire ton programme quand la clé est absente ? Pense à in ou à get." })],
  [/^ValueError .*int\(\)/, () => ({ constat: "Ce texte n'est pas un nombre entier.", question: "Que contient exactement ce texte ? Affiche-le avec repr(...) pour voir les espaces." })],
  [/^ValueError .*unpack/, () => ({ constat: "Le nombre de variables à gauche ne correspond pas au nombre de valeurs à droite.", question: "Combien de morceaux obtiens-tu vraiment ? Affiche-les avant de les ranger." })],
  [/^ZeroDivisionError/, () => ({ constat: "Ton programme divise par zéro.", question: "Dans quel cas le diviseur vaut-il zéro ? Que devrait-il se passer alors ?" })],
  [/^RecursionError/, () => ({ constat: "Ta fonction s'appelle elle-même sans fin.", question: "Quel est le cas le plus simple, celui où elle doit s'arrêter ? Est-il testé en premier ?" })],
  [/^AttributeError .*'(\w+)' object has no attribute '(\w+)'/, (_, m) => ({ constat: `Un objet de type ${m[1]} ne possède pas « ${m[2]} ».`, question: "Est-ce bien le type que tu croyais manipuler ?" })],
  [/^(ModuleNotFoundError|ImportError)/, () => ({ constat: "Ce module n'est pas disponible dans le bac à sable.", question: "En as-tu vraiment besoin ici ? La bibliothèque standard suffit pour tous les exercices." })],
  [/^ReferenceError .*?(\w+) is not defined/, (_, m) => ({ constat: `JavaScript ne connaît pas « ${m[1]} ».`, question: "As-tu déclaré ce nom avec let, const ou function ?" })],
  [/^SQL .*no such column: "?(\w+)/, (_, m) => ({ constat: `La colonne « ${m[1]} » n'existe pas.`, question: "Est-ce un texte ? Il lui faut des apostrophes. Sinon, vérifie le nom dans le schéma." })],
  [/^SQL .*syntax error/, () => ({ constat: "La base ne comprend pas cette requête.", question: "L'ordre est imposé : SELECT, FROM, WHERE, GROUP BY, ORDER BY. Le tien est-il respecté ?" })],
  [/^Compilation .*(expected ';'|';' expected)/, () => ({ constat: "Il manque un point-virgule.", question: "En C et en Java, chaque instruction se termine par « ; ». Regarde aussi la fin de la ligne d'avant : laquelle l'a oublié ?" })],
  [/^Compilation .*(use of undeclared identifier|undeclared function) '(\w+)'/, (_, m) => ({ constat: `Le compilateur ne connaît pas « ${m[2]} ».`, question: "Est-ce une variable sans type au début, une faute de frappe, ou un #include oublié ?" })],
  [/^Compilation .*cannot find symbol.*symbol:\s+(\w+) (\w+)/, (_, m) => ({ constat: `Java ne trouve pas « ${m[2]} ».`, question: "Est-il bien déclaré, avec les mêmes majuscules ? Faut-il un import en haut du fichier ?" })],
  [/^Compilation .*(incompatible types|incompatible .* conversion)/, () => ({ constat: "Le type de la valeur n'est pas celui de la variable.", question: "Quel type attend la case de gauche ? Quel type produit la partie droite ?" })],
  [/^Compilation .*might not have been initialized/, () => ({ constat: "Cette variable n'a peut-être jamais reçu de valeur.", question: "Existe-t-il un chemin dans ton programme où elle reste vide ?" })],
  [/^Compilation .*(missing return|non-void function)/, () => ({ constat: "La fonction promet une valeur, mais un chemin n'en renvoie aucune.", question: "Que renvoie-t-elle quand la condition est fausse ?" })],
  [/^Compilation .*(expected '\}'|reached end of file|expected expression|illegal start)/, () => ({ constat: "Le compilateur s'est perdu dans les accolades ou les parenthèses.", question: "Pour chaque ouverture, trouve sa fermeture. Laquelle manque ?" })],
  [/^Compilation/, () => ({ constat: "Le compilateur refuse cette ligne : le programme n'a pas encore été lancé.", question: "Lis le premier message seulement, les autres en découlent souvent. Que dit-il du mot souligné ?" })],
  [/^Liaison .*undefined symbol: (\w+)/, (_, m) => ({ constat: `« ${m[1]} » est utilisé, mais son code n'existe nulle part.`, question: "As-tu écrit le corps de cette fonction, avec exactement ce nom ?" })],
  [/^OperationInterdite/, () => ({ constat: "Le programme a fait une opération interdite en C : case de tableau inexistante, division par zéro ou nombre trop grand.", question: "Quelle est la dernière valeur de ton indice ? Un tableau de 5 cases s'arrête à la case 4." })],
  [/^(AccesInterdit|Débordement)/, () => ({ constat: "Tu as écrit ou lu en dehors de la mémoire qui t'appartient.", question: "Combien de cases as-tu réservées ? As-tu compté le zéro final d'un texte ?" })],
  [/^DoubleFree/, () => ({ constat: "Tu libères une mémoire déjà rendue, ou qui ne vient pas de malloc.", question: "Qui est responsable de cette libération ? Combien de fois passe-t-on sur ce free ?" })],
  [/^CompilateurBloqué impossible/, () => ({ constat: "Le compilateur s'est arrêté sur un tableau : une case demandée n'existe sans doute pas.", question: "Vérifie chaque indice écrit en dur. Un tableau de 2 cases a les cases 0 et 1." })],
  [/^CompilateurBloqué/, () => ({ constat: "Le compilateur du navigateur ne sait pas traiter ce programme. Ce n'est pas forcément ta faute.", question: "Annule ta dernière modification : laquelle a déclenché le problème ?" })],
  [/^PileDebordee|^StackOverflowError/, () => ({ constat: "La fonction s'est appelée elle-même jusqu'à remplir la pile.", question: "Quel est le cas où elle doit s'arrêter ?" })],
  [/^ArrayIndexOutOfBounds|^IndexOutOfBounds|^StringIndexOutOfBounds/, () => ({ constat: "Tu demandes une case qui n'existe pas.", question: "Quelle est la taille, et que vaut ton indice à ce moment-là ?" })],
  [/^NullPointerException/, () => ({ constat: "Tu utilises un objet qui n'existe pas encore (null).", question: "Où cette variable aurait-elle dû recevoir un new ?" })],
  [/^NumberFormatException/, () => ({ constat: "Ce texte n'est pas un nombre.", question: "Que contient-il exactement ? As-tu oublié de vérifier la saisie ?" })],
  [/^ArithmeticException/, () => ({ constat: "Ton programme divise par zéro.", question: "Dans quel cas le diviseur vaut-il zéro ?" })],
];
export function expliquer(s: Souci): Avis {
  const t = `${s.type} ${s.message}`;
  for (const [re, f] of REGLES) { const m = re.exec(t); if (m) return f(s, m); }
  return { constat: `Le programme s'est arrêté sur une erreur ${s.type}.`, question: "Que devait faire cette ligne ? Affiche les valeurs juste avant pour vérifier." };
}
export function conseiller(b: Bilan[], essais: number): Avis | null {
  const rate = b.filter((x) => !x.ok);
  if (!rate.length) return null;
  const e = rate.find((x) => x.erreur)?.erreur;
  if (e) return expliquer(e);
  const passes = b.length - rate.length;
  if (passes) return { constat: `${passes} vérification${passes > 1 ? "s" : ""} sur ${b.length} déjà bonne${passes > 1 ? "s" : ""}.`, question: "Qu'a de particulier le cas qui échoue par rapport à ceux qui passent ?" };
  return { constat: "Le programme tourne, mais le résultat n'est pas celui demandé.", question: essais > 2 ? "Prends un exemple minuscule et déroule-le à la main, ou en pas à pas. À quelle ligne la valeur s'écarte-t-elle de ton idée ?" : "Relis la consigne : que doit-on obtenir exactement, et que contient ta sortie ?" };
}
/** Questions pour faire expliquer son code, choisies d'après ce qu'il contient. */
export function questionCode(code: string): string {
  const q: string[] = [];
  if (/while /.test(code)) q.push("Qu'est-ce qui garantit que ta boucle while s'arrête ?");
  if (/for .*for /s.test(code)) q.push("Combien de fois s'exécute l'instruction la plus intérieure ?");
  if (/return/.test(code)) q.push("Que se passerait-il si tu remplaçais return par print ?");
  if (/\bset\(|\{\}/.test(code)) q.push("Pourquoi cette structure plutôt qu'une liste ?");
  if (/%/.test(code)) q.push("À quoi sert le reste de la division dans ton programme ?");
  if (/\bif\b/.test(code)) q.push("Quel cas ta condition écarte-t-elle, et pourquoi ?");
  if (/except/.test(code)) q.push("Quelle erreur attends-tu ici, et d'où peut-elle venir ?");
  if (/WHERE/i.test(code)) q.push("Quelles lignes seraient renvoyées sans ton WHERE ?");
  q.push("Explique ton programme à quelqu'un qui ne l'a jamais vu, en deux phrases.");
  return q[code.length % q.length];
}
