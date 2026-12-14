import { invokeCommand } from "./client"
import type {
  CreateLocationInput,
  CreateStylePresetInput,
  Location,
  PromptBuildInput,
  PromptBuildResult,
  StylePreset,
  UpdateLocationInput,
  UpdateStylePresetInput,
} from "./types"

export function listStylePresets() {
  return invokeCommand<StylePreset[]>("style_presets_list")
}

export function getStylePreset(id: string) {
  return invokeCommand<StylePreset>("style_preset_get", { id })
}

export function createStylePreset(input: CreateStylePresetInput) {
  return invokeCommand<StylePreset>("style_preset_create", { input })
}

export function updateStylePreset(id: string, input: UpdateStylePresetInput) {
  return invokeCommand<StylePreset>("style_preset_update", { id, input })
}

export function deleteStylePreset(id: string) {
  return invokeCommand<void>("style_preset_delete", { id })
}

export function listLocations(projectId?: string) {
  return invokeCommand<Location[]>("locations_list", {
    projectId: projectId ?? null,
  })
}

export function createLocation(input: CreateLocationInput) {
  return invokeCommand<Location>("location_create", { input })
}

export function updateLocation(id: string, input: UpdateLocationInput) {
  return invokeCommand<Location>("location_update", { id, input })
}

export function deleteLocation(id: string) {
  return invokeCommand<void>("location_delete", { id })
}

export function buildImagePrompt(input: PromptBuildInput) {
  return invokeCommand<PromptBuildResult>("prompt_build_image", { input })
}
