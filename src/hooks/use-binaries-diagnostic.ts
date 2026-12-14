"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  getBinariesDiagnostic,
  getSetting,
  setBinaryPath,
} from "@/lib/ipc/settings"
import type { BinariesDiagnostic } from "@/lib/ipc/types"
import { isTauri } from "@/lib/tauri"

async function loadDiagnosticState() {
  const [diagnostic, ffmpegPath, ffprobePath] = await Promise.all([
    getBinariesDiagnostic(),
    getSetting("ffmpeg_path"),
    getSetting("ffprobe_path"),
  ])
  return {
    diagnostic,
    ffmpegPath: ffmpegPath ?? "",
    ffprobePath: ffprobePath ?? "",
  }
}

export function useBinariesDiagnostic() {
  const [diagnostic, setDiagnostic] = useState<BinariesDiagnostic | null>(null)
  const [configured, setConfigured] = useState({ ffmpeg: "", ffprobe: "" })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isTauri()) {
      setLoading(false)
      setError(
        "Le diagnostic Tauri est disponible uniquement dans l'application desktop."
      )
      return
    }
    setLoading(true)
    try {
      const state = await loadDiagnosticState()
      setDiagnostic(state.diagnostic)
      setConfigured({ ffmpeg: state.ffmpegPath, ffprobe: state.ffprobePath })
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!isTauri()) {
      Promise.resolve().then(() => {
        if (!active) return
        setLoading(false)
        setError(
          "Le diagnostic Tauri est disponible uniquement dans l'application desktop."
        )
      })
      return () => {
        active = false
      }
    }
    loadDiagnosticState()
      .then((state) => {
        if (!active) return
        setDiagnostic(state.diagnostic)
        setConfigured({ ffmpeg: state.ffmpegPath, ffprobe: state.ffprobePath })
        setError(null)
      })
      .catch((cause: unknown) => {
        if (active) setError(getIpcErrorMessage(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const savePath = useCallback(
    async (tool: "ffmpeg" | "ffprobe", path: string) => {
      setSaving(true)
      try {
        const nextDiagnostic = await setBinaryPath(tool, path)
        setDiagnostic(nextDiagnostic)
        setConfigured((current) => ({ ...current, [tool]: path.trim() }))
        setError(null)
      } catch (cause) {
        setError(getIpcErrorMessage(cause))
      } finally {
        setSaving(false)
      }
    },
    []
  )

  return { diagnostic, configured, loading, saving, error, refresh, savePath }
}
