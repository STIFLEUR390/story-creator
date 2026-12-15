"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  getProjectAnimation,
  listAnimationPresets,
  updateProjectAnimation,
} from "@/lib/ipc/platform"
import type {
  AnimationPreset,
  ProjectAnimation,
  UpdateProjectAnimationInput,
} from "@/lib/ipc/types"

export function useProjectAnimation(projectId: string) {
  const [animation, setAnimation] = useState<ProjectAnimation | null>(null)
  const [presets, setPresets] = useState<AnimationPreset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [nextAnimation, nextPresets] = await Promise.all([
        getProjectAnimation(projectId),
        listAnimationPresets(),
      ])
      setAnimation(nextAnimation)
      setPresets(nextPresets)
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    Promise.all([getProjectAnimation(projectId), listAnimationPresets()])
      .then(([nextAnimation, nextPresets]) => {
        if (!active) return
        setAnimation(nextAnimation)
        setPresets(nextPresets)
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
    async (input: UpdateProjectAnimationInput) => {
      setError(null)
      try {
        const next = await updateProjectAnimation(projectId, input)
        setAnimation(next)
        return next
      } catch (cause) {
        setError(getIpcErrorMessage(cause))
        throw cause
      }
    },
    [projectId]
  )

  return { animation, presets, loading, error, refresh, update }
}

export type ProjectAnimationApi = ReturnType<typeof useProjectAnimation>
