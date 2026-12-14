import { invokeCommand } from "./client"
import type { EpisodeImageRequest, EpisodeImagesResult } from "./types"

export function generateEpisodeImages(
  episodeId: string,
  input: EpisodeImageRequest
) {
  return invokeCommand<EpisodeImagesResult>(
    "storyboard_generate_episode_images",
    { episodeId, input }
  )
}
