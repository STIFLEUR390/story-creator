"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  createProvider as createProviderIpc,
  deleteProvider as deleteProviderIpc,
  deleteProviderApiKey as deleteProviderApiKeyIpc,
  listProviderModels as listProviderModelsIpc,
  listProviders,
  setDefaultProvider as setDefaultProviderIpc,
  setProviderApiKey as setProviderApiKeyIpc,
  testProviderConnection as testProviderConnectionIpc,
  updateProvider as updateProviderIpc,
} from "@/lib/ipc/providers"
import type {
  CreateProviderInput,
  ProviderConfig,
  ProviderConnectionTest,
  UpdateProviderInput,
} from "@/lib/ipc/types"

export function useProviders() {
  const [providers, setProviders] = useState<ProviderConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setProviders(await listProviders())
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listProviders()
      .then((next) => {
        if (!active) return
        setProviders(next)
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

  const replaceProvider = useCallback((provider: ProviderConfig) => {
    setProviders((current) => {
      const exists = current.some((entry) => entry.id === provider.id)
      if (!exists) return [...current, provider]
      return current.map((entry) =>
        entry.id === provider.id ? provider : entry
      )
    })
  }, [])

  const createProvider = useCallback(
    async (input: CreateProviderInput) => {
      const provider = await createProviderIpc(input)
      await refresh()
      return provider
    },
    [refresh]
  )

  const updateProvider = useCallback(
    async (id: string, input: UpdateProviderInput) => {
      const provider = await updateProviderIpc(id, input)
      if (provider.isDefault) {
        await refresh()
      } else {
        replaceProvider(provider)
      }
      return provider
    },
    [refresh, replaceProvider]
  )

  const deleteProvider = useCallback(async (id: string) => {
    await deleteProviderIpc(id)
    setProviders((current) => current.filter((entry) => entry.id !== id))
  }, [])

  const setDefaultProvider = useCallback(
    async (id: string) => {
      await setDefaultProviderIpc(id)
      await refresh()
    },
    [refresh]
  )

  const setApiKey = useCallback(
    async (id: string, apiKey: string) => {
      const provider = await setProviderApiKeyIpc(id, apiKey)
      replaceProvider(provider)
      return provider
    },
    [replaceProvider]
  )

  const deleteApiKey = useCallback(
    async (id: string) => {
      const provider = await deleteProviderApiKeyIpc(id)
      replaceProvider(provider)
      return provider
    },
    [replaceProvider]
  )

  const testConnection = useCallback(async (id: string) => {
    return testProviderConnectionIpc(id)
  }, [])

  const listModels = useCallback(async (id: string) => {
    return listProviderModelsIpc(id)
  }, [])

  return {
    providers,
    loading,
    error,
    refresh,
    createProvider,
    updateProvider,
    deleteProvider,
    setDefaultProvider,
    setApiKey,
    deleteApiKey,
    testConnection,
    listModels,
  }
}

export type ProviderTestResult = ProviderConnectionTest
