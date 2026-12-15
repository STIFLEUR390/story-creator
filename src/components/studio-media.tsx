"use client"

import { useState } from "react"
import {
  EyeIcon,
  RefreshCwIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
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
import type { MediaLibraryApi } from "@/hooks/use-media-library"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { pickFile } from "@/lib/ipc/dialog"
import { formatDuration } from "@/lib/format"
import type { MediaAsset } from "@/lib/ipc/types"
import { useIsTauri } from "@/lib/tauri"

function AssetCard({
  asset,
  library,
}: {
  asset: MediaAsset
  library: MediaLibraryApi
}) {
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileName = asset.relativePath.split("/").pop() ?? asset.relativePath

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={asset.kind === "image" ? "secondary" : "outline"}>
              {asset.kind === "image" ? "Image" : "Audio"}
            </Badge>
            {asset.favorite ? <Badge>Favori</Badge> : null}
          </div>
          <p
            className="mt-1 truncate font-mono text-xs"
            title={asset.relativePath}
          >
            {fileName}
          </p>
          <p className="text-xs text-muted-foreground">
            {asset.bytes
              ? `${Math.max(1, Math.round(asset.bytes / 1024))} Ko`
              : "—"}
            {asset.kind === "audio" && asset.durationMs
              ? ` · ${formatDuration(asset.durationMs)}`
              : ""}
            {asset.kind === "image" && asset.width && asset.height
              ? ` · ${asset.width}×${asset.height}`
              : ""}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={
              asset.favorite ? "Retirer des favoris" : "Ajouter aux favoris"
            }
            disabled={busy}
            onClick={() =>
              void run(() => library.setFavorite(asset.id, !asset.favorite))
            }
          >
            <StarIcon className={asset.favorite ? "fill-current" : ""} />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Aperçu du média"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const result = await library.preview(asset.id)
                setPreview(result.dataUrl)
              })
            }
          >
            <EyeIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Supprimer le média"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Supprimer « ${fileName} » ?`)) {
                void run(() => library.remove(asset.id))
              }
            }}
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>
      {preview ? (
        asset.kind === "image" ? (
          <img
            src={preview}
            alt={fileName}
            className="max-h-48 w-auto rounded-md border object-contain"
          />
        ) : (
          <audio controls src={preview} className="w-full" />
        )
      ) : null}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function StudioMedia({
  projectId,
  library,
}: {
  projectId: string
  library: MediaLibraryApi
}) {
  const tauri = useIsTauri()
  const [sourcePath, setSourcePath] = useState("")
  const [kind, setKind] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  async function handlePickFile() {
    setError(null)
    try {
      const purpose =
        kind === "image" ? "image" : kind === "audio" ? "audio" : "media"
      const selected = await pickFile(purpose)
      if (selected) setSourcePath(selected)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    }
  }

  async function handleImport() {
    setBusy(true)
    setError(null)
    setStatus("Import en cours…")
    try {
      const asset = await library.importFile({
        sourcePath,
        kind: kind || null,
      })
      setStatus(`Média importé : ${asset.relativePath.split("/").pop()}`)
      setSourcePath("")
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="library-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="library-heading"
            className="font-heading text-lg font-semibold"
          >
            Bibliothèque de médias
          </h2>
          <p className="text-sm text-muted-foreground">
            Importez des images et audios locaux sans appel IA, marquez vos
            favoris, prévisualisez et remplacez l'image d'un plan.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void library.refresh()}
          disabled={library.loading}
        >
          <RefreshCwIcon />
          Rafraîchir
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Importer un média local</CardTitle>
          <CardDescription>
            Chemin vers un fichier image (PNG/JPEG/WebP/GIF) ou audio
            (WAV/MP3/OGG/FLAC/M4A) sur la machine.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-[1fr_180px_auto] md:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="media-import-path">Chemin du fichier</Label>
              <div className="flex gap-2">
                <Input
                  id="media-import-path"
                  value={sourcePath}
                  onChange={(event) => setSourcePath(event.target.value)}
                  className="font-mono"
                  placeholder="/chemin/vers/fichier.png"
                />
                {tauri ? (
                  <Button
                    variant="outline"
                    type="button"
                    disabled={busy}
                    onClick={() => void handlePickFile()}
                  >
                    Choisir…
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="media-import-kind">Type</Label>
              <select
                id="media-import-kind"
                value={kind}
                onChange={(event) => setKind(event.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                <option value="">Détection automatique</option>
                <option value="image">Image</option>
                <option value="audio">Audio</option>
              </select>
            </div>
            <Button
              onClick={() => void handleImport()}
              disabled={busy || !sourcePath.trim()}
            >
              <UploadIcon />
              Importer
            </Button>
          </div>
          {status ? (
            <p className="text-sm text-muted-foreground">{status}</p>
          ) : null}
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </CardContent>
      </Card>
      {library.error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {library.error}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {library.assets.length} média(s) dans le projet {projectId.slice(0, 8)}…
      </p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {library.assets.map((asset) => (
          <AssetCard
            key={`${asset.id}-${asset.updatedAt}-${asset.favorite}`}
            asset={asset}
            library={library}
          />
        ))}
      </div>
      {!library.assets.length && !library.loading ? (
        <p className="text-sm text-muted-foreground">
          Aucun média importé pour ce projet.
        </p>
      ) : null}
    </section>
  )
}
