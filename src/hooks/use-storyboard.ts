"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  generateStoryboard,
  getStoryboard,
  regenerateShotImage,
  regenerateShotPrompt,
  updateStoryboardShot,
} from "@/lib/ipc/storyboard"
import type {
  RegenerateShotImageInput,
  StoryboardResult,
  UpdateShotInput,
} from "@/lib/ipc/types"

export function useStoryboard(episodeId: string) {
  const [storyboard, setStoryboard] = useState<StoryboardResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setStoryboard(await getStoryboard(episodeId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [episodeId])

  useEffect(() => {
    let active = true
    getStoryboard(episodeId)
      .then((next) => {
        if (!active) return
        setStoryboard(next)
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

  const apply = useCallback((next: StoryboardResult) => {
    setStoryboard(next)
    setError(null)
    return next
  }, [])

  const generate = useCallback(async () => {
    return apply(await generateStoryboard(episodeId))
  }, [apply, episodeId])

  const updateShot = useCallback(
    async (shotId: string, input: UpdateShotInput) => {
      return apply(await updateStoryboardShot(shotId, input))
    },
    [apply]
  )

  const regeneratePrompt = useCallback(
    async (shotId: string) => {
      return apply(await regenerateShotPrompt(shotId))
    },
    [apply]
  )

  const regenerateImage = useCallback(
    async (shotId: string, input: RegenerateShotImageInput) => {
      return apply(await regenerateShotImage(shotId, input))
    },
    [apply]
  )

  return {
    storyboard,
    loading,
    error,
    refresh,
    setStoryboard,
    generate,
    updateShot,
    regeneratePrompt,
    regenerateImage,
  }
}

export type StoryboardApi = ReturnType<typeof useStoryboard>
