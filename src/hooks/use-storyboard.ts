"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import { replaceShotImage } from "@/lib/ipc/library"
import { generateEpisodeImages } from "@/lib/ipc/production"
import { generateContactSheet, updateShotReview } from "@/lib/ipc/review"
import {
  generateStoryboard,
  getStoryboard,
  regenerateShotImage,
  regenerateShotPrompt,
  updateStoryboardShot,
} from "@/lib/ipc/storyboard"
import type {
  ContactSheetResult,
  EpisodeImageRequest,
  EpisodeImagesResult,
  RegenerateShotImageInput,
  StoryboardResult,
  UpdateReviewInput,
  UpdateShotInput,
} from "@/lib/ipc/types"

export function useStoryboard(episodeId: string) {
  const [storyboard, setStoryboard] = useState<StoryboardResult | null>(null)
  const [contactSheet, setContactSheet] = useState<ContactSheetResult | null>(
    null
  )
  const [episodeImages, setEpisodeImages] =
    useState<EpisodeImagesResult | null>(null)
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
    setContactSheet(null)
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

  const generateImages = useCallback(
    async (input: EpisodeImageRequest) => {
      const next = await generateEpisodeImages(episodeId, input)
      setEpisodeImages(next)
      const refreshed = await getStoryboard(episodeId)
      setStoryboard(refreshed)
      setContactSheet(null)
      setError(null)
      return next
    },
    [episodeId]
  )

  const updateReview = useCallback(
    async (shotId: string, input: UpdateReviewInput) => {
      return apply(await updateShotReview(shotId, input))
    },
    [apply]
  )

  const buildContactSheet = useCallback(async () => {
    const sheet = await generateContactSheet(episodeId)
    setContactSheet(sheet)
    return sheet
  }, [episodeId])

  const replaceImage = useCallback(
    async (shotId: string, assetId: string) => {
      return apply(await replaceShotImage(shotId, assetId))
    },
    [apply]
  )

  return {
    storyboard,
    contactSheet,
    episodeImages,
    loading,
    error,
    refresh,
    setStoryboard,
    generate,
    updateShot,
    regeneratePrompt,
    regenerateImage,
    generateImages,
    updateReview,
    buildContactSheet,
    replaceImage,
  }
}

export type StoryboardApi = ReturnType<typeof useStoryboard>
