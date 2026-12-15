import { invokeCommand } from "./client"
import type { LocalTtsVoice } from "./types"

export function listLocalTtsVoices() {
  return invokeCommand<LocalTtsVoice[]>("local_tts_list_voices")
}

export function downloadLocalTtsVoice(voiceId: string) {
  return invokeCommand<LocalTtsVoice>("local_tts_download_voice", {
    voiceId,
  })
}

export function cancelLocalTtsDownload(voiceId: string) {
  return invokeCommand<boolean>("local_tts_cancel_download", { voiceId })
}

export function deleteLocalTtsVoice(voiceId: string) {
  return invokeCommand<LocalTtsVoice[]>("local_tts_delete_voice", {
    voiceId,
  })
}
