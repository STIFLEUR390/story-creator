"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  deleteVoiceProfile as deleteVoiceProfileIpc,
  listTtsVoices,
  listVoiceProfiles,
  updateVoiceProfile as updateVoiceProfileIpc,
} from "@/lib/ipc/media"
import type {
  TtsVoiceOption,
  UpdateVoiceProfileInput,
  VoiceProfile,
} from "@/lib/ipc/types"
import { isTauri } from "@/lib/tauri"

export function useVoiceProfiles(projectId?: string) {
  const [profiles, setProfiles] = useState<VoiceProfile[]>([])
  const [voices, setVoices] = useState<TtsVoiceOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [nextProfiles, nextVoices] = await Promise.all([
        listVoiceProfiles(projectId),
        listTtsVoices(),
      ])
      setProfiles(nextProfiles)
      setVoices(nextVoices)
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    if (!isTauri()) {
      Promise.resolve().then(() => {
        if (!active) return
        setLoading(false)
        setError(
          "Les voix TTS sont disponibles uniquement dans l'application desktop."
        )
      })
      return () => {
        active = false
      }
    }
    Promise.all([listVoiceProfiles(projectId), listTtsVoices()])
      .then(([nextProfiles, nextVoices]) => {
        if (!active) return
        setProfiles(nextProfiles)
        setVoices(nextVoices)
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

  const updateProfile = useCallback(
    async (id: string, input: UpdateVoiceProfileInput) => {
      await updateVoiceProfileIpc(id, input)
      await refresh()
    },
    [refresh]
  )

  const deleteProfile = useCallback(
    async (id: string) => {
      await deleteVoiceProfileIpc(id)
      await refresh()
    },
    [refresh]
  )

  return {
    profiles,
    voices,
    loading,
    error,
    refresh,
    updateProfile,
    deleteProfile,
  }
}
