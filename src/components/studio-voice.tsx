"use client"

import { useState } from "react"
import { MicIcon, PlayIcon, RefreshCwIcon } from "lucide-react"

import { PronunciationLexicon } from "@/components/pronunciation-lexicon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useVoiceProduction } from "@/hooks/use-voice-production"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { getMediaPreview } from "@/lib/ipc/library"
import { formatDuration } from "@/lib/format"

export function StudioVoice({
  projectId,
  episodeId,
}: {
  projectId: string
  episodeId: string
}) {
  const { timings, result, generating, loading, error, refresh, generate } =
    useVoiceProduction(episodeId)
  const [actionError, setActionError] = useState<string | null>(null)
  const [preview, setPreview] = useState<{
    lineId: string
    url: string
  } | null>(null)
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null)

  async function playLine(lineId: string, assetId: string) {
    if (preview?.lineId === lineId) {
      setPreview(null)
      return
    }
    setPreviewLoadingId(lineId)
    setActionError(null)
    try {
      const result = await getMediaPreview(assetId)
      setPreview({ lineId, url: result.dataUrl })
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    } finally {
      setPreviewLoadingId(null)
    }
  }

  async function handleGenerate() {
    setActionError(null)
    try {
      await generate({})
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    }
  }

  async function handleRegenerateLine(lineId: string) {
    await generate({ force: true, lineIds: [lineId] })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MicIcon className="size-4" />
                Voix off de l'épisode
              </CardTitle>
              <CardDescription>
                Génération ligne par ligne vers{" "}
                <span className="font-mono">
                  media/audio/&lt;ep&gt;-&lt;NN&gt;.wav
                </span>
                , cache par hash (seules les lignes modifiées sont regénérées)
                et reprise après crash.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
                disabled={loading || generating}
              >
                <RefreshCwIcon />
                Recharger
              </Button>
              <Button
                size="sm"
                onClick={() => void handleGenerate()}
                disabled={generating}
              >
                <MicIcon />
                {generating ? "Génération…" : "Générer la voix off"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3" aria-live="polite">
          {error || actionError ? (
            <p
              className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
              role="alert"
            >
              {error ?? actionError}
            </p>
          ) : null}
          {result ? (
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge variant="secondary">{result.generated} générée(s)</Badge>
              <Badge variant="outline">
                {result.skipped} ignorée(s) (cache)
              </Badge>
              {result.failed ? (
                <Badge variant="destructive">{result.failed} échec(s)</Badge>
              ) : null}
              {result.items
                .filter((item) => !item.ok)
                .map((item) => (
                  <p
                    key={item.lineId}
                    className="w-full text-xs text-destructive"
                  >
                    Ligne {item.position}: {item.error}
                  </p>
                ))}
            </div>
          ) : null}
          {timings && timings.lines.length ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">
                Timings sous-titres — durée totale{" "}
                {formatDuration(timings.totalDurationMs)}
              </p>
              <div className="max-h-64 space-y-1 overflow-y-auto text-xs">
                {timings.lines.map((line) => (
                  <div
                    key={line.lineId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-2 py-1.5"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-mono text-muted-foreground">
                        #{line.position}
                      </span>{" "}
                      {line.text}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {formatDuration(line.startMs)} →{" "}
                      {formatDuration(line.endMs)} (
                      {formatDuration(line.durationMs)})
                    </span>
                    <Badge variant={line.audioPath ? "secondary" : "outline"}>
                      {line.audioPath ? "wav" : "manquant"}
                    </Badge>
                    {line.audioAssetId ? (
                      <Button
                        variant="outline"
                        size="xs"
                        disabled={previewLoadingId === line.lineId}
                        onClick={() =>
                          void playLine(
                            line.lineId,
                            line.audioAssetId as string
                          )
                        }
                      >
                        <PlayIcon />
                        {preview?.lineId === line.lineId
                          ? "Masquer"
                          : "Écouter"}
                      </Button>
                    ) : null}
                    {preview?.lineId === line.lineId ? (
                      <audio
                        controls
                        autoPlay
                        src={preview.url}
                        className="mt-1 w-full"
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucune ligne pour cet épisode.
            </p>
          )}
        </CardContent>
      </Card>
      <PronunciationLexicon
        projectId={projectId}
        lines={timings?.lines ?? []}
        onRegenerateLine={handleRegenerateLine}
      />
    </div>
  )
}
