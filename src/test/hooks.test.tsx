import { afterEach, beforeEach, expect, test } from "bun:test"
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"

import { useJobs } from "@/hooks/use-jobs"
import { useProjects } from "@/hooks/use-projects"
import { useRender } from "@/hooks/use-render"
import { useScriptEditor } from "@/hooks/use-script-editor"
import { useStoryboard } from "@/hooks/use-storyboard"
import type {
  Job,
  Project,
  RenderQaReport,
  ScriptManifest,
  StoryboardResult,
} from "@/lib/ipc/types"
import { resetIpcHandler, setIpcHandler } from "@/test/ipc-mock"

const project: Project = {
  id: "p1",
  name: "Conte",
  description: null,
  language: "fr",
  sourceText: "Il était une fois.",
  stylePresetId: null,
  platformPresetId: null,
  voiceProfileId: null,
  providerId: null,
  tone: null,
  era: null,
  palette: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  isArchived: false,
}

const job: Job = {
  id: "job1",
  projectId: "p1",
  episodeId: "ep1",
  kind: "render",
  status: "done",
  progress: 100,
  payload: {},
  result: {
    episodeId: "ep1",
    outputs: [
      {
        episodeId: "ep1",
        platformId: "platform-tiktok",
        platformSlug: "tiktok",
        platformName: "TikTok",
        path: "/tmp/out.mp4",
        relativePath: "out/01-tiktok.mp4",
        metadataPath: "out/01-tiktok.metadata.json",
        width: 1080,
        height: 1920,
        fps: 30,
        durationMs: 10000,
        bitrateKbps: 8000,
        videoCodec: "h264",
        audioCodec: "aac",
        faststart: true,
        qa: {} as RenderQaReport,
      },
    ],
    errors: [],
  },
  error: null,
  createdAt: "2026-01-01T00:00:00Z",
  startedAt: "2026-01-01T00:00:00Z",
  finishedAt: "2026-01-01T00:00:00Z",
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
      sceneTitle: "Scène",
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

const manifest: ScriptManifest = {
  projectId: "p1",
  episodes: [
    {
      id: "ep1",
      projectId: "p1",
      number: 1,
      title: "Épisode 1",
      summary: null,
      estimatedDurationMs: 3600,
      scenes: [],
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ],
}

afterEach(cleanup)

beforeEach(() => {
  resetIpcHandler()
})

test("useProjects charge la liste des projets", async () => {
  setIpcHandler((command) => {
    if (command === "projects_list") return [project]
    throw new Error(command)
  })
  const { result } = renderHook(() => useProjects())
  expect(result.current.loading).toBe(true)
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.projects).toEqual([project])
  expect(result.current.error).toBeNull()
})

test("useProjects expose les erreurs IPC", async () => {
  setIpcHandler(() => {
    throw { code: "INTERNAL_ERROR", message: "db down" }
  })
  const { result } = renderHook(() => useProjects())
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.error).toBe("db down")
  expect(result.current.projects).toEqual([])
})

test("useScriptEditor charge le manifeste et découpe", async () => {
  const split: ScriptManifest = { projectId: "p1", episodes: [] }
  setIpcHandler((command) => {
    if (command === "script_get") return manifest
    if (command === "script_split_text") return split
    throw new Error(command)
  })
  const { result } = renderHook(() => useScriptEditor("p1"))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.manifest).toEqual(manifest)
  await act(async () => {
    await result.current.splitText({})
  })
  expect(result.current.manifest).toEqual(split)
})

test("useScriptEditor expose les erreurs IPC", async () => {
  setIpcHandler(() => {
    throw { message: "script indisponible" }
  })
  const { result } = renderHook(() => useScriptEditor("p1"))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.error).toBe("script indisponible")
})

test("useStoryboard charge, génère et expose les erreurs", async () => {
  const regenerated: StoryboardResult = {
    ...storyboard,
    totalDurationMs: 7200,
  }
  setIpcHandler((command) => {
    if (command === "storyboard_get") return storyboard
    if (command === "storyboard_generate") return regenerated
    throw new Error(command)
  })
  const { result } = renderHook(() => useStoryboard("ep1"))
  expect(result.current.loading).toBe(true)
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.storyboard).toEqual(storyboard)
  await act(async () => {
    await result.current.generate()
  })
  expect(result.current.storyboard).toEqual(regenerated)
  expect(result.current.error).toBeNull()
})

test("useStoryboard expose les erreurs IPC", async () => {
  setIpcHandler(() => {
    throw { message: "storyboard absent" }
  })
  const { result } = renderHook(() => useStoryboard("ep1"))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.error).toBe("storyboard absent")
})

test("useJobs charge les jobs puis annule un job", async () => {
  const cancelled: Job = { ...job, status: "cancelled" }
  const commands: string[] = []
  setIpcHandler((command) => {
    commands.push(command)
    if (command === "jobs_list") return [job]
    if (command === "job_cancel") return cancelled
    throw new Error(command)
  })
  const { result } = renderHook(() => useJobs("p1"))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.jobs).toEqual([job])
  await act(async () => {
    await result.current.cancel("job1")
  })
  expect(result.current.jobs).toEqual([cancelled])
  expect(commands).toContain("job_cancel")
})

test("useJobs expose les erreurs IPC", async () => {
  setIpcHandler(() => {
    throw { message: "jobs indisponibles" }
  })
  const { result } = renderHook(() => useJobs("p1"))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.error).toBe("jobs indisponibles")
})

test("useRender expose le dernier rendu, démarre et valide", async () => {
  const commands: string[] = []
  const queued: Job = { ...job, status: "queued", result: null }
  const report: RenderQaReport = {
    ok: true,
    probe: {
      durationMs: 10000,
      width: 1080,
      height: 1920,
      fps: 30,
      videoCodec: "h264",
      audioCodec: "aac",
      bitrateKbps: 8000,
      faststart: true,
    },
    frames: [],
    checks: [],
    errors: [],
    warnings: [],
  }
  setIpcHandler((command) => {
    commands.push(command)
    if (command === "jobs_list") return [job]
    if (command === "render_start") return queued
    if (command === "render_validate") return report
    throw new Error(command)
  })
  const { result } = renderHook(() => useRender("p1", "ep1"))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.jobs).toHaveLength(1)
  expect(result.current.latestOutput?.outputs).toHaveLength(1)
  await act(async () => {
    await result.current.start({ includeSubtitles: true })
  })
  expect(commands).toContain("render_start")
  await act(async () => {
    const qa = await result.current.validate("platform-tiktok")
    expect(qa.ok).toBe(true)
  })
  expect(commands).toContain("render_validate")
})

test("useRender valide remonte un message lisible", async () => {
  setIpcHandler((command) => {
    if (command === "jobs_list") return []
    if (command === "render_validate") {
      throw { message: "rendu introuvable" }
    }
    throw new Error(command)
  })
  const { result } = renderHook(() => useRender("p1", "ep1"))
  await waitFor(() => expect(result.current.loading).toBe(false))
  let failure: unknown = null
  await act(async () => {
    failure = await result.current
      .validate("platform-tiktok")
      .catch((cause: unknown) => cause)
  })
  expect((failure as Error).message).toBe("rendu introuvable")
})
