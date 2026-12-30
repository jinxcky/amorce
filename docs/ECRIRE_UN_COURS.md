# Écrire un cours

Les cours sont des fichiers texte dans `src/contenu`. Une fiche commence par `=== identifiant | titre | langage | minutes | compétence`, une section par `--- nom`.

```
=== p-14 | Un titre | python | 30 | notion
--- objectif
Ce que l'élève saura faire.
--- cours
Des paragraphes courts, séparés par une ligne vide.
--- demo
print("à essayer")
--- exemple
print("dans la vraie vie")
--- guide
Consigne. Puis les sections depart, solution, test, indice, pourquoi.
--- solo
Idem, sans guide.
--- defi
Idem, plus difficile.
--- question
Le texte
- mauvaise réponse
+ bonne réponse
> l'explication
```

`--- test Nom du test | saisie 1; saisie 2` contient du Python qui lève une `AssertionError` avec un message utile. Variables disponibles : `sortie`, `lignes`, `dessin` et tout ce que le programme a défini.

Ajouter ensuite la compétence dans `src/contenu/competences.ts`, puis lancer `npm test` : la solution doit réussir, le départ doit échouer.
