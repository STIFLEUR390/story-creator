"use client"

import { useEffect, useState } from "react"
import { LanguagesIcon, MonitorIcon, SlidersHorizontalIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { usePlatforms } from "@/hooks/use-platforms"
import {
  loadPreferences,
  savePreferences,
  type AppLanguage,
  type AppPreferences,
  type AppTheme,
} from "@/lib/preferences"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

export function SettingsGeneral() {
  const { platforms, animations, loading, error } = usePlatforms()
  const [preferences, setPreferences] = useState<AppPreferences>({
    theme: "system",
    language: "fr",
  })
  const [status, setStatus] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void loadPreferences().then((next) => {
      if (active) setPreferences(next)
    })
    return () => {
      active = false
    }
  }, [])

  async function update(next: AppPreferences) {
    setPreferences(next)
    setActionError(null)
    setStatus(null)
    try {
      await savePreferences(next)
      setStatus("Préférences enregistrées.")
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Erreur d’enregistrement"
      )
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SlidersHorizontalIcon className="size-4" />
            Langue et thème
          </CardTitle>
          <CardDescription>
            Préférences globales de l’application desktop.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="settings-language"
                className="flex items-center gap-1.5"
              >
                <LanguagesIcon className="size-3.5" />
                Langue de l’interface
              </Label>
              <select
                id="settings-language"
                value={preferences.language}
                onChange={(event) =>
                  void update({
                    ...preferences,
                    language: event.target.value as AppLanguage,
                  })
                }
                className={selectClassName}
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="settings-theme"
                className="flex items-center gap-1.5"
              >
                <MonitorIcon className="size-3.5" />
                Thème
              </Label>
              <select
                id="settings-theme"
                value={preferences.theme}
                onChange={(event) =>
                  void update({
                    ...preferences,
                    theme: event.target.value as AppTheme,
                  })
                }
                className={selectClassName}
              >
                <option value="system">Système</option>
                <option value="light">Clair</option>
                <option value="dark">Sombre</option>
              </select>
            </div>
          </div>
          {status ? (
            <p className="text-xs text-muted-foreground">{status}</p>
          ) : null}
          {actionError ? (
            <p className="text-xs text-destructive" role="alert">
              {actionError}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Presets plateformes et animations</CardTitle>
          <CardDescription>
            Formats d’export, zones sûres, débits et modèles d’animation
            disponibles pour les projets.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {loading && !platforms.length ? (
            <p className="text-sm text-muted-foreground">Chargement…</p>
          ) : null}
          <div className="grid gap-3 md:grid-cols-2">
            {platforms.map((platform) => (
              <div key={platform.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{platform.name}</span>
                  <Badge variant="outline">{platform.aspectRatio}</Badge>
                  <Badge variant="outline">
                    {platform.width}×{platform.height}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {platform.fps} fps · {platform.videoCodec} +{" "}
                  {platform.audioCodec} {platform.audioSampleRate} Hz ·{" "}
                  {platform.bitrateKbps} kb/s · faststart{" "}
                  {platform.faststart ? "oui" : "non"} · {platform.minDurationS}
                  –{platform.maxDurationS} s
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {platform.metadata.title ?? ""}{" "}
                  {(platform.metadata.hashtags ?? []).join(" ")}
                </p>
                <details className="mt-2 text-xs text-muted-foreground">
                  <summary className="cursor-pointer">Safe zones</summary>
                  <pre className="mt-1 overflow-x-auto rounded bg-muted/40 p-2 font-mono text-[11px]">
                    {JSON.stringify(platform.safeZones, null, 2)}
                  </pre>
                </details>
              </div>
            ))}
          </div>
          {animations.length ? (
            <div className="space-y-1 border-t pt-3">
              <p className="text-sm font-medium">Presets d’animation</p>
              <div className="flex flex-wrap gap-2">
                {animations.map((animation) => (
                  <Badge
                    key={animation.id}
                    variant="outline"
                    title={animation.description}
                  >
                    {animation.name} · {animation.motionStyle} /{" "}
                    {animation.transitionStyle}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
