# Guide d'utilisation — Story Creator v0.2.0

Bienvenue dans le guide utilisateur de **Story Creator**, l'application desktop locale-first qui transforme un conte ou un récit en épisodes vidéo verticaux 9:16 sous-titrés pour TikTok, YouTube Shorts, Instagram Reels et Facebook Reels.

Ce guide est illustré par un exemple complet et réel : **« Le Corbeau et le Renard »** de Jean de La Fontaine, de l'import du texte jusqu'au rendu QA des quatre variantes plateformes.

## Sommaire

1. [Installation et configuration](01-installation-et-configuration.md) — prérequis, installation AppImage/RPM, fournisseurs IA, voix locales Piper, réglages et sauvegardes.
2. [Exemple complet : Le Corbeau et le Renard](02-exemple-corbeau-et-renard.md) — parcours pas à pas avec captures d'écran : assistant, scénario, storyboard, images, voix, sous-titres, rendu et QA.
3. [Lexique de prononciation](03-lexique-prononciation.md) — corriger la prononciation des noms propres, sigles et homographes sans modifier les sous-titres.
4. [Éléments à prendre en compte et limites](04-limites-et-non-fonctionnalites.md) — ce que l'application fait, ce qu'elle ne fait pas, coûts, confidentialité et pièges à éviter.
5. [Dépannage](05-depannage.md) — erreurs courantes et solutions.

## En bref

- **Local-first** : projets, médias et rendus restent sur votre machine (SQLite + fichiers dans le dossier de données de l'application).
- **Rendu local** : ffmpeg/ffprobe sont fournis en sidecars, aucune installation système de ffmpeg n'est nécessaire.
- **Voix** : Piper local hors ligne (voix françaises téléchargeables gratuitement) ou fournisseur cloud compatible OpenAI en secours.
- **Images et texte** : fournisseurs IA configurables (FreeLLMAPI, OpenRouter ou tout endpoint compatible OpenAI).
- **Sortie** : MP4 1080×1920, 30 fps, H.264/AAC, faststart, variantes TikTok / YouTube Shorts / Instagram Reels / Facebook Reels avec QA automatique.

## Captures d'écran

| Écran | Description |
| --- | --- |
| ![Accueil](screenshots/01-accueil.png) | Accueil : projets, statut et actions |
| ![Fournisseurs](screenshots/02-reglages-fournisseurs.png) | Réglages → Fournisseurs IA |
| ![Voix](screenshots/03-reglages-voix.png) | Réglages → Voix locales et profils |
| ![Assistant](screenshots/05-assistant-cadrage.png) | Assistant de création (cadrage) |
| ![Studio](screenshots/06-studio.png) | Studio : atelier unique de production |
| ![Storyboard](screenshots/08-studio-storyboard.png) | Storyboard : plans, images et prompts |
| ![Rendu](screenshots/11-studio-rendu.png) | Rendu, QA et file de jobs |

> Les captures ont été prises dans l'application desktop réelle (thème sombre) avec le projet d'exemple « Le Corbeau et le Renard ».
