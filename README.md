# Amorce

Apprendre à programmer, puis la cybersécurité défensive, en réparant un archipel dont chaque bloc est posé par un programme.

Site : https://amorce.portfolio-cdn.workers.dev

- Python, JavaScript, HTML, SQL, C, C++ et Java s'exécutent dans le navigateur, dans une zone isolée sans réseau.
- 55 leçons, 21 épreuves de boss, 12 défis, 21 projets, 7 parcours de robot, 14 simulations, 8 missions de sécurité sur un site fictif.
- Cyber Incident Archives : NotPetya, WannaCry et PHP-CGI, avec leurs sources, des laboratoires fictifs et un atelier de huit correctifs.
- Un assistant IA facultatif, fermé tant que le parent ne l'ouvre pas.
- Comptes sans adresse e-mail. Progression, versions de code et analyses pédagogiques privées.
- Aucune publicité, aucun traceur. Une série de jours, avec des boucliers, que le parent peut masquer.

## Lancer en local

Node 24 et, pour les tests de navigateur, Python avec Playwright.

```
npm ci --ignore-scripts
npm run dev
npm test
npm run build && npm run preview
python tests/pages.py
sh tests/servir.sh "python tests/usage.py archives" "python tests/usage.py compiles"
```

## Documentation

- [Architecture et choix](docs/ARCHITECTURE.md)
- [Sauvegarde et restauration](docs/SAUVEGARDE.md)
- [Données et analyses pédagogiques](docs/DONNEES.md)
- [Sécurité](docs/SECURITE.md)
- [Univers et direction artistique](docs/UNIVERS.md)
- [Programme pédagogique et feuille de route](docs/PROGRAMME.md)
- [Écrire un cours](docs/ECRIRE_UN_COURS.md)
- [Ajouter un dossier d'incident](docs/ARCHIVES.md)
- [Licences des moteurs](docs/LICENCES.md)

Le terrain de sécurité est fictif et ne contacte aucun service. Ne testez jamais ces techniques sur un système sans autorisation écrite.
