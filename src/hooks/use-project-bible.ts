"use client"

import { useCallback, useEffect, useState } from "react"

import {
  createCharacter as createCharacterIpc,
  deleteCharacter as deleteCharacterIpc,
  getProjectBible,
  updateCharacter as updateCharacterIpc,
  updateProjectBible as updateProjectBibleIpc,
} from "@/lib/ipc/bible"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  createLocation,
  deleteLocation,
  updateLocation,
} from "@/lib/ipc/styles"
import type {
  CreateCharacterInput,
  CreateLocationInput,
  ProjectBible,
  UpdateCharacterInput,
  UpdateLocationInput,
  UpdateProjectBibleInput,
} from "@/lib/ipc/types"

export function useProjectBible(projectId: string) {
  const [bible, setBible] = useState<ProjectBible | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setBible(await getProjectBible(projectId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    getProjectBible(projectId)
      .then((next) => {
        if (!active) return
        setBible(next)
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

  const updateBible = useCallback(
    async (input: UpdateProjectBibleInput) => {
      const next = await updateProjectBibleIpc(projectId, input)
      setBible(next)
      return next
    },
    [projectId]
  )

  const createCharacter = useCallback(
    async (input: CreateCharacterInput) => {
      await createCharacterIpc(input)
      await refresh()
    },
    [refresh]
  )

  const updateCharacter = useCallback(
    async (id: string, input: UpdateCharacterInput) => {
      await updateCharacterIpc(id, input)
      await refresh()
    },
    [refresh]
  )

  const deleteCharacter = useCallback(
    async (id: string) => {
      await deleteCharacterIpc(id)
      await refresh()
    },
    [refresh]
  )

  const createLocationAction = useCallback(
    async (input: CreateLocationInput) => {
      await createLocation(input)
      await refresh()
    },
    [refresh]
  )

  const updateLocationAction = useCallback(
    async (id: string, input: UpdateLocationInput) => {
      await updateLocation(id, input)
      await refresh()
    },
    [refresh]
  )

  const deleteLocationAction = useCallback(
    async (id: string) => {
      await deleteLocation(id)
      await refresh()
    },
    [refresh]
  )

  return {
    bible,
    loading,
    error,
    refresh,
    updateBible,
    createCharacter,
    updateCharacter,
    deleteCharacter,
    createLocation: createLocationAction,
    updateLocation: updateLocationAction,
    deleteLocation: deleteLocationAction,
  }
}

export type ProjectBibleApi = ReturnType<typeof useProjectBible>
