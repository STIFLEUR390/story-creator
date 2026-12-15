"use client"

import { useState } from "react"
import { ClapperboardIcon, SparklesIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { useProjectAnimation } from "@/hooks/use-project-animation"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { cn } from "@/lib/utils"
import type {
  AnimationPreset,
  UpdateSceneAnimationInput,
} from "@/lib/ipc/types"

const MOTION_LABELS: Record<string, string> = {
  auto: "Auto",
  zoom_in: "Zoom avant",
  zoom_out: "Zoom arrière",
  pan_left: "Pan gauche",
  pan_right: "Pan droite",
  parallax: "Parallaxe",
  static: "Statique",
}

const TRANSITION_LABELS: Record<string, string> = {
  auto: "Auto",
  fade: "Fondu",
  slideleft: "Glissé gauche",
  dissolve: "Dissolve",
  circleopen: "Cercle",
  wipeleft: "Wipe gauche",
  wiperight: "Wipe droite",
  pixelize: "Pixellisation",
}

const selectClassName =
  "h-7 rounded-lg border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function PresetPreview({ preset }: { preset: AnimationPreset }) {
  return (
    <div className="relative h-36 overflow-hidden rounded-lg border bg-gradient-to-br from-slate-900 via-indigo-950 to-amber-900">
      <div
        className={cn(
          "anim-preview-layer absolute inset-2 rounded-md bg-gradient-to-br from-amber-300/80 via-orange-500/70 to-indigo-700/80",
          `anim-preview-${preset.motionStyle}`
        )}
      >
        <div className="absolute inset-x-4 bottom-4 rounded bg-black/55 px-2 py-1 text-center text-[11px] font-medium text-white">
          Sous-titre — {preset.subtitleTemplate}
        </div>
      </div>
    </div>
  )
}

export function StudioAnimation({ projectId }: { projectId: string }) {
  const { animation, presets, loading, error, update } =
    useProjectAnimation(projectId)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  async function save(input: {
    animationPresetId?: string | null
    scenes?: UpdateSceneAnimationInput[]
  }) {
    setBusy(true)
    setActionError(null)
    try {
      await update(input)
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  function updateScene(
    sceneId: string,
    field: "motionStyle" | "transitionStyle",
    value: string
  ) {
    void save({
      scenes: [{ sceneId, [field]: value } as UpdateSceneAnimationInput],
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClapperboardIcon className="size-4" />
          Animations, transitions et overlays
        </CardTitle>
        <CardDescription>
          Templates prévisualisables (mouvement + transition + sous-titres +
          overlay) appliqués au montage ffmpeg, avec overrides par scène.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4" aria-live="polite">
        {error || actionError ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error ?? actionError}
          </p>
        ) : null}
        {loading && !animation ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {presets.map((preset) => {
            const selected = animation?.animationPresetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                disabled={busy}
                onClick={() => void save({ animationPresetId: preset.id })}
                className={cn(
                  "space-y-2 rounded-xl border p-2 text-left transition-colors hover:bg-muted/60",
                  selected
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border"
                )}
              >
                <PresetPreview preset={preset} />
                <div>
                  <p className="flex items-center gap-1 text-sm font-medium">
                    {selected ? <SparklesIcon className="size-3.5" /> : null}
                    {preset.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {preset.description}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant="outline">
                      {MOTION_LABELS[preset.motionStyle] ?? preset.motionStyle}
                    </Badge>
                    <Badge variant="outline">
                      {TRANSITION_LABELS[preset.transitionStyle] ??
                        preset.transitionStyle}
                    </Badge>
                    <Badge variant="outline">{preset.overlayTemplate}</Badge>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {animation?.scenes.length ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">Overrides par scène</p>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {animation.scenes.map((scene) => (
                <div
                  key={scene.sceneId}
                  className="flex flex-wrap items-center gap-2 rounded-md border px-2 py-1.5 text-xs"
                >
                  <Label
                    htmlFor={`scene-motion-${scene.sceneId}`}
                    className="min-w-32 flex-1 text-xs"
                  >
                    {scene.sceneTitle}
                  </Label>
                  <select
                    id={`scene-motion-${scene.sceneId}`}
                    value={scene.motionStyle}
                    disabled={busy}
                    onChange={(event) =>
                      updateScene(
                        scene.sceneId,
                        "motionStyle",
                        event.target.value
                      )
                    }
                    className={selectClassName}
                  >
                    {Object.entries(MOTION_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`Transition de ${scene.sceneTitle}`}
                    value={scene.transitionStyle}
                    disabled={busy}
                    onChange={(event) =>
                      updateScene(
                        scene.sceneId,
                        "transitionStyle",
                        event.target.value
                      )
                    }
                    className={selectClassName}
                  >
                    {Object.entries(TRANSITION_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
