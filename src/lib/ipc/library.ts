import { invokeCommand } from "./client"
import type {
  ImportMediaInput,
  MediaAsset,
  MediaPreview,
  StoryboardResult,
} from "./types"

export function listMedia(
  projectId: string,
  kind?: string,
  favoritesOnly?: boolean
) {
  return invokeCommand<MediaAsset[]>("media_list", {
    projectId,
    kind: kind ?? null,
    favoritesOnly: favoritesOnly ?? false,
  })
}

export function importMediaFile(input: ImportMediaInput) {
  return invokeCommand<MediaAsset>("media_import_file", { input })
}

export function deleteMedia(id: string) {
  return invokeCommand<void>("media_delete", { id })
}

export function setMediaFavorite(id: string, favorite: boolean) {
  return invokeCommand<MediaAsset>("media_set_favorite", { id, favorite })
}

export function getMediaPreview(id: string) {
  return invokeCommand<MediaPreview>("media_preview", { id })
}

export function replaceShotImage(shotId: string, assetId: string) {
  return invokeCommand<StoryboardResult>("media_replace_shot_image", {
    shotId,
    assetId,
  })
}

export function replaceSceneImage(sceneId: string, assetId: string) {
  return invokeCommand<StoryboardResult>("media_replace_scene_image", {
    sceneId,
    assetId,
  })
}
