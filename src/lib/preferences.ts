import { getSetting, setSetting } from "@/lib/ipc/settings"
import { isTauri } from "@/lib/tauri"

export type AppTheme = "system" | "light" | "dark"
export type AppLanguage = "fr" | "en"

export type AppPreferences = {
  theme: AppTheme
  language: AppLanguage
}

export const PREFERENCES_EVENT = "story-creator:preferences-changed"

const DEFAULTS: AppPreferences = { theme: "system", language: "fr" }

function parseTheme(value: string | null): AppTheme {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : DEFAULTS.theme
}

function parseLanguage(value: string | null): AppLanguage {
  return value === "en" || value === "fr" ? value : DEFAULTS.language
}

export function applyPreferences(preferences: AppPreferences) {
  if (typeof document === "undefined") {
    return
  }
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  const dark =
    preferences.theme === "dark" ||
    (preferences.theme === "system" && prefersDark)
  document.documentElement.classList.toggle("dark", dark)
  document.documentElement.style.colorScheme = dark ? "dark" : "light"
  document.documentElement.lang = preferences.language
}

export async function loadPreferences(): Promise<AppPreferences> {
  if (!isTauri()) {
    return DEFAULTS
  }
  try {
    const [theme, language] = await Promise.all([
      getSetting("app_theme"),
      getSetting("app_language"),
    ])
    return {
      theme: parseTheme(theme),
      language: parseLanguage(language),
    }
  } catch {
    return DEFAULTS
  }
}

export async function savePreferences(
  preferences: AppPreferences
): Promise<AppPreferences> {
  if (isTauri()) {
    await Promise.all([
      setSetting("app_theme", preferences.theme),
      setSetting("app_language", preferences.language),
    ])
  }
  applyPreferences(preferences)
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(PREFERENCES_EVENT, { detail: preferences })
    )
  }
  return preferences
}
