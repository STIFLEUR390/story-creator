"use client"

import { useState } from "react"
import { ArrowLeftIcon, PlusIcon } from "lucide-react"

import { StudioAnimation } from "@/components/studio-animation"
import { StudioBible } from "@/components/studio-bible"
import { StudioMedia } from "@/components/studio-media"
import { StudioRender } from "@/components/studio-render"
import { StudioScript } from "@/components/studio-script"
import { StudioSoundtrack } from "@/components/studio-soundtrack"
import { StudioStoryboard } from "@/components/studio-storyboard"
import { StudioSubtitles } from "@/components/studio-subtitles"
import { StudioVoice } from "@/components/studio-voice"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useMediaLibrary } from "@/hooks/use-media-library"
import { useProjectBible } from "@/hooks/use-project-bible"
import { useProjects } from "@/hooks/use-projects"
import { useScriptEditor } from "@/hooks/use-script-editor"
import { useStoryboard } from "@/hooks/use-storyboard"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import type { MediaAsset } from "@/lib/ipc/types"

const textareaClassName =
  "min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function EpisodeStoryboard({
  projectId,
  episodeId,
  reloadToken,
  imageAssets,
  audioAssets,
}: {
  projectId: string
  episodeId: string
  reloadToken: number
  imageAssets: MediaAsset[]
  audioAssets: MediaAsset[]
}) {
  const key = `${episodeId}-${reloadToken}`
  return (
    <EpisodeStoryboardInner
      key={key}
      projectId={projectId}
      episodeId={episodeId}
      imageAssets={imageAssets}
      audioAssets={audioAssets}
    />
  )
}

function EpisodeStoryboardInner({
  projectId,
  episodeId,
  imageAssets,
  audioAssets,
}: {
  projectId: string
  episodeId: string
  imageAssets: MediaAsset[]
  audioAssets: MediaAsset[]
}) {
  const api = useStoryboard(episodeId)
  return (
    <div className="space-y-6">
      <StudioVoice projectId={projectId} episodeId={episodeId} />
      <StudioStoryboard api={api} imageAssets={imageAssets} />
      <StudioAnimation projectId={projectId} />
      <StudioSubtitles projectId={projectId} episodeId={episodeId} />
      <StudioSoundtrack episodeId={episodeId} audioAssets={audioAssets} />
      <StudioRender projectId={projectId} episodeId={episodeId} />
    </div>
  )
}

function ProjectWorkspace({
  project,
  updateProject,
}: {
  project: {
    id: string
    name: string
    sourceText: string | null
  }
  updateProject: (
    id: string,
    input: { sourceText?: string | null; name?: string | null }
  ) => Promise<unknown>
}) {
  const bibleApi = useProjectBible(project.id)
  const scriptApi = useScriptEditor(project.id)
  const library = useMediaLibrary(project.id)
  const imageAssets = library.assets.filter((asset) => asset.kind === "image")
  const audioAssets = library.assets.filter((asset) => asset.kind === "audio")
  const [sourceText, setSourceText] = useState(project.sourceText ?? "")
  const [sourceStatus, setSourceStatus] = useState<string | null>(null)
  const [sourceError, setSourceError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(
    null
  )

  const episodes = scriptApi.manifest?.episodes ?? []
  const activeEpisodeId = episodes.some(
    (episode) => episode.id === selectedEpisodeId
  )
    ? selectedEpisodeId
    : (episodes[0]?.id ?? null)

  async function saveSourceText() {
    if (sourceText === (project.sourceText ?? "")) return
    setSourceStatus("Sauvegarde…")
    setSourceError(null)
    try {
      await updateProject(project.id, { sourceText })
      setSourceStatus("Texte source enregistré")
    } catch (cause) {
      setSourceStatus(null)
      setSourceError(getIpcErrorMessage(cause))
    }
  }

  function promptsChanged() {
    void bibleApi.refresh()
    setReloadToken((current) => current + 1)
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Texte source — {project.name}</CardTitle>
          <CardDescription>
            Collez ici le conte ou le récit long. Le découpage LLM utilise ce
            texte et la bible du projet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <textarea
            aria-label="Texte source du projet"
            value={sourceText}
            onChange={(event) => setSourceText(event.target.value)}
            onBlur={() => void saveSourceText()}
            className={`${textareaClassName} min-h-40 font-mono`}
            placeholder="Il était une fois…"
          />
          {sourceStatus ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              {sourceStatus}
            </p>
          ) : null}
          {sourceError ? (
            <p className="text-xs text-destructive" role="alert">
              {sourceError}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <StudioBible projectId={project.id} onPromptsChanged={promptsChanged} />

      <StudioMedia projectId={project.id} library={library} />

      <StudioScript
        actions={scriptApi}
        characters={bibleApi.bible?.characters ?? []}
        onChanged={() => setReloadToken((current) => current + 1)}
      />

      <section
        className="space-y-4"
        aria-labelledby="storyboard-episode-heading"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="storyboard-episode-heading"
              className="font-heading text-lg font-semibold"
            >
              Storyboard par épisode
            </h2>
            <p className="text-sm text-muted-foreground">
              Sélectionnez un épisode pour générer, éditer ou regénérer ses
              images et prompts.
            </p>
          </div>
          {episodes.length ? (
            <div className="space-y-1">
              <Label htmlFor="storyboard-episode">Épisode</Label>
              <select
                id="storyboard-episode"
                value={activeEpisodeId ?? ""}
                onChange={(event) => setSelectedEpisodeId(event.target.value)}
                className="h-8 w-full min-w-56 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                {episodes.map((episode) => (
                  <option key={episode.id} value={episode.id}>
                    Épisode {episode.number} — {episode.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
        {activeEpisodeId ? (
          <EpisodeStoryboard
            projectId={project.id}
            episodeId={activeEpisodeId}
            reloadToken={reloadToken}
            imageAssets={imageAssets}
            audioAssets={audioAssets}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Découpez d'abord le récit pour obtenir des épisodes.
          </p>
        )}
      </section>
    </div>
  )
}

export function StoryStudio() {
  const { projects, loading, error, refresh, createProject, updateProject } =
    useProjects()
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    () =>
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search).get("project")
  )
  const [newName, setNewName] = useState("")
  const [newSourceText, setNewSourceText] = useState("")
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const activeProject =
    projects.find((project) => project.id === selectedProjectId) ??
    projects[0] ??
    null

  async function handleCreate() {
    setCreating(true)
    setCreateError(null)
    try {
      const project = await createProject({
        name: newName,
        sourceText: newSourceText,
      })
      setSelectedProjectId(project.id)
      setNewName("")
      setNewSourceText("")
    } catch (cause) {
      setCreateError(getIpcErrorMessage(cause))
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-semibold">
            <img
              src="/logo.png"
              alt=""
              width={32}
              height={32}
              className="size-8 rounded-lg"
            />
            Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Bible de projet, scénario éditable, storyboard et prompts d'images.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<a href="/" />}>
            <ArrowLeftIcon />
            Mes projets
          </Button>
          <Button variant="outline" size="sm" render={<a href="/wizard" />}>
            Assistant
          </Button>
          <Button variant="outline" size="sm" render={<a href="/settings" />}>
            Réglages
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Projets</CardTitle>
          <CardDescription>
            Sélectionnez un projet à éditer ou créez-en un nouveau à partir d'un
            texte.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-64 flex-1 space-y-1.5">
              <Label htmlFor="studio-project-select">Projet actif</Label>
              <select
                id="studio-project-select"
                value={activeProject?.id ?? ""}
                onChange={(event) => setSelectedProjectId(event.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                {!projects.length ? (
                  <option value="">Aucun projet</option>
                ) : null}
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading}
            >
              Rafraîchir
            </Button>
            {activeProject ? (
              <Badge variant="outline">{activeProject.language}</Badge>
            ) : null}
          </div>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div className="space-y-2 rounded-lg border border-dashed p-3">
            <p className="text-sm font-medium">Nouveau projet</p>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-project-name">Nom</Label>
                <Input
                  id="new-project-name"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="Conte du baobab"
                />
              </div>
              <div className="space-y-1.5 md:row-span-2">
                <Label htmlFor="new-project-source">Texte source</Label>
                <textarea
                  id="new-project-source"
                  value={newSourceText}
                  onChange={(event) => setNewSourceText(event.target.value)}
                  className={textareaClassName}
                  placeholder="Collez le conte ou le récit…"
                />
              </div>
            </div>
            {createError ? (
              <p className="text-sm text-destructive" role="alert">
                {createError}
              </p>
            ) : null}
            <Button
              onClick={() => void handleCreate()}
              disabled={creating || !newName.trim()}
            >
              <PlusIcon />
              Créer le projet
            </Button>
          </div>
        </CardContent>
      </Card>

      {activeProject ? (
        <ProjectWorkspace
          key={activeProject.id}
          project={activeProject}
          updateProject={updateProject}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Aucun projet pour le moment. Créez un projet ci-dessus pour commencer.
        </p>
      )}
    </div>
  )
}
