# Story Creator

Application desktop **local-first** pour transformer un conte ou un récit en épisodes vidéo courts au format vertical **9:16**, prêts pour TikTok, YouTube Shorts, Instagram Reels et Facebook Reels.

**Stack** : Tauri 2 · Rust · Astro 7 · React 19 · Tailwind v4 · SQLite · ffmpeg/ffprobe embarqués en sidecars.

Les projets, médias et réglages restent sur la machine (SQLite + fichiers dans le dossier de données applicatif). Aucune installation système de ffmpeg n’est nécessaire pour produire une vidéo.

## Fonctionnalités

- **Gestion multi-projets** (`/`) : jaquette, plateformes, statut d’avancement, recherche, archivage, duplication, suppression, import de texte (collé ou fichier `.txt`/`.md`), import/export ZIP.
- **Assistant de création** (`/wizard`) : cadrage (plateforme, format/durée, style, animations, voix locale hors ligne par défaut ou cloud en secours, sous-titres, musique, estimations de coût/temps — 0 € pour le TTS local) → scénario → storyboard → génération voix/images/bande son → rendu, avec confirmation obligatoire avant chaque génération lourde.
- **Moteur narratif** : bible projet (personnages, lieux, ton, époque, palette, style), découpage LLM en épisodes/scènes/lignes, édition manuelle, storyboard `ceil(durée / 3,6 s)` avec mapping scène → image → durée, prompts cohérents et regénération ciblée.
- **Production média** : voix off ligne par ligne avec cache/reprise/timings — **TTS local Piper hors ligne** (voix FR téléchargeables à la demande dans Réglages → Voix, vérifiées SHA-256, sans clé API) et fournisseurs cloud en secours —, **lexique de prononciation par projet** (réécritures orthographiques / IPA appliquées au moteur seul, aperçu par ligne, import/export JSON, regénération ciblée), génération d’images par lots de 3 avec cache et retries, bibliothèque locale (favoris, aperçu, remplacement, suppression sûre), bande son (nappe synthétique ou musique importée, ducking, loudnorm -16 LUFS), planches contact et revue visuelle.
- **Sous-titres ASS** : style par projet (police, taille, contour, couleurs, marges), safe zones par plateforme, découpage automatique, templates base / surlignage / kinétique, overlays titre/CTA.
- **Studio & rendu** (`/studio`, écran unique de production) : bible, médias, scénario, édition visuelle des plans avec vignettes, narration/sous-titres par plan, aperçu audio par ligne, aperçu vidéo ffmpeg, regénération/remplacement d’images, transitions/animations, bande son, file de jobs avec progression, logs, annulation effective (arrêt du process ffmpeg et suppression du fichier partiel) et reprise.
- **Exports plateformes** : TikTok, YouTube Shorts, Instagram Reels et Facebook Reels en 1080×1920, 30 fps, H.264/AAC 48 kHz, ~8 Mb/s, `faststart`, 30–90 s ; variantes multiples par épisode.
- **QA automatique** : ffprobe (dimensions, fps, codecs, bitrate, faststart, durée), 3 frames clés, détection de plans noirs, images figées et silences, safe zones, durées de plans, marqueurs de revue ; erreurs bloquantes et avertissements dans l’UI.
- **Réglages complets** (`/settings`) : fournisseurs IA et clés masquées, styles, voix locales téléchargeables (Piper, progression/annulation/reprise) et profils cloud, plateformes/animations, langue et thème, diagnostics ffmpeg/ffprobe + espace disque/permissions, échantillons chat/image/TTS avec aperçu, notifications système, mises à jour manuelles, page À propos/Licences.
- **Desktop** : instance unique, dialogues natifs (texte, média, musique, ZIP, binaires), notifications système, mises à jour signées **manuelles uniquement**, encodage H.264 matériel sondé avec repli logiciel.

## État du projet

Vue d'ensemble datée (2026-12-15). **Source de vérité** : [docs/ROADMAP.md](docs/ROADMAP.md) pour le statut des phases/tâches et [A_FAIRE.md](A_FAIRE.md) pour les vérifications manuelles et actions propriétaire restantes.

- **Phase 0 — Cadrage & architecture** : terminée.
- **Phase 1 — Fondations Tauri** : terminée (stockage SQLite + fichiers, IPC typé, file de jobs persistante, sidecars ffmpeg).
- **Phase 2 — Fournisseurs IA** : terminée (`genai` + profils OpenAI-like, keyring OS, TTS, images).
- **Phase 3 — Moteur narratif & storyboard** : terminée.
- **Phase 4 — Production média** : terminée.
- **Phase 5 — Montage & plateformes** : terminée.
- **Phase 6 — UI de production** : terminée (dashboard, assistant, storyboard/rendu, réglages complets).
- **Plugins desktop** : instance unique, dialogues natifs, notifications, mises à jour manuelles signées, icônes multi-plateformes (logo huppe).
- **Qualité de rendu** : QA étendue et encodeurs H.264 matériels avec fallback.
- **Phase 7 — terminée** (2026-12-15) : CI push/PR (`.github/workflows/ci.yml`), veille dépendances hebdomadaire (`.github/workflows/deps.yml`), tests frontend (`bun test`, 18 tests hooks/composants), golden render déterministe bloquant sans ffmpeg, documentation réconciliée, licence MIT et inventaire tiers ([docs/LICENSES.md](docs/LICENSES.md)), audit sécurité ([docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)).
- **v1.5** (2026-12-15) : TTS local Piper hors ligne + téléchargement des voix, lexique de prononciation, annulation effective des rendus, suppression du code mort et fusion storyboard → `/studio`, logo/icônes, scripts de rotation de clé ; seule la validation E2E desktop avec vraies clés reste à faire avec le propriétaire ([A_FAIRE.md](A_FAIRE.md), STO-34).

Documentation :

- **Guide utilisateur illustré (captures + exemple Le Corbeau et le Renard)** : [docs/guide/README.md](docs/guide/README.md)
- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) — cahier des charges fonctionnel et parcours UX.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture, modèle de données, stockage, jobs, rendu, sécurité.
- [docs/IPC.md](docs/IPC.md) — contrat des commandes Tauri et événements.
- [docs/ROADMAP.md](docs/ROADMAP.md) — phases et tâches détaillées.
- [A_FAIRE.md](A_FAIRE.md) — checklist de vérification et configuration manuelle restante.

## Prérequis

- [Bun](https://bun.sh) ≥ 1.4 (gestionnaire de paquets du projet — ne pas créer de `package-lock.json` / `pnpm-lock.yaml` / `yarn.lock`).
- Node.js ≥ 22.23.4.
- Rust stable (édition 2024).
- Dépendances système Tauri sur Linux :

  ```bash
  sudo apt-get install -y libwebkit2gtk-4.1-dev libgtk-3-dev \
    libayatana-appindicator3-dev librsvg2-dev patchelf
  ```

## Installation et lancement

```bash
bun install
bun run fetch:ffmpeg   # télécharge les sidecars ffmpeg/ffprobe du target courant (gitignorés)
bun run tauri dev      # application desktop complète
```

Autres commandes :

```bash
bun run dev       # front Astro seul sur http://localhost:3000
bun run build     # build web dans dist/
bun run tauri build
bun run lint
bun run typecheck
bun run format
cargo test --manifest-path src-tauri/Cargo.toml
```

> `bun run fetch:ffmpeg` place les binaires dans `src-tauri/binaries/` (ignoré par Git) pour le triple Rust courant : Linux/Windows/macOS, x64/arm64. Les sidecars sont déclarés dans `tauri.conf.json` (`bundle.externalBin`).

## Fournisseurs IA

Le projet utilise une API **compatible OpenAI** avec deux profils seedés, dans cet ordre :

### 1. Priorité — passerelle FreeLLMAPI (compatible OpenAI)

- **Base URL** : `https://ia-freellmapi.applix.fr/v1` (en local, remplaçable par `http://localhost:3001/v1` dans Réglages).
- **Clé** : clé `freellmapi-…` saisie dans **Réglages → Fournisseurs IA** (champ masqué), stockée dans le **keyring OS** ; jamais dans les projets, exports, SQLite, logs ou DebugPanel.
- **Modèle par défaut** : `auto` (ou `auto:smart`, `auto:fast`, `auto:cheap`, `auto:reliable`, `auto:balanced`, `auto:<profil>`).
- **Endpoints** :
  - `POST /v1/chat/completions` — texte, JSON structuré (`genai` + `ServiceTargetResolver`), tool calling.
  - `GET /v1/models` — test de connexion et validation des modèles.
  - `POST /v1/images/generations` — images (champ `image` pour les références personnages).
  - `POST /v1/audio/speech` — synthèse vocale avec cache par hash et durée exacte ffprobe.
  - `GET /v1/docs` et `GET /v1/openapi.json` — documentation OpenAPI.

### 2. Secours — OpenRouter

- **Base URL** : `https://openrouter.ai/api/v1`
- **Chat** : `POST /chat/completions` avec `openrouter/auto` (JSON structuré supporté).
- **Images** : `POST /images` avec `google/gemini-2.5-flash-image` (`aspect_ratio`, `resolution`, `response_format`, `input_references`).
- **TTS** : `POST /audio/speech` avec `fish-audio/s3-pro:free` (mp3/pcm) ; les voix OpenAI génériques (`nova`, `alloy`, `shimmer`, etc.) sont ignorées pour OpenRouter afin de laisser le modèle utiliser sa voix par défaut ou une voix spécifique.
- **Catalogues** : `GET /models` est complété par `GET /images/models` et `GET /audio/speech/models` pour valider les modèles dédiés.
- Utilisé automatiquement si FreeLLMAPI est indisponible ou en erreur, ou choisi explicitement comme provider du projet.

### Clés API et secrets

- Stockage principal : keyring OS (`keyring` : Secret Service Linux, Keychain macOS, Credential Manager Windows), service `story-creator`, entrée par identifiant de provider.
- Fallback développement : `STORY_CREATOR_API_KEY_<ID_PROVIDER>` (caractères non alphanumériques remplacés par `_`), par exemple `STORY_CREATOR_API_KEY_FREELLMAPI` ou `STORY_CREATOR_API_KEY_OPENROUTER`.
- Aucune clé n’est stockée dans SQLite, les manifests, les exports ZIP, les logs ou les événements du DebugPanel (`trackedInvoke` masque `apiKey`, `password`, `secret`, `token`, `authorization`).
- Supprimer une clé du keyring l’efface immédiatement ; une variable d’environnement définie reste prioritaire en développement.

### Styles, cohérence des prompts et voix

- Presets de styles intégrés (peinture africaine cinématographique, photoréaliste, estampe, aquarelle, animation 2D) avec phrase de style + suffixe anti-anachronisme/filigrane, éditables dans **Réglages → Styles**.
- Constructeur de prompt (`prompt_build_image`) injectant automatiquement les descriptions stables des personnages et des lieux à chaque scène.
- Profils de voix françaises seedés (`nova`/`alloy`/`shimmer`, `model: "auto"`) + catalogue de voix ; synthèse via `/audio/speech` avec cache disque et durée exacte ffprobe.
- Images retournées en JPEG/PNG converties en PNG canonique côté pipeline ; reprises et cache par hash.

## Documentation

- [docs/USER_GUIDE.md](docs/USER_GUIDE.md) — guide utilisateur, dépannage, presets plateformes, modèle de données.
- [docs/LICENSES.md](docs/LICENSES.md) — licence MIT, sidecars Piper/ffmpeg, voix CC-BY/CC0 et dépendances.
- [docs/TTS_OFFLINE.md](docs/TTS_OFFLINE.md) — benchmark et choix du TTS local (Piper siwis), prononciation.
- [docs/LOGO.md](docs/LOGO.md) — pipeline du logo et des icônes.
- [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) — audit sécurité et risques résiduels.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) et [docs/IPC.md](docs/IPC.md) — architecture et contrat IPC.

## Architecture en bref

```
src/                         Front Astro + React (pages, composants, hooks)
├── pages/                   index, wizard, studio, settings
├── components/              dashboard projets, assistant, studio, réglages, job queue, aperçus
├── hooks/                   état et actions (projets, scénario, storyboard, jobs, rendu, voix…)
└── lib/ipc/                 Types et services Tauri typés (via trackedInvoke)
src-tauri/
├── migrations/              0001_init … 0007_phase7 (SQLite versionné)
    ├── local_tts.rs         TTS local Piper : catalogue/hash/téléchargement des voix, synthèse WAV
    ├── pronunciation.rs     Lexique de prononciation par projet (orthographique / IPA)
└── src/
    ├── lib.rs               Démarrage Tauri, plugins, état applicatif, commandes IPC
    ├── db.rs                SQLite + migrations versionnées
    ├── storage.rs           Projets, manifeste JSON, export/import ZIP, archivage, nettoyage
    ├── security.rs          Validation IDs/chemins/SSRF/settings/archive/confidentialité
    ├── jobs.rs              File de jobs persistante (progression, logs, annulation, retry, reprise)
    ├── binaries.rs          Diagnostic ffmpeg/ffprobe + encodeurs H.264 (logiciels et matériels)
    ├── secrets.rs           Clés API via keyring OS + fallback variables d'environnement
    ├── providers.rs         Profils OpenAI-like, catalogues, test, texte via genai, fallback
    ├── presets.rs           Styles, lieux, profils de voix et catalogue TTS
    ├── prompts.rs           Constructeur de prompt cohérent (style + personnages + lieux)
    ├── images.rs            Génération d'images multi-adaptateurs, cache, retries, concurrence 3
    ├── tts.rs               Synthèse vocale : provider local Piper et cloud /audio/speech, cache, durée ffprobe
    ├── script.rs            Découpage LLM, édition épisodes/scènes/lignes
    ├── storyboard.rs        Plans, prompts, regénération d'images, focus 9:16
    ├── voice.rs             Voix off canonique par ligne + timings
    ├── soundtrack.rs        Nappe/musique, ducking, loudnorm -16 LUFS
    ├── subtitles.rs         Styles ASS, polices, safe zones, génération .ass
    ├── platform.rs          Presets plateformes, animations, overrides de scènes
    ├── render.rs            Moteur ffmpeg : Ken Burns/xfade, ASS, mix, H.264/AAC, aperçu
    ├── qa.rs                QA ffprobe/frames/black/freeze/silence/revue
    ├── review.rs            Planches contact et revue visuelle
    ├── tauri plugins        single-instance, dialog, notification, updater, opener, log
    └── commands/            Commandes par domaine (projects, dialog, jobs, settings, providers,
                             media, storyboard, render, notifications, updater, etc.)
scripts/fetch-ffmpeg.mjs     Téléchargement des sidecars ffmpeg/ffprobe
```

- Données : `story-creator.db` + `projects/<id>/` (`manifest.json`, `media/img`, `media/audio`, `out`, `cache`) dans le dossier app data.
- Écrans :
  - `/` : dashboard projets.
  - `/wizard` : assistant de création.
  - `/studio` : atelier unique de production (bible, médias, scénario, voix + lexique, storyboard, animations, sous-titres, bande son, rendu/file de jobs).
  - `/settings` : fournisseurs, styles, voix, préférences, diagnostics, échantillons, notifications, mises à jour.
- Instance unique : une seconde ouverture réactive la fenêtre existante.
- Mises à jour signées : paire de clés stockée hors dépôt dans `~/.tauri/story-creator.key` et `~/.tauri/story-creator.key.pub` (génération : `bunx tauri signer generate -w ~/.tauri/story-creator.key --ci`) ; clé publique dans `plugins.updater.pubkey`, clé privée dans le secret GitHub `TAURI_SIGNING_PRIVATE_KEY` (ne jamais la committer). En local : `TAURI_SIGNING_PRIVATE_KEY_PATH=~/.tauri/story-creator.key`. Le workflow release publie les artefacts `.sig` et `latest.json` ; l’application ne vérifie une mise à jour que depuis **Réglages → Mises à jour**.
- DebugPanel (dev uniquement, `src/dev/debug-panel.tsx` chargé par import dynamique, `Ctrl/Cmd + D`) : appels IPC et événements runtime, avec redaction des secrets ; absent du bundle de production.

## Tests et vérifications

```bash
bun run lint
bun run typecheck
bun test
bun run build
# prérequis : bun run fetch:ffmpeg (sidecars ffmpeg/ffprobe)
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets --locked
CARGO_PROFILE_DEV_DEBUG=0 cargo test --manifest-path src-tauri/Cargo.toml --locked -j 1
cargo audit --file src-tauri/Cargo.lock
```

- Suite frontend : **18 tests** `bun test` (formatage, redaction des secrets, messages d'erreur IPC, hooks IPC `useProjects`/`useScriptEditor`/`useStoryboard`/`useJobs`/`useRender`, parcours wizard/storyboard/fournisseurs avec happy-dom + Testing Library).
- Suite Rust : **73 tests** + **7 smoke tests réseau ignorés** (migrations, stockage/export/import, jobs/annulation effective, binaires, providers/fallback/genai, presets/prompts, TTS cloud et **local Piper factice**, lexique de prononciation, téléchargement/reprise/hash des voix, images, bible, scénario, storyboard, voix off cache/reprise, bibliothèque, lots d’images, mixage audio, revue, plateformes/animations, ASS/safe zones, **golden render** + 4 plateformes 1080×1920 + QA étendue + aperçu, sécurité, archivage/overview, dialogues natifs).
- Smoke tests réels optionnels :

  ```bash
  STORY_CREATOR_API_KEY_FREELLMAPI=... cargo test --manifest-path src-tauri/Cargo.toml \
    real_freellmapi -- --ignored
  STORY_CREATOR_API_KEY_OPENROUTER=... cargo test --manifest-path src-tauri/Cargo.toml \
    real_openrouter -- --ignored
  ```

  Les smoke OpenRouter couvrent chat JSON structuré + validation des catalogues, image 9:16 et TTS avec profil de voix basculé sur OpenRouter.

- La CI `.github/workflows/ci.yml` tourne sur `push` (master) et `pull_request` : lint, typecheck, `bun test`, build front, `cargo fmt --check`, `cargo clippy`, `cargo test --locked` et build Tauri Linux avec sidecars.
- Le workflow `.github/workflows/release.yml` (tags `v*` ou dispatch manuel) télécharge les sidecars ffmpeg/ffprobe pour chaque cible, vérifie leur présence/encodeurs H.264, crée une release draft, signe les artefacts avec `TAURI_SIGNING_PRIVATE_KEY` / `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, publie `latest.json` (Linux AppImage/deb/rpm, Windows NSIS, macOS app+dmg) et ajoute l’exécutable portable Windows.
- Checklist manuelle restante (secrets GitHub, tests OS réels, notifications, mises à jour) : [A_FAIRE.md](A_FAIRE.md).

## Sécurité et limites connues

- CSP stricte, `withGlobalTauri: false`, capabilities minimales, validation centralisée des chemins/URLs/archives, protection SSRF/DNS, dialogues et notifications encapsulés côté Rust. `tauri-plugin-mcp-bridge` est enregistré uniquement en debug (`127.0.0.1:9223`) pour l'automatisation de test ; rapport détaillé dans [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md).
- Pas de STT/Whisper embarqué : les timings de sous-titres viennent des lignes TTS.
- TTS hors ligne : Piper (sidecar GPL) + voix FR CC-BY/CC0 téléchargées à la demande ; le binaire `piper` doit être installé ou configuré (`piper_path` / `STORY_CREATOR_PIPER_PATH`).
- L’annulation d’un job de rendu arrête désormais le processus ffmpeg (SIGTERM puis SIGKILL) et supprime le MP4 partiel ; les autres jobs restent coopératifs.
- La détection de filigrane QA s’appuie sur les marqueurs de revue visuelle, pas sur de la vision par ordinateur.
- La résolution DNS est contrôlée avant requête mais reqwest résout à nouveau (risque résiduel de rebinding DNS).
