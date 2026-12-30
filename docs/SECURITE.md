# Sécurité

| Risque | Réponse |
|---|---|
| Code de l'élève malveillant ou bloqué | Cadre isolé à origine opaque, politique sans réseau, travailleur coupé après 6 secondes |
| Vol de session par une page de l'élève | Le cadre n'a accès ni au stockage ni à la page |
| Lecture des données d'un autre | Règles par ligne dans PostgreSQL, testées avec deux familles |
| Écriture forgée | Aucune écriture directe : une fonction identifie le compte et valide la forme |
| Essais de mots de passe | 5 essais par compte et par adresse en 15 minutes, plus deux plafonds plus larges |
| Inscription d'inconnus | Code d'invitation à usage unique, inscription publique fermée par un verrou dans la base |
| Clé publiée | Seule la clé publiable est dans le code. Elle n'ouvre rien sans session |
| Usage offensif | Sites fictifs dans le navigateur, charte, accord du parent, aucune requête vers l'extérieur |

Un élève peut falsifier sa propre progression avec les outils du navigateur. C'est accepté : il n'y a ni classement ni récompense réelle.

La vérification des mots de passe déjà fuités est réservée à l'offre payante de Supabase. Elle n'est pas active.

Signaler un problème : ouvrir une alerte privée dans l'onglet Security du dépôt.
