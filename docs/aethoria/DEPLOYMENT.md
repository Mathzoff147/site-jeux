# Mise en ligne

1. Pousser sur la branche `master` du dépôt GitHub.
2. Sur le serveur : `sudo maj-site`.

Aucune variable nouvelle n'est nécessaire. Ne jamais définir `AE_DEBUG=1` en production (active la téléportation de test).
Les secrets (ex. `BACKUP_GITHUB_TOKEN`) restent dans les variables d'environnement du serveur, jamais dans le code.
