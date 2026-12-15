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
  isArchived: boolean
}

export type ProjectOverview = {
  project: Project
  platformNames: string[]
  status: string
  statusCode: string
  coverAssetId: string | null
  episodesCount: number
  scenesCount: number
  linesCount: number
  shotsCount: number
  imagesCount: number
}

export type SystemDiagnostic = {
  appDataDir: string
  availableBytes: number
  totalBytes: number
  appDataWritable: boolean
  cacheWritable: boolean
  tempWritable: boolean
  platform: string
  arch: string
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
  stylePresetId?: string | null
  platformPresetId?: string | null
  voiceProfileId?: string | null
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
  h264_nvenc: boolean
  h264_qsv: boolean
  h264_videotoolbox: boolean
  h264_amf: boolean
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
  reviewStatus: string
  reviewFlags: string[]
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

export type MediaAsset = {
  id: string
  projectId: string
  episodeId: string | null
  kind: "image" | "audio"
  relativePath: string
  path: string
  mimeType: string | null
  bytes: number | null
  durationMs: number | null
  width: number | null
  height: number | null
  hash: string | null
  metadata: unknown
  favorite: boolean
  createdAt: string
  updatedAt: string
}

export type ImportMediaInput = {
  projectId: string
  sourcePath: string
  kind?: string | null
  episodeId?: string | null
}

export type MediaPreview = {
  assetId: string
  mimeType: string
  dataUrl: string
  bytes: number
}

export type VoiceGenerateInput = {
  voiceProfileId?: string | null
  providerId?: string | null
  model?: string | null
  force?: boolean | null
  lineIds?: string[] | null
}

export type VoiceLineOutcome = {
  lineId: string
  position: number
  ok: boolean
  skipped: boolean
  audioPath: string | null
  relativePath: string | null
  durationMs: number | null
  error: string | null
}

export type LineTiming = {
  lineId: string
  position: number
  text: string
  startMs: number
  endMs: number
  durationMs: number
  audioAssetId: string | null
  audioPath: string | null
}

export type EpisodeTimings = {
  episodeId: string
  totalDurationMs: number
  lines: LineTiming[]
}

export type VoiceGenerationResult = {
  episodeId: string
  episodeNumber: number
  total: number
  generated: number
  skipped: number
  failed: number
  items: VoiceLineOutcome[]
  timings: EpisodeTimings
}

export type EpisodeImageRequest = {
  providerId?: string | null
  model?: string | null
  resolution?: string | null
  inputReferences?: string[] | null
  shotIds?: string[] | null
  force?: boolean | null
}

export type EpisodeImageItem = {
  shotId: string
  position: number
  ok: boolean
  cached: boolean
  relativePath: string | null
  path: string | null
  error: string | null
}

export type EpisodeImagesResult = {
  episodeId: string
  episodeNumber: number
  totalShots: number
  requested: number
  generated: number
  cached: number
  failed: number
  items: EpisodeImageItem[]
}

export type SoundtrackSettings = {
  episodeId: string
  projectId: string
  mode: "none" | "synth" | "music"
  assetId: string | null
  loopMusic: boolean
  ducking: boolean
  voiceVolumeDb: number
  musicVolumeDb: number
  fadeInMs: number
  fadeOutMs: number
  synthFrequencyHz: number
  synthNoiseLevel: number
  targetLufs: number
  configured: boolean
  updatedAt: string | null
}

export type UpdateSoundtrackInput = {
  mode?: SoundtrackSettings["mode"]
  assetId?: string | null
  loopMusic?: boolean
  ducking?: boolean
  voiceVolumeDb?: number
  musicVolumeDb?: number
  fadeInMs?: number
  fadeOutMs?: number
  synthFrequencyHz?: number
  synthNoiseLevel?: number
}

export type SoundtrackPreviewResult = {
  episodeId: string
  path: string
  relativePath: string
  mimeType: string
  durationMs: number
  bytes: number
  dataUrl: string
}

export type SoundtrackMixResult = {
  episodeId: string
  path: string
  relativePath: string
  durationMs: number
  bytes: number
  integratedLufs: number | null
  targetLufs: number
}

export type ContactSheetCell = {
  shotId: string
  position: number
  row: number
  column: number
  x: number
  y: number
  width: number
  height: number
  imageAssetId: string | null
  imagePath: string | null
  sceneTitle: string | null
  reviewStatus: string
  reviewFlags: string[]
}

export type ContactSheetResult = {
  episodeId: string
  episodeNumber: number
  path: string
  relativePath: string
  width: number
  height: number
  columns: number
  rows: number
  cellWidth: number
  cellHeight: number
  cells: ContactSheetCell[]
  missingPositions: number[]
  dataUrl: string
}

export type UpdateReviewInput = {
  status?: string | null
  flags?: string[] | null
}

export type PlatformPreset = {
  id: string
  slug: string
  name: string
  aspectRatio: string
  width: number
  height: number
  fps: number
  minDurationS: number
  maxDurationS: number
  safeZones: Record<string, unknown>
  metadata: {
    title?: string
    description?: string
    hashtags?: string[]
  }
  videoCodec: string
  audioCodec: string
  audioSampleRate: number
  bitrateKbps: number
  faststart: boolean
  isBuiltin: boolean
  createdAt: string
  updatedAt: string
}

export type SubtitleStyle = {
  projectId: string
  fontName: string
  fontSize: number
  outline: number
  marginV: number
  bold: boolean
  primaryColor: string
  outlineColor: string
  alignment: number
  maxChars: number
  maxLines: number
  updatedAt: string | null
}

export type UpdateSubtitleStyleInput = {
  fontName?: string | null
  fontSize?: number | null
  outline?: number | null
  marginV?: number | null
  bold?: boolean | null
  primaryColor?: string | null
  outlineColor?: string | null
  alignment?: number | null
  maxChars?: number | null
  maxLines?: number | null
}

export type SubtitleEvent = {
  index: number
  lineId: string
  startMs: number
  endMs: number
  text: string
  assText: string
}

export type SubtitleResult = {
  episodeId: string
  platformId: string
  platformSlug: string
  title: string
  path: string
  relativePath: string
  width: number
  height: number
  style: SubtitleStyle
  subtitleTemplate: string
  events: SubtitleEvent[]
}

export type AnimationPreset = {
  id: string
  name: string
  description: string
  motionStyle: string
  transitionStyle: string
  subtitleTemplate: string
  overlayTemplate: string
  isBuiltin: boolean
  createdAt: string
  updatedAt: string
}

export type SceneAnimation = {
  sceneId: string
  sceneTitle: string
  motionStyle: string
  transitionStyle: string
}

export type ProjectAnimation = {
  projectId: string
  animationPresetId: string | null
  preset: AnimationPreset | null
  scenes: SceneAnimation[]
}

export type UpdateSceneAnimationInput = {
  sceneId: string
  motionStyle?: string | null
  transitionStyle?: string | null
}

export type UpdateProjectAnimationInput = {
  animationPresetId?: string | null
  scenes?: UpdateSceneAnimationInput[] | null
}

export type QaCheck = {
  name: string
  ok: boolean
  message: string
}

export type QaFrame = {
  timeMs: number
  path: string
  relativePath: string
}

export type RenderProbe = {
  durationMs: number
  width: number
  height: number
  fps: number
  videoCodec: string | null
  audioCodec: string | null
  bitrateKbps: number
  faststart: boolean
}

export type RenderQaReport = {
  ok: boolean
  probe: RenderProbe
  frames: QaFrame[]
  checks: QaCheck[]
  errors: string[]
  warnings: string[]
}

export type RenderOutput = {
  episodeId: string
  platformId: string
  platformSlug: string
  platformName: string
  path: string
  relativePath: string
  metadataPath: string
  width: number
  height: number
  fps: number
  durationMs: number
  bitrateKbps: number
  videoCodec: string
  audioCodec: string
  faststart: boolean
  qa: RenderQaReport
}

export type RenderError = {
  platformId: string | null
  message: string
}

export type RenderBatchResult = {
  episodeId: string
  outputs: RenderOutput[]
  errors: RenderError[]
}

export type RenderInput = {
  episodeId: string
  platformPresetIds?: string[] | null
  includeSubtitles?: boolean | null
}

export type RenderPreview = {
  episodeId: string
  platformId: string
  mimeType: string
  dataUrl: string
  bytes: number
  durationMs: number
}

export type TextFileSelection = {
  path: string
  name: string
  content: string
}

export type NotificationPermission = "granted" | "denied" | "prompt"

export type UpdateCheckResult = {
  available: boolean
  currentVersion: string
  version: string | null
  date: string | null
  body: string | null
}

export const JOB_UPDATED_EVENT = "job://updated"
export const JOB_LOG_EVENT = "job://log"

export type PronunciationMode = "orthographic" | "ipa"

export type PronunciationRule = {
  id: string
  projectId: string
  source: string
  replacement: string
  mode: PronunciationMode
  createdAt: string
  updatedAt: string
}

export type PronunciationRuleInput = {
  id?: string | null
  source: string
  replacement: string
  mode?: PronunciationMode | null
}

export type AppliedPronunciationRule = {
  source: string
  replacement: string
  mode: PronunciationMode
}

export type PronunciationPreview = {
  original: string
  transformed: string
  appliedRules: AppliedPronunciationRule[]
  candidates: string[]
}

export type PronunciationSynthesizePreview = {
  original: string
  transformed: string
  appliedRules: AppliedPronunciationRule[]
  result: TtsSynthesizeResult
  mimeType: string
  dataUrl: string
}

export type LocalTtsVoice = {
  id: string
  label: string
  language: string
  quality: string
  license: string
  attribution: string | null
  bytes: number
  url: string
  sha256: string
  configBytes: number
  configUrl: string
  configSha256: string
  downloaded: boolean
  default: boolean
}

export type LocalVoiceDownloadEvent = {
  voiceId: string
  fileName: string
  downloadedBytes: number
  totalBytes: number
  status: "downloading" | "done" | "error" | "cancelled"
  error: string | null
}
