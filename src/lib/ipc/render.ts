import { invokeCommand } from "./client"
import type { Job, RenderInput, RenderPreview, RenderQaReport } from "./types"

export function startRender(input: RenderInput) {
  return invokeCommand<Job>("render_start", { input })
}

export function previewRender(episodeId: string, platformPresetId: string) {
  return invokeCommand<RenderPreview>("render_preview", {
    episodeId,
    platformPresetId,
  })
}

export function validateRender(episodeId: string, platformPresetId: string) {
  return invokeCommand<RenderQaReport>("render_validate", {
    episodeId,
    platformPresetId,
  })
}
