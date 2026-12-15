"use client"

import { useCallback, useEffect, useState } from "react"
import { listen } from "@tauri-apps/api/event"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import { cancelJob, getJobLogs, listJobs, retryJob } from "@/lib/ipc/jobs"
import {
  JOB_LOG_EVENT,
  JOB_UPDATED_EVENT,
  type Job,
  type JobLog,
} from "@/lib/ipc/types"
import { isTauri } from "@/lib/tauri"

function upsertJob(current: Job[], next: Job) {
  const existingIndex = current.findIndex((job) => job.id === next.id)
  if (existingIndex === -1) {
    return [next, ...current]
  }
  const updated = [...current]
  updated[existingIndex] = next
  return updated
}

export function useJobs(projectId?: string) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [logs, setLogs] = useState<Record<string, JobLog[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setJobs(await listJobs(projectId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    listJobs(projectId)
      .then((nextJobs) => {
        if (!active) return
        setJobs(nextJobs)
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

  useEffect(() => {
    if (!isTauri()) {
      return
    }

    let disposed = false
    const unlisteners: Array<() => void> = []

    void listen<Job>(JOB_UPDATED_EVENT, (event) => {
      if (!disposed) {
        setJobs((current) => upsertJob(current, event.payload))
      }
    }).then((unlisten) => {
      if (disposed) unlisten()
      else unlisteners.push(unlisten)
    })

    void listen<JobLog>(JOB_LOG_EVENT, (event) => {
      if (disposed) {
        return
      }
      setLogs((current) => ({
        ...current,
        [event.payload.jobId]: [
          ...(current[event.payload.jobId] ?? []),
          event.payload,
        ],
      }))
    }).then((unlisten) => {
      if (disposed) unlisten()
      else unlisteners.push(unlisten)
    })

    return () => {
      disposed = true
      for (const unlisten of unlisteners) {
        unlisten()
      }
    }
  }, [])

  const cancel = useCallback(async (id: string) => {
    const updated = await cancelJob(id)
    setJobs((current) => upsertJob(current, updated))
  }, [])

  const retry = useCallback(async (id: string) => {
    const updated = await retryJob(id)
    setJobs((current) => upsertJob(current, updated))
  }, [])

  const loadLogs = useCallback(async (id: string) => {
    const entries = await getJobLogs(id)
    setLogs((current) => ({ ...current, [id]: entries }))
    return entries
  }, [])

  return { jobs, logs, loading, error, refresh, cancel, retry, loadLogs }
}
