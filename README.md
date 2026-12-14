# Story Creator

Application desktop autonome (**Tauri 2** + **Astro 7 / React 19** + **Rust**) pour transformer un récit ou un conte en épisodes vidéo courts au format vertical 9:16, prêts pour TikTok, YouTube Shorts, Instagram Reels et Facebook Reels.

Le projet est **local-first** : les projets, médias et l'état de l'application restent sur la machine (SQLite + fichiers dans le dossier de données applicatif). L'application embarque `ffmpeg` et `ffprobe` ; aucune installation système n'est nécessaire pour produire une vidéo.

## État du projet

- **Phase 0 — Cadrage & architecture** : terminée.
- **Phase 1 — Fondations Tauri** : terminée (stockage SQLite + fichiers, IPC typé, file de jobs persistante, sidecars ffmpeg).
- **Phases suivantes** : fournisseurs IA, moteur narratif/storyboard, production média, montage, UI studio, packaging (voir [docs/ROADMAP.md](docs/ROADMAP.md)).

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

- **Base URL** : `http://localhost:3001/v1`
- **Clé** : clé unifiée `freellmapi-…` récupérée dans la page **Keys** du dashboard (stockée dans le keyring OS à partir de la Phase 2, jamais dans les projets, exports ou logs).
- **Modèle par défaut** : `auto` (suit la chaîne de fallback active de la passerelle). On peut aussi forcer un profil : `auto:smart`, `auto:fast`, `auto:cheap`, `auto:reliable`, `auto:balanced`, ou `auto:<nom-du-profil>`.
- **Endpoints utiles** :
  - `POST /v1/chat/completions` — texte, sorties structurées, streaming, tool calling.
  - `GET /v1/models` et `GET /v1/models?execution_status=ready` — catalogue et modèles réellement appelables.
  - `POST /v1/images/generations` — images (et édition d'image via le champ `image`).
  - `POST /v1/audio/speech` — synthèse vocale.
  - `GET /v1/docs` et `GET /v1/openapi.json` — visionneuse OpenAPI interactive.
- **Notes d'intégration** :
  - En streaming, chaque flux se termine par un chunk d'usage avec `choices: []` (à ignorer côté client).
  - Les images peuvent être envoyées en `image_url` (`data:` base64 ou URL https) ; le routeur choisit un modèle compatible vision.
  - `GET /v1/models?execution_status=ready` permet de ne proposer dans l'UI que les modèles exécutables immédiatement (`ready`, `needsKey`, `exhausted`).
  - Les erreurs du fournisseur doivent déclencher le fallback vers OpenRouter si configuré.

### 2. Secours — OpenRouter

- **Base URL** : `https://openrouter.ai/api/v1`
- Même format compatible OpenAI (`/chat/completions`, `/images`, `/audio/speech`).
- Utilisé automatiquement lorsque la passerelle locale est indisponible ou renvoie une erreur, ou choisi explicitement dans le profil fournisseur du projet.
- Clé API stockée dans le keyring OS (Phase 2) ; surcharge possible par variables d'environnement en développement uniquement.

En développement, les profils fournisseurs sont des lignes de `provider_configs` (nom, `base_url`, modèles/capacités, défaut) ; **aucune clé API n'est stockée en base, dans les manifests ou dans les exports**. Les secrets passent par le keyring OS (Phase 2).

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
    ├── binaries.rs          Résolution et diagnostic ffmpeg/ffprobe + encodeurs H.264
    └── commands/            Commandes par domaine (projects, jobs, settings)
scripts/fetch-ffmpeg.mjs     Téléchargement des sidecars ffmpeg/ffprobe
```

- Données : `story-creator.db` + `projects/<id>/` (`manifest.json`, `media/img`, `media/audio`, `out`, `cache`) dans le dossier app data.
- Écran `/settings` : diagnostic ffmpeg/ffprobe et chemins personnalisés.
- DebugPanel (dev, `Ctrl/Cmd + D`) : appels IPC et événements runtime.
