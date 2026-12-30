# Architecture

| Besoin | Choix | Écarté, et pourquoi |
|---|---|---|
| Interface | React, TypeScript, Vite, CSS écrit à la main | Next.js : pas besoin de rendu serveur |
| Exécution Python | Pyodide dans un travailleur isolé | Serveur d'exécution : coût, et risque d'exécuter du code inconnu |
| Éditeur | CodeMirror 6 | Monaco : lourd, mal adapté aux tablettes |
| Comptes et données | Supabase, PostgreSQL à Paris, règles par ligne | Serveur maison : maintenance et sauvegardes à gérer |
| Hébergement | GitHub Pages et Actions | Netlify, Vercel : crédits ou limites, sans gain ici |

## Trajet d'une donnée

1. L'élève agit. `src/coeur/etat.ts` écrit dans l'appareil et ajoute l'élément à une file d'attente persistante.
2. La fonction `enregistrer` de la base reçoit progression, activités et versions en une seule transaction. Elle fusionne et renvoie les lignes gardées.
3. L'interface affiche « Sauvegardé » seulement après cette réponse. Sinon, elle affiche l'échec et réessaie.

La base est la source de vérité. Le stockage du navigateur sert de copie de travail pour les coupures de réseau.

## Dossiers

- `src/contenu` : leçons, défis, missions, histoire et compétences, en texte.
- `src/coeur` : sauvegarde, progression, analyse, moteur, mentor.
- `src/labos`, `src/pages`, `src/ui` : simulations, écrans, composants.
- `public/bac` : bac à sable. `supabase` : migrations et fonction des comptes.

## Mettre à jour

Un envoi sur `main` lance les tests, construit et publie. Si un test échoue, la version en ligne reste en place. Pour revenir en arrière : `git revert`, puis envoi.

## Limites connues

- C, C++, Java et TypeScript ne s'exécutent pas encore.
- Le mentor suit des règles écrites. Ce n'est pas une IA générative.
- GitHub Pages ne permet pas d'en-têtes de sécurité : la politique est dans la page, et le refus d'affichage dans un cadre est fait en JavaScript.
