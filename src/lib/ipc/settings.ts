import { invokeCommand } from "./client"
import type {
  BinariesDiagnostic,
  MediaPreview,
  SystemDiagnostic,
} from "./types"

export function getSetting(key: string) {
  return invokeCommand<string | null>("settings_get", { key })
}

export function setSetting(key: string, value: string) {
  return invokeCommand<void>("settings_set", { key, value })
}

export function deleteSetting(key: string) {
  return invokeCommand<void>("settings_delete", { key })
}

export function getBinariesDiagnostic() {
  return invokeCommand<BinariesDiagnostic>("settings_binaries_diagnostic")
}

export function getSystemDiagnostic() {
  return invokeCommand<SystemDiagnostic>("settings_system_diagnostic")
}

export function previewCacheFile(path: string) {
  return invokeCommand<MediaPreview>("settings_preview_cache_file", { path })
}

export function setBinaryPath(tool: "ffmpeg" | "ffprobe", path: string | null) {
  return invokeCommand<BinariesDiagnostic>("settings_set_binary_path", {
    tool,
    path: path?.trim() ? path.trim() : null,
  })
}
