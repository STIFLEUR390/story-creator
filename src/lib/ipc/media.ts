import { invokeCommand } from "./client"
import type {
  CreateVoiceProfileInput,
  ImageBatchInput,
  ImageBatchResult,
  TtsSynthesizeInput,
  TtsSynthesizeResult,
  TtsVoiceOption,
  UpdateVoiceProfileInput,
  VoiceProfile,
} from "./types"

export function listVoiceProfiles(projectId?: string) {
  return invokeCommand<VoiceProfile[]>("voice_profiles_list", {
    projectId: projectId ?? null,
  })
}

export function createVoiceProfile(input: CreateVoiceProfileInput) {
  return invokeCommand<VoiceProfile>("voice_profile_create", { input })
}

export function updateVoiceProfile(id: string, input: UpdateVoiceProfileInput) {
  return invokeCommand<VoiceProfile>("voice_profile_update", { id, input })
}

export function deleteVoiceProfile(id: string) {
  return invokeCommand<void>("voice_profile_delete", { id })
}

export function listTtsVoices() {
  return invokeCommand<TtsVoiceOption[]>("tts_list_voices")
}

export function synthesizeSpeech(input: TtsSynthesizeInput) {
  return invokeCommand<TtsSynthesizeResult>("media_synthesize_speech", {
    input,
  })
}

export function generateImages(input: ImageBatchInput) {
  return invokeCommand<ImageBatchResult>("media_generate_images", { input })
}
