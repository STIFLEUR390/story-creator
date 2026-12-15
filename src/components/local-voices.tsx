"use client"

import { useEffect, useState } from "react"
import { listen } from "@tauri-apps/api/event"
import { DownloadIcon, Trash2Icon, WifiOffIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  cancelLocalTtsDownload,
  deleteLocalTtsVoice,
  downloadLocalTtsVoice,
  listLocalTtsVoices,
} from "@/lib/ipc/local_tts"
import type { LocalTtsVoice, LocalVoiceDownloadEvent } from "@/lib/ipc/types"
import { isTauri } from "@/lib/tauri"

function formatMb(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

export function LocalVoices() {
  const [voices, setVoices] = useState<LocalTtsVoice[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [progress, setProgress] = useState<
    Record<string, LocalVoiceDownloadEvent>
  >({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let unlisten: (() => void) | undefined
    listLocalTtsVoices()
      .then((next) => {
        if (active) setVoices(next)
      })
      .catch((cause: unknown) => {
        if (active) setError(getIpcErrorMessage(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    if (isTauri()) {
      void listen<LocalVoiceDownloadEvent>("local-tts://download", (event) => {
        if (!active) return
        setProgress((current) => ({
          ...current,
          [event.payload.voiceId]: event.payload,
        }))
      }).then((dispose) => {
        if (active) unlisten = dispose
        else dispose()
      })
    }
    return () => {
      active = false
      unlisten?.()
    }
  }, [])

  async function handleDownload(voice: LocalTtsVoice) {
    setBusyId(voice.id)
    setError(null)
    setProgress((current) => ({
      ...current,
      [voice.id]: {
        voiceId: voice.id,
        fileName: "",
        downloadedBytes: 0,
        totalBytes: voice.bytes + voice.configBytes,
        status: "downloading",
        error: null,
      },
    }))
    try {
      const updated = await downloadLocalTtsVoice(voice.id)
      setVoices((current) =>
        current.map((entry) => (entry.id === voice.id ? updated : entry))
      )
    } catch (cause) {
      const message = getIpcErrorMessage(cause)
      if (!message.toLowerCase().includes("annulé")) {
        setError(message)
      }
    } finally {
      setBusyId(null)
    }
  }

  async function handleCancel(voiceId: string) {
    await cancelLocalTtsDownload(voiceId)
  }

  async function handleDelete(voice: LocalTtsVoice) {
    setBusyId(voice.id)
    setError(null)
    try {
      setVoices(await deleteLocalTtsVoice(voice.id))
      setProgress((current) => {
        const next = { ...current }
        delete next[voice.id]
        return next
      })
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-3" aria-labelledby="local-voices-heading">
      <div>
        <h3
          id="local-voices-heading"
          className="flex items-center gap-2 font-heading text-base font-semibold"
        >
          <WifiOffIcon className="size-4" />
          Voix locales hors ligne (Piper)
        </h3>
        <p className="text-sm text-muted-foreground">
          Téléchargeables à la demande, stockées dans les données de
          l'application, vérifiées par SHA-256. Aucune clé API requise.
        </p>
      </div>
      {error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {loading && !voices.length ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        {voices.map((voice) => {
          const event = progress[voice.id]
          const active = busyId === voice.id || event?.status === "downloading"
          const percent =
            event && event.totalBytes > 0
              ? Math.min(
                  100,
                  Math.round((event.downloadedBytes / event.totalBytes) * 100)
                )
              : 0
          return (
            <Card key={voice.id}>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2">
                  {voice.label}
                  {voice.default ? <Badge>Par défaut</Badge> : null}
                  <Badge variant={voice.downloaded ? "secondary" : "outline"}>
                    {voice.downloaded ? "Téléchargé" : "Absent"}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  {voice.language} · qualité {voice.quality} ·{" "}
                  {formatMb(voice.bytes + voice.configBytes)} · {voice.license}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {voice.attribution ? (
                  <p className="text-xs text-muted-foreground">
                    {voice.attribution}
                  </p>
                ) : null}
                <p className="font-mono text-xs text-muted-foreground">
                  {voice.id}
                </p>
                {active ? (
                  <div className="space-y-1">
                    <div
                      className="h-1.5 w-full overflow-hidden rounded bg-muted"
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {percent}% · {event?.fileName ?? "téléchargement"}
                    </p>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void handleCancel(voice.id)}
                    >
                      Annuler
                    </Button>
                  </div>
                ) : voice.downloaded ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId !== null}
                    onClick={() => void handleDelete(voice)}
                  >
                    <Trash2Icon />
                    Supprimer
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={busyId !== null}
                    onClick={() => void handleDownload(voice)}
                  >
                    <DownloadIcon />
                    Télécharger
                  </Button>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
