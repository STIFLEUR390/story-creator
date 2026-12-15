"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import { listAnimationPresets, listPlatformPresets } from "@/lib/ipc/platform"
import type { AnimationPreset, PlatformPreset } from "@/lib/ipc/types"

export function usePlatforms() {
  const [platforms, setPlatforms] = useState<PlatformPreset[]>([])
  const [animations, setAnimations] = useState<AnimationPreset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [nextPlatforms, nextAnimations] = await Promise.all([
        listPlatformPresets(),
        listAnimationPresets(),
      ])
      setPlatforms(nextPlatforms)
      setAnimations(nextAnimations)
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listPlatformPresets(), listAnimationPresets()])
      .then(([nextPlatforms, nextAnimations]) => {
        if (!active) return
        setPlatforms(nextPlatforms)
        setAnimations(nextAnimations)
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

  return { platforms, animations, loading, error, refresh }
}

export type PlatformsApi = ReturnType<typeof usePlatforms>
