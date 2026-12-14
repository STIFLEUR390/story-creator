import { invokeCommand } from "./client"
import type {
  RegenerateShotImageInput,
  StoryboardResult,
  UpdateShotInput,
} from "./types"

export function getStoryboard(episodeId: string) {
  return invokeCommand<StoryboardResult>("storyboard_get", { episodeId })
}

export function generateStoryboard(episodeId: string) {
  return invokeCommand<StoryboardResult>("storyboard_generate", { episodeId })
}

export function updateStoryboardShot(shotId: string, input: UpdateShotInput) {
  return invokeCommand<StoryboardResult>("storyboard_update_shot", {
    shotId,
    input,
  })
}

export function regenerateShotPrompt(shotId: string) {
  return invokeCommand<StoryboardResult>("storyboard_regenerate_prompt", {
    shotId,
  })
}

export function regenerateShotImage(
  shotId: string,
  input: RegenerateShotImageInput
) {
  return invokeCommand<StoryboardResult>("storyboard_regenerate_image", {
    shotId,
    input,
  })
}
