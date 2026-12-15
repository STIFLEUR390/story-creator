import { invokeCommand } from "./client"
import type { Job, RenderInput, RenderQaReport } from "./types"

export function startRender(input: RenderInput) {
  return invokeCommand<Job>("render_start", { input })
}

export function validateRender(episodeId: string, platformPresetId: string) {
  return invokeCommand<RenderQaReport>("render_validate", {
    episodeId,
    platformPresetId,
  })
}
