"use client"

import { useState } from "react"
import { AudioLinesIcon, MusicIcon, PlayIcon } from "lucide-react"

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
import { useSoundtrack } from "@/hooks/use-soundtrack"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { pickFile } from "@/lib/ipc/dialog"
import { formatDuration } from "@/lib/format"
import type { MediaAsset, UpdateSoundtrackInput } from "@/lib/ipc/types"
import { useIsTauri } from "@/lib/tauri"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function NumberField({
  id,
  label,
  value,
  step = 1,
  min,
  max,
  unit,
  onCommit,
}: {
  id: string
  label: string
  value: number
  step?: number
  min?: number
  max?: number
  unit?: string
  onCommit: (value: number) => void
}) {
  const [draft, setDraft] = useState(String(value))
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>
        {label}
        {unit ? ` (${unit})` : ""}
      </Label>
      <Input
        id={id}
        type="number"
        step={step}
        min={min}
        max={max}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          const parsed = Number(draft)
          if (Number.isFinite(parsed) && parsed !== value) {
            onCommit(parsed)
          } else {
            setDraft(String(value))
          }
        }}
      />
    </div>
  )
}

export function StudioSoundtrack({
  episodeId,
  audioAssets,
}: {
  episodeId: string
  audioAssets: MediaAsset[]
}) {
  const tauri = useIsTauri()
  const {
    settings,
    preview,
    mix,
    loading,
    busy,
    error,
    update,
    importMusic,
    generatePreview,
    generateMix,
  } = useSoundtrack(episodeId)
  const [sourcePath, setSourcePath] = useState("")
  const [loopImport, setLoopImport] = useState(true)
  const [status, setStatus] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function save(input: UpdateSoundtrackInput) {
    setActionError(null)
    try {
      await update(input)
      setStatus("Bande son enregistrée")
    } catch (cause) {
      setStatus(null)
      setActionError(getIpcErrorMessage(cause))
    }
  }

  if (loading && !settings) {
    return (
      <p className="text-sm text-muted-foreground">
        Chargement de la bande son…
      </p>
    )
  }
  if (!settings) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error ?? "Bande son indisponible"}
      </p>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AudioLinesIcon className="size-4" />
          Bande son de l'épisode
        </CardTitle>
        <CardDescription>
          Nappe synthétique (drone + bruit rose filtré, fades), musique importée
          avec boucle/coupure, ducking sous la voix et loudnorm cible{" "}
          {settings.targetLufs} LUFS. Prévisualisation et mixage ffmpeg.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4" aria-live="polite">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="soundtrack-mode">Mode</Label>
            <select
              id="soundtrack-mode"
              value={settings.mode}
              onChange={(event) =>
                void save({
                  mode: event.target.value as UpdateSoundtrackInput["mode"],
                })
              }
              className={selectClassName}
            >
              <option value="none">Voix seule (sans musique)</option>
              <option value="synth">Nappe synthétique</option>
              <option value="music">Musique importée</option>
            </select>
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="soundtrack-asset">Musique du projet</Label>
            <select
              id="soundtrack-asset"
              value={settings.assetId ?? ""}
              onChange={(event) =>
                void save({ assetId: event.target.value || "" })
              }
              className={selectClassName}
            >
              <option value="">Aucune musique sélectionnée</option>
              {audioAssets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {(asset.relativePath.split("/").pop() ?? asset.id) +
                    (asset.durationMs
                      ? ` — ${formatDuration(asset.durationMs)}`
                      : "")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-dashed p-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <MusicIcon className="size-4" />
            Importer une musique utilisateur
          </p>
          <div className="flex flex-col gap-2 md:flex-row md:items-end">
            <div className="flex-1 space-y-1">
              <Label htmlFor="soundtrack-import-path">
                Chemin du fichier audio
              </Label>
              <div className="flex gap-2">
                <Input
                  id="soundtrack-import-path"
                  value={sourcePath}
                  onChange={(event) => setSourcePath(event.target.value)}
                  className="font-mono"
                  placeholder="/chemin/vers/musique.mp3"
                />
                {tauri ? (
                  <Button
                    variant="outline"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setActionError(null)
                      void pickFile("audio")
                        .then((selected) => {
                          if (selected) setSourcePath(selected)
                        })
                        .catch((cause) =>
                          setActionError(getIpcErrorMessage(cause))
                        )
                    }}
                  >
                    Choisir…
                  </Button>
                ) : null}
              </div>
            </div>
            <label className="flex h-8 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={loopImport}
                onChange={(event) => setLoopImport(event.target.checked)}
              />
              Boucler
            </label>
            <Button
              variant="outline"
              disabled={busy || !sourcePath.trim()}
              onClick={() => {
                setActionError(null)
                setStatus("Import de la musique…")
                void importMusic(sourcePath, loopImport)
                  .then(() => {
                    setSourcePath("")
                    setStatus("Musique importée et sélectionnée")
                  })
                  .catch((cause) => {
                    setStatus(null)
                    setActionError(getIpcErrorMessage(cause))
                  })
              }}
            >
              Importer et utiliser
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <NumberField
            key={`voice-${settings.voiceVolumeDb}`}
            id="soundtrack-voice-volume"
            label="Volume voix"
            unit="dB"
            step={0.5}
            min={-30}
            max={12}
            value={settings.voiceVolumeDb}
            onCommit={(value) => void save({ voiceVolumeDb: value })}
          />
          <NumberField
            key={`music-${settings.musicVolumeDb}`}
            id="soundtrack-music-volume"
            label="Volume musique"
            unit="dB"
            step={0.5}
            min={-60}
            max={12}
            value={settings.musicVolumeDb}
            onCommit={(value) => void save({ musicVolumeDb: value })}
          />
          <NumberField
            key={`fadein-${settings.fadeInMs}`}
            id="soundtrack-fade-in"
            label="Fade in"
            unit="ms"
            step={100}
            min={0}
            max={15000}
            value={settings.fadeInMs}
            onCommit={(value) => void save({ fadeInMs: Math.round(value) })}
          />
          <NumberField
            key={`fadeout-${settings.fadeOutMs}`}
            id="soundtrack-fade-out"
            label="Fade out"
            unit="ms"
            step={100}
            min={0}
            max={15000}
            value={settings.fadeOutMs}
            onCommit={(value) => void save({ fadeOutMs: Math.round(value) })}
          />
          <NumberField
            key={`freq-${settings.synthFrequencyHz}`}
            id="soundtrack-synth-freq"
            label="Fréquence nappe"
            unit="Hz"
            step={5}
            min={30}
            max={500}
            value={settings.synthFrequencyHz}
            onCommit={(value) =>
              void save({ synthFrequencyHz: Math.round(value) })
            }
          />
          <NumberField
            key={`noise-${settings.synthNoiseLevel}`}
            id="soundtrack-synth-noise"
            label="Bruit rose"
            step={0.01}
            min={0}
            max={1}
            value={settings.synthNoiseLevel}
            onCommit={(value) => void save({ synthNoiseLevel: value })}
          />
          <div className="flex flex-wrap items-center gap-4 pt-6 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={settings.loopMusic}
                onChange={(event) =>
                  void save({ loopMusic: event.target.checked })
                }
              />
              Boucler la musique
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={settings.ducking}
                onChange={(event) =>
                  void save({ ducking: event.target.checked })
                }
              />
              Ducking sous la voix
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              setActionError(null)
              setStatus("Préparation de l'aperçu…")
              void generatePreview()
                .then(() => setStatus("Aperçu prêt"))
                .catch((cause) => {
                  setStatus(null)
                  setActionError(getIpcErrorMessage(cause))
                })
            }}
          >
            <PlayIcon />
            Prévisualiser
          </Button>
          <Button
            disabled={busy}
            onClick={() => {
              setActionError(null)
              setStatus("Mixage en cours…")
              void generateMix()
                .then((result) =>
                  setStatus(
                    `Mix prêt : ${result.relativePath} (${formatDuration(result.durationMs)}${
                      result.integratedLufs !== null
                        ? `, ${result.integratedLufs.toFixed(1)} LUFS`
                        : ""
                    })`
                  )
                )
                .catch((cause) => {
                  setStatus(null)
                  setActionError(getIpcErrorMessage(cause))
                })
            }}
          >
            <AudioLinesIcon />
            Mixer l'épisode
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
        {preview ? (
          <div className="space-y-1 rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="secondary">Aperçu {preview.durationMs} ms</Badge>
              <span className="font-mono text-xs text-muted-foreground">
                {preview.relativePath}
              </span>
            </div>
            <audio controls src={preview.dataUrl} className="w-full" />
          </div>
        ) : null}
        {mix ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
            <Badge variant="secondary">Mix prêt</Badge>
            <span className="font-mono text-xs">{mix.relativePath}</span>
            <span className="text-muted-foreground">
              {formatDuration(mix.durationMs)} · cible {mix.targetLufs} LUFS
              {mix.integratedLufs !== null
                ? ` · mesuré ${mix.integratedLufs.toFixed(1)} LUFS`
                : ""}
            </span>
          </div>
        ) : null}
        {preview || mix ? (
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer">Chemins locaux</summary>
            {preview ? <p className="font-mono">{preview.path}</p> : null}
            {mix ? <p className="font-mono">{mix.path}</p> : null}
          </details>
        ) : null}
      </CardContent>
    </Card>
  )
}
