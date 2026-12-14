import { invokeCommand } from "./client"
import type {
  SoundtrackMixResult,
  SoundtrackPreviewResult,
  SoundtrackSettings,
  UpdateSoundtrackInput,
} from "./types"

export function getSoundtrack(episodeId: string) {
  return invokeCommand<SoundtrackSettings>("soundtrack_get", { episodeId })
}

export function updateSoundtrack(
  episodeId: string,
  input: UpdateSoundtrackInput
) {
  return invokeCommand<SoundtrackSettings>("soundtrack_update", {
    episodeId,
    input,
  })
}

export function importSoundtrackMusic(
  episodeId: string,
  sourcePath: string,
  loopMusic?: boolean
) {
  return invokeCommand<SoundtrackSettings>("soundtrack_import_music", {
    episodeId,
    sourcePath,
    loopMusic: loopMusic ?? null,
  })
}

export function previewSoundtrack(episodeId: string) {
  return invokeCommand<SoundtrackPreviewResult>("soundtrack_preview", {
    episodeId,
  })
}

export function mixEpisodeSoundtrack(episodeId: string) {
  return invokeCommand<SoundtrackMixResult>("soundtrack_mix", {
    episodeId,
  })
}
