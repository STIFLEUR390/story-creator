"use client"

import { useCallback } from "react"

import { getIpcErrorMessage } from "@/lib/ipc/client"
import { startRender, validateRender } from "@/lib/ipc/render"
import type {
  Job,
  RenderBatchResult,
  RenderInput,
  RenderQaReport,
} from "@/lib/ipc/types"
import { useJobs } from "@/hooks/use-jobs"

export function useRender(projectId: string, episodeId: string) {
  const jobsApi = useJobs(projectId)
  const renderJobs = jobsApi.jobs.filter(
    (job) => job.kind === "render" && job.episodeId === episodeId
  )
  const latestOutput = renderJobs
    .map((job) => job.result as RenderBatchResult | null)
    .find((result): result is RenderBatchResult => Boolean(result))

  const start = useCallback(
    async (input: Omit<RenderInput, "episodeId">) => {
      const job: Job = await startRender({ ...input, episodeId })
      await jobsApi.refresh()
      return job
    },
    [episodeId, jobsApi]
  )

  const validate = useCallback(
    async (platformPresetId: string): Promise<RenderQaReport> => {
      try {
        return await validateRender(episodeId, platformPresetId)
      } catch (cause) {
        throw new Error(getIpcErrorMessage(cause), { cause })
      }
    },
    [episodeId]
  )

  return {
    jobs: renderJobs,
    latestOutput,
    loading: jobsApi.loading,
    error: jobsApi.error,
    refresh: jobsApi.refresh,
    cancel: jobsApi.cancel,
    retry: jobsApi.retry,
    start,
    validate,
  }
}

export type RenderApi = ReturnType<typeof useRender>
