"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  createLine as createLineIpc,
  createScene as createSceneIpc,
  deleteLine as deleteLineIpc,
  deleteScene as deleteSceneIpc,
  getScript,
  regenerateLine as regenerateLineIpc,
  reorderEpisodes as reorderEpisodesIpc,
  reorderLines as reorderLinesIpc,
  reorderScenes as reorderScenesIpc,
  splitScriptText,
  updateEpisode as updateEpisodeIpc,
  updateLine as updateLineIpc,
  updateScene as updateSceneIpc,
} from "@/lib/ipc/script"
import type {
  CreateLineInput,
  CreateSceneInput,
  RegenerateLineInput,
  ScriptManifest,
  ScriptSplitInput,
  UpdateEpisodeInput,
  UpdateLineInput,
  UpdateSceneInput,
} from "@/lib/ipc/types"

export function useScriptEditor(projectId: string) {
  const [manifest, setManifest] = useState<ScriptManifest | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setManifest(await getScript(projectId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    getScript(projectId)
      .then((next) => {
        if (!active) return
        setManifest(next)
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

  const apply = useCallback((next: ScriptManifest) => {
    setManifest(next)
    setError(null)
    return next
  }, [])

  const splitText = useCallback(
    async (input: Omit<ScriptSplitInput, "projectId">) => {
      const next = await splitScriptText({ ...input, projectId })
      return apply(next)
    },
    [apply, projectId]
  )

  const updateEpisode = useCallback(
    async (id: string, input: UpdateEpisodeInput) => {
      return apply(await updateEpisodeIpc(id, input))
    },
    [apply]
  )

  const reorderEpisodes = useCallback(
    async (orderedIds: string[]) => {
      return apply(await reorderEpisodesIpc(projectId, orderedIds))
    },
    [apply, projectId]
  )

  const createScene = useCallback(
    async (input: CreateSceneInput) => {
      return apply(await createSceneIpc(input))
    },
    [apply]
  )

  const updateScene = useCallback(
    async (id: string, input: UpdateSceneInput) => {
      return apply(await updateSceneIpc(id, input))
    },
    [apply]
  )

  const deleteScene = useCallback(
    async (id: string) => {
      return apply(await deleteSceneIpc(id))
    },
    [apply]
  )

  const reorderScenes = useCallback(
    async (episodeId: string, orderedIds: string[]) => {
      return apply(await reorderScenesIpc(episodeId, orderedIds))
    },
    [apply]
  )

  const createLine = useCallback(
    async (input: CreateLineInput) => {
      return apply(await createLineIpc(input))
    },
    [apply]
  )

  const updateLine = useCallback(
    async (id: string, input: UpdateLineInput) => {
      return apply(await updateLineIpc(id, input))
    },
    [apply]
  )

  const deleteLine = useCallback(
    async (id: string) => {
      return apply(await deleteLineIpc(id))
    },
    [apply]
  )

  const reorderLines = useCallback(
    async (episodeId: string, orderedIds: string[]) => {
      return apply(await reorderLinesIpc(episodeId, orderedIds))
    },
    [apply]
  )

  const regenerateLine = useCallback(
    async (id: string, input: RegenerateLineInput) => {
      return apply(await regenerateLineIpc(id, input))
    },
    [apply]
  )

  return {
    manifest,
    loading,
    error,
    refresh,
    splitText,
    updateEpisode,
    reorderEpisodes,
    createScene,
    updateScene,
    deleteScene,
    reorderScenes,
    createLine,
    updateLine,
    deleteLine,
    reorderLines,
    regenerateLine,
  }
}

export type ScriptEditorApi = ReturnType<typeof useScriptEditor>
