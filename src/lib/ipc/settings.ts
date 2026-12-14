import { invokeCommand } from "./client"
import type { BinariesDiagnostic } from "./types"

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

export function setBinaryPath(tool: "ffmpeg" | "ffprobe", path: string | null) {
  return invokeCommand<BinariesDiagnostic>("settings_set_binary_path", {
    tool,
    path: path?.trim() ? path.trim() : null,
  })
}
