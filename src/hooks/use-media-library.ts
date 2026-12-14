"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  deleteMedia as deleteMediaIpc,
  getMediaPreview,
  importMediaFile,
  listMedia,
  setMediaFavorite,
} from "@/lib/ipc/library"
import type {
  ImportMediaInput,
  MediaAsset,
  MediaPreview,
} from "@/lib/ipc/types"

export function useMediaLibrary(projectId: string) {
  const [assets, setAssets] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setAssets(await listMedia(projectId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    listMedia(projectId)
      .then((next) => {
        if (!active) return
        setAssets(next)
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

  const importFile = useCallback(
    async (input: Omit<ImportMediaInput, "projectId">) => {
      const asset = await importMediaFile({ ...input, projectId })
      await refresh()
      return asset
    },
    [projectId, refresh]
  )

  const remove = useCallback(
    async (id: string) => {
      await deleteMediaIpc(id)
      await refresh()
    },
    [refresh]
  )

  const setFavorite = useCallback(async (id: string, favorite: boolean) => {
    const updated = await setMediaFavorite(id, favorite)
    setAssets((current) =>
      current.map((asset) => (asset.id === updated.id ? updated : asset))
    )
    return updated
  }, [])

  const preview = useCallback(async (id: string): Promise<MediaPreview> => {
    return getMediaPreview(id)
  }, [])

  return {
    assets,
    loading,
    error,
    refresh,
    importFile,
    remove,
    setFavorite,
    preview,
  }
}

export type MediaLibraryApi = ReturnType<typeof useMediaLibrary>
