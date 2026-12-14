"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import { generateEpisodeVoice, getEpisodeTimings } from "@/lib/ipc/voice"
import type {
  EpisodeTimings,
  VoiceGenerateInput,
  VoiceGenerationResult,
} from "@/lib/ipc/types"

export function useVoiceProduction(episodeId: string) {
  const [timings, setTimings] = useState<EpisodeTimings | null>(null)
  const [result, setResult] = useState<VoiceGenerationResult | null>(null)
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setTimings(await getEpisodeTimings(episodeId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [episodeId])

  useEffect(() => {
    let active = true
    getEpisodeTimings(episodeId)
      .then((next) => {
        if (!active) return
        setTimings(next)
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
  }, [episodeId])

  const generate = useCallback(
    async (input: VoiceGenerateInput) => {
      setGenerating(true)
      setError(null)
      try {
        const next = await generateEpisodeVoice(episodeId, input)
        setResult(next)
        setTimings(next.timings)
        return next
      } catch (cause) {
        setError(getIpcErrorMessage(cause))
        throw cause
      } finally {
        setGenerating(false)
      }
    },
    [episodeId]
  )

  return { timings, result, generating, loading, error, refresh, generate }
}

export type VoiceProductionApi = ReturnType<typeof useVoiceProduction>
