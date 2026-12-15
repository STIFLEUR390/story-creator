"use client"

import { useState } from "react"
import { PlayIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { previewRender } from "@/lib/ipc/render"
import type { RenderPreview } from "@/lib/ipc/types"

export function RenderPreviewButton({
  episodeId,
  platformId,
  label = "Aperçu vidéo",
}: {
  episodeId: string
  platformId: string
  label?: string
}) {
  const [preview, setPreview] = useState<RenderPreview | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      setPreview(await previewRender(episodeId, platformId))
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        size="xs"
        disabled={loading}
        onClick={() => void load()}
      >
        <PlayIcon />
        {loading ? "Préparation…" : label}
      </Button>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {preview ? (
        <video
          controls
          src={preview.dataUrl}
          className="max-h-80 w-auto rounded-md border"
        />
      ) : null}
    </div>
  )
}
