# 5. Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « Binaire ffmpeg/ffprobe introuvable » | Sidecars absents en dev ou chemin invalide | Lancer `bun run fetch:ffmpeg` (dev) ; dans l'application installée, vérifier Réglages → Diagnostic et les chemins `ffmpeg_path` / `ffprobe_path` (ou variables `STORY_CREATOR_FFMPEG_PATH` / `STORY_CREATOR_FFPROBE_PATH`) |
| Voix locale échoue / « La voix locale … n'est pas téléchargée » | Voix absente ou binaire `piper` introuvable | Télécharger la voix dans Réglages → Voix ; installer `piper` dans le PATH ou définir `piper_path` / `STORY_CREATOR_PIPER_PATH` |
| Téléchargement de voix bloqué ou interrompu | Coupure réseau | Cliquer **Annuler** puis relancer **Télécharger** : le fichier `.part` est repris et vérifié SHA-256 à la fin |
| « Clé API absente » / erreur keyring | Clé non saisie ou trousseau OS indisponible | Réglages → Fournisseurs → Enregistrer la clé, ou définir la variable d'environnement `STORY_CREATOR_API_KEY_<ID>` (développement) |
| Erreur HTTP 401/403 | Clé refusée ou scopes manquants | Tester la connexion dans Réglages → Fournisseurs et vérifier la clé/base URL |
| HTTP 402 / 429 / 5xx | Quota/crédit épuisé, limite de débit ou erreur fournisseur | L'application retente avec backoff pour 402/429/5xx ; vérifier le crédit du fournisseur ou basculer sur un autre profil |
| Rendu bloqué dans la file | Job long ou ffmpeg occupé | Ouvrir la file de jobs, consulter les logs, cliquer **Annuler** (arrêt ffmpeg et nettoyage du MP4 partiel) puis **Réessayer** |
| Avertissement « Durée X s hors cible 30–90 s » | Épisode plus court/long que la cible | Avertissement non bloquant ; allonger le texte ou augmenter le nombre de lignes, ou adapter le preset plateforme |
| Sous-titres illisibles / police manquante | Police système absente | Installer une police française lisible (ex. DejaVu Sans), vérifier les réglages de sous-titres dans Studio → Sous-titres (et les polices détectées) |
| « Database schema version X is newer than supported version Y » | Application ancienne ouverte sur une base migrée par une version plus récente | Utiliser la même version ou une version plus récente ; restaurer une sauvegarde antérieure si besoin |
| La page dev est blanche / erreur d'hydratation | Ancienne version ou conflit de port | Utiliser v0.2.0+ ; en dev le serveur Astro écoute le port 3000 (`devUrl`). En cas de port occupé, arrêter le processus qui utilise 3000 ou lancer sur un autre port avec la configuration correspondante |
| Contrôle par agent-desktop impossible (Linux) | WebKitGTK/AT-SPI plante sur `snapshot` (`atk-bridge`) | Limite de l'environnement de test, pas de l'application utilisateur ; piloter via l'interface normale ou le bridge MCP Tauri en dev |
