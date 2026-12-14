# Contrat IPC — Story Creator

Toutes les commandes Tauri sont appelées depuis le front via `src/lib/ipc/client.ts` (`invokeCommand` → `trackedInvoke`), jamais directement. Les arguments et retours sont en `camelCase` (sérialisation serde `rename_all = "camelCase"`).

Les erreurs ont toujours la forme :

```json
{ "code": "VALIDATION_ERROR | NOT_FOUND | CONFLICT | INTERNAL_ERROR", "message": "…" }
```

## Domaines

| Domaine | Préfixe commandes | Phase |
| --- | --- | --- |
| projets / stockage | `project*`, `projects_*` | 1 (implémenté) |
| jobs | `job*`, `jobs_*` | 1 (implémenté) |
| réglages / binaires | `settings_*` | 1 (implémenté) |
| fournisseurs | `provider_*` | 2 (planifié) |
| scénario / storyboard | `script_*`, `storyboard_*`, `episode_*`, `scene_*`, `line_*` | 3 (planifié) |
| médias | `media_*` | 4 (planifié) |
| rendu | `render_*` | 5 (planifié) |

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

type JobLog = { id: number; jobId: string; level: string; message: string; createdAt: string }

type BinariesDiagnostic = {
  ffmpeg: BinaryInfo
  ffprobe: BinaryInfo
  h264Encoders: string[]
  hardwareEncoders: { libx264: boolean; libopenh264: boolean; h264_vaapi: boolean }
  ready: boolean
  errors: string[]
}
```

## Commandes implémentées (Phase 1)

### Projets / stockage

| Commande | Arguments | Retour | Notes |
| --- | --- | --- | --- |
| `projects_list` | — | `Project[]` | Triés par `updatedAt` décroissant. |
| `project_get` | `{ id }` | `Project` | `NOT_FOUND` si absent. |
| `project_create` | `{ input: { name, description?, language?, sourceText? } }` | `Project` | `name` trim non vide ≤ 200 car., langue défaut `fr`, crée l'arborescence + `manifest.json`. |
| `project_update` | `{ id, input: { name?, description?, language?, sourceText? } }` | `Project` | Valide nom/langue, réécrit le manifeste. |
| `project_delete` | `{ id }` | `void` | Supprime la ligne (cascade) et le dossier projet. |
| `project_duplicate` | `{ id }` | `Project` | Nouveau nom `… (copie)`, copie les fichiers et recrée le manifeste. |
| `project_export_zip` | `{ id, destination }` | `string` | Écrit `manifest.json` + `media/` dans le zip ; exclut `cache/` et `out/`. |
| `project_import_zip` | `{ zipPath }` | `Project` | Valide format/version du manifeste et chemins ; nouveau `id`. |
| `project_cleanup_orphans` | — | `{ removedProjectDirs: string[], removedFiles: string[] }` | Supprime les dossiers projet inconnus et médias non référencés. |

### Jobs

| Commande | Arguments | Retour | Notes |
| --- | --- | --- | --- |
| `jobs_list` | `{ projectId?: string \| null }` | `Job[]` | Filtre optionnel par projet, plus récents d'abord. |
| `job_get` | `{ id }` | `Job` | `NOT_FOUND` si absent. |
| `job_logs` | `{ id }` | `JobLog[]` | Ordre chronologique. |
| `job_cancel` | `{ id }` | `Job` | Annulation coopérative ; `CONFLICT` si déjà terminé. |
| `job_retry` | `{ id }` | `Job` | Seulement `error` ou `cancelled` ; `CONFLICT` sinon. |

L'enfilement des jobs est interne pour l'instant (`JobManager::submit`) ; les commandes d'enfilement par domaine arriveront avec les phases 2–5.

**Événements émis par le backend** (écoutés avec `@tauri-apps/api/event`) :

- `job://updated` — payload `Job` (création, démarrage, progression, fin, annulation, retry).
- `job://log` — payload `JobLog` (nouvelle ligne de journal).

### Réglages / binaires

| Commande | Arguments | Retour | Notes |
| --- | --- | --- | --- |
| `settings_get` | `{ key }` | `string \| null` | Clé 1–100 car. |
| `settings_set` | `{ key, value }` | `void` | Valeur ≤ 4096 car. |
| `settings_delete` | `{ key }` | `void` | — |
| `settings_binaries_diagnostic` | — | `BinariesDiagnostic` | Résout ffmpeg/ffprobe, versions, encodeurs H.264, erreurs. |
| `settings_set_binary_path` | `{ tool: "ffmpeg" \| "ffprobe", path: string \| null }` | `BinariesDiagnostic` | Vide/`null` efface le chemin personnalisé. |

## Services front

- `src/lib/ipc/projects.ts` : `listProjects`, `getProject`, `createProject`, `updateProject`, `deleteProject`, `duplicateProject`, `exportProjectZip`, `importProjectZip`, `cleanupProjectOrphans`.
- `src/lib/ipc/jobs.ts` : `listJobs`, `getJob`, `getJobLogs`, `cancelJob`, `retryJob`.
- `src/lib/ipc/settings.ts` : `getSetting`, `setSetting`, `deleteSetting`, `getBinariesDiagnostic`, `setBinaryPath`.
- Hooks : `useProjects`, `useJobs` (rafraîchit sur les événements), `useBinariesDiagnostic`.

## Tests

- Rust : `cargo test --manifest-path src-tauri/Cargo.toml` couvre migrations, stockage/export/import, validation, jobs (parallélisme, annulation, retry, reprise) et diagnostic binaires.
- Front : `bun run typecheck` vérifie le miroir des types ; `bun run lint` et `bun run build`.
- Les appels passent par `trackedInvoke`, donc chaque commande et son résultat/erreur sont visibles dans le DebugPanel (onglet Runtime).
