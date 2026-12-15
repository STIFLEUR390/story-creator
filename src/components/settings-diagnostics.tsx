"use client"

import { useState } from "react"
import { CheckCircle2Icon, RefreshCwIcon, XCircleIcon } from "lucide-react"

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
import { useBinariesDiagnostic } from "@/hooks/use-binaries-diagnostic"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { pickFile } from "@/lib/ipc/dialog"
import type { BinaryInfo } from "@/lib/ipc/types"
import { useIsTauri } from "@/lib/tauri"

function BinaryStatus({ binary }: { binary: BinaryInfo }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-sm font-medium">{binary.name}</span>
        <Badge variant={binary.available ? "secondary" : "destructive"}>
          {binary.available ? "Disponible" : "Manquant"}
        </Badge>
      </div>
      <dl className="mt-2 space-y-1 text-xs text-muted-foreground">
        <div className="flex gap-2">
          <dt>Version</dt>
          <dd className="font-mono text-foreground">{binary.version ?? "—"}</dd>
        </div>
        <div className="flex gap-2">
          <dt>Source</dt>
          <dd className="font-mono text-foreground">{binary.source ?? "—"}</dd>
        </div>
        <div className="flex gap-2">
          <dt>Chemin</dt>
          <dd className="font-mono break-all text-foreground">
            {binary.path ?? "—"}
          </dd>
        </div>
        {binary.error ? (
          <div
            className="mt-2 rounded-md bg-destructive/10 p-2 text-destructive"
            role="alert"
          >
            {binary.error}
          </div>
        ) : null}
      </dl>
    </div>
  )
}

function BinaryPathForm({
  tool,
  label,
  initialValue,
  saving,
  onSave,
}: {
  tool: "ffmpeg" | "ffprobe"
  label: string
  initialValue: string
  saving: boolean
  onSave: (tool: "ffmpeg" | "ffprobe", path: string) => Promise<void>
}) {
  const tauri = useIsTauri()
  const [value, setValue] = useState(initialValue)
  const [pickError, setPickError] = useState<string | null>(null)

  async function handlePick() {
    setPickError(null)
    try {
      const selected = await pickFile("executable")
      if (selected) setValue(selected)
    } catch (cause) {
      setPickError(getIpcErrorMessage(cause))
    }
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        void onSave(tool, value)
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor={`${tool}-path`}>{label}</Label>
          <Input
            id={`${tool}-path`}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Chemin vers le binaire (vide = sidecar intégré)"
            className="font-mono"
          />
        </div>
        {tauri ? (
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void handlePick()}
          >
            Parcourir…
          </Button>
        ) : null}
        <Button type="submit" variant="outline" disabled={saving}>
          Appliquer
        </Button>
      </div>
      {pickError ? (
        <p className="text-xs text-destructive" role="alert">
          {pickError}
        </p>
      ) : null}
    </form>
  )
}

export function SettingsDiagnostics() {
  const { diagnostic, configured, loading, saving, error, refresh, savePath } =
    useBinariesDiagnostic()
  const [pathRevision, setPathRevision] = useState(0)

  async function handleSave(tool: "ffmpeg" | "ffprobe", path: string) {
    await savePath(tool, path)
    setPathRevision((current) => current + 1)
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle>Diagnostic ffmpeg / ffprobe</CardTitle>
              <CardDescription>
                Vérifie la présence des sidecars, leur version et les encodeurs
                H.264 disponibles.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {diagnostic ? (
                <Badge variant={diagnostic.ready ? "secondary" : "destructive"}>
                  {diagnostic.ready ? <CheckCircle2Icon /> : <XCircleIcon />}
                  {diagnostic.ready ? "Prêt" : "À corriger"}
                </Badge>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
                disabled={loading}
              >
                <RefreshCwIcon />
                Rafraîchir
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4" aria-live="polite">
          {error ? (
            <div
              className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
              role="alert"
            >
              {error}
            </div>
          ) : null}
          {loading && !diagnostic ? (
            <p className="text-sm text-muted-foreground">Analyse en cours…</p>
          ) : null}
          {diagnostic ? (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <BinaryStatus binary={diagnostic.ffmpeg} />
                <BinaryStatus binary={diagnostic.ffprobe} />
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">
                  Encodeurs H.264 détectés
                </p>
                {diagnostic.h264Encoders.length ? (
                  <div className="flex flex-wrap gap-2">
                    {diagnostic.h264Encoders.map((encoder) => (
                      <Badge
                        key={encoder}
                        variant="outline"
                        className="font-mono"
                      >
                        {encoder}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-destructive">
                    Aucun encodeur H.264 disponible.
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Les encodeurs matériels détectés sont testés au rendu puis
                  utilisés en priorité, avec repli automatique sur libx264 /
                  libopenh264.
                </p>
              </div>
              {diagnostic.errors.length ? (
                <ul className="list-disc space-y-1 rounded-md bg-destructive/10 p-3 pl-6 text-sm text-destructive">
                  {diagnostic.errors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Chemins personnalisés</CardTitle>
          <CardDescription>
            En développement, vous pouvez pointer vers un binaire local. Laissez
            vide pour utiliser le sidecar intégré.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <BinaryPathForm
            key={`ffmpeg-${pathRevision}-${configured.ffmpeg}`}
            tool="ffmpeg"
            label="Chemin ffmpeg"
            initialValue={configured.ffmpeg}
            saving={saving}
            onSave={handleSave}
          />
          <BinaryPathForm
            key={`ffprobe-${pathRevision}-${configured.ffprobe}`}
            tool="ffprobe"
            label="Chemin ffprobe"
            initialValue={configured.ffprobe}
            saving={saving}
            onSave={handleSave}
          />
        </CardContent>
      </Card>
    </div>
  )
}
