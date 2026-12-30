# Sauvegarde et restauration

## Ce qui est automatique

- Envoi environ une seconde après chaque action, relance toutes les 30 secondes tant qu'il reste quelque chose, relecture du serveur toutes les 5 minutes et au retour sur l'onglet.
- Copie de chaque progression chaque nuit à 2 h 17 UTC (`pg_cron`), si l'élève a travaillé : 14 copies, puis une par semaine jusqu'à 90 jours.
- Une version du code à chaque vérification d'un projet et à chaque enregistrement d'une création, 60 au maximum par projet.

## Ce qui ne l'est pas

L'offre gratuite de Supabase n'inclut pas de sauvegarde du projet entier. Les copies nocturnes sont dans la même base : elles protègent d'une erreur, pas de la disparition du projet. Il faut donc exporter un fichier de temps en temps : Espace parent, Réglages et sauvegarde, Exporter tout.

## Restaurer

1. Une erreur récente : même écran, choisir une copie, Restaurer, Confirmer. L'état d'avant est copié d'abord.
2. Projet perdu : créer un projet Supabase, appliquer `supabase/migrations` dans l'ordre, déployer `supabase/functions/compte` sans vérification JWT, remplacer l'adresse et la clé publiable dans `src/coeur/etat.ts`, `index.html` et `.github/workflows/reveil.yml`, recréer les comptes, puis « Restaurer depuis un fichier exporté ».
3. Un seul projet de l'élève : « Versions précédentes » sous l'éditeur.

Après une restauration, l'époque du compte augmente. Un appareil resté sur l'ancien état voit son envoi refusé et repart du serveur.

Les cas 1 et 3 et l'import d'un fichier sont testés par `tests/serveur.mjs` et `tests/usage.py comptes`. La reconstruction complète d'un projet Supabase n'a pas été rejouée.
