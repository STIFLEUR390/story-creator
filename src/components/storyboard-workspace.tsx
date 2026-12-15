"use client"

import { useState } from "react"
import {
  ArrowLeftIcon,
  FilmIcon,
  FolderOpenIcon,
  SettingsIcon,
  SparklesIcon,
} from "lucide-react"

import { JobQueue } from "@/components/job-queue"
import { StudioAnimation } from "@/components/studio-animation"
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
import { Label } from "@/components/ui/label"
import { useMediaLibrary } from "@/hooks/use-media-library"
import { useProjectBible } from "@/hooks/use-project-bible"
import { useProjects } from "@/hooks/use-projects"
import { useScriptEditor } from "@/hooks/use-script-editor"
import { useStoryboard } from "@/hooks/use-storyboard"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function StoryboardEpisode({
  projectId,
  episodeId,
}: {
  projectId: string
  episodeId: string
}) {
  const api = useStoryboard(episodeId)
  const library = useMediaLibrary(projectId)
  const imageAssets = library.assets.filter((asset) => asset.kind === "image")
  const audioAssets = library.assets.filter((asset) => asset.kind === "audio")
  return (
    <div className="space-y-6">
      <StudioVoice episodeId={episodeId} />
      <StudioStoryboard api={api} imageAssets={imageAssets} />
      <StudioSubtitles projectId={projectId} episodeId={episodeId} />
      <StudioAnimation projectId={projectId} />
      <StudioSoundtrack episodeId={episodeId} audioAssets={audioAssets} />
      <StudioRender projectId={projectId} episodeId={episodeId} />
    </div>
  )
}

function StoryboardProjectWorkspace({ projectId }: { projectId: string }) {
  const script = useScriptEditor(projectId)
  const bible = useProjectBible(projectId)
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(
    null
  )
  const episodes = script.manifest?.episodes ?? []
  const activeEpisode =
    episodes.find((episode) => episode.id === selectedEpisodeId) ??
    episodes[0] ??
    null

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Storyboard, lignes et file de rendu</CardTitle>
          <CardDescription>
            Éditez les lignes/sous-titres, les scènes et images, les durées,
            prévisualisez audio/vidéo, regénérez ou remplacez les médias et
            suivez les jobs (progression, logs, annulation, reprise).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="max-w-md space-y-1.5">
            <Label htmlFor="storyboard-episode">Épisode</Label>
            <select
              id="storyboard-episode"
              value={activeEpisode?.id ?? ""}
              onChange={(event) => setSelectedEpisodeId(event.target.value)}
              className={selectClassName}
            >
              {!episodes.length ? (
                <option value="">Aucun épisode</option>
              ) : null}
              {episodes.map((episode) => (
                <option key={episode.id} value={episode.id}>
                  Épisode {episode.number} — {episode.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              render={<a href={`/studio?project=${projectId}`} />}
            >
              <FolderOpenIcon />
              Ouvrir le Studio complet
            </Button>
            {activeEpisode ? (
              <Badge variant="outline">
                {activeEpisode.scenes.length} scène(s) ·{" "}
                {activeEpisode.scenes.reduce(
                  (total, scene) => total + scene.lines.length,
                  0
                )}{" "}
                ligne(s)
              </Badge>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <details className="rounded-xl border p-3">
        <summary className="cursor-pointer text-sm font-medium">
          Éditer les lignes, scènes et durées du scénario
        </summary>
        <div className="mt-4">
          <StudioScript
            actions={script}
            characters={bible.bible?.characters ?? []}
          />
        </div>
      </details>

      {activeEpisode ? (
        <StoryboardEpisode
          key={activeEpisode.id}
          projectId={projectId}
          episodeId={activeEpisode.id}
        />
      ) : (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Aucun épisode : découpez le récit dans le Studio ou l’assistant.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FilmIcon className="size-4" />
            File de tâches du projet
          </CardTitle>
        </CardHeader>
        <CardContent>
          <JobQueue projectId={projectId} title="Tous les jobs du projet" />
        </CardContent>
      </Card>
    </div>
  )
}

export function StoryboardWorkspace() {
  const { projects, loading, error } = useProjects()
  const [projectId, setProjectId] = useState<string | null>(() =>
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("project")
  )
  const activeProject =
    projects.find((project) => project.id === projectId) ??
    projects.find((project) => !project.isArchived) ??
    projects[0] ??
    null

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">
            Storyboard & rendu
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Édition visuelle, prévisualisations audio/vidéo et suivi du rendu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<a href="/" />}>
            <ArrowLeftIcon />
            Mes projets
          </Button>
          <Button variant="outline" size="sm" render={<a href="/wizard" />}>
            <SparklesIcon />
            Assistant
          </Button>
          <Button variant="outline" size="sm" render={<a href="/settings" />}>
            <SettingsIcon />
            Réglages
          </Button>
        </div>
      </div>

      {error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 py-4">
          <div className="min-w-64 flex-1 space-y-1.5">
            <Label htmlFor="storyboard-project">Projet</Label>
            <select
              id="storyboard-project"
              value={activeProject?.id ?? ""}
              onChange={(event) => setProjectId(event.target.value)}
              className={selectClassName}
            >
              {!projects.length ? <option value="">Aucun projet</option> : null}
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                  {project.isArchived ? " (archivé)" : ""}
                </option>
              ))}
            </select>
          </div>
          {loading ? (
            <span className="text-sm text-muted-foreground">Chargement…</span>
          ) : null}
        </CardContent>
      </Card>

      {activeProject ? (
        <StoryboardProjectWorkspace
          key={activeProject.id}
          projectId={activeProject.id}
        />
      ) : (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Créez d’abord un projet depuis l’accueil.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
