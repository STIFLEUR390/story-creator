import { invokeCommand } from "./client"
import type {
  EpisodeTimings,
  VoiceGenerateInput,
  VoiceGenerationResult,
} from "./types"

export function generateEpisodeVoice(
  episodeId: string,
  input: VoiceGenerateInput
) {
  return invokeCommand<VoiceGenerationResult>("voice_generate_episode", {
    episodeId,
    input,
  })
}

export function getEpisodeTimings(episodeId: string) {
  return invokeCommand<EpisodeTimings>("voice_get_timings", { episodeId })
}
