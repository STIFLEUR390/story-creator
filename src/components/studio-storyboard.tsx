"use client"

import { useState } from "react"
import {
  ImagePlusIcon,
  RefreshCwIcon,
  SparklesIcon,
  WandSparklesIcon,
} from "lucide-react"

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
import type { StoryboardApi } from "@/hooks/use-storyboard"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { formatDuration, formatMs } from "@/lib/format"
import type { StoryboardShot } from "@/lib/ipc/types"

const textareaClassName =
  "min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function ShotEditor({
  shot,
  api,
}: {
  shot: StoryboardShot
  api: StoryboardApi
}) {
  const [description, setDescription] = useState(shot.description)
  const [prompt, setPrompt] = useState(shot.prompt)
  const [cropX, setCropX] = useState(String(shot.cropFocusX))
  const [cropY, setCropY] = useState(String(shot.cropFocusY))
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(
    action: () => Promise<unknown>,
    savedLabel = "Enregistré"
  ) {
    setBusy(true)
    setError(null)
    setStatus("Sauvegarde…")
    try {
      await action()
      setStatus(savedLabel)
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2">
              Image #{shot.position}
              <Badge variant="outline">
                Scène « {shot.sceneTitle ?? "sans scène"} »
              </Badge>
              {shot.needsRegeneration ? (
                <Badge variant="destructive">Image à regénérer</Badge>
              ) : shot.imageAssetId ? (
                <Badge variant="secondary">Image générée</Badge>
              ) : (
                <Badge variant="outline">Pas encore d'image</Badge>
              )}
            </CardTitle>
            <CardDescription>
              Scène → Image #{shot.position} → {formatDuration(shot.startMs)} –{" "}
              {formatDuration(shot.endMs)} ({formatMs(shot.durationMs)})
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() =>
                void run(() => api.regeneratePrompt(shot.id), "Prompt regénéré")
              }
            >
              <RefreshCwIcon />
              Regénérer le prompt
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                void run(
                  () => api.regenerateImage(shot.id, {}),
                  "Image regénérée"
                )
              }
            >
              <ImagePlusIcon />
              Regénérer l'image
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={`shot-desc-${shot.id}`}>
            Description concrète du plan
          </Label>
          <textarea
            id={`shot-desc-${shot.id}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            onBlur={() => {
              if (description.trim() && description !== shot.description)
                void run(() => api.updateShot(shot.id, { description }))
            }}
            className={textareaClassName}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`shot-prompt-${shot.id}`}>
            Prompt image (style + description + cohérence + contraintes)
          </Label>
          <textarea
            id={`shot-prompt-${shot.id}`}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onBlur={() => {
              if (prompt.trim() && prompt !== shot.prompt)
                void run(() => api.updateShot(shot.id, { prompt }))
            }}
            className={textareaClassName}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`shot-crop-x-${shot.id}`}>
              Focus recadrage 9:16 — X ({shot.cropFocusX.toFixed(2)})
            </Label>
            <Input
              id={`shot-crop-x-${shot.id}`}
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={cropX}
              onChange={(event) => setCropX(event.target.value)}
              onBlur={() => {
                const value = Number(cropX)
                if (Number.isFinite(value) && value !== shot.cropFocusX)
                  void run(() => api.updateShot(shot.id, { cropFocusX: value }))
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`shot-crop-y-${shot.id}`}>
              Focus recadrage 9:16 — Y ({shot.cropFocusY.toFixed(2)})
            </Label>
            <Input
              id={`shot-crop-y-${shot.id}`}
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={cropY}
              onChange={(event) => setCropY(event.target.value)}
              onBlur={() => {
                const value = Number(cropY)
                if (Number.isFinite(value) && value !== shot.cropFocusY)
                  void run(() => api.updateShot(shot.id, { cropFocusY: value }))
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <WandSparklesIcon className="size-3.5" />
          {shot.imagePath ? (
            <span className="font-mono">Image : {shot.imagePath}</span>
          ) : (
            <span>Aucune image générée pour ce plan.</span>
          )}
        </div>
        {status ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            {status}
          </p>
        ) : null}
        {error ? (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function StudioStoryboard({ api }: { api: StoryboardApi }) {
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const storyboard = api.storyboard

  async function handleGenerate() {
    setGenerating(true)
    setError(null)
    try {
      await api.generate()
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setGenerating(false)
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="storyboard-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="storyboard-heading"
            className="font-heading text-lg font-semibold"
          >
            Storyboard et prompts d'images
          </h2>
          <p className="text-sm text-muted-foreground">
            N = ceil(durée_audio / 3,6 s) images par épisode, réparties par
            scène selon les durées audio réelles. Mapping scène → image → durée.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void api.refresh()}
            disabled={api.loading}
          >
            <RefreshCwIcon />
            Recharger
          </Button>
          <Button
            size="sm"
            onClick={() => void handleGenerate()}
            disabled={generating}
          >
            <SparklesIcon />
            Générer le storyboard
          </Button>
        </div>
      </div>
      {api.error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {api.error}
        </p>
      ) : null}
      {error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {api.loading && !storyboard ? (
        <p className="text-sm text-muted-foreground">
          Chargement du storyboard…
        </p>
      ) : null}
      {storyboard && storyboard.shots.length ? (
        <p className="text-sm text-muted-foreground">
          {storyboard.imageCount} image(s) ·{" "}
          {formatDuration(storyboard.totalDurationMs)} de narration couverte
        </p>
      ) : null}
      {!storyboard?.shots.length && !api.loading ? (
        <p className="text-sm text-muted-foreground">
          Aucun storyboard pour cet épisode : cliquez sur « Générer le
          storyboard ».
        </p>
      ) : null}
      <div className="space-y-3">
        {storyboard?.shots.map((shot) => (
          <ShotEditor
            key={`${shot.id}-${shot.updatedAt}-${shot.promptHash}-${shot.imageAssetId ?? ""}-${shot.cropFocusX}-${shot.cropFocusY}`}
            shot={shot}
            api={api}
          />
        ))}
      </div>
    </section>
  )
}
