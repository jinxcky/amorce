# Ajouter un dossier d'incident

Déposer un fichier dans `src/contenu/dossiers`. Il apparaît tout seul : liste, filtres, étapes, rapport et galerie. Le nombre au début du nom donne l'ordre.

## Les faits

Chaque ligne d'une section `faits` porte une étiquette.

| Étiquette | Sens | Source |
|---|---|---|
| `[c1]` | Confirmé, avec le numéro de la source | Obligatoire, vérifiée par les tests |
| `[e4]` | Estimation, attribution ou récit | Recommandée |
| `[i]` | Non connu publiquement | Non |
| `[p]` | Explication simplifiée | Non |

Règles : aucun chiffre sans source, aucun détail inventé, des sources primaires d'abord (éditeur, CERT, organisme public). La section `aujourdhui` dit pourquoi l'ancien correctif ne suffit plus. L'attribut `relu` porte la date de la dernière vérification : à refaire au moins une fois par an, surtout les versions suivies.

## Les étapes

`--- etape genre | cle=nom phase=3 equipe=bleue | Titre`, puis la consigne, puis `--- cases`. La clé sert à garder la progression : ne pas la changer ensuite.

- `choix`, `associer`, `ordre` : tout est dans le texte.
- `inventaire`, `unique`, `reseau` : utilisent un réseau fictif de `src/coeur/incident.ts`, choisi par l'attribut `scenario`.
- `code` : renvoie à un exercice de `src/contenu/correctifs.txt`.
- `passerelle` : propre au dossier PHP-CGI.

Jamais de code d'attaque utilisable, jamais de vraie adresse, jamais de logiciel malveillant. Une machine de laboratoire est une case dans un tableau.

## L'atelier des correctifs

Une fiche de `correctifs.txt` qui commence par `c-` devient un avis. Les avis sont fictifs et numérotés `AMORCE-`, pour ne jamais ressembler à un vrai CVE. Le type de faiblesse porte son vrai numéro CWE. Il faut au moins un test de non-régression, et le départ doit échouer.

`npm test` vérifie tout cela.
