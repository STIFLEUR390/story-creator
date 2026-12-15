# Architecture — Story Creator

Application desktop Tauri 2 : front Astro 7 + React 19 + Tailwind/shadcn, backend Rust. Base de données SQLite locale, médias en fichiers, aucune dépendance cloud pour fonctionner (hors appels explicites aux fournisseurs IA configurés par l'utilisateur).

## 1. Découpage en modules

### Frontend (`src/`)

| Chemin             | Rôle                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/pages/`       | Routes Astro (`/`, `/wizard`, `/studio`, `/settings`).                                                                                                                             |
| `src/components/`  | UI React (dashboard existant, diagnostic Réglages).                                                                                                          |
| `src/lib/tauri.ts` | `trackedInvoke` / `trackedEmit` : seul point d'appel Tauri, journalisé dans le DebugPanel.                                                                   |
| `src/lib/ipc/`     | Contrat IPC côté front : types miroir, client et services par domaine (`projects.ts`, `jobs.ts`, `settings.ts`).                                             |
| `src/hooks/`       | 18 hooks typés consommant les services IPC (`use-projects`, `use-project-overview`, `use-jobs`, `use-binaries-diagnostic`, `use-providers`, `use-style-presets`, `use-voice-profiles`, `use-project-bible`, `use-script-editor`, `use-storyboard`, `use-media-library`, `use-voice-production`, `use-soundtrack`, `use-platforms`, `use-project-animation`, `use-subtitle-style`, `use-render`, `use-mobile`). |

Règle : aucun composant n'appelle `invoke` directement ; il passe par un service de `src/lib/ipc/`.

### Backend Rust (`src-tauri/src/`)

| Module          | Rôle                                                                                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib.rs`        | Démarrage Tauri : ouverture DB/migrations, montage `AppState`, reprise des jobs, enregistrement des commandes.                                                          |
| `state.rs`      | `AppState` partagé : connexion SQLite (`Arc<Mutex<Connection>>`), chemins de stockage, `JobManager`, client HTTP `reqwest`.                                             |
| `db.rs`         | Ouverture SQLite, `PRAGMA foreign_keys`, migrations versionnées (`user_version`), seed initial.                                                                         |
| `seed.rs`       | Seed unique et idempotent des providers (FreeLLMAPI priorité 10, OpenRouter priorité 20), styles, plateformes et voix françaises.                                       |
| `storage.rs`    | Projets, arborescence projet, manifeste JSON, export/import zip, nettoyage des orphelins, settings clé/valeur, chemins de cache.                                        |
| `jobs.rs`       | File de jobs persistante, pool de workers, progression, logs, annulation, retry, reprise au démarrage.                                                                  |
| `binaries.rs`   | Résolution et diagnostic des sidecars ffmpeg/ffprobe (versions, encodeurs H.264) et mesure de durée audio ffprobe.                                                      |
| `secrets.rs`    | Clés API dans le keyring OS + fallback `STORY_CREATOR_API_KEY_<ID>` en développement, sans cache.                                                                       |
| `providers.rs`  | Profils OpenAI-like, test de connexion/validation des modèles, texte via `genai` + `ServiceTargetResolver`, fallback par priorité.                                      |
| `presets.rs`    | CRUD styles, lieux, profils de voix ; catalogue de voix TTS françaises.                                                                                                 |
| `prompts.rs`    | Constructeur de prompt d'image cohérent (style + ton/époque/palette + personnages + lieux + contraintes), hash de prompt et rafraîchissement des prompts du storyboard. |
| `bible.rs`      | Bible de projet (ton, époque, palette, style), CRUD personnages ; mutations => prompts rafraîchis + manifeste synchronisé.                                              |
| `script.rs`     | Découpage LLM via `genai` (JSON schema épisodes/scènes/lignes) et édition manuelle (CRUD, réordonnancement, regénération de ligne).                                     |
| `storyboard.rs` | Calcul `N = ceil(durée/3,6 s)`, répartition par scène, prompts par image, édition/regénération prompt & image, focus 9:16, détection des images obsolètes.              |
| `images.rs`     | Génération d'images `/images` (OpenRouter) et `/images/generations` (OpenAI-compatible), cache, retries/backoff, concurrence 3.                                         |
| `tts.rs`        | Synthèse `/audio/speech`, cache `cache/tts` par hash, durée exacte ffprobe, fallback providers.                                                                         |
| `voice.rs`      | Orchestration voix off ligne par ligne (`<ep>-<NN>.wav`), cache/reprise par signature, timings sous-titres.                                                             |
| `library.rs`    | Bibliothèque médias locale : import, favoris, aperçu, suppression sûre, remplacement d'image de plan/scène.                                                             |
| `production.rs` | Génération d'images du storyboard par lots de 3, noms canoniques `<ep>-<NN>.png`, reprise des manquantes, timeout/retries.                                              |
| `local_tts.rs` | TTS local Piper : catalogue FR (siwis/mls/gilles, licences, URL, SHA-256), téléchargement reprenable, synthèse WAV sans clé API. |
| `pronunciation.rs` | Lexique de prononciation par projet (règles orthographiques/IPA), détection de candidats, import/export JSON, application à la synthèse seule. |
| `soundtrack.rs` | Nappe synthétique ffmpeg (drone + bruit rose filtré), musique importée boucle/coupure, ducking, loudnorm deux passes -16 LUFS, aperçu/mix.                              |
| `review.rs`     | Planche contact ffmpeg par épisode (grille + mapping cellules) et statuts/marqueurs de revue visuelle.                                                                  |
| `platform.rs`   | Presets plateformes (encodage, safe zones, métadonnées) et presets d'animation/project animation + overrides scène.                                                     |
| `subtitles.rs`  | Styles ASS projet, détection polices, découpage safe zones et génération `.ass` (overlays titre/CTA).                                                                   |
| `render.rs`     | Moteur ffmpeg : recadrage/focus 9:16, Ken Burns, xfade, normalisation fps/setsar, mix audio, H.264/AAC faststart, exports multi-plateformes.                            |
| `qa.rs`         | Validation rendu : ffprobe dimensions/fps/codecs/bitrate/faststart, frames clés, checks safe zones/shot durations/revue et erreurs/avertissements.                      |
| `ai_http.rs`    | Client HTTP partagé (timeout 180 s, retries/backoff, mapping d'erreurs 401/402/429/5xx).                                                                                |
| `models.rs`     | Types serde partagés (`Project`, `Job`, `ProviderConfig`, `StylePreset`, `TtsSynthesizeResult`, etc.).                                                                  |
| `error.rs`      | `ApiError { code, message }` sérialisable pour toutes les commandes.                                                                                                    |
| `commands/`     | Commandes Tauri par domaine (`projects`, `jobs`, `settings`, `providers`, `styles`, `media`) avec validation des entrées.                                               |

Domaines IPC : `projects`, `providers`, `styles`, `media`, `settings`, `bible`, `script`, `storyboard`, `voice`, `local_tts`, `pronunciation`, `library`, `production`, `review`, `soundtrack`, `platform`, `subtitles` et `render` sont implémentés (`docs/IPC.md`).

### Dépendances Rust principales

`tauri` 2, `rusqlite` (SQLite bundlé), `serde`/`serde_json`, `zip`, `uuid`, `chrono`, `genai` (texte/JSON structuré), `keyring` (clés OS), `reqwest` (images/TTS), `sha2`/`base64`, `tokio`/`futures`, `log` + `tauri-plugin-log`.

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

- Migrations SQL embarquées dans `src-tauri/migrations/` (`0001_init.sql` Phase 0/1, `0002_phase2.sql` : `projects.provider_id`, priorité/activation des providers, table `locations` ; `0003_phase3.sql` : `projects.tone/era/palette`, table `storyboard_shots` ; `0004_phase4.sql` : `assets.is_favorite`, `storyboard_shots.review_status/review_flags_json`, table `soundtracks` ; `0005_phase5.sql` : colonnes d'encodage des presets plateformes, `subtitle_styles`, `animation_presets`, `projects.animation_preset_id`, overrides `scenes.motion_style/transition_style` ; `0006_phase6.sql` : `projects.is_archived` ; `0007_phase7.sql` : table `pronunciation_rules` + catalogue TTS local seedé).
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
    "locations": [],
    "characters": [],
    "assets": [],
    "scenes": [],
    "lines": [],
    "shots": [],
    "soundtracks": []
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

| Entité              | Rôle                        | Points clés                                                                |
| ------------------- | --------------------------- | -------------------------------------------------------------------------- |
| `projects`          | Projet narratif             | `language` (défaut `fr`), `source_text`, références style/plateforme/voix. |
| `episodes`          | Épisodes d'un projet        | numéro unique par projet, titre, résumé, durée estimée.                    |
| `scenes`            | Scènes d'un épisode         | position, description, `image_prompt`.                                     |
| `lines`             | Lignes de narration         | texte, position, scène, personnage, asset audio, durée exacte.             |
| `characters`        | Personnages / bible projet  | description et marqueurs visuels réutilisés dans les prompts.              |
| `style_presets`     | Presets narratifs/visuels   | `prompt_prefix`, `prompt_suffix`, builtin.                                 |
| `platform_presets`  | Presets plateformes         | format, fps, durées min/max, safe zones et métadonnées JSON.               |
| `assets`            | Médias du projet            | type, chemin relatif, mime, taille, durée, dimensions, hash, métadonnées.  |
| `voice_profiles`    | Profils de voix off         | fournisseur, modèle, voix, langue, instructions, paramètres JSON.          |
| `provider_configs`  | Fournisseurs OpenAI-like    | nom, `base_url`, modèles/capacités JSON, défaut. **Jamais de clé API.**    |
| `jobs` / `job_logs` | File de tâches longues      | type, état, progression, payload/résultat JSON, erreur, logs horodatés.    |
| `settings`          | Réglages globaux clé/valeur | ex. `ffmpeg_path`, `ffprobe_path`.                                         |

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

Les binaires sont téléchargés par `bun run fetch:ffmpeg` : builds GPL BtbN 9.1 pour Linux/Windows et builds statiques GPL `eugeneware/ffmpeg-static` b6.1.1 pour macOS arm64/x64 (voir [LICENSES.md](LICENSES.md)). Le workflow release les récupère pour chaque triple cible avant le build Tauri.

- Décision : sidecars embarqués (`bundle.externalBin` dans `tauri.conf.json`) + fallback de développement configurable.
- `bun run fetch:ffmpeg` télécharge ffmpeg/ffprobe statiques pour le triple Rust courant dans `src-tauri/binaries/` (répertoire ignoré par Git). Supporte Linux (x64/arm64), Windows (x64/arm64), macOS (x64/arm64).
- Ordre de résolution (`binaries.rs`) :
  1. réglage `ffmpeg_path` / `ffprobe_path` (écran Réglages) ;
  2. variable d'environnement `STORY_CREATOR_FFMPEG_PATH` / `FFMPEG_PATH` (idem ffprobe) ;
  3. binaire à côté de l'exécutable (sidecar empaqueté) ;
  4. dossier `src-tauri/binaries/<outil>-<target-triple>` en développement ;
  5. `PATH` système (fallback).
- Un chemin configuré mais introuvable produit une erreur explicite (pas de fallback silencieux).
- Diagnostic (`settings_binaries_diagnostic`) : présence, chemin, source, version de chaque binaire, encodeurs H.264 disponibles (`libx264`, `libopenh264`, `h264_videotoolbox`, `h264_nvenc`, `h264_qsv`, `h264_amf`, `h264_vaapi`), champ `ready` et liste d'erreurs. Exposé dans `/settings`. Au rendu/aperçu, les encodeurs matériels sont sondés une fois par process (petit encodage 64×64), utilisés en priorité s'ils fonctionnent, avec repli automatique sur `libx264`/`libopenh264`.

## 7. Fournisseurs IA, clés et médias (Phase 2)

- **Profils fournisseurs** : `provider_configs` stocke `id`, `name`, `base_url`, `kind` (`openai-compatible` ou `openrouter`), `models_json` (listes `text`/`image`/`tts`), `capabilities_json`, `priority`, `enabled`, `is_default`. Profils seedés : `freellmapi` (`https://ia-freellmapi.applix.fr/v1`, priorité 10) puis `openrouter` (`https://openrouter.ai/api/v1`, priorité 20). Un projet peut fixer son provider via `projects.provider_id` ; l'ordre effectif est : provider préféré (requête/projet) puis providers activés par priorité croissante.
- **Texte** : crate `genai` avec `ServiceTargetResolver` qui redirige chaque appel vers l'endpoint OpenAI-compatible du profil (adaptateur `OpenAI`), avec clé lue au moment de l'appel. Support des sorties structurées JSON via `JsonSchemaSpec` et fallback automatique sur le provider suivant en cas d'échec.
- **Clés API** : `secrets.rs` utilise le keyring OS (service `story-creator`, entrée = id provider). Fallback dev : `STORY_CREATOR_API_KEY_<ID_PROVIDER>` (non alphanumériques → `_`). Aucun cache ; suppression keyring effective immédiatement. Les réponses IPC n'exposent que `hasApiKey`/`apiKeySource` ; le front masque les champs sensibles dans le DebugPanel.
- **Images** : adaptateur OpenRouter `POST /images` (`aspect_ratio`, `resolution`, `response_format`, `input_references`) et adaptateur standard `POST /images/generations` (`size`, `response_format`, champ `image` pour les références). Lot jusqu'à 50 prompts, concurrence 3, retries/backoff sur 408/425/429/5xx et erreurs réseau, pas de retry sur 402, timeout 180 s, sauvegarde immédiate dans `cache/img` (projet ou app data), réutilisation du cache par hash (reprise des échecs).
- **Voix off** : profils `voice_profiles` seedés en français pour FreeLLMAPI (`model: "auto"`, voix OpenAI `nova`/`alloy`/`shimmer` traduites par le routeur) + catalogue `tts_list_voices`. `POST /audio/speech` avec `model`, `input`, `voice`, `response_format` (`mp3`/`wav`/`pcm`/`opus`/`aac`/`flac`), `instructions`, `speed` ; cache `cache/tts` par hash texte+modèle+voix+paramètres ; durée exacte via ffprobe (traitement `s16le` pour `pcm`).
- **Styles et cohérence** : 5 presets de styles intégrés (préfixe de style + suffixe anti-anachronisme/filigrane), CRUD styles/lieux, constructeur de prompt qui concatène de façon déterministe style + scène + fiches personnages + lieu + contraintes verticales 9:16 + suffixe.

## 7bis. Bible, scénario et storyboard (Phase 3)

- **Bible** : `projects.tone/era/palette/style_preset_id` + `characters` (nom, description, marqueurs visuels/tenue, voix) + `locations` (nom, description, marqueurs). Toute modification d'une fiche, d'un lieu, du style ou des champs de bible rafraîchit les prompts des scènes et plans du projet ; les images déjà générées deviennent obsolètes (`needs_regeneration` vrai quand `image_generated_prompt_hash != prompt_hash`).
- **Découpage LLM** (`script_split_text`) : `genai` avec schéma JSON strict ; cible d'épisodes `round(mots_source / 300)` (1800 mots => 6 épisodes), 55–90 s, 15–21 lignes courtes, présent oral, bible injectée dans le prompt système. Remplace les épisodes du projet en transaction, estime la durée d'une ligne à ~100 mots/min (`mots × 600 ms`), associe les locuteurs aux personnages de la bible, synchronise le manifeste.
- **Édition manuelle** : CRUD épisodes/scènes/lignes, réordonnancement validé (listes exactes), regénération LLM d'une ligne avec contexte (ligne précédente/suivante + bible). Toute mutation met à jour les durées d'épisode, recalcule les descriptions/prompts des plans de la scène concernée et réécrit `manifest.json`.
- **Storyboard** : `N = ceil(durée_audio_épisode / 3600 ms)` images, répartition par scène proportionnelle aux durées (au moins 1 si possible), fenêtres temporelles contiguës `start_ms/end_ms/duration_ms`, description concrète par plan (description de scène + extrait de narration), prompt = style + bible + description + composition verticale centrée + suffixe anti-texte/filigrane/anachronisme. Table `storyboard_shots` : `prompt`, `prompt_hash`, `image_asset_id`, `image_generated_prompt_hash`, `crop_focus_x/y` (0..1), `needs_regeneration` calculé.
- **Regénération image** : utilise le même pipeline que la Phase 2 (fallback providers, cache), copie le résultat dans `projects/<id>/media/img/storyboard/<shot>-<hash>.<ext>`, crée un asset image et met à jour le plan ; l'ancien asset/fichier est remplacé.
- **UI `/studio`** : éditeur bible, scénario et storyboard avec sauvegarde automatique (onBlur / actions immédiates), aperçu du mapping scène → image → durée, édition des prompts, focus de recadrage et badges « image à regénérer ».

## 7ter. Production média (Phase 4)

- **Voix off** (`voice_generate_episode`) : parcourt les lignes ordonnées, utilise le profil de voix du projet (ou le premier preset français à défaut), appelle `tts::synthesize_speech` en WAV, copie immédiatement dans `projects/<id>/media/audio/<ep>-<NN>.wav` (ex. `01-03.wav`), met à jour l'asset audio et `lines.duration_ms` (durée exacte ffprobe). Signature stockée dans `assets.metadata_json` (`lineHash` voix+paramètres+texte) : les lignes inchangées sont ignorées, les lignes modifiées ou manquantes seules sont regénérées ; le cache TTS par hash permet la reprise après crash sans nouvel appel. `voice_get_timings` calcule les timings sous-titres cumulés (`start_ms/end_ms/duration_ms`).
- **Bibliothèque** (`media_*`) : import local par chemin fichier (image PNG/JPEG/WebP/GIF ou audio WAV/MP3/OGG/FLAC/M4A) copié dans `media/img/library` ou `media/audio/library`, détection MIME par contenu, métadonnées ffprobe best effort, favoris (`assets.is_favorite`), aperçu data URL, suppression refusée si l'asset est référencé par une ligne/plan/bande son, remplacement de l'image d'un plan ou de la scène. Aucun appel IA.
- **Images par lots** (`storyboard_generate_episode_images`) : sélectionne les plans sans image, obsolètes ou au fichier manquant (ou `shotIds`/`force`), traite par lots de 3 maximum via le pipeline images (cache/retries/fallback), copie immédiatement en PNG canonique `media/img/<ep>-<NN>.png` (ex. `01-05.png`), met à jour asset + `image_generated_prompt_hash` + revue remise à `pending`, renvoie un résumé compact chemins/erreurs. Reprise : seules les images manquantes/obsolètes sont retraitées ; les timeouts réseau sont retentés avec backoff.
- **Bande son** (`soundtrack_*`) : configuration par épisode (`soundtracks`, incluse au manifeste) : mode `none|synth|music`, asset musique, boucle, ducking, volumes voix/musique en dB, fades, fréquence/bruit de la nappe, cible -16 LUFS. Nappe générée en cache par ffmpeg (`sine` + `anoisesrc color=pink` filtré + fades). Mixage : concaténation des WAV de lignes, fond bouclé/coupé à la durée voix avec fades, `sidechaincompress` voix→musique, volumes, loudnorm deux passes (`I=-16:TP=-1.5:LRA=11` mesuré puis linéaire) vers `out/<ep>-mix.wav`. Aperçu MP3 15 s max en data URL pour lecture UI.
- **Revue visuelle** (`review_*`) : `storyboard_shots.review_status` (`pending|approved|rejected`) et `review_flags_json` (`off_topic`, `duplicate`, `watermark`, `low_quality`), remis à `pending` quand l'image/prompt change. Planche contact ffmpeg (`out/<ep>-contact-sheet.png`) : grille 4 colonnes max, cellules 216×384, mapping `shotId → ligne/colonne/x/y`, positions manquantes signalées, image renvoyée en data URL pour affichage dans `/studio`.

## 7quater. Montage, sous-titres, animations et QA (Phase 5)

- **Presets plateformes** : TikTok, YouTube Shorts, Instagram Reels, Facebook Reels seedés en 9:16 1080×1920, 30 fps, H.264 + AAC 48 kHz, 8000 kb/s, faststart, durées 30–90 s, safe zones UI/sous-titres/CTA et métadonnées (titre, description, hashtags). Une même épisode peut être rendue en une ou plusieurs variantes (`render_start` avec `platformPresetIds`).
- **OpenRouter** : `GET /models` est complété par `GET /images/models` et `GET /audio/speech/models` pour valider les modèles image/TTS dédiés ; le preset TTS de secours est `fish-audio/s3-pro:free` (mp3/pcm, sans voix obligatoire), et les voix OpenAI génériques (`nova`, `alloy`, `shimmer`, etc.) sont ignorées pour les modèles OpenRouter afin de ne pas polluer les voix spécifiques. Tests réels ignorés : chat JSON structuré, image 9:16 et TTS avec profil de voix FreeLLMAPI basculé sur OpenRouter.
- **Sous-titres ASS** (`subtitles_generate`) : style par projet (`subtitle_styles` : police, taille, contour, MarginV, couleur, gras, alignment, max chars/lignes), découpage aux virgules/espaces, pages de 2 lignes par défaut, `PlayResX/Y` réels, marge effective = max(style, safe zone plateforme). Templates base/surlignage/kinétique selon le preset d'animation ; overlays titre/CTA optionnels. Fichier `out/<ep>-<slug>.ass`.
- **Animations** : 4 presets seedés (`anim-cinematic`, `anim-documentary`, `anim-dynamic`, `anim-kinetic`) avec mouvement (zoom/pan/parallaxe/statique), transition (`fade`, `slide`, `dissolve`, `circleopen`, etc.), template de sous-titres et overlay. Overrides par scène (`scenes.motion_style/transition_style`) ; UI de prévisualisation CSS + sélection.
- **Moteur de rendu** (`render_episode`) : mix audio Phase 4 (`out/<ep>-mix.wav`), images du storyboard recadrées selon focus 9:16, Ken Burns, transitions `xfade` 0,35 s avec offsets calculés pour conserver la durée audio, normalisation fps/format/setsar, sous-titres ASS brûlés, encodage H.264 sélectionné via diagnostic (`libx264`/`libopenh264`), AAC 48 kHz, bitrate plateforme, `+faststart`. Sortie `out/<ep>-<slug>.mp4` + sidecar metadata JSON. Exécuté via la file de jobs (`render` handler, progression/logs, annulation effective : polling 50 ms, SIGTERM/SIGKILL, suppression du fichier partiel, statut `cancelled`, réessai).
- **QA** (`render_qa` / incluse dans le rendu) : ffprobe (durée, dimensions, fps, codecs, bitrate, faststart), extraction de 3 frames clés dans `out/qa/`, analyse ffmpeg `blackdetect`/`freezedetect`/`silencedetect` (plans noirs, images figées, silences > 2 s), vérification des dimensions/fps/codecs, durée cible, bitrate, faststart, safe zones sous-titres, durées de plans 2,5–6 s, marqueurs de revue (filigrane/hors-sujet/doublon). Les erreurs bloquent le rapport (`qa.ok=false`), les avertissements (y compris anomalies black/freeze/silence) sont visibles dans l'UI avant validation finale.

## 7sexies. UI de production (Phase 6)

- **Accueil `/` (`ProjectDashboard`)** : liste multi-projets avec jaquette (première image du storyboard/asset), plateformes, statut calculé (`Brouillon`, `À découper`, `Storyboard à générer`, `Images manquantes`, `Prêt à rendre`, `Rendu disponible`), compteurs, recherche texte, filtre actifs/archivés/tous, création par texte/collé ou fichier `.txt`/`.md`, import zip, duplication, suppression, archivage (`projects.is_archived`, migration `0006_phase6.sql`). La commande `projects_overview` agrège les compteurs et la `coverAssetId` sans requêtes N+1 côté client.
- **Assistant `/wizard` (`CreationWizard`)** : cadrage (nom, texte/import fichier, plateforme/format/durée, style, animation, voix, sous-titres, musique none/synth/music + chemin, estimations mots/épisodes/durée/images et coût indicatif) puis épisode de bout en bout : découpage LLM, storyboard, génération voix/images/bande son, rendu multi-plateformes avec QA et aperçu vidéo. Chaque génération lourde (LLM, voix, images, rendu) exige une case de confirmation et affiche temps/coût estimés. Le cadrage met à jour `style_preset_id`, `platform_preset_id`, `voice_profile_id` et `animation_preset_id`.
- **Studio unique `/studio` (`StoryStudio`) — la route `/storyboard` a été supprimée (STO-40)** : sélection projet/épisode, texte source, bible, médias, scénario, voix off + lexique de prononciation, storyboard, animations, sous-titres ASS, bande son, rendu et file de jobs. `StudioVoice` lit les WAV par ligne et porte le `PronunciationLexicon` (aperçu, prononcer, regénérer la ligne) ; `StudioRender` lit l'aperçu vidéo via `render_preview` (transcodage ffmpeg 360p/15 s en cache) ; `JobQueue` partagé affiche progression, logs, annulation (arrêt effectif de ffmpeg, nettoyage du MP4 partiel) et reprise.
- **Réglages `/settings`** : en plus des fournisseurs/styles/voix/notifications/mises à jour, ajout des préférences langue/thème (persistées dans `settings`, appliquées au démarrage par `PreferencesSync` avec suivi du thème système), des presets plateformes/animations, du diagnostic système (`fs2` : espace disque, permissions données/cache/temp), et des tests d'échantillons chat/image/TTS avec aperçu image/audio depuis le cache applicatif (`settings_preview_cache_file`, limité au dossier `cache/` par canonicalisation).

## 7quinquies. Plugins desktop Tauri (notifications, instance unique, mises à jour)

- **Dialogues natifs** (`tauri-plugin-dialog`, Rust uniquement, sans capability JS) : `dialog_pick_file` (text/image/audio/media/archive/executable), `dialog_pick_text_file` (lecture UTF-8 bornée à 1,5 Mo) et `dialog_save_file` (export zip avec nom assaini). Branchés sur l'import texte/zip/média/musique, l'export de projet et le choix des binaires ffmpeg/ffprobe.
- **Instance unique** (`tauri-plugin-single-instance`, desktop uniquement) : enregistré en **premier** dans le builder ; une seconde ouverture de l'application réaffiche, dé-minimise et focalise la fenêtre `main` existante.
- **Notifications** (`tauri-plugin-notification`) : plugin initialisé côté Rust et exposé uniquement via les commandes validées `notification_permission`, `notification_request_permission` et `notification_send` (pas de permission JS `notification:default`). L'UI Réglages permet d'activer/désactiver et tester les notifications ; `JobNotifications` écoute `job://updated` et notifie les fins de rendu réussies/échouées uniquement quand la fenêtre est en arrière-plan.
- **MCP Bridge (développement uniquement)** : `tauri-plugin-mcp-bridge` 0.13.3 est enregistré derrière `#[cfg(debug_assertions)]`, lié à `127.0.0.1:9223` (`Builder::new().bind_address("127.0.0.1")`), avec la permission `mcp-bridge:default` dans `capabilities/default.json`. Il permet à l'agent MCP `mcp-server-tauri` (configuré dans OpenCode) de piloter l'application via WebSocket/tauri-driver (captures, DOM, clics, IPC, logs). `withGlobalTauri` reste `false` en production ; la capture IPC côté webview via l'API globale n'est donc pas activée.
- **Mises à jour manuelles** (`tauri-plugin-updater`) : aucune vérification ni installation au démarrage. Les commandes `update_check` et `update_install` sont appelées uniquement par le bouton **Réglages → Mises à jour** (timeout 30 s, redémarrage après installation). Configuration : `bundle.createUpdaterArtifacts: true`, endpoint GitHub Releases `latest.json`, clé publique minisign dans `plugins.updater.pubkey`, `requireSignedVersion: true`. Le workflow release signe les artefacts via les secrets `TAURI_SIGNING_PRIVATE_KEY` / `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` et publie `latest.json`. La clé privée ne doit jamais être commitée : elle vit hors du dépôt dans `/home/herold/.tauri/story-creator.key` (publique associée : `/home/herold/.tauri/story-creator.key.pub`, à garder alignée avec `plugins.updater.pubkey`).

## 8. Sécurité et robustesse

Recherche appliquée : documentation Tauri v2 (CSP, capabilities/permissions, opener, validation IPC, lifecycle) et bonnes pratiques Rust (validation aux frontières, anti-SSRF, anti-path-traversal, anti-zip-bomb, moindre privilège).

- **Tauri durci** : `withGlobalTauri: false`, CSP stricte en production (`default-src 'self'`, `connect-src 'self' ipc: http://ipc.localhost`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`) et `devCsp` limitée à `localhost:3000` + IPC ; capability unique `main` avec `core:default`, `log:default`, `mcp-bridge:default` (plugin debug uniquement) et `notification:allow-is-permission-granted` (requis par le script d'init du plugin notification pour lire le statut ; l'envoi et la demande de permission passent par les commandes Rust) ; permissions `opener:default`, `notification:default` retirées. Les liens externes passent par la commande Rust `open_external_url` (schémas `http(s)`, `mailto`, `tel` uniquement, identifiants refusés), et `external_navigation_plugin` n'autorise que le protocole Tauri et l'origine de dev en debug ; toute autre navigation est bloquée.
- **Validation Rust centrale (`security.rs`)** : identifiants `[A-Za-z0-9_-]` bornés, chemins relatifs sans `..`/absolu/backslash limités aux racines `media`/`out` avec vérification de containment canonique (anti-symlink), lecture de fichiers plafonnée, clés/valeurs de réglages validées (secrets refusés en clair, binaires exécutables uniquement), polices et couleurs ASS assainies contre l'injection de lignes de style.
- **Dépendances** : `zip` 9.9.0 (correctif RUSTSEC-2026-0367/0368/0369/0429/0545/0548), `cargo audit` sans vulnérabilité connue ; voir [SECURITY_AUDIT.md](SECURITY_AUDIT.md).
- **Réseau / SSRF** : URLs providers et téléchargements d'images validées (http(s) uniquement, pas d'identifiants, blocage loopback/privé/link-local/métadonnées/CGNAT/IPv6 ULA, hôtes `.local`/`.internal`), résolution DNS contrôlée avant requête, redirections limitées à la même origine, téléchargement d'images distant en HTTPS uniquement, data URI limitées aux images et à 8 Mo.
- **Import de projets** : archive bornée (10 000 entrées, 5 Mo de manifeste, 200 Mo/fichier, 500 Mo décompressés), liens symboliques refusés, seules les entrées `media/` sont extraites, chemins d'assets du manifeste revalidés, styles d'animation filtrés sur listes blanches avant ffmpeg, rollback/suppression du dossier en cas d'échec.
- **Médias et processus** : lecture limitée et containment vérifié pour aperçu/suppression ; chemins binaires ffmpeg/ffprobe validés comme fichiers exécutables ; `Command::new` toujours appelé avec arguments séparés (aucun shell).
- **Secrets** : aucune clé API dans SQLite, les manifests ou les exports ; clés dans le keyring OS, fallback env documenté, redaction des arguments sensibles dans `trackedInvoke`/DebugPanel, aucune télémétrie réseau hors providers configurés.
- **Robustesse** : erreurs sérialisées `{ code, message }`, écriture atomique des manifests et fichiers cache, transactions pour les migrations SQL.

## 9. Développement et vérification

- Prérequis : Bun ≥ 1.4, Node ≥ 22.23.4, Rust stable, dépendances système Tauri (Linux : `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`).
- `bun install` puis `bun run fetch:ffmpeg` avant `bun run tauri dev`.
- Vérifications : `cargo fmt --check`, `cargo clippy --all-targets --locked`, `cargo test --path src-tauri/Cargo.toml --locked` (72 tests + 7 smoke réseau ignorés : migrations, stockage/export/import, jobs, binaires, providers/fallback/genai, presets/prompts, TTS, images, bible, découpage 1800 mots → 6 épisodes, édition/réordonnancement, storyboard, voix off cache/reprise, bibliothèque, 20 images par lots + reprise + timeout, mixage 3 épisodes à -16 LUFS, planche contact/revue, presets plateformes/animations, ASS/safe zones, golden render déterministe + 4 plateformes 1080×1920 + QA black/freeze/silence + aperçu, annulation ffmpeg, TTS local Piper factice, téléchargement/reprise/hash des voix, lexique de prononciation, détection des encodeurs H.264, sécurité/SSRF/traversal/navigation, overview/archivage projet et références wizard ; smoke tests réseau réels optionnels `real_freellmapi_*` avec `STORY_CREATOR_API_KEY_FREELLMAPI`, `real_openrouter_*` avec `STORY_CREATOR_API_KEY_OPENROUTER` et `--ignored`), `bun run lint`, `bun run typecheck`, `bun test`, `bun run build`. Ces étapes sont exécutées par `.github/workflows/ci.yml` sur push/PR. Les secrets `TAURI_SIGNING_PRIVATE_KEY` et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` doivent être configurés dans GitHub pour publier des mises à jour signées.
