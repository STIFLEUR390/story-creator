"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  getSoundtrack,
  importSoundtrackMusic,
  mixEpisodeSoundtrack,
  previewSoundtrack,
  updateSoundtrack as updateSoundtrackIpc,
} from "@/lib/ipc/soundtrack"
import type {
  SoundtrackMixResult,
  SoundtrackPreviewResult,
  SoundtrackSettings,
  UpdateSoundtrackInput,
} from "@/lib/ipc/types"

export function useSoundtrack(episodeId: string) {
  const [settings, setSettings] = useState<SoundtrackSettings | null>(null)
  const [preview, setPreview] = useState<SoundtrackPreviewResult | null>(null)
  const [mix, setMix] = useState<SoundtrackMixResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setSettings(await getSoundtrack(episodeId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [episodeId])

  useEffect(() => {
    let active = true
    getSoundtrack(episodeId)
      .then((next) => {
        if (!active) return
        setSettings(next)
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

  const update = useCallback(
    async (input: UpdateSoundtrackInput) => {
      setError(null)
      try {
        const next = await updateSoundtrackIpc(episodeId, input)
        setSettings(next)
        return next
      } catch (cause) {
        setError(getIpcErrorMessage(cause))
        throw cause
      }
    },
    [episodeId]
  )

  const importMusic = useCallback(
    async (sourcePath: string, loopMusic?: boolean) => {
      setBusy(true)
      setError(null)
      try {
        const next = await importSoundtrackMusic(
          episodeId,
          sourcePath,
          loopMusic
        )
        setSettings(next)
        return next
      } catch (cause) {
        setError(getIpcErrorMessage(cause))
        throw cause
      } finally {
        setBusy(false)
      }
    },
    [episodeId]
  )

  const generatePreview = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const next = await previewSoundtrack(episodeId)
      setPreview(next)
      return next
    } catch (cause) {
      const message = getIpcErrorMessage(cause)
      setError(message)
      throw new Error(message, { cause })
    } finally {
      setBusy(false)
    }
  }, [episodeId])

  const generateMix = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const next = await mixEpisodeSoundtrack(episodeId)
      setMix(next)
      return next
    } catch (cause) {
      const message = getIpcErrorMessage(cause)
      setError(message)
      throw new Error(message, { cause })
    } finally {
      setBusy(false)
    }
  }, [episodeId])

  return {
    settings,
    preview,
    mix,
    loading,
    busy,
    error,
    refresh,
    update,
    importMusic,
    generatePreview,
    generateMix,
  }
}

export type SoundtrackApi = ReturnType<typeof useSoundtrack>
