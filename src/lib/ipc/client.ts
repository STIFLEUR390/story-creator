import { trackedInvoke } from "@/lib/tauri"

export async function invokeCommand<T>(
  command: string,
  args?: Record<string, unknown>
): Promise<T> {
  return trackedInvoke<T>(command, args)
}

export function getIpcErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error
  }
  if (error && typeof error === "object") {
    const candidate = error as { message?: unknown; code?: unknown }
    if (typeof candidate.message === "string") {
      return candidate.message
    }
  }
  return "Erreur inconnue"
}
