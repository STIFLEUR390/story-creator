import { invokeCommand } from "./client"
import type {
  AnimationPreset,
  PlatformPreset,
  ProjectAnimation,
  UpdateProjectAnimationInput,
} from "./types"

export function listPlatformPresets() {
  return invokeCommand<PlatformPreset[]>("platform_presets_list")
}

export function getPlatformPreset(id: string) {
  return invokeCommand<PlatformPreset>("platform_preset_get", { id })
}

export function listAnimationPresets() {
  return invokeCommand<AnimationPreset[]>("animation_presets_list")
}

export function getProjectAnimation(projectId: string) {
  return invokeCommand<ProjectAnimation>("project_animation_get", { projectId })
}

export function updateProjectAnimation(
  projectId: string,
  input: UpdateProjectAnimationInput
) {
  return invokeCommand<ProjectAnimation>("project_animation_update", {
    projectId,
    input,
  })
}
