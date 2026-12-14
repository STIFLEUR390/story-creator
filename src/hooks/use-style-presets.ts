"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  createStylePreset as createStylePresetIpc,
  deleteStylePreset as deleteStylePresetIpc,
  listStylePresets,
  updateStylePreset as updateStylePresetIpc,
} from "@/lib/ipc/styles"
import type {
  CreateStylePresetInput,
  StylePreset,
  UpdateStylePresetInput,
} from "@/lib/ipc/types"

export function useStylePresets() {
  const [styles, setStyles] = useState<StylePreset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setStyles(await listStylePresets())
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listStylePresets()
      .then((next) => {
        if (!active) return
        setStyles(next)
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

  const createStyle = useCallback(
    async (input: CreateStylePresetInput) => {
      const style = await createStylePresetIpc(input)
      await refresh()
      return style
    },
    [refresh]
  )

  const updateStyle = useCallback(
    async (id: string, input: UpdateStylePresetInput) => {
      const style = await updateStylePresetIpc(id, input)
      await refresh()
      return style
    },
    [refresh]
  )

  const deleteStyle = useCallback(
    async (id: string) => {
      await deleteStylePresetIpc(id)
      await refresh()
    },
    [refresh]
  )

  return {
    styles,
    loading,
    error,
    refresh,
    createStyle,
    updateStyle,
    deleteStyle,
  }
}
