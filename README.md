# Story Creator

Application desktop autonome (**Tauri 2** + **Astro 7 / React 19** + **Rust**) pour transformer un récit ou un conte en épisodes vidéo courts au format vertical 9:16, prêts pour TikTok, YouTube Shorts, Instagram Reels et Facebook Reels.

Le projet est **local-first** : les projets, médias et l'état de l'application restent sur la machine (SQLite + fichiers dans le dossier de données applicatif). L'application embarque `ffmpeg` et `ffprobe` ; aucune installation système n'est nécessaire pour produire une vidéo.

## État du projet

- **Phase 0 — Cadrage & architecture** : terminée.
- **Phase 1 — Fondations Tauri** : terminée (stockage SQLite + fichiers, IPC typé, file de jobs persistante, sidecars ffmpeg).
- **Phase 2 — Fournisseurs IA** : terminée (`genai` + profils OpenAI-like, clés dans le keyring OS + fallback env, presets de styles/prompts cohérents, TTS français `/audio/speech`, génération d'images avec cache/retries/concurrence 3).
- **Phase 3 — Moteur narratif & storyboard** : terminée (bible projet personnages/lieux/ton/époque/palette, découpage LLM en épisodes/scènes/lignes, storyboard `ceil(durée/3,6 s)` avec mapping scène→image→durée, édition manuelle auto-sauvegardée, regénération ligne/prompt/image, focus de recadrage 9:16, invalidation des images lors des changements de bible).
- **Phase 4 — Production média** : terminée (voix off ligne par ligne `<ep>-<NN>.wav` avec cache/reprise/timings, bibliothèque de médias locaux avec favoris/aperçu/suppression sûre/remplacement d'image, génération d'images par lots de 3 `<ep>-<NN>.png` avec reprise et timeouts, bande son nappe synthétique/musique/ducking/loudnorm -16 LUFS + aperçu, planches contact et revue visuelle avec marqueurs et regénération).
- **Phase 5 — Montage & plateformes** : terminée (sous-titres ASS PlayRes réel + safe zones + découpage 42 caractères/2 lignes, presets plateformes TikTok/Shorts/Reels/Facebook 1080×1920 H.264/AAC 8 Mb/s faststart, animations/transitions/overlays avec 4 templates prévisualisables, moteur ffmpeg Ken Burns/xfade/mix audio, 4 exports par épisode et QA automatique ffprobe + frames clés + revue).
- **Plugins desktop** : instance unique (focus de la fenêtre existante), dialogues natifs (import texte/zip/média/musique, export projet, choix des binaires), notifications système natives (fins de traitement en arrière-plan + test dans Réglages), mises à jour **manuelles uniquement** via `tauri-plugin-updater` signées et publiées par le workflow release.
- **Qualité de rendu** : QA automatique ffprobe + frames clés + détection de plans noirs/images figées/silences, encodeurs H.264 matériels sondés et utilisés en priorité avec repli logiciel.
- **Phase 6 — UI de production** : terminée (dashboard multi-projets avec jaquettes/statuts/recherche/archivage/import texte ou zip, assistant de création en 5 étapes avec estimations et confirmations, écran Storyboard & rendu avec éditeur visuel, aperçus audio/vidéo, file de jobs et logs, Réglages complets avec langue/thème, presets plateformes, diagnostics système et échantillons chat/image/TTS).
- **Phases suivantes** : qualité/CI, packaging multi-plateformes et docs finales (voir [docs/ROADMAP.md](docs/ROADMAP.md)).

Documentation :

- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) — cahier des charges fonctionnel et parcours UX.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture, modèle de données, stockage, jobs, binaires.
- [docs/IPC.md](docs/IPC.md) — contrat des commandes Tauri et événements.
- [docs/ROADMAP.md](docs/ROADMAP.md) — phases et tâches détaillées.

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

Le projet utilise une API **compatible OpenAI**. Deux fournisseurs sont prévus, dans cet ordre :

### 1. Priorité — passerelle locale FreeLLMAPI (compatible OpenAI)

- **Base URL** : `https://ia-freellmapi.applix.fr/v1` (passerelle FreeLLMAPI distante ; en local, remplacer par `http://localhost:3001/v1` dans Réglages)
- **Clé** : clé unifiée `freellmapi-…` récupérée dans la page **Keys** du dashboard. Elle est saisie dans **Réglages → Fournisseurs IA** (champ masqué) et stockée dans le **keyring OS** ; jamais dans les projets, exports, base SQLite, logs ou DebugPanel.
- **Modèle par défaut** : `auto` (suit la chaîne de fallback active de la passerelle). On peut aussi forcer un profil : `auto:smart`, `auto:fast`, `auto:cheap`, `auto:reliable`, `auto:balanced`, ou `auto:<nom-du-profil>`.
- **Endpoints utilisés** :
  - `POST /v1/chat/completions` — texte, sorties structurées JSON (`genai` avec `ServiceTargetResolver`), tool calling.
  - `GET /v1/models` (et `?execution_status=ready`) — test de connexion et validation des modèles configurés.
  - `POST /v1/images/generations` — images (champ `image` pour les références personnages, extension FreeLLMAPI).
  - `POST /v1/audio/speech` — synthèse vocale française (voix + instructions configurables, cache par hash, durée exacte via ffprobe).
  - `GET /v1/docs` et `GET /v1/openapi.json` — visionneuse OpenAPI interactive.
- **Notes d'intégration** :
  - En streaming, chaque flux se termine par un chunk d'usage avec `choices: []` (à ignorer côté client).
  - Les images peuvent être envoyées en `image_url` (`data:` base64 ou URL https) ; le routeur choisit un modèle compatible vision.
  - `GET /v1/models?execution_status=ready` permet de ne proposer dans l'UI que les modèles exécutables immédiatement (`ready`, `needsKey`, `exhausted`).
  - Les erreurs (401/402/429/5xx, réseau) déclenchent le retry/backoff puis le fallback vers le provider suivant.

### 2. Secours — OpenRouter

- **Base URL** : `https://openrouter.ai/api/v1`
- Même format compatible OpenAI (`/chat/completions`, `/images`, `/audio/speech`).
- Utilisé automatiquement lorsque la passerelle locale est indisponible ou renvoie une erreur, ou choisi explicitement dans le profil fournisseur du projet (`project_set_provider`).
- Pour les images, l'adaptateur OpenRouter appelle `POST /v1/images` avec `aspect_ratio`, `resolution`, `response_format` (`url`/`b64_json`) et `input_references` pour la cohérence des personnages ; l'adaptateur standard appelle `POST /v1/images/generations`.
- Clé API stockée dans le keyring OS ; en développement, fallback possible via variable d'environnement (voir ci-dessous).

### Clés API et secrets

- Stockage principal : keyring OS (`keyring` crate : Secret Service Linux, Keychain macOS, Credential Manager Windows), service `story-creator`, entrée par identifiant de provider.
- Fallback développement documenté : `STORY_CREATOR_API_KEY_<ID_PROVIDER>` (caractères non alphanumériques remplacés par `_`), par exemple `STORY_CREATOR_API_KEY_FREELLMAPI` ou `STORY_CREATOR_API_KEY_OPENROUTER`.
- Aucune clé n'est stockée dans SQLite, les manifests, les exports zip, les logs ou les événements du DebugPanel (`trackedInvoke` masque les champs `apiKey`, `password`, `secret`, `token`, `authorization`).
- Supprimer une clé du keyring l'efface immédiatement (pas de cache) ; une variable d'environnement restée définie reste prioritaire en développement.

### Styles, cohérence des prompts et voix

- Presets de styles intégrés (peinture africaine cinématographique, photoréaliste, estampe, aquarelle, animation 2D) avec phrase de style fixe + suffixe anti-anachronisme/filigrane, éditables dans **Réglages → Styles**.
- Constructeur de prompt (`prompt_build_image`) qui injecte automatiquement les descriptions stables des personnages et des lieux (table `locations`) à chaque scène, garantissant la cohérence d'un épisode à l'autre.
- Presets de voix françaises seedés (voix `nova`/`alloy`/`shimmer` via `model: "auto"` FreeLLMAPI) + catalogue de voix disponibles ; synthèse via `/audio/speech` (`model: "auto"`, `voice`, `response_format: "wav"`) avec cache disque et durée exacte ffprobe. Pour les médias, FreeLLMAPI route avec `model: "auto"` vers ses fournisseurs activés (images retournées en JPEG/PNG converties en PNG canonique côté pipeline).

En développement, les profils fournisseurs sont des lignes de `provider_configs` (nom, `base_url`, `kind`, modèles/capacités, priorité, activé, défaut) ; FreeLLMAPI a la priorité 10 et OpenRouter la priorité 20. **Aucune clé API n'est stockée en base, dans les manifests ou dans les exports**.

## Architecture en bref

```
src/                         Front Astro + React (pages, composants, hooks)
└── lib/ipc/                 Types et services Tauri typés (via trackedInvoke)
src-tauri/
├── migrations/0001_init.sql Schéma SQLite initial (projets, épisodes, scènes, lignes, assets, jobs…)
└── src/
    ├── lib.rs               Démarrage Tauri, état applicatif, commandes IPC
    ├── db.rs                SQLite + migrations versionnées
    ├── storage.rs           Projets, manifeste JSON, export/import zip, nettoyage
    ├── jobs.rs              File de jobs persistante (progression, logs, annulation, retry, reprise)
    ├── binaries.rs          Résolution et diagnostic ffmpeg/ffprobe + encodeurs H.264 + durée audio
    ├── secrets.rs           Clés API via keyring OS + fallback variables d'environnement
    ├── providers.rs         Profils OpenAI-like, test/validation des modèles, texte via genai, fallback
    ├── presets.rs           Styles, lieux, profils de voix et catalogue TTS français
    ├── prompts.rs           Constructeur de prompt cohérent (style + personnages + lieux)
    ├── images.rs            Génération d'images multi-adaptateurs, cache, retries, concurrence 3
    ├── tts.rs               Synthèse vocale /audio/speech, cache par hash, durée ffprobe
    ├── ai_http.rs           Client HTTP partagé (timeout, retries/backoff, erreurs normalisées)
    └── commands/            Commandes par domaine (projects, jobs, settings, providers, styles, media)
scripts/fetch-ffmpeg.mjs     Téléchargement des sidecars ffmpeg/ffprobe
```

- Données : `story-creator.db` + `projects/<id>/` (`manifest.json`, `media/img`, `media/audio`, `out`, `cache`) dans le dossier app data.
- Écran `/studio` : création/selection de projet, texte source, bible (personnages, lieux, ton, époque, palette, style), bibliothèque de médias (import local sans IA, favoris, aperçu, suppression sûre), scénario éditable (épisodes/scènes/lignes, réordonnancement, ajout/suppression, regénération LLM d'une ligne), voix off de l'épisode (cache/reprise/timings) et storyboard par épisode (mapping scène→image→durée, génération d'images manquantes par lots de 3, prompts éditables, regénération prompt/image, remplacement par média importé, focus 9:16, revue visuelle + planche contact), bande son (nappe synthétique/musique, ducking, volumes, loudnorm -16 LUFS, aperçu audio et mix), sous-titres ASS, animations/transitions prévisualisables et rendu multi-plateformes avec QA automatique (ffprobe, frames clés, avertissements/erreurs).
- Écran `/settings` : fournisseurs IA + clés masquées + test de connexion, styles, voix off, notifications système (activation + test), mises à jour manuelles (vérification/installation à la demande, aucune auto), diagnostic ffmpeg/ffprobe et chemins personnalisés.
- Instance unique : une seconde ouverture réactive la fenêtre existante au lieu de lancer un doublon.
- Mises à jour signées : `bunx tauri signer generate -w updater.key` pour la paire de clés ; la clé publique va dans `plugins.updater.pubkey`, la clé privée dans le secret GitHub `TAURI_SIGNING_PRIVATE_KEY` (ne jamais la committer). Le workflow release publie les artefacts `.sig` et `latest.json` ; l'application ne vérifie une mise à jour que depuis **Réglages → Mises à jour**.
- DebugPanel (dev, `Ctrl/Cmd + D`) : appels IPC et événements runtime, avec redaction des secrets.
