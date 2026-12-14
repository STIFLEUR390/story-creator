import { invokeCommand } from "./client"
import type {
  CreateLineInput,
  CreateSceneInput,
  RegenerateLineInput,
  ScriptManifest,
  ScriptSplitInput,
  UpdateEpisodeInput,
  UpdateLineInput,
  UpdateSceneInput,
} from "./types"

export function getScript(projectId: string) {
  return invokeCommand<ScriptManifest>("script_get", { projectId })
}

export function splitScriptText(input: ScriptSplitInput) {
  return invokeCommand<ScriptManifest>("script_split_text", { input })
}

export function updateEpisode(id: string, input: UpdateEpisodeInput) {
  return invokeCommand<ScriptManifest>("episode_update", { id, input })
}

export function reorderEpisodes(projectId: string, orderedIds: string[]) {
  return invokeCommand<ScriptManifest>("episodes_reorder", {
    projectId,
    orderedIds,
  })
}

export function createScene(input: CreateSceneInput) {
  return invokeCommand<ScriptManifest>("scene_create", { input })
}

export function updateScene(id: string, input: UpdateSceneInput) {
  return invokeCommand<ScriptManifest>("scene_update", { id, input })
}

export function deleteScene(id: string) {
  return invokeCommand<ScriptManifest>("scene_delete", { id })
}

export function reorderScenes(episodeId: string, orderedIds: string[]) {
  return invokeCommand<ScriptManifest>("scenes_reorder", {
    episodeId,
    orderedIds,
  })
}

export function createLine(input: CreateLineInput) {
  return invokeCommand<ScriptManifest>("line_create", { input })
}

export function updateLine(id: string, input: UpdateLineInput) {
  return invokeCommand<ScriptManifest>("line_update", { id, input })
}

export function deleteLine(id: string) {
  return invokeCommand<ScriptManifest>("line_delete", { id })
}

export function reorderLines(episodeId: string, orderedIds: string[]) {
  return invokeCommand<ScriptManifest>("lines_reorder", {
    episodeId,
    orderedIds,
  })
}

export function regenerateLine(id: string, input: RegenerateLineInput) {
  return invokeCommand<ScriptManifest>("line_regenerate", { id, input })
}
