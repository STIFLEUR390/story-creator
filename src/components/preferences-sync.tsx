"use client"

import { useEffect } from "react"

import {
  PREFERENCES_EVENT,
  applyPreferences,
  loadPreferences,
  type AppPreferences,
} from "@/lib/preferences"

export function PreferencesSync() {
  useEffect(() => {
    let active = true
    let current: AppPreferences = { theme: "system", language: "fr" }
    const media = window.matchMedia("(prefers-color-scheme: dark)")

    const refreshTheme = () => {
      if (current.theme === "system") {
        applyPreferences(current)
      }
    }
    const onPreferences = (event: Event) => {
      const detail = (event as CustomEvent<AppPreferences>).detail
      if (detail) {
        current = detail
        applyPreferences(current)
      }
    }
    const onStorage = () => {
      void loadPreferences().then((next) => {
        if (!active) return
        current = next
        applyPreferences(current)
      })
    }

    media.addEventListener("change", refreshTheme)
    window.addEventListener(PREFERENCES_EVENT, onPreferences)
    window.addEventListener("focus", onStorage)
    void loadPreferences().then((next) => {
      if (!active) return
      current = next
      applyPreferences(current)
    })

    return () => {
      active = false
      media.removeEventListener("change", refreshTheme)
      window.removeEventListener(PREFERENCES_EVENT, onPreferences)
      window.removeEventListener("focus", onStorage)
    }
  }, [])

  return null
}
