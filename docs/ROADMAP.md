# Roadmap — Story Creator (application autonome)

Application desktop Tauri 2 (Astro/React + Rust) pour transformer un récit en épisodes vidéo courts adaptés à TikTok, YouTube Shorts, Instagram Reels et Facebook Reels.

Les tâches détaillées sont dans Kaneo : projet `n7dn15nl1f9mlh18dx2auqw6` (workspace `GAiYlKA3Nr2yEh3Ea40IY0f0tvK4rjQ0`), numérotées STO-1 à STO-47 et synchronisées en GitHub issues.

## Décisions techniques de base (validées)

- **IA** : `genai` pour le texte (JSON structuré, profils OpenAI-like multiples), OpenRouter comme fournisseur par défaut. La génération d'images et le TTS ne sont pas couverts par `genai` → client HTTP dédié (`reqwest`) compatible OpenAI : OpenRouter `/api/v1/images` (+ adaptateur `/images/generations` standard) et `/api/v1/audio/speech`.
- **Voix off** : **TTS local Piper hors ligne par défaut** (voix `fr_FR-siwis-medium` CC-BY 4.0, téléchargée à la demande, lexique de prononciation par projet, 0 clé API) ; TTS OpenAI-compatible cloud (FreeLLMAPI, OpenRouter, ElevenLabs, Gemini TTS, Azure, Kokoro, Voxtral…) en secours optionnel. Décision et benchmark : `docs/TTS_OFFLINE.md` (STO-36).
- **Rendu** : ffmpeg et ffprobe embarqués directement en sidecars, détection de l'encodeur H.264 disponible (`libx264`, `libopenh264`, fallback VAAPI). 1080x1920, 25/30 fps, H.264 + AAC 48 kHz, faststart.
- **Stockage** : local-first, SQLite + médias sur disque dans le dossier app data ; projet exportable/importable en zip avec manifest JSON versionné.
- **Plateformes** : preset 9:16 1080x1920, cible 30-90 s, safe zones par plateforme, métadonnées titre/description/hashtags.
- **Clés API** : keyring OS, jamais en clair dans les projets/exports/logs.
- **Usage personnel** : pas de multi-utilisateur/cloud, base locale, priorité à la qualité de rendu et à la simplicité.

## Phases

0. **Cadrage & architecture** (STO-1, STO-6) — modèle de données, specs fonctionnelles.
1. **Fondations Tauri** (STO-2 à STO-5) — IPC, stockage SQLite + fichiers, file de jobs, binaires externes.
2. **Fournisseurs IA** (STO-7 à STO-11) — `genai`, images, TTS hybride, clés API, styles/prompts.
3. **Moteur narratif & storyboard** (STO-12 à STO-14, STO-16) — découpage, prompts/images, édition, bible projet.
4. **Production média** (STO-15, STO-17 à STO-19, STO-21) — voix, images par lots, revue visuelle, bibliothèque, bande son.
5. **Montage & plateformes** (STO-20, STO-22 à STO-25) — ASS, ffmpeg, presets plateformes, animations, QA rendu.
6. **Interface studio** (STO-26 à STO-29) — projets, assistant, storyboard/file de rendu, réglages/diagnostic.
7. **Qualité, packaging, docs** (STO-30 à STO-33) — tests/CI, sidecars/release, documentation, audit sécurité.

## Statut (2026-12-15)

- Phases 0 à 7 : **terminées** (STO-1 à STO-33, dont STO-31/33 release/audit ; validations manuelles OS/réels dans `A_FAIRE.md`).
- v1.5 (STO-34 à STO-47) :
  - STO-35 golden render + test ffmpeg bloquant : **fait**.
  - STO-36 benchmark TTS hors ligne : **fait** (`docs/TTS_OFFLINE.md`).
  - STO-37 TTS local Piper + téléchargement voix : **fait** (catalogue FR, hash SHA-256, reprise/annulation, mode hors ligne).
  - STO-39 rotation clé updater : **scripts prêts** (`scripts/rotate-updater-key.sh`, `scripts/protect-release-environment.sh`), exécution propriétaire à faire.
  - STO-40 code mort supprimé, storyboard fusionné dans `/studio` : **fait**.
  - STO-41 documentation réconciliée : **fait**.
  - STO-42 tests frontend hooks/composants : **fait** (18 tests).
  - STO-43 annulation effective du rendu (kill ffmpeg) : **fait**.
  - STO-44 veille dépendances + décision genai : **fait** (`.github/workflows/deps.yml`, `docs/SECURITY_AUDIT.md`).
  - STO-45 lexique de prononciation par projet : **fait**.
  - STO-46 conformité licences (MIT + inventaire) : **fait** (`LICENSE`, `docs/LICENSES.md`, Réglages → Licences).
  - STO-47 logo et icônes : **fait** (`app-icon.png`, `src-tauri/icons/*`, `docs/LOGO.md`).
  - STO-34 validation E2E desktop avec vraies clés : **en attente du propriétaire** (checklist `A_FAIRE.md`).

Voir les descriptions détaillées et critères d'acceptation dans Kaneo.
