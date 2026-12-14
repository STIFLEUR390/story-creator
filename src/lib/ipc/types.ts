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
  providerId: string | null
  tone: string | null
  era: string | null
  palette: string | null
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
  tone?: string | null
  era?: string | null
  palette?: string | null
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

export type ProviderModels = {
  text: string[]
  image: string[]
  tts: string[]
}

export type ProviderCapabilities = {
  text: boolean
  image: boolean
  tts: boolean
  vision: boolean
}

export type ProviderKind = "openai-compatible" | "openrouter"

export type ProviderConfig = {
  id: string
  name: string
  baseUrl: string
  kind: ProviderKind
  models: ProviderModels
  capabilities: ProviderCapabilities
  priority: number
  enabled: boolean
  isDefault: boolean
  hasApiKey: boolean
  apiKeySource: string | null
  apiKeyError: string | null
  envVar: string
  createdAt: string
  updatedAt: string
}

export type CreateProviderInput = {
  id?: string | null
  name: string
  baseUrl: string
  kind?: ProviderKind
  models?: ProviderModels
  capabilities?: ProviderCapabilities
  priority?: number
  enabled?: boolean
  isDefault?: boolean
}

export type UpdateProviderInput = Partial<Omit<CreateProviderInput, "id">>

export type ModelValidation = {
  model: string
  available: boolean
}

export type ProviderModelValidation = {
  text: ModelValidation[]
  image: ModelValidation[]
  tts: ModelValidation[]
}

export type ProviderConnectionTest = {
  ok: boolean
  providerId: string
  status: number | null
  latencyMs: number
  message: string
  modelsCount: number
  availableModels: string[]
  validation: ProviderModelValidation
}

export type JsonSchemaSpec = {
  name: string
  description?: string | null
  schema: unknown
}

export type ProviderTextRequest = {
  projectId?: string | null
  providerId?: string | null
  model?: string | null
  system?: string | null
  prompt: string
  jsonSchema?: JsonSchemaSpec | null
  temperature?: number | null
  maxTokens?: number | null
}

export type ProviderAttempt = {
  providerId: string
  model: string
  ok: boolean
  error: string | null
}

export type ProviderTextResponse = {
  text: string
  json: unknown | null
  providerId: string
  model: string
  attempts: ProviderAttempt[]
}

export type StylePreset = {
  id: string
  name: string
  description: string | null
  promptPrefix: string
  promptSuffix: string
  isBuiltin: boolean
  createdAt: string
  updatedAt: string
}

export type CreateStylePresetInput = {
  name: string
  description?: string | null
  promptPrefix: string
  promptSuffix: string
}

export type UpdateStylePresetInput = Partial<CreateStylePresetInput>

export type Location = {
  id: string
  projectId: string
  name: string
  description: string | null
  visualMarkers: string | null
  createdAt: string
  updatedAt: string
}

export type CreateLocationInput = {
  projectId: string
  name: string
  description?: string | null
  visualMarkers?: string | null
}

export type UpdateLocationInput = {
  name?: string | null
  description?: string | null
  visualMarkers?: string | null
}

export type PromptBuildInput = {
  projectId: string
  stylePresetId?: string | null
  description: string
  characterIds?: string[] | null
  locationId?: string | null
  extraInstructions?: string | null
}

export type PromptReference = {
  id: string
  name: string
  fragment: string
}

export type PromptBuildResult = {
  prompt: string
  stylePresetId: string
  styleName: string
  characters: PromptReference[]
  location: PromptReference | null
}

export type VoiceProfile = {
  id: string
  projectId: string | null
  name: string
  providerId: string | null
  model: string | null
  voice: string | null
  language: string
  instructions: string | null
  params: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export type CreateVoiceProfileInput = {
  projectId?: string | null
  name: string
  providerId?: string | null
  model?: string | null
  voice?: string | null
  language?: string | null
  instructions?: string | null
  params?: Record<string, unknown> | null
}

export type UpdateVoiceProfileInput = Partial<
  Omit<CreateVoiceProfileInput, "projectId">
>

export type TtsVoiceOption = {
  id: string
  label: string
  language: string
  family: string
  modelHint: string
  notes: string
}

export type TtsSynthesizeInput = {
  projectId?: string | null
  providerId?: string | null
  voiceProfileId?: string | null
  model?: string | null
  voice?: string | null
  language?: string | null
  instructions?: string | null
  text: string
  responseFormat?: string | null
  speed?: number | null
}

export type TtsSynthesizeResult = {
  providerId: string
  model: string
  voice: string
  format: string
  path: string
  relativePath: string | null
  durationMs: number
  bytes: number
  cached: boolean
  cacheKey: string
}

export type ImageBatchInput = {
  projectId?: string | null
  providerId?: string | null
  model?: string | null
  prompts: string[]
  aspectRatio?: string | null
  resolution?: string | null
  responseFormat?: string | null
  inputReferences?: string[] | null
}

export type ImageGenerationResult = {
  prompt: string
  providerId: string
  model: string
  path: string
  relativePath: string | null
  mimeType: string
  bytes: number
  cached: boolean
  cacheKey: string
}

export type ImageBatchItem = {
  prompt: string
  ok: boolean
  result: ImageGenerationResult | null
  error: string | null
}

export type ImageBatchResult = {
  items: ImageBatchItem[]
}

export type Character = {
  id: string
  projectId: string
  name: string
  description: string | null
  visualMarkers: string | null
  voiceProfileId: string | null
  createdAt: string
  updatedAt: string
}

export type CreateCharacterInput = {
  projectId: string
  name: string
  description?: string | null
  visualMarkers?: string | null
  voiceProfileId?: string | null
}

export type UpdateCharacterInput = {
  name?: string | null
  description?: string | null
  visualMarkers?: string | null
  voiceProfileId?: string | null
}

export type UpdateProjectBibleInput = {
  tone?: string | null
  era?: string | null
  palette?: string | null
  stylePresetId?: string | null
}

export type ProjectBible = {
  project: Project
  stylePreset: StylePreset | null
  characters: Character[]
  locations: Location[]
}

export type ScriptLine = {
  id: string
  episodeId: string
  sceneId: string | null
  position: number
  text: string
  speakerCharacterId: string | null
  speakerName: string | null
  audioAssetId: string | null
  audioPath: string | null
  durationMs: number
  createdAt: string
  updatedAt: string
}

export type ScriptScene = {
  id: string
  episodeId: string
  position: number
  title: string
  description: string | null
  imagePrompt: string | null
  lines: ScriptLine[]
  createdAt: string
  updatedAt: string
}

export type ScriptEpisode = {
  id: string
  projectId: string
  number: number
  title: string
  summary: string | null
  estimatedDurationMs: number
  scenes: ScriptScene[]
  createdAt: string
  updatedAt: string
}

export type ScriptManifest = {
  projectId: string
  episodes: ScriptEpisode[]
}

export type ScriptSplitInput = {
  projectId: string
  text?: string | null
  providerId?: string | null
  model?: string | null
}

export type UpdateEpisodeInput = {
  title?: string | null
  summary?: string | null
}

export type CreateSceneInput = {
  episodeId: string
  title: string
  description?: string | null
}

export type UpdateSceneInput = {
  title?: string | null
  description?: string | null
}

export type CreateLineInput = {
  episodeId: string
  sceneId?: string | null
  text: string
  speakerCharacterId?: string | null
}

export type UpdateLineInput = {
  text?: string | null
  sceneId?: string | null
  speakerCharacterId?: string | null
}

export type RegenerateLineInput = {
  providerId?: string | null
  model?: string | null
  instructions?: string | null
}

export type StoryboardShot = {
  id: string
  episodeId: string
  sceneId: string | null
  sceneTitle: string | null
  position: number
  startMs: number
  endMs: number
  durationMs: number
  description: string
  prompt: string
  promptHash: string
  imageAssetId: string | null
  imagePath: string | null
  imageGeneratedPromptHash: string | null
  needsRegeneration: boolean
  cropFocusX: number
  cropFocusY: number
  createdAt: string
  updatedAt: string
}

export type StoryboardResult = {
  episodeId: string
  totalDurationMs: number
  imageCount: number
  shots: StoryboardShot[]
}

export type UpdateShotInput = {
  description?: string | null
  prompt?: string | null
  cropFocusX?: number | null
  cropFocusY?: number | null
}

export type RegenerateShotImageInput = {
  providerId?: string | null
  model?: string | null
  inputReferences?: string[] | null
  resolution?: string | null
}

export const JOB_UPDATED_EVENT = "job://updated"
export const JOB_LOG_EVENT = "job://log"
