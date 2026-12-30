# Amorce

Apprendre à programmer, puis la cybersécurité défensive, en réparant un archipel dont chaque bloc est posé par un programme.

Site : https://jinxcky.github.io/amorce/

- Python, JavaScript, HTML et SQL s'exécutent dans le navigateur, dans une zone isolée sans réseau.
- 27 leçons, 9 épreuves de boss, 12 défis, 12 projets, 7 parcours de robot, 14 simulations, 8 missions de sécurité sur un site fictif.
- Comptes sans adresse e-mail. Progression, versions de code et analyses pédagogiques privées.
- Aucune publicité, aucun traceur, aucune série quotidienne à tenir.

## Lancer en local

Node 24 et, pour les tests de navigateur, Python avec Playwright.

```
npm ci --ignore-scripts
npm run dev
npm test
npm run build && npm run preview
python tests/pages.py
python tests/usage.py aventure
```

## Documentation

- [Architecture et choix](docs/ARCHITECTURE.md)
- [Sauvegarde et restauration](docs/SAUVEGARDE.md)
- [Données et analyses pédagogiques](docs/DONNEES.md)
- [Sécurité](docs/SECURITE.md)
- [Univers et direction artistique](docs/UNIVERS.md)
- [Programme pédagogique et feuille de route](docs/PROGRAMME.md)
- [Écrire un cours](docs/ECRIRE_UN_COURS.md)

Le terrain de sécurité est fictif et ne contacte aucun service. Ne testez jamais ces techniques sur un système sans autorisation écrite.
