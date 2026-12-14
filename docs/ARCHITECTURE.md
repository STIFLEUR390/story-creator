# Architecture — Story Creator

Application desktop Tauri 2 : front Astro 7 + React 19 + Tailwind/shadcn, backend Rust. Base de données SQLite locale, médias en fichiers, aucune dépendance cloud pour fonctionner (hors appels explicites aux fournisseurs IA configurés par l'utilisateur).

## 1. Découpage en modules

### Frontend (`src/`)

| Chemin | Rôle |
| --- | --- |
| `src/pages/` | Routes Astro (`/`, `/settings`). |
| `src/components/` | UI React (dashboard existant, diagnostic Réglages). |
| `src/lib/tauri.ts` | `trackedInvoke` / `trackedEmit` : seul point d'appel Tauri, journalisé dans le DebugPanel. |
| `src/lib/ipc/` | Contrat IPC côté front : types miroir, client et services par domaine (`projects.ts`, `jobs.ts`, `settings.ts`). |
| `src/hooks/` | Hooks typés consommant les services IPC (`use-projects`, `use-jobs`, `use-binaries-diagnostic`). |

Règle : aucun composant n'appelle `invoke` directement ; il passe par un service de `src/lib/ipc/`.

### Backend Rust (`src-tauri/src/`)

| Module | Rôle |
| --- | --- |
| `lib.rs` | Démarrage Tauri : ouverture DB/migrations, montage `AppState`, reprise des jobs, enregistrement des commandes. |
| `state.rs` | `AppState` partagé : connexion SQLite (`Arc<Mutex<Connection>>`), chemins de stockage, `JobManager`. |
| `db.rs` | Ouverture SQLite, `PRAGMA foreign_keys`, migrations versionnées (`user_version`). |
| `storage.rs` | Projets, arborescence projet, manifeste JSON, export/import zip, nettoyage des orphelins, settings clé/valeur. |
| `jobs.rs` | File de jobs persistante, pool de workers, progression, logs, annulation, retry, reprise au démarrage. |
| `binaries.rs` | Résolution et diagnostic des sidecars ffmpeg/ffprobe (versions, encodeurs H.264). |
| `models.rs` | Types serde partagés (`Project`, `Job`, `JobLog`, `BinariesDiagnostic`, etc.). |
| `error.rs` | `ApiError { code, message }` sérialisable pour toutes les commandes. |
| `commands/` | Commandes Tauri par domaine (`projects`, `jobs`, `settings`) avec validation des entrées. |

Domaines IPC prévus par la roadmap : `projects`, `providers`, `script`, `storyboard`, `media`, `render`, `settings`. Les commandes des phases ultérieures viendront s'ajouter dans `commands/` en respectant le même contrat (`docs/IPC.md`).

### Dépendances Rust principales

`tauri` 2, `rusqlite` (SQLite bundlé), `serde`/`serde_json`, `zip`, `uuid`, `chrono`, `log` + `tauri-plugin-log`.

## 2. Stockage local-first

### Emplacements

Tout est sous le dossier app data de Tauri (`app.path().app_data_dir()`), par exemple :

```
<app_data_dir>/
├── story-creator.db            # catalogue SQLite (métadonnées, jobs, settings)
└── projects/
    └── <project-id>/
        ├── manifest.json       # manifeste versionné du projet
        ├── media/
        │   ├── img/            # images générées/importées (PNG, JPG…)
        │   └── audio/          # voix off, musique (WAV, MP3…)
        ├── out/                # vidéos rendues et sous-titres
        └── cache/              # fichiers temporaires régénérables
```

### Séparation métadonnées / médias

- **SQLite** : toutes les métadonnées relationnelles et l'état applicatif (projets, épisodes, scènes, lignes, personnages, presets, assets, profils de voix, profils fournisseurs, jobs, logs, settings). Aucun blob binaire dans la base.
- **Fichiers** : les médias sont référencés dans `assets.relative_path` par un chemin **relatif au dossier projet** (séparateur `/`), jamais par un chemin absolu.
- Les assets peuvent être supprimés/recréés sans casser la base ; le nettoyage des orphelins supprime les dossiers projet inconnus et les fichiers de `media/` non référencés dans `assets`.

### Migrations

- Migrations SQL embarquées dans `src-tauri/migrations/` (ex. `0001_init.sql` pour la Phase 0/1).
- Tableau `MIGRATIONS` dans `db.rs` ; application dans une transaction par version et `PRAGMA user_version`.
- Une base plus récente que l'application est refusée avec une erreur explicite.
- Migrations idempotentes (relancer ne réapplique pas une version déjà appliquée).

### Manifeste JSON versionné

`projects/<id>/manifest.json` est écrit de façon atomique (fichier temporaire + renommage) à chaque création/mise à jour/duplication/import :

```json
{
  "format": "story-creator-project",
  "formatVersion": 1,
  "project": {
    "id": "uuid",
    "name": "Nom du projet",
    "description": null,
    "language": "fr",
    "sourceText": null,
    "stylePresetId": null,
    "platformPresetId": null,
    "voiceProfileId": null,
    "createdAt": "…",
    "updatedAt": "…"
  },
  "data": {
    "voiceProfiles": [],
    "episodes": [],
    "characters": [],
    "assets": [],
    "scenes": [],
    "lines": []
  }
}
```

`data` embarque les lignes projet-scoped (voix, épisodes, personnages, assets, scènes, lignes) avec leurs identifiants ; à l'import et à la duplication, tous les identifiants sont régénérés et les références croisées (épisode, scène, personnage, asset, profil de voix) sont remappées.

### Export / import zip

- **Export** (`project_export_zip`) : archive contenant `manifest.json` et le dossier `media/` (les dossiers `cache/` et `out/` sont exclus car régénérables/volumineux). Les chemins restent relatifs.
- **Import** (`project_import_zip`) : validation du format et de la version du manifeste, rejet des chemins dangereux (`..`, absolus), extraction dans un nouveau dossier avec un nouvel identifiant de projet, insertion en base, nettoyage du dossier en cas d'échec.
- Aucune clé API n'est stockée dans les projets, le manifeste ou les archives.

## 3. Modèle de données

Schéma SQL de référence : `src-tauri/migrations/0001_init.sql`. Toutes les dates sont des chaînes ISO-8601 UTC.

```
projects 1──N episodes 1──N scenes 1──N lines
   │              └──N lines          │
   │                                   └── speaker_character_id → characters
   ├──N characters ── voice_profile_id → voice_profiles
   ├──N assets
   ├──N voice_profiles ── provider_id → provider_configs
   ├── style_preset_id → style_presets
   ├── platform_preset_id → platform_presets
   └──N jobs 1──N job_logs

settings (clé/valeur globale)
```

| Entité | Rôle | Points clés |
| --- | --- | --- |
| `projects` | Projet narratif | `language` (défaut `fr`), `source_text`, références style/plateforme/voix. |
| `episodes` | Épisodes d'un projet | numéro unique par projet, titre, résumé, durée estimée. |
| `scenes` | Scènes d'un épisode | position, description, `image_prompt`. |
| `lines` | Lignes de narration | texte, position, scène, personnage, asset audio, durée exacte. |
| `characters` | Personnages / bible projet | description et marqueurs visuels réutilisés dans les prompts. |
| `style_presets` | Presets narratifs/visuels | `prompt_prefix`, `prompt_suffix`, builtin. |
| `platform_presets` | Presets plateformes | format, fps, durées min/max, safe zones et métadonnées JSON. |
| `assets` | Médias du projet | type, chemin relatif, mime, taille, durée, dimensions, hash, métadonnées. |
| `voice_profiles` | Profils de voix off | fournisseur, modèle, voix, langue, instructions, paramètres JSON. |
| `provider_configs` | Fournisseurs OpenAI-like | nom, `base_url`, modèles/capacités JSON, défaut. **Jamais de clé API.** |
| `jobs` / `job_logs` | File de tâches longues | type, état, progression, payload/résultat JSON, erreur, logs horodatés. |
| `settings` | Réglages globaux clé/valeur | ex. `ffmpeg_path`, `ffprobe_path`. |

## 4. Flux applicatif : projet → scénario → voix/images → montage → rendu

1. **Projet** : l'utilisateur crée un projet (ou importe une archive). SQLite stocke les métadonnées, le dossier projet et `manifest.json` sont créés.
2. **Scénario** (Phase 3) : via `genai`, le texte source est découpé en épisodes, scènes et lignes ; les lignes et prompts sont persistés dans SQLite. La bible projet (personnages, lieux, style) enrichit les prompts.
3. **Voix off** (Phase 4) : pour chaque ligne, appel TTS compatible OpenAI, fichier audio écrit dans `media/audio/`, asset créé, durée exacte mesurée par ffprobe, cache par hash pour ne régénérer que le modifié.
4. **Images** (Phase 3–4) : le storyboard calcule les images par durée audio, génère les prompts (style + description + contraintes) et appelle l'API d'images ; fichiers dans `media/img/`, assets créés.
5. **Montage** (Phase 5) : génération des sous-titres ASS, concaténation/animations ffmpeg avec la voix et la musique, sortie dans `out/` (1080×1920, H.264 + AAC, faststart).
6. **Rendu & export** : chaque rendu est un job persistant (`queued` → `running` → `done`/`error`/`cancelled`) avec progression/logs émis vers l'UI ; le résultat pointe vers le fichier de sortie. Export zip du projet disponible pour sauvegarde/portabilité.

Tous les travaux longs passent par `JobManager` : l'UI n'attend jamais un traitement lourd sur le thread principal et peut annuler/réessayer.

## 5. Jobs longs

- `JobStatus` : `queued`, `running`, `done`, `error`, `cancelled`.
- `JobManager` : registre de handlers par type de job (`register_handler`), sémaphore de concurrence (4 par défaut), threads OS dédiés, `JobContext` fournissant `progress()`, `log()`, `cancelled()` / `check_cancelled()`.
- Persistance dans `jobs` / `job_logs`. Événements Tauri : `job://updated` (Job complet) et `job://log` (JobLog).
- `cancel` est coopératif : le handler vérifie `check_cancelled()` ; un job encore en attente passe immédiatement à `cancelled`.
- `retry` remet en file un job `error` ou `cancelled` en conservant type et payload.
- Au démarrage, `JobManager::recover()` remet les jobs `running` en `queued` et relance tous les jobs en attente.
- Les handlers concrets (TTS, images, rendu) seront enregistrés par les phases suivantes ; tant qu'un type n'a pas de handler, le job échoue proprement avec un message clair.

## 6. Binaires ffmpeg / ffprobe

- Décision : sidecars embarqués (`bundle.externalBin` dans `tauri.conf.json`) + fallback de développement configurable.
- `bun run fetch:ffmpeg` télécharge ffmpeg/ffprobe statiques pour le triple Rust courant dans `src-tauri/binaries/` (répertoire ignoré par Git). Supporte Linux (x64/arm64), Windows (x64/arm64), macOS (x64/arm64).
- Ordre de résolution (`binaries.rs`) :
  1. réglage `ffmpeg_path` / `ffprobe_path` (écran Réglages) ;
  2. variable d'environnement `STORY_CREATOR_FFMPEG_PATH` / `FFMPEG_PATH` (idem ffprobe) ;
  3. binaire à côté de l'exécutable (sidecar empaqueté) ;
  4. dossier `src-tauri/binaries/<outil>-<target-triple>` en développement ;
  5. `PATH` système (fallback).
- Un chemin configuré mais introuvable produit une erreur explicite (pas de fallback silencieux).
- Diagnostic (`settings_binaries_diagnostic`) : présence, chemin, source, version de chaque binaire, encodeurs H.264 disponibles (`libx264`, `libopenh264`, `h264_vaapi`), champ `ready` et liste d'erreurs. Exposé dans `/settings`.

## 7. Sécurité et robustesse

- Validation côté Rust de toutes les entrées de commandes (noms non vides, tailles, outils connus, clés de réglages bornées).
- Chemins d'archive contrôlés (pas de traversal), erreurs sérialisées `{ code, message }`.
- Aucune clé API dans SQLite, les manifests ou les exports ; le stockage keyring OS arrive en Phase 2.
- Écriture atomique des manifests ; rollback/suppression du dossier projet si l'import échoue ; transactions pour les migrations SQL.

## 8. Développement et vérification

- Prérequis : Bun ≥ 1.4, Node ≥ 22.23.4, Rust stable, dépendances système Tauri (Linux : `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`).
- `bun install` puis `bun run fetch:ffmpeg` avant `bun run tauri dev`.
- Vérifications : `cargo test --manifest-path src-tauri/Cargo.toml` (17 tests : migrations, stockage/export/import, jobs, binaires), `bun run lint`, `bun run typecheck`, `bun run build`.
