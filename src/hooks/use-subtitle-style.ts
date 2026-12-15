"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  generateSubtitles,
  getSubtitleStyle,
  listSubtitleFonts,
  updateSubtitleStyle,
} from "@/lib/ipc/subtitles"
import type {
  SubtitleResult,
  SubtitleStyle,
  UpdateSubtitleStyleInput,
} from "@/lib/ipc/types"

export function useSubtitleStyle(projectId: string) {
  const [style, setStyle] = useState<SubtitleStyle | null>(null)
  const [fonts, setFonts] = useState<string[]>([])
  const [result, setResult] = useState<SubtitleResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [nextStyle, nextFonts] = await Promise.all([
        getSubtitleStyle(projectId),
        listSubtitleFonts(),
      ])
      setStyle(nextStyle)
      setFonts(nextFonts)
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    Promise.all([getSubtitleStyle(projectId), listSubtitleFonts()])
      .then(([nextStyle, nextFonts]) => {
        if (!active) return
        setStyle(nextStyle)
        setFonts(nextFonts)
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
  }, [projectId])

  const update = useCallback(
    async (input: UpdateSubtitleStyleInput) => {
      setError(null)
      try {
        const next = await updateSubtitleStyle(projectId, input)
        setStyle(next)
        return next
      } catch (cause) {
        setError(getIpcErrorMessage(cause))
        throw cause
      }
    },
    [projectId]
  )

  const generate = useCallback(
    async (episodeId: string, platformId?: string | null) => {
      setBusy(true)
      setError(null)
      try {
        const next = await generateSubtitles(episodeId, platformId)
        setResult(next)
        return next
      } catch (cause) {
        setError(getIpcErrorMessage(cause))
        throw cause
      } finally {
        setBusy(false)
      }
    },
    []
  )

  return {
    style,
    fonts,
    result,
    loading,
    busy,
    error,
    refresh,
    update,
    generate,
  }
}

export type SubtitleStyleApi = ReturnType<typeof useSubtitleStyle>
