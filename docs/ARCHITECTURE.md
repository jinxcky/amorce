# Architecture

| Besoin | Choix | Écarté, et pourquoi |
|---|---|---|
| Interface | React, TypeScript, Vite, CSS écrit à la main | Next.js : pas besoin de rendu serveur |
| Exécution Python | Pyodide dans un travailleur isolé | Serveur d'exécution : coût, et risque d'exécuter du code inconnu |
| Éditeur | CodeMirror 6 | Monaco : lourd, mal adapté aux tablettes |
| Comptes et données | Supabase, PostgreSQL à Paris, règles par ligne | Serveur maison : maintenance et sauvegardes à gérer |
| Exécution C, C++, Java | Clang et TeaVM en WebAssembly, chargés à la demande dans le bac à sable | Serveur de compilation : coût et risque |
| Mentor IA | Cloudflare Workers AI, `serveur/index.ts` | Clé d'un fournisseur payant : budget à surveiller |
| Hébergement | Cloudflare Workers, `npm run publier` | GitHub Pages reste possible en secours, sans assistant IA ni en-têtes de sécurité |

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

`npm run publier` construit, publie sur Cloudflare et vérifie la page servie. Un envoi sur `main` lance les tests et met à jour la copie GitHub Pages. Pour revenir en arrière : `npx wrangler rollback`.

## Rappels

Le serveur demande toutes les quinze minutes à la base qui doit être prévenu, puis contacte le service du navigateur. Deux secrets Cloudflare : `VAPID` et `CLE_RAPPELS`, copiés dans `prive/rappels.json` (jamais publié). La base ne connaît que l'empreinte du second, dans `prive.secrets`.

## Limites connues

- TypeScript ne s'exécute pas encore.
- Premier lancement d'un langage compilé : 27 Mo pour C et C++, 5 Mo pour Java.
- Le laboratoire PHP-CGI est un modèle écrit en Python qui reproduit la transmission des options. Ce n'est pas un serveur PHP.
- Ohm et les autres personnages suivent des règles écrites. Seul l'assistant facultatif est une IA.
