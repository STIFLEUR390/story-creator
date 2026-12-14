export type ApiError = {
  code: string
  message: string
}

export type Project = {
  id: string
  name: string
  description: string | null
  language: string
  sourceText: string | null
  stylePresetId: string | null
  platformPresetId: string | null
  voiceProfileId: string | null
  createdAt: string
  updatedAt: string
}

export type CreateProjectInput = {
  name: string
  description?: string | null
  language?: string | null
  sourceText?: string | null
}

export type UpdateProjectInput = {
  name?: string | null
  description?: string | null
  language?: string | null
  sourceText?: string | null
}

export type CleanupReport = {
  removedProjectDirs: string[]
  removedFiles: string[]
}

export type JobStatus = "queued" | "running" | "done" | "error" | "cancelled"

export type Job = {
  id: string
  projectId: string | null
  episodeId: string | null
  kind: string
  status: JobStatus
  progress: number
  payload: unknown
  result: unknown
  error: string | null
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
  updatedAt: string
}

export type JobLog = {
  id: number
  jobId: string
  level: string
  message: string
  createdAt: string
}

export type BinaryInfo = {
  name: string
  path: string | null
  version: string | null
  available: boolean
  source: string | null
  error: string | null
}

export type H264Encoders = {
  libx264: boolean
  libopenh264: boolean
  h264_vaapi: boolean
}

export type BinariesDiagnostic = {
  ffmpeg: BinaryInfo
  ffprobe: BinaryInfo
  h264Encoders: string[]
  hardwareEncoders: H264Encoders
  ready: boolean
  errors: string[]
}

export const JOB_UPDATED_EVENT = "job://updated"
export const JOB_LOG_EVENT = "job://log"
