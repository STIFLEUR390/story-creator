import { invokeCommand } from "./client"
import type {
  SubtitleResult,
  SubtitleStyle,
  UpdateSubtitleStyleInput,
} from "./types"

export function getSubtitleStyle(projectId: string) {
  return invokeCommand<SubtitleStyle>("subtitle_style_get", { projectId })
}

export function updateSubtitleStyle(
  projectId: string,
  input: UpdateSubtitleStyleInput
) {
  return invokeCommand<SubtitleStyle>("subtitle_style_update", {
    projectId,
    input,
  })
}

export function listSubtitleFonts() {
  return invokeCommand<string[]>("subtitle_fonts_list")
}

export function generateSubtitles(
  episodeId: string,
  platformPresetId?: string | null
) {
  return invokeCommand<SubtitleResult>("subtitles_generate", {
    episodeId,
    platformPresetId: platformPresetId ?? null,
  })
}
