"use client"

import { useState } from "react"
import {
  CheckCircle2Icon,
  FilmIcon,
  RefreshCwIcon,
  XCircleIcon,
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
import { Label } from "@/components/ui/label"
import { usePlatforms } from "@/hooks/use-platforms"
import { useRender } from "@/hooks/use-render"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { formatDuration } from "@/lib/format"
import type { RenderQaReport } from "@/lib/ipc/types"

export function StudioRender({
  projectId,
  episodeId,
}: {
  projectId: string
  episodeId: string
}) {
  const { platforms, loading: platformsLoading } = usePlatforms()
  const api = useRender(projectId, episodeId)
  const [selected, setSelected] = useState<string[]>([])
  const [includeSubtitles, setIncludeSubtitles] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [validation, setValidation] = useState<Record<string, RenderQaReport>>(
    {}
  )

  function toggle(id: string) {
    setSelected((current) => {
      if (current.length === 0) {
        return platforms
          .filter((platform) => platform.id !== id)
          .map((platform) => platform.id)
      }
      return current.includes(id)
        ? current.filter((entry) => entry !== id)
        : [...current, id]
    })
  }

  async function startRender() {
    setBusy(true)
    setError(null)
    setStatus("Rendu lancé en file de tâches…")
    try {
      const platformIds = selected.length
        ? selected
        : platforms.map((platform) => platform.id)
      const job = await api.start({
        platformPresetIds: platformIds,
        includeSubtitles,
      })
      setStatus(`Job ${job.id.slice(0, 8)} en file (${job.status})`)
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function validate(platformId: string) {
    setError(null)
    try {
      const report = await api.validate(platformId)
      setValidation((current) => ({ ...current, [platformId]: report }))
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    }
  }

  const latest = api.latestOutput

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FilmIcon className="size-4" />
              Rendu et export plateformes
            </CardTitle>
            <CardDescription>
              MP4 1080×1920 H.264/AAC faststart, variantes TikTok / YouTube
              Shorts / Instagram Reels / Facebook Reels, QA automatique ffprobe
              et frames clés.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void api.refresh()}
            disabled={api.loading}
          >
            <RefreshCwIcon />
            Recharger
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4" aria-live="polite">
        <div className="space-y-2">
          <p className="text-sm font-medium">Variantes plateformes</p>
          <div className="grid gap-2 md:grid-cols-2">
            {platforms.map((platform) => (
              <label
                key={platform.id}
                className="flex items-start gap-2 rounded-lg border p-2 text-sm"
              >
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-primary"
                  checked={
                    selected.length === 0 || selected.includes(platform.id)
                  }
                  onChange={() => toggle(platform.id)}
                />
                <span>
                  <span className="font-medium">{platform.name}</span>
                  <span className="ml-2 font-mono text-xs text-muted-foreground">
                    {platform.width}×{platform.height} · {platform.fps} fps ·{" "}
                    {platform.bitrateKbps} kb/s
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {platform.metadata.title ?? ""} ·{" "}
                    {(platform.metadata.hashtags ?? []).join(" ")}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={includeSubtitles}
              onChange={(event) => setIncludeSubtitles(event.target.checked)}
            />
            Brûler les sous-titres ASS
          </label>
          <Label className="text-xs text-muted-foreground">
            Plateformes sélectionnées :{" "}
            {selected.length ? selected.length : platforms.length}
          </Label>
        </div>
        <Button
          disabled={busy || platformsLoading}
          onClick={() => void startRender()}
        >
          <FilmIcon />
          Lancer le rendu
        </Button>
        {status ? (
          <p className="text-sm text-muted-foreground">{status}</p>
        ) : null}
        {error || api.error ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error ?? api.error}
          </p>
        ) : null}

        <div className="space-y-2">
          <p className="text-sm font-medium">Jobs de rendu</p>
          {api.jobs.length ? (
            <div className="space-y-1">
              {api.jobs.map((job) => (
                <div
                  key={`${job.id}-${job.status}-${job.progress}`}
                  className="flex flex-wrap items-center gap-2 rounded-md border px-2 py-1.5 text-xs"
                >
                  <Badge
                    variant={
                      job.status === "done"
                        ? "secondary"
                        : job.status === "error"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {job.status}
                  </Badge>
                  <span className="font-mono">{job.progress.toFixed(0)}%</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-muted-foreground">
                    {job.id}
                  </span>
                  {job.error ? (
                    <span className="text-destructive">{job.error}</span>
                  ) : null}
                  {job.status === "running" || job.status === "queued" ? (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void api.cancel(job.id)}
                    >
                      Annuler
                    </Button>
                  ) : null}
                  {job.status === "error" || job.status === "cancelled" ? (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void api.retry(job.id)}
                    >
                      Réessayer
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucun rendu pour cet épisode.
            </p>
          )}
        </div>

        {latest ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">Derniers exports</p>
            {latest.outputs.map((output) => {
              const qa = validation[output.platformId] ?? output.qa
              return (
                <div
                  key={output.platformId}
                  className="space-y-2 rounded-lg border p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{output.platformName}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      {output.relativePath}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDuration(output.durationMs)} · {output.width}×
                      {output.height} · {output.fps} fps · {output.bitrateKbps}{" "}
                      kb/s
                    </span>
                    {qa.ok ? (
                      <Badge variant="secondary">
                        <CheckCircle2Icon />
                        QA OK
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <XCircleIcon />
                        QA erreurs
                      </Badge>
                    )}
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void validate(output.platformId)}
                    >
                      Revalider
                    </Button>
                  </div>
                  <div className="grid gap-1 text-xs text-muted-foreground md:grid-cols-2">
                    <span>
                      Vidéo {qa.probe.videoCodec ?? "—"} · audio{" "}
                      {qa.probe.audioCodec ?? "—"} · faststart{" "}
                      {qa.probe.faststart ? "oui" : "non"}
                    </span>
                    <span>
                      Frames clés : {qa.frames.length} · avertissements :{" "}
                      {qa.warnings.length}
                    </span>
                  </div>
                  {qa.errors.length ? (
                    <ul className="list-disc pl-5 text-xs text-destructive">
                      {qa.errors.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  ) : null}
                  {qa.warnings.length ? (
                    <ul className="list-disc pl-5 text-xs text-amber-700 dark:text-amber-400">
                      {qa.warnings.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  ) : null}
                  <details className="text-xs text-muted-foreground">
                    <summary className="cursor-pointer">Détail QA</summary>
                    <div className="mt-1 space-y-0.5">
                      {qa.checks.map((check) => (
                        <p key={check.name}>
                          {check.ok ? "✓" : "✗"} {check.name}: {check.message}
                        </p>
                      ))}
                      {qa.frames.map((frame) => (
                        <p key={frame.relativePath} className="font-mono">
                          frame {frame.timeMs} ms → {frame.relativePath}
                        </p>
                      ))}
                    </div>
                  </details>
                </div>
              )
            })}
            {latest.errors.length ? (
              <ul className="list-disc pl-5 text-xs text-destructive">
                {latest.errors.map((entry) => (
                  <li key={`${entry.platformId}-${entry.message}`}>
                    {entry.platformId}: {entry.message}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
