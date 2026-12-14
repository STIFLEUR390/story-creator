"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  createProject as createProjectIpc,
  deleteProject as deleteProjectIpc,
  duplicateProject as duplicateProjectIpc,
  listProjects,
  setProjectProvider as setProjectProviderIpc,
  updateProject as updateProjectIpc,
} from "@/lib/ipc/projects"
import type {
  CreateProjectInput,
  Project,
  UpdateProjectInput,
} from "@/lib/ipc/types"

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setProjects(await listProjects())
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listProjects()
      .then((nextProjects) => {
        if (!active) return
        setProjects(nextProjects)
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

  const createProject = useCallback(
    async (input: CreateProjectInput) => {
      const project = await createProjectIpc(input)
      await refresh()
      return project
    },
    [refresh]
  )

  const duplicateProject = useCallback(
    async (id: string) => {
      const project = await duplicateProjectIpc(id)
      await refresh()
      return project
    },
    [refresh]
  )

  const deleteProject = useCallback(
    async (id: string) => {
      await deleteProjectIpc(id)
      await refresh()
    },
    [refresh]
  )

  const setProvider = useCallback(
    async (id: string, providerId: string | null) => {
      await setProjectProviderIpc(id, providerId)
      await refresh()
    },
    [refresh]
  )

  const updateProject = useCallback(
    async (id: string, input: UpdateProjectInput) => {
      const project = await updateProjectIpc(id, input)
      await refresh()
      return project
    },
    [refresh]
  )

  return {
    projects,
    loading,
    error,
    refresh,
    createProject,
    updateProject,
    duplicateProject,
    deleteProject,
    setProvider,
  }
}
