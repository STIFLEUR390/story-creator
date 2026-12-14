import { invokeCommand } from "./client"
import type { Job, JobLog } from "./types"

export function listJobs(projectId?: string) {
  return invokeCommand<Job[]>("jobs_list", { projectId: projectId ?? null })
}

export function getJob(id: string) {
  return invokeCommand<Job>("job_get", { id })
}

export function getJobLogs(id: string) {
  return invokeCommand<JobLog[]>("job_logs", { id })
}

export function cancelJob(id: string) {
  return invokeCommand<Job>("job_cancel", { id })
}

export function retryJob(id: string) {
  return invokeCommand<Job>("job_retry", { id })
}
