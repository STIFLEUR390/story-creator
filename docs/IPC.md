# Contrat IPC — Story Creator

Toutes les commandes Tauri sont appelées depuis le front via `src/lib/ipc/client.ts` (`invokeCommand` → `trackedInvoke`), jamais directement. Les arguments et retours sont en `camelCase` (sérialisation serde `rename_all = "camelCase"`).

Les erreurs ont toujours la forme :

```json
{
  "code": "VALIDATION_ERROR | NOT_FOUND | CONFLICT | INTERNAL_ERROR",
  "message": "…"
}
```

## Domaines

| Domaine                                                       | Préfixe commandes                                                                                 | Phase          |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------- |
| projets / stockage                                            | `project*`, `projects_*`                                                                          | 1 (implémenté) |
| jobs                                                          | `job*`, `jobs_*`                                                                                  | 1 (implémenté) |
| réglages / binaires                                           | `settings_*`                                                                                      | 1 (implémenté) |
| fournisseurs                                                  | `provider*`, `providers_*`                                                                        | 2 (implémenté) |
| styles / prompts                                              | `style_preset_*`, `location_*`, `prompt_build_image`                                              | 2 (implémenté) |
| médias (images, TTS, voix)                                    | `media_*`, `voice_profile_*`, `tts_list_voices`                                                   | 2 (implémenté) |
| bible / scénario / storyboard                                 | `project_bible_*`, `character_*`, `script_*`, `episode_*`, `scene_*`, `line_*`, `storyboard_*`    | 3 (implémenté) |
| production média (voix, bibliothèque, lots, bande son, revue) | `voice_*`, `media_*`, `storyboard_generate_episode_images`, `soundtrack_*`, `review_*`            | 4 (implémenté) |
| sous-titres / animations / plateformes                        | `subtitle_*`, `subtitles_generate`, `animation_presets_list`, `platform_*`, `project_animation_*` | 5 (implémenté) |
| rendu & QA                                                    | `render_*`                                                                                        | 5 (implémenté) |

## Types

```ts
type Project = {
  id: string
  name: string
  description: string | null
  language: string
  sourceText: string | null
  stylePresetId: string | null
  platformPresetId: string | null
  voiceProfileId: string | null
  createdAt: string
  updatedAt: string
  isArchived: boolean
}

type ProjectOverview = {
  project: Project
  platformNames: string[]
  status: string
  statusCode: string
  coverAssetId: string | null
  episodesCount: number
  scenesCount: number
  linesCount: number
  shotsCount: number
  imagesCount: number
}

type RenderPreview = {
  episodeId: string
  platformId: string
  mimeType: string
  dataUrl: string
  bytes: number
  durationMs: number
}

type JobStatus = "queued" | "running" | "done" | "error" | "cancelled"

type Job = {
  id: string
  projectId: string | null
  episodeId: string | null
  kind: string
  status: JobStatus
  progress: number // 0..100
  payload: unknown
  result: unknown | null
  error: string | null
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
  updatedAt: string
}

type JobLog = {
  id: number
  jobId: string
  level: string
  message: string
  createdAt: string
}

type BinariesDiagnostic = {
  ffmpeg: BinaryInfo
  ffprobe: BinaryInfo
  h264Encoders: string[]
  hardwareEncoders: {
    libx264: boolean
    libopenh264: boolean
    h264_vaapi: boolean
  }
  ready: boolean
  errors: string[]
}
```

## Commandes implémentées (Phase 1)

### Projets / stockage

| Commande                  | Arguments                                                                                                                                   | Retour                                                     | Notes                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `projects_list`           | —                                                                                                                                           | `Project[]`                                                | Triés par `updatedAt` décroissant.                                                          |
| `project_get`             | `{ id }`                                                                                                                                    | `Project`                                                  | `NOT_FOUND` si absent.                                                                      |
| `project_create`          | `{ input: { name, description?, language?, sourceText? } }`                                                                                 | `Project`                                                  | `name` trim non vide ≤ 200 car., langue défaut `fr`, crée l'arborescence + `manifest.json`. |
| `project_update`          | `{ id, input: { name?, description?, language?, sourceText?, tone?, era?, palette?, stylePresetId?, platformPresetId?, voiceProfileId? } }` | `Project`                                                  | Valide nom/langue/références, réécrit le manifeste.                                         |
| `project_delete`          | `{ id }`                                                                                                                                    | `void`                                                     | Supprime la ligne (cascade) et le dossier projet.                                           |
| `project_duplicate`       | `{ id }`                                                                                                                                    | `Project`                                                  | Nouveau nom `… (copie)`, copie les fichiers et recrée le manifeste.                         |
| `project_export_zip`      | `{ id, destination }`                                                                                                                       | `string`                                                   | Écrit `manifest.json` + `media/` dans le zip ; exclut `cache/` et `out/`.                   |
| `project_import_zip`      | `{ zipPath }`                                                                                                                               | `Project`                                                  | Valide format/version du manifeste et chemins ; nouveau `id`.                               |
| `project_cleanup_orphans` | —                                                                                                                                           | `{ removedProjectDirs: string[], removedFiles: string[] }` | Supprime les dossiers projet inconnus et médias non référencés.                             |
| `projects_overview`       | —                                                                                                                                           | `ProjectOverview[]`                                        | Jaquette, plateformes, statut et compteurs par projet.                                      |
| `project_set_archived`    | `{ id, archived }`                                                                                                                          | `Project`                                                  | Archive ou désarchive un projet (manifeste mis à jour).                                     |

### Jobs

| Commande     | Arguments                        | Retour     | Notes                                                |
| ------------ | -------------------------------- | ---------- | ---------------------------------------------------- |
| `jobs_list`  | `{ projectId?: string \| null }` | `Job[]`    | Filtre optionnel par projet, plus récents d'abord.   |
| `job_get`    | `{ id }`                         | `Job`      | `NOT_FOUND` si absent.                               |
| `job_logs`   | `{ id }`                         | `JobLog[]` | Ordre chronologique.                                 |
| `job_cancel` | `{ id }`                         | `Job`      | Annulation coopérative ; `CONFLICT` si déjà terminé. |
| `job_retry`  | `{ id }`                         | `Job`      | Seulement `error` ou `cancelled` ; `CONFLICT` sinon. |

L'enfilement des jobs est interne pour l'instant (`JobManager::submit`) ; les commandes d'enfilement par domaine arriveront avec les phases 2–5.

**Événements émis par le backend** (écoutés avec `@tauri-apps/api/event`) :

- `job://updated` — payload `Job` (création, démarrage, progression, fin, annulation, retry).
- `job://log` — payload `JobLog` (nouvelle ligne de journal).

### Réglages / binaires

| Commande                          | Arguments                                               | Retour                              | Notes                                                            |
| --------------------------------- | ------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| `settings_get`                    | `{ key }`                                               | `string \| null`                    | Clé 1–100 car.                                                   |
| `settings_set`                    | `{ key, value }`                                        | `void`                              | Valeur ≤ 4096 car.                                               |
| `settings_delete`                 | `{ key }`                                               | `void`                              | —                                                                |
| `settings_binaries_diagnostic`    | —                                                       | `BinariesDiagnostic`                | Résout ffmpeg/ffprobe, versions, encodeurs H.264, erreurs.       |
| `settings_system_diagnostic`      | —                                                       | `SystemDiagnostic`                  | Espace disque et permissions données/cache/temp.                 |
| `settings_preview_cache_file`     | `{ path }`                                              | `MediaPreview`                      | Aperçu image/audio limité au dossier `cache/` applicatif.        |
| `dialog_pick_file`                | `{ purpose }`                                           | `string \| null`                    | Dialogue natif : text/image/audio/media/archive/executable.      |
| `dialog_pick_text_file`           | —                                                       | `TextFileSelection \| null`         | Dialogue natif + lecture texte UTF-8 bornée à 1,5 Mo.            |
| `dialog_save_file`                | `{ purpose, defaultName? }`                             | `string \| null`                    | Dialogue natif d'enregistrement (archive zip).                   |
| `settings_set_binary_path`        | `{ tool: "ffmpeg" \| "ffprobe", path: string \| null }` | `BinariesDiagnostic`                | Vide/`null` efface ; chemin exécutable validé.                   |
| `open_external_url`               | `{ url }`                                               | `void`                              | Liens `http(s)`/`mailto`/`tel` uniquement, identifiants refusés. |
| `notification_permission`         | —                                                       | `"granted" \| "denied" \| "prompt"` | État de permission des notifications système.                    |
| `notification_request_permission` | —                                                       | `"granted" \| "denied" \| "prompt"` | Demande l'autorisation système.                                  |
| `notification_send`               | `{ title, body }`                                       | `void`                              | Notification native (titre ≤ 120, message ≤ 1000 car.).          |
| `update_check`                    | —                                                       | `UpdateCheckResult`                 | Vérification manuelle uniquement (aucune auto).                  |
| `update_install`                  | —                                                       | `void`                              | Télécharge, vérifie la signature, installe et redémarre.         |

## Commandes implémentées (Phase 2)

### Fournisseurs et clés API

| Commande                   | Arguments                                                                                           | Retour                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `providers_list`           | —                                                                                                   | `ProviderConfig[]` (sans clé : `hasApiKey`, `apiKeySource`, `envVar`)         |
| `provider_get`             | `{ id }`                                                                                            | `ProviderConfig`                                                              |
| `provider_create`          | `{ input: { id?, name, baseUrl, kind?, models?, capabilities?, priority?, enabled?, isDefault? } }` | `ProviderConfig`                                                              |
| `provider_update`          | `{ id, input: { …champs optionnels } }`                                                             | `ProviderConfig`                                                              |
| `provider_delete`          | `{ id }`                                                                                            | `void` (supprime aussi la clé keyring)                                        |
| `provider_set_default`     | `{ id }`                                                                                            | `ProviderConfig`                                                              |
| `provider_set_api_key`     | `{ providerId, apiKey }`                                                                            | `ProviderConfig` (clé jamais renvoyée ; argument masqué dans le DebugPanel)   |
| `provider_delete_api_key`  | `{ providerId }`                                                                                    | `ProviderConfig`                                                              |
| `provider_test_connection` | `{ id }`                                                                                            | `ProviderConnectionTest` (GET `/models`, validation des modèles configurés)   |
| `provider_list_models`     | `{ id }`                                                                                            | `string[]`                                                                    |
| `provider_generate_text`   | `{ request: ProviderTextRequest }`                                                                  | `ProviderTextResponse` (texte/JSON structuré via `genai`, fallback providers) |
| `project_set_provider`     | `{ id, providerId }`                                                                                | `Project`                                                                     |

### Styles, lieux et prompts

| Commande                                                              | Arguments                                                                                               | Retour                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `style_presets_list` / `style_preset_get`                             | — / `{ id }`                                                                                            | `StylePreset[]` / `StylePreset`        |
| `style_preset_create` / `style_preset_update` / `style_preset_delete` | `{ input }` / `{ id, input }` / `{ id }`                                                                | `StylePreset` / `StylePreset` / `void` |
| `locations_list`                                                      | `{ projectId? }`                                                                                        | `Location[]`                           |
| `location_create` / `location_update` / `location_delete`             | `{ input }` / `{ id, input }` / `{ id }`                                                                | `Location` / `Location` / `void`       |
| `prompt_build_image`                                                  | `{ input: { projectId, description, stylePresetId?, characterIds?, locationId?, extraInstructions? } }` | `PromptBuildResult`                    |

Les presets intégrés peuvent être modifiés mais pas supprimés (`CONFLICT`).

### Médias (voix off et images)

| Commande                                                                 | Arguments                                                                                                                          | Retour                                                                   |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `voice_profiles_list`                                                    | `{ projectId? }`                                                                                                                   | `VoiceProfile[]`                                                         |
| `voice_profile_create` / `voice_profile_update` / `voice_profile_delete` | `{ input }` / `{ id, input }` / `{ id }`                                                                                           | `VoiceProfile` / `VoiceProfile` / `void`                                 |
| `tts_list_voices`                                                        | —                                                                                                                                  | `TtsVoiceOption[]`                                                       |
| `media_synthesize_speech`                                                | `{ input: { projectId?, providerId?, voiceProfileId?, model?, voice?, language?, instructions?, text, responseFormat?, speed? } }` | `TtsSynthesizeResult` (chemin cache, `durationMs`, `cached`, `cacheKey`) |
| `media_generate_images`                                                  | `{ input: { projectId?, providerId?, model?, prompts[], aspectRatio?, resolution?, responseFormat?, inputReferences?[] } }`        | `ImageBatchResult` (items `ok/result/error`, cache, fallback)            |

Les réponses de médias ne contiennent jamais les octets bruts : uniquement chemins locaux/cache, tailles, durées et métadonnées. Les clés API ne figurent dans aucun retour IPC, événement ou export.

## Commandes implémentées (Phase 3)

### Bible de projet

| Commande                                                     | Arguments                                                         | Retour                                             |
| ------------------------------------------------------------ | ----------------------------------------------------------------- | -------------------------------------------------- |
| `project_bible_get`                                          | `{ projectId }`                                                   | `ProjectBible` (projet, style, personnages, lieux) |
| `project_bible_update`                                       | `{ projectId, input: { tone?, era?, palette?, stylePresetId? } }` | `ProjectBible` (prompts rafraîchis)                |
| `characters_list`                                            | `{ projectId }`                                                   | `Character[]`                                      |
| `character_create` / `character_update` / `character_delete` | `{ input }` / `{ id, input }` / `{ id }`                          | `Character` / `Character` / `void`                 |

Les mutations de personnages/lieux/bible/style recalculent les `prompt_hash` des plans et signalent les images obsolètes.

### Scénario

| Commande                                         | Arguments                                               | Retour                                                                |
| ------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------- |
| `script_get`                                     | `{ projectId }`                                         | `ScriptManifest` (épisodes → scènes → lignes)                         |
| `script_split_text`                              | `{ input: { projectId, text?, providerId?, model? } }`  | `ScriptManifest` (6 épisodes pour 1800 mots, LLM `genai` JSON schema) |
| `episode_update`                                 | `{ id, input: { title?, summary? } }`                   | `ScriptManifest`                                                      |
| `episodes_reorder`                               | `{ projectId, orderedIds[] }`                           | `ScriptManifest`                                                      |
| `scene_create` / `scene_update` / `scene_delete` | `{ input }` / `{ id, input }` / `{ id }`                | `ScriptManifest`                                                      |
| `scenes_reorder`                                 | `{ episodeId, orderedIds[] }`                           | `ScriptManifest`                                                      |
| `line_create` / `line_update` / `line_delete`    | `{ input }` / `{ id, input }` / `{ id }`                | `ScriptManifest`                                                      |
| `lines_reorder`                                  | `{ episodeId, orderedIds[] }`                           | `ScriptManifest`                                                      |
| `line_regenerate`                                | `{ id, input: { providerId?, model?, instructions? } }` | `ScriptManifest`                                                      |

### Storyboard

| Commande                       | Arguments                                                                   | Retour                                                                                                          |
| ------------------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `storyboard_get`               | `{ episodeId }`                                                             | `StoryboardResult` (`shots` avec scène, start/end/duration, prompt, imagePath, needsRegeneration, cropFocusX/Y) |
| `storyboard_generate`          | `{ episodeId }`                                                             | `StoryboardResult` (`N = ceil(durée / 3600 ms)`)                                                                |
| `storyboard_update_shot`       | `{ shotId, input: { description?, prompt?, cropFocusX?, cropFocusY? } }`    | `StoryboardResult`                                                                                              |
| `storyboard_regenerate_prompt` | `{ shotId }`                                                                | `StoryboardResult`                                                                                              |
| `storyboard_regenerate_image`  | `{ shotId, input: { providerId?, model?, inputReferences?, resolution? } }` | `StoryboardResult` (asset image dans `media/img/storyboard/`)                                                   |

## Commandes implémentées (Phase 4)

### Voix off

| Commande                 | Arguments                                                                | Retour                                                               |
| ------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `voice_generate_episode` | `{ episodeId, input: { voiceProfileId?, providerId?, model?, force? } }` | `VoiceGenerationResult` (générées/ignorées/échecs + items + timings) |
| `voice_get_timings`      | `{ episodeId }`                                                          | `EpisodeTimings` (`startMs/endMs/durationMs` par ligne)              |

### Bibliothèque de médias

| Commande                    | Arguments                                                 | Retour                           |
| --------------------------- | --------------------------------------------------------- | -------------------------------- |
| `media_list`                | `{ projectId, kind?, favoritesOnly? }`                    | `MediaAsset[]`                   |
| `media_import_file`         | `{ input: { projectId, sourcePath, kind?, episodeId? } }` | `MediaAsset`                     |
| `media_delete`              | `{ id }`                                                  | `void` (`CONFLICT` si référencé) |
| `media_set_favorite`        | `{ id, favorite }`                                        | `MediaAsset`                     |
| `media_preview`             | `{ id }`                                                  | `MediaPreview` (data URL)        |
| `media_replace_shot_image`  | `{ shotId, assetId }`                                     | `StoryboardResult`               |
| `media_replace_scene_image` | `{ sceneId, assetId }`                                    | `StoryboardResult`               |

### Images par lots

| Commande                             | Arguments                                                                                        | Retour                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `storyboard_generate_episode_images` | `{ episodeId, input: { providerId?, model?, resolution?, inputReferences?, shotIds?, force? } }` | `EpisodeImagesResult` (compteurs + items compacts chemins/erreurs) |

### Bande son

| Commande                  | Arguments                                                                                                                                                     | Retour                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `soundtrack_get`          | `{ episodeId }`                                                                                                                                               | `SoundtrackSettings` (défauts si non configuré)                         |
| `soundtrack_update`       | `{ episodeId, input: { mode?, assetId?, loopMusic?, ducking?, voiceVolumeDb?, musicVolumeDb?, fadeInMs?, fadeOutMs?, synthFrequencyHz?, synthNoiseLevel? } }` | `SoundtrackSettings`                                                    |
| `soundtrack_import_music` | `{ episodeId, sourcePath, loopMusic? }`                                                                                                                       | `SoundtrackSettings`                                                    |
| `soundtrack_preview`      | `{ episodeId }`                                                                                                                                               | `SoundtrackPreviewResult` (MP3 15 s max + data URL)                     |
| `soundtrack_mix`          | `{ episodeId }`                                                                                                                                               | `SoundtrackMixResult` (`out/<ep>-mix.wav`, `integratedLufs`, cible -16) |

### Revue visuelle

| Commande                        | Arguments                                  | Retour                                                                  |
| ------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------- |
| `review_update_shot`            | `{ shotId, input: { status?, flags?[] } }` | `StoryboardResult`                                                      |
| `review_generate_contact_sheet` | `{ episodeId }`                            | `ContactSheetResult` (PNG + data URL + cellules + positions manquantes) |

## Commandes implémentées (Phase 5)

### Plateformes & animations

| Commande                                        | Arguments                                                                                              | Retour                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `platform_presets_list` / `platform_preset_get` | — / `{ id }`                                                                                           | `PlatformPreset[]` / `PlatformPreset`          |
| `animation_presets_list`                        | —                                                                                                      | `AnimationPreset[]`                            |
| `project_animation_get`                         | `{ projectId }`                                                                                        | `ProjectAnimation` (preset + scènes/overrides) |
| `project_animation_update`                      | `{ projectId, input: { animationPresetId?, scenes?: [{ sceneId, motionStyle?, transitionStyle? }] } }` | `ProjectAnimation`                             |

### Sous-titres

| Commande                                       | Arguments                                                                                                                                                     | Retour                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `subtitle_style_get` / `subtitle_style_update` | `{ projectId }` / `{ projectId, input: { fontName?, fontSize?, outline?, marginV?, bold?, primaryColor?, outlineColor?, alignment?, maxChars?, maxLines? } }` | `SubtitleStyle`                                              |
| `subtitle_fonts_list`                          | —                                                                                                                                                             | `string[]`                                                   |
| `subtitles_generate`                           | `{ episodeId, platformPresetId? }`                                                                                                                            | `SubtitleResult` (ASS `out/<ep>-<slug>.ass`, events/timings) |

### Rendu & QA

| Commande          | Arguments                                                         | Retour                                                 |
| ----------------- | ----------------------------------------------------------------- | ------------------------------------------------------ |
| `render_start`    | `{ input: { episodeId, platformPresetIds?, includeSubtitles? } }` | `Job` (kind `render`, progression via `job://updated`) |
| `render_preview`  | `{ episodeId, platformPresetId }`                                 | `RenderPreview` (extrait 360p/15 s en data URL)        |
| `render_validate` | `{ episodeId, platformPresetId }`                                 | `RenderQaReport`                                       |

Le résultat du job `render` contient `RenderBatchResult` : `outputs` (`out/<ep>-<slug>.mp4`, metadata JSON, probe et QA), `errors` par plateforme.

## Services front

- `src/lib/ipc/projects.ts` : `listProjects`, `getProject`, `createProject`, `updateProject`, `deleteProject`, `duplicateProject`, `exportProjectZip`, `importProjectZip`, `cleanupProjectOrphans`, `setProjectProvider`.
- `src/lib/ipc/jobs.ts` : `listJobs`, `getJob`, `getJobLogs`, `cancelJob`, `retryJob`.
- `src/lib/ipc/settings.ts` : `getSetting`, `setSetting`, `deleteSetting`, `getBinariesDiagnostic`, `setBinaryPath`.
- `src/lib/ipc/providers.ts` : CRUD providers, gestion clés (masquées), test de connexion, listing modèles, génération texte.
- `src/lib/ipc/styles.ts` : styles, lieux, construction de prompt.
- `src/lib/ipc/media.ts` : profils de voix, catalogue TTS, synthèse vocale, génération d'images.
- `src/lib/ipc/bible.ts`, `script.ts`, `storyboard.ts` : bible/personnages, scénario, storyboard.
- `src/lib/ipc/library.ts`, `voice.ts`, `production.ts`, `review.ts`, `soundtrack.ts` : médias, voix off, lots d'images, revue, bande son.
- `src/lib/ipc/platform.ts`, `subtitles.ts`, `render.ts` : plateformes/animations, sous-titres, rendu/QA.
- `src/lib/ipc/notifications.ts`, `updater.ts`, `dialog.ts` : notifications système, mise à jour manuelle et sélecteurs de fichiers natifs.
- Hooks : 18 hooks, dont `useProjects`, `useProjectOverview`, `useJobs` (avec `loadLogs`), `useBinariesDiagnostic`, `useProviders`, `useStylePresets`, `useVoiceProfiles`, `useProjectBible`, `useScriptEditor`, `useStoryboard`, `useMediaLibrary`, `useVoiceProduction`, `useSoundtrack`, `usePlatforms`, `useProjectAnimation`, `useSubtitleStyle`, `useRender`, `useMobile`.
- `src/lib/ipc/local_tts.ts`, `pronunciation.ts` : voix locales Piper (liste/téléchargement/annulation/suppression) et lexique de prononciation (règles, aperçu, synthèse, import/export).

## Tests

- Rust : `cargo test --manifest-path src-tauri/Cargo.toml` (72 tests + 7 smoke réseaux ignorés) couvre migrations, stockage/export/import, validation, jobs, binaires (dont encodeurs H.264 matériels), providers/fallback/genai, presets/prompts, TTS, images, bible, découpage LLM, édition/réordonnancement, storyboard, voix off, bibliothèque, lots d'images, mixage audio, revue, presets plateformes/animations, sous-titres ASS/safe zones, rendu de 4 variantes 1080×1920 + golden render, TTS local Piper factice, téléchargement des voix, lexique de prononciation, annulation effective de ffmpeg avec QA ffprobe/frames/black/freeze/silence et aperçu vidéo, dialogues natifs. Smoke OpenRouter : `real_openrouter_smoke_test`, `real_openrouter_image_smoke_test`, `real_openrouter_tts_smoke_test` avec `STORY_CREATOR_API_KEY_OPENROUTER`.
- Front : `bun test` (18 tests : formatage, redaction des secrets, messages d'erreur IPC, hooks IPC et composants wizard/storyboard/fournisseurs), `bun run typecheck` vérifie le miroir des types ; `bun run lint` et `bun run build`. CI : `.github/workflows/ci.yml`.
- Les appels passent par `trackedInvoke`, donc chaque commande et son résultat/erreur sont visibles dans le DebugPanel (onglet Runtime) ; les champs sensibles (`apiKey`, `password`, `secret`, `token`, `authorization`) sont remplacés par `[REDACTED]`.


## Commandes implémentées (Phase 7 / v1.5)

### Voix locale Piper

| Commande | Arguments | Retour |
| --- | --- | --- |
| `local_tts_list_voices` | — | `LocalTtsVoice[]` (nom, langue, taille, licence, URL, SHA-256, `downloaded`) |
| `local_tts_download_voice` | `{ voiceId }` | `LocalTtsVoice` (événements `local-tts://download` : progression/annulation/erreur ; reprise après interruption) |
| `local_tts_cancel_download` | `{ voiceId }` | `boolean` |
| `local_tts_delete_voice` | `{ voiceId }` | `LocalTtsVoice[]` |

Le provider intégré `local-piper` (priorité 0, `tts: true`) utilise ces voix via `tts`/`voice_generate_episode` sans clé API ; `voice_generate_episode` accepte `lineIds` pour une régénération ciblée.

### Lexique de prononciation

| Commande | Arguments | Retour |
| --- | --- | --- |
| `pronunciation_rules_list` | `{ projectId }` | `PronunciationRule[]` |
| `pronunciation_rule_save` | `{ projectId, input: { id?, source, replacement, mode? } }` | `PronunciationRule[]` |
| `pronunciation_rule_delete` | `{ projectId, id }` | `PronunciationRule[]` |
| `pronunciation_rules_seed` | `{ projectId }` | `PronunciationRule[]` (noms du conte) |
| `pronunciation_preview` | `{ projectId, text }` | `PronunciationPreview` (transformed, appliedRules, candidates) |
| `pronunciation_synthesize_preview` | `{ projectId, input: TtsSynthesizeInput }` | `PronunciationSynthesizePreview` (texte transformé + audio data URL) |
| `pronunciation_lexicon_export` / `pronunciation_lexicon_export_file` | `{ projectId }` / `{ projectId, destination }` | JSON / chemin écrit |
| `pronunciation_lexicon_import` | `{ projectId, json }` | `PronunciationRule[]` |

Le lexique est inclus dans `manifest.json` et les exports/imports ZIP de projet. Panneau de sélection des fichiers JSON : `dialog_pick_lexicon_file`.

### Événements v1.5

- `local-tts://download` — payload `{ voiceId, fileName, downloadedBytes, totalBytes, status: downloading|done|error|cancelled, error }`.
