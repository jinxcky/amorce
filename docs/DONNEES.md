# Données et analyses pédagogiques

| Donnée | Pourquoi | Conservation |
|---|---|---|
| Identifiant, empreinte du mot de passe | Ouvrir le compte | Jusqu'à suppression |
| Progression, code, explications | Reprendre et relire | Jusqu'à suppression |
| Essais : résultat, type d'erreur, indices, durée active | Repérer une notion à revoir | 40 000 lignes, puis les plus anciennes partent |
| Versions du code | Revenir en arrière | 60 par projet |
| Séances : début, durée active, domaines | Choisir de bons moments | Jusqu'à suppression |
| Questions à l'assistant IA et réponses, si le parent l'a ouvert | Que le parent puisse relire | 30 jours |
| Heure du rappel et adresse d'envoi du navigateur, si l'élève l'active | Envoyer une notification par jour | Jusqu'à ce qu'il le coupe |
| Connexions | Remarquer un accès anormal | Jusqu'à suppression |

Rien n'est transmis à un service de mesure ou de publicité. Seuls l'élève et son parent lisent ces lignes. Les analyses sont calculées dans leur navigateur : aucune statistique n'est écrite dans le code public ou dans une adresse.

## Assistant IA

Fermé par défaut. Quand un parent l'ouvre, chaque question envoie à Cloudflare Workers AI la question, la consigne, le programme et l'erreur affichée. Ni le nom, ni l'identifiant du compte ne sont envoyés au modèle. Les adresses e-mail et numéros de téléphone écrits dans la question sont masqués avant l'envoi. Cloudflare [déclare](https://developers.cloudflare.com/workers-ai/platform/data-usage/) ne pas conserver ces contenus et ne pas entraîner de modèle avec.

Plafonds : 30 questions par jour et par élève, 200 pour tout le site. L'offre gratuite s'arrête quand elle est épuisée, elle ne facture pas.

## Maîtrise

Indépendante de l'expérience de jeu. Six critères : exercice réussi, réussi sans aide, expliqué, réutilisé ailleurs, problème inédit résolu, stable dans le temps.

- Découvert : la leçon a été ouverte.
- En apprentissage : au moins un essai.
- En consolidation : exercice et questions réussis.
- Maîtrisé : réussi sans aide, et réutilisé ailleurs ou stable.
- Autonome : tous les critères.

Le critère « expliqué » accepte un texte d'au moins 40 caractères tant que le parent ne l'a pas jugé flou. Le site ne sait pas évaluer le sens d'une explication, et l'écran indique si elle a été relue.

## Limites

- Le temps actif compte un onglet visible et utilisé depuis moins de deux minutes. Lire sans bouger longtemps n'est pas compté.
- Les courbes passées sont reconstruites à partir des dates de réussite et du journal des questions. Le critère d'aide utilise l'état actuel.
- Une recommandation n'apparaît que si un fait l'appuie, et elle le cite.
