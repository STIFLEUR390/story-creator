import { invokeCommand } from "./client"
import type { UpdateCheckResult } from "./types"

export function checkForUpdates() {
  return invokeCommand<UpdateCheckResult>("update_check")
}

export function installUpdate() {
  return invokeCommand<void>("update_install")
}
