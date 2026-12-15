"use client"

import { useEffect, useState } from "react"
import {
  ImagePlusIcon,
  ImagesIcon,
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
import { getMediaPreview } from "@/lib/ipc/library"
import type { LineTiming, MediaAsset, StoryboardShot } from "@/lib/ipc/types"
import { getEpisodeTimings } from "@/lib/ipc/voice"

const textareaClassName =
  "min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

const REVIEW_FLAGS: { id: string; label: string }[] = [
  { id: "off_topic", label: "Hors-sujet" },
  { id: "duplicate", label: "Doublon" },
  { id: "watermark", label: "Filigrane" },
  { id: "low_quality", label: "Basse qualité" },
]

function ShotThumbnail({ shot }: { shot: StoryboardShot }) {
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!shot.imageAssetId) return
    let active = true
    getMediaPreview(shot.imageAssetId)
      .then((result) => {
        if (active) setPreview(result.dataUrl)
      })
      .catch(() => {
        if (active) setPreview(null)
      })
    return () => {
      active = false
    }
  }, [shot.imageAssetId])

  if (!preview) {
    return (
      <div className="flex aspect-[9/16] w-24 items-center justify-center rounded-md border bg-muted/40 text-xs text-muted-foreground">
        {shot.imageAssetId ? "…" : "Sans image"}
      </div>
    )
  }
  return (
    <img
      src={preview}
      alt={`Image du plan ${shot.position}`}
      className="aspect-[9/16] w-24 rounded-md border object-cover"
    />
  )
}

function ShotEditor({
  shot,
  api,
  imageAssets,
  lines,
}: {
  shot: StoryboardShot
  api: StoryboardApi
  imageAssets: MediaAsset[]
  lines: LineTiming[]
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

  function toggleFlag(flag: string) {
    const next = shot.reviewFlags.includes(flag)
      ? shot.reviewFlags.filter((entry) => entry !== flag)
      : [...shot.reviewFlags, flag]
    void run(
      () =>
        api.updateReview(shot.id, {
          flags: next,
          status: next.length ? "rejected" : shot.reviewStatus,
        }),
      "Revue mise à jour"
    )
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
              <Badge
                variant={
                  shot.reviewStatus === "approved"
                    ? "secondary"
                    : shot.reviewStatus === "rejected"
                      ? "destructive"
                      : "outline"
                }
              >
                {shot.reviewStatus === "approved"
                  ? "Validée"
                  : shot.reviewStatus === "rejected"
                    ? "Rejetée"
                    : "À relire"}
              </Badge>
              {shot.reviewFlags.map((flag) => (
                <Badge key={flag} variant="destructive">
                  {REVIEW_FLAGS.find((entry) => entry.id === flag)?.label ??
                    flag}
                </Badge>
              ))}
            </CardTitle>
            <CardDescription>
              Scène → Image #{shot.position} → {formatDuration(shot.startMs)} –{" "}
              {formatDuration(shot.endMs)} ({formatMs(shot.durationMs)})
              {shot.imagePath ? (
                <span className="ml-2 font-mono">{shot.imagePath}</span>
              ) : null}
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
        <div className="flex flex-wrap items-start gap-3">
          <ShotThumbnail shot={shot} />
          <div className="min-w-64 flex-1 space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Narration / sous-titres sur ce plan
            </p>
            {lines.length ? (
              lines.map((line) => (
                <div
                  key={`${line.lineId}-${line.startMs}`}
                  className="rounded-md bg-muted/40 px-2 py-1 text-xs"
                >
                  <span className="font-mono text-muted-foreground">
                    {formatDuration(line.startMs)} →{" "}
                    {formatDuration(line.endMs)}
                  </span>{" "}
                  {line.text}
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">
                Aucune ligne de narration ne chevauche ce plan.
              </p>
            )}
          </div>
        </div>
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

        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`shot-review-status-${shot.id}`}>
              Revue visuelle
            </Label>
            <select
              id={`shot-review-status-${shot.id}`}
              value={shot.reviewStatus}
              disabled={busy}
              onChange={(event) =>
                void run(
                  () =>
                    api.updateReview(shot.id, { status: event.target.value }),
                  "Statut de revue enregistré"
                )
              }
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              <option value="pending">À relire</option>
              <option value="approved">Validée</option>
              <option value="rejected">Rejetée</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`shot-replace-${shot.id}`}>
              Remplacer par un média importé (sans IA)
            </Label>
            <select
              id={`shot-replace-${shot.id}`}
              value={shot.imageAssetId ?? ""}
              disabled={busy}
              onChange={(event) => {
                const assetId = event.target.value
                if (assetId)
                  void run(
                    () => api.replaceImage(shot.id, assetId),
                    "Image remplacée"
                  )
              }}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              <option value="">
                — Sélectionner une image de la bibliothèque —
              </option>
              {imageAssets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.favorite ? "★ " : ""}
                  {asset.relativePath.split("/").pop() ?? asset.id}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Marqueurs :</span>
          {REVIEW_FLAGS.map((flag) => (
            <Button
              key={flag.id}
              variant={
                shot.reviewFlags.includes(flag.id) ? "destructive" : "outline"
              }
              size="xs"
              disabled={busy}
              onClick={() => toggleFlag(flag.id)}
            >
              {flag.label}
            </Button>
          ))}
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

export function StudioStoryboard({
  api,
  imageAssets,
}: {
  api: StoryboardApi
  imageAssets: MediaAsset[]
}) {
  const [generating, setGenerating] = useState(false)
  const [batchBusy, setBatchBusy] = useState(false)
  const [sheetBusy, setSheetBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [timings, setTimings] = useState<LineTiming[]>([])
  const storyboard = api.storyboard
  const episodeId = storyboard?.episodeId
  const shotsFingerprint =
    storyboard?.shots
      .map((shot) => `${shot.id}:${shot.updatedAt}:${shot.imageAssetId ?? ""}`)
      .join("|") ?? ""

  useEffect(() => {
    if (!episodeId) return
    let active = true
    getEpisodeTimings(episodeId)
      .then((result) => {
        if (active) setTimings(result.lines)
      })
      .catch(() => {
        if (active) setTimings([])
      })
    return () => {
      active = false
    }
  }, [episodeId, shotsFingerprint])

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

  async function handleGenerateImages(force: boolean) {
    setBatchBusy(true)
    setError(null)
    setStatus("Génération des images par lots de 3…")
    try {
      const result = await api.generateImages({ force })
      setStatus(
        `${result.generated} générée(s), ${result.cached} depuis le cache, ${result.failed} échec(s) sur ${result.requested} demandée(s)`
      )
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBatchBusy(false)
    }
  }

  async function handleContactSheet() {
    setSheetBusy(true)
    setError(null)
    try {
      await api.buildContactSheet()
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setSheetBusy(false)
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
            variant="outline"
            size="sm"
            onClick={() => void handleContactSheet()}
            disabled={sheetBusy || !storyboard?.shots.length}
          >
            <ImagesIcon />
            Planche contact
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleGenerateImages(false)}
            disabled={batchBusy || !storyboard?.shots.length}
          >
            <ImagePlusIcon />
            Images manquantes
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleGenerateImages(true)}
            disabled={batchBusy || !storyboard?.shots.length}
          >
            Tout regénérer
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
      {status ? (
        <p className="text-sm text-muted-foreground">{status}</p>
      ) : null}
      {api.episodeImages ? (
        <div className="space-y-1 rounded-lg border p-3 text-xs">
          <p className="font-medium">
            Dernier lot : {api.episodeImages.generated} générée(s),{" "}
            {api.episodeImages.cached} en cache, {api.episodeImages.failed}{" "}
            échec(s)
          </p>
          <div className="max-h-32 space-y-0.5 overflow-y-auto">
            {api.episodeImages.items
              .filter((item) => !item.ok)
              .map((item) => (
                <p key={item.shotId} className="text-destructive">
                  Image #{item.position}: {item.error}
                </p>
              ))}
            {api.episodeImages.items
              .filter((item) => item.ok)
              .map((item) => (
                <p
                  key={item.shotId}
                  className="font-mono text-muted-foreground"
                >
                  #{item.position} → {item.relativePath}
                  {item.cached ? " (cache)" : ""}
                </p>
              ))}
          </div>
        </div>
      ) : null}
      {api.contactSheet ? (
        <div className="space-y-2 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="secondary">
              Planche contact — {api.contactSheet.cells.length} image(s)
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {api.contactSheet.relativePath}
            </span>
            {api.contactSheet.missingPositions.length ? (
              <Badge variant="destructive">
                Manquantes : {api.contactSheet.missingPositions.join(", ")}
              </Badge>
            ) : null}
          </div>
          <img
            src={api.contactSheet.dataUrl}
            alt="Planche contact de l'épisode"
            className="max-h-[80vh] w-auto rounded-md border"
          />
        </div>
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
            key={`${shot.id}-${shot.updatedAt}-${shot.promptHash}-${shot.imageAssetId ?? ""}-${shot.cropFocusX}-${shot.cropFocusY}-${shot.reviewStatus}-${shot.reviewFlags.join(",")}`}
            shot={shot}
            api={api}
            imageAssets={imageAssets}
            lines={timings.filter(
              (line) => line.endMs > shot.startMs && line.startMs < shot.endMs
            )}
          />
        ))}
      </div>
    </section>
  )
}
