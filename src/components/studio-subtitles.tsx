"use client"

import { useState } from "react"
import { CaptionsIcon, RefreshCwIcon } from "lucide-react"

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
import { usePlatforms } from "@/hooks/use-platforms"
import { useSubtitleStyle } from "@/hooks/use-subtitle-style"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { formatDuration } from "@/lib/format"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

export function StudioSubtitles({
  projectId,
  episodeId,
}: {
  projectId: string
  episodeId: string
}) {
  const {
    style,
    fonts,
    result,
    loading,
    busy,
    error,
    refresh,
    update,
    generate,
  } = useSubtitleStyle(projectId)
  const { platforms } = usePlatforms()
  const [platformId, setPlatformId] = useState("")
  const [status, setStatus] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function save(input: Parameters<typeof update>[0]) {
    setActionError(null)
    try {
      await update(input)
      setStatus("Style de sous-titres enregistré")
    } catch (cause) {
      setStatus(null)
      setActionError(getIpcErrorMessage(cause))
    }
  }

  if (loading && !style) {
    return (
      <p className="text-sm text-muted-foreground">
        Chargement des sous-titres…
      </p>
    )
  }
  if (!style) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error ?? "Sous-titres indisponibles"}
      </p>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CaptionsIcon className="size-4" />
              Sous-titres ASS
            </CardTitle>
            <CardDescription>
              PlayRes dynamique, découpage ~{style.maxChars} caractères /{" "}
              {style.maxLines} lignes, safe zones plateforme, styles base /
              surlignage / kinétique.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refresh()}>
            <RefreshCwIcon />
            Recharger
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4" aria-live="polite">
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="subtitle-font">Police</Label>
            <select
              id="subtitle-font"
              value={style.fontName}
              onChange={(event) => void save({ fontName: event.target.value })}
              className={selectClassName}
            >
              {fonts.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="subtitle-size">Taille</Label>
            <Input
              id="subtitle-size"
              type="number"
              min={20}
              max={160}
              defaultValue={style.fontSize}
              onBlur={(event) => {
                const value = Number(event.target.value)
                if (Number.isFinite(value) && value !== style.fontSize)
                  void save({ fontSize: value })
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="subtitle-outline">Contour</Label>
            <Input
              id="subtitle-outline"
              type="number"
              min={0}
              max={12}
              defaultValue={style.outline}
              onBlur={(event) => {
                const value = Number(event.target.value)
                if (Number.isFinite(value) && value !== style.outline)
                  void save({ outline: value })
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="subtitle-margin">MarginV</Label>
            <Input
              id="subtitle-margin"
              type="number"
              min={0}
              max={800}
              defaultValue={style.marginV}
              onBlur={(event) => {
                const value = Number(event.target.value)
                if (Number.isFinite(value) && value !== style.marginV)
                  void save({ marginV: value })
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="subtitle-chars">Caractères / ligne</Label>
            <Input
              id="subtitle-chars"
              type="number"
              min={20}
              max={80}
              defaultValue={style.maxChars}
              onBlur={(event) => {
                const value = Number(event.target.value)
                if (Number.isFinite(value) && value !== style.maxChars)
                  void save({ maxChars: value })
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="subtitle-lines">Lignes max</Label>
            <Input
              id="subtitle-lines"
              type="number"
              min={1}
              max={3}
              defaultValue={style.maxLines}
              onBlur={(event) => {
                const value = Number(event.target.value)
                if (Number.isFinite(value) && value !== style.maxLines)
                  void save({ maxLines: value })
              }}
            />
          </div>
          <label className="flex h-8 items-center gap-2 pt-6 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={style.bold}
              onChange={(event) => void save({ bold: event.target.checked })}
            />
            Gras
          </label>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-56 space-y-1">
            <Label htmlFor="subtitle-platform">Plateforme (safe zones)</Label>
            <select
              id="subtitle-platform"
              value={platformId}
              onChange={(event) => setPlatformId(event.target.value)}
              className={selectClassName}
            >
              <option value="">Plateforme du projet</option>
              {platforms.map((platform) => (
                <option key={platform.id} value={platform.id}>
                  {platform.name}
                </option>
              ))}
            </select>
          </div>
          <Button
            disabled={busy}
            onClick={() => {
              setActionError(null)
              setStatus("Génération des sous-titres…")
              void generate(episodeId, platformId || null)
                .then((next) =>
                  setStatus(
                    `${next.events.length} événement(s) ASS généré(s) — ${next.relativePath}`
                  )
                )
                .catch((cause) => {
                  setStatus(null)
                  setActionError(getIpcErrorMessage(cause))
                })
            }}
          >
            <CaptionsIcon />
            Générer le .ass
          </Button>
        </div>
        {status ? (
          <p className="text-sm text-muted-foreground">{status}</p>
        ) : null}
        {error || actionError ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error ?? actionError}
          </p>
        ) : null}
        {result ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="secondary">{result.subtitleTemplate}</Badge>
              <Badge variant="outline">
                {result.width}×{result.height}
              </Badge>
              <span className="font-mono text-xs text-muted-foreground">
                {result.relativePath}
              </span>
            </div>
            <div className="max-h-64 space-y-1 overflow-y-auto text-xs">
              {result.events.map((event) => (
                <div
                  key={`${event.index}-${event.lineId}-${event.startMs}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-2 py-1.5"
                >
                  <span className="min-w-0 flex-1">{event.text}</span>
                  <span className="font-mono text-muted-foreground">
                    {formatDuration(event.startMs)} →{" "}
                    {formatDuration(event.endMs)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
