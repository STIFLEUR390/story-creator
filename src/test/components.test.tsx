import { afterEach, beforeEach, expect, test } from "bun:test"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"

import { CreationWizard } from "@/components/creation-wizard"
import { SettingsProviders } from "@/components/settings-providers"
import { StudioStoryboard } from "@/components/studio-storyboard"
import type { StoryboardApi } from "@/hooks/use-storyboard"
import type {
  AnimationPreset,
  PlatformPreset,
  Project,
  ProviderConfig,
  StoryboardResult,
  StylePreset,
  TtsVoiceOption,
  VoiceProfile,
} from "@/lib/ipc/types"
import { resetIpcHandler, setIpcHandler } from "@/test/ipc-mock"

const project: Project = {
  id: "p1",
  name: "Le baobab magique",
  description: null,
  language: "fr",
  sourceText: "Il était une fois un baobab magique.",
  stylePresetId: "style-1",
  platformPresetId: "platform-tiktok",
  voiceProfileId: null,
  providerId: null,
  tone: null,
  era: null,
  palette: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  isArchived: false,
}

const platform = {
  id: "platform-tiktok",
  slug: "tiktok",
  name: "TikTok",
  aspectRatio: "9:16",
  width: 1080,
  height: 1920,
  fps: 30,
  minDurationS: 15,
  maxDurationS: 90,
  safeZones: {},
  metadata: {},
  isBuiltin: true,
  videoCodec: "libx264",
  audioCodec: "aac",
  audioSampleRate: 48000,
  bitrateKbps: 8000,
  faststart: true,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
} satisfies PlatformPreset

const animation = {
  id: "anim-1",
  name: "Kinétique",
  description: "",
  motionStyle: "zoom_in",
  transitionStyle: "fade",
  subtitleTemplate: "base",
  overlayTemplate: "none",
  isBuiltin: true,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
} satisfies AnimationPreset

const style = {
  id: "style-1",
  name: "Conte oral",
  description: null,
  promptPrefix: "Conte",
  promptSuffix: "",
  isBuiltin: true,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
} satisfies StylePreset

const profile: VoiceProfile = {
  id: "voice-1",
  projectId: null,
  name: "Narrateur",
  providerId: "provider-1",
  model: null,
  voice: "fr_FR-siwis-medium",
  language: "fr",
  instructions: null,
  params: {},
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
}

const ttsVoice: TtsVoiceOption = {
  id: "tts-1",
  label: "Voix FR",
  language: "fr",
  family: "openai",
  modelHint: "tts-1",
  notes: "",
}

const provider: ProviderConfig = {
  id: "provider-1",
  name: "FreeLLMAPI",
  baseUrl: "http://127.0.0.1:8080/v1",
  kind: "openai-compatible",
  models: { text: ["nova"], image: [], tts: [] },
  capabilities: { text: true, image: true, tts: true, vision: false },
  priority: 10,
  enabled: true,
  isDefault: true,
  hasApiKey: true,
  apiKeySource: "keyring",
  apiKeyError: null,
  envVar: "STORY_CREATOR_API_KEY_FREELLMAPI",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
}

const storyboard: StoryboardResult = {
  episodeId: "ep1",
  totalDurationMs: 3600,
  imageCount: 1,
  shots: [
    {
      id: "shot1",
      episodeId: "ep1",
      sceneId: "sc1",
      sceneTitle: "Scène 1",
      position: 1,
      startMs: 0,
      endMs: 3600,
      durationMs: 3600,
      description: "Awa marche vers le fleuve.",
      prompt: "prompt",
      promptHash: "hash",
      imageAssetId: null,
      imagePath: null,
      imageGeneratedPromptHash: null,
      needsRegeneration: false,
      cropFocusX: 0.5,
      cropFocusY: 0.5,
      reviewStatus: "pending",
      reviewFlags: [],
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ],
}

afterEach(cleanup)

beforeEach(() => {
  resetIpcHandler()
})

test("assistant : le cadrage crée le projet puis avance au scénario", async () => {
  const commands: Array<{ command: string; args?: Record<string, unknown> }> =
    []
  setIpcHandler((command, args) => {
    commands.push({ command, args })
    switch (command) {
      case "platform_presets_list":
        return [platform]
      case "animation_presets_list":
        return [animation]
      case "style_presets_list":
        return [style]
      case "voice_profiles_list":
        return [profile]
      case "tts_voices_list":
        return [ttsVoice]
      case "project_create":
        return project
      case "project_update":
        return project
      case "project_animation_update":
        return { projectId: project.id, animationPresetId: animation.id }
      case "script_get":
        return { projectId: project.id, episodes: [] }
      default:
        throw new Error(`Commande inattendue: ${command}`)
    }
  })
  render(<CreationWizard />)
  expect(
    await screen.findByRole("heading", { name: "Assistant de création" })
  ).toBeTruthy()
  fireEvent.change(screen.getByLabelText("Nom du projet"), {
    target: { value: "Mon conte" },
  })
  fireEvent.change(screen.getByLabelText("Texte source"), {
    target: { value: "Il était une fois un lion." },
  })
  fireEvent.click(
    screen.getByRole("button", { name: /Créer le projet et continuer/ })
  )
  await waitFor(() =>
    expect(commands.some((entry) => entry.command === "project_create")).toBe(
      true
    )
  )
  const createCall = commands.find(
    (entry) => entry.command === "project_create"
  )
  expect((createCall?.args?.input as { name: string }).name).toBe("Mon conte")
  expect(await screen.findByText("1. Scénario")).toBeTruthy()
})

test("storyboard : affiche les plans et déclenche la génération", async () => {
  setIpcHandler((command) => {
    if (command === "voice_get_timings") {
      return { episodeId: "ep1", totalDurationMs: 3600, lines: [] }
    }
    throw new Error(command)
  })
  let generated = 0
  const api = {
    storyboard,
    contactSheet: null,
    episodeImages: null,
    loading: false,
    error: null,
    refresh: async () => {},
    setStoryboard: () => storyboard,
    generate: async () => {
      generated += 1
      return storyboard
    },
    updateShot: async () => storyboard,
    regeneratePrompt: async () => storyboard,
    regenerateImage: async () => storyboard,
    generateImages: async () => ({
      episodeId: "ep1",
      episodeNumber: 1,
      totalShots: 1,
      requested: 1,
      generated: 1,
      cached: 0,
      failed: 0,
      items: [],
    }),
    updateReview: async () => storyboard,
    buildContactSheet: async () => ({
      episodeId: "ep1",
      episodeNumber: 1,
      path: "/tmp/01-contact-sheet.png",
      relativePath: "out/01-contact-sheet.png",
      width: 864,
      height: 384,
      columns: 4,
      rows: 1,
      cellWidth: 216,
      cellHeight: 384,
      cells: [],
      missingPositions: [],
      dataUrl: "data:image/png;base64,",
    }),
    replaceImage: async () => storyboard,
  } satisfies StoryboardApi
  render(<StudioStoryboard api={api} imageAssets={[]} />)
  expect(
    await screen.findByRole("heading", {
      name: "Storyboard et prompts d'images",
    })
  ).toBeTruthy()
  expect(screen.getByText(/Awa marche vers le fleuve/)).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: /Générer le storyboard/ }))
  await waitFor(() => expect(generated).toBe(1))
})

test("réglages fournisseurs : liste et ajout d'un provider", async () => {
  const created: Array<{ command: string; args?: Record<string, unknown> }> = []
  setIpcHandler((command, args) => {
    created.push({ command, args })
    if (command === "providers_list") return [provider]
    if (command === "provider_create") return provider
    throw new Error(command)
  })
  render(<SettingsProviders />)
  expect(
    await screen.findByRole("heading", { name: "Fournisseurs IA" })
  ).toBeTruthy()
  await waitFor(() =>
    expect(screen.getByDisplayValue("FreeLLMAPI")).toBeTruthy()
  )
  fireEvent.change(document.querySelector("#new-provider-name")!, {
    target: { value: "OpenRouter" },
  })
  fireEvent.change(document.querySelector("#new-provider-url")!, {
    target: { value: "https://openrouter.ai/api/v1" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Ajouter" }))
  await waitFor(() =>
    expect(created.some((entry) => entry.command === "provider_create")).toBe(
      true
    )
  )
})
