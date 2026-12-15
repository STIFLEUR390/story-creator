"use client"

import { useCallback, useEffect, useState } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  createProject as createProjectIpc,
  deleteProject as deleteProjectIpc,
  duplicateProject as duplicateProjectIpc,
  importProjectZip,
  listProjectsOverview,
  setProjectArchived,
} from "@/lib/ipc/projects"
import type {
  CreateProjectInput,
  Project,
  ProjectOverview,
} from "@/lib/ipc/types"

export function useProjectOverview() {
  const [overviews, setOverviews] = useState<ProjectOverview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setOverviews(await listProjectsOverview())
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listProjectsOverview()
      .then((next) => {
        if (!active) return
        setOverviews(next)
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

  const archiveProject = useCallback(
    async (id: string, archived: boolean): Promise<Project> => {
      const project = await setProjectArchived(id, archived)
      await refresh()
      return project
    },
    [refresh]
  )

  const importZip = useCallback(
    async (zipPath: string) => {
      const project = await importProjectZip(zipPath)
      await refresh()
      return project
    },
    [refresh]
  )

  return {
    overviews,
    loading,
    error,
    refresh,
    createProject,
    duplicateProject,
    deleteProject,
    archiveProject,
    importZip,
  }
}
