"use client"

import { useEffect, useState } from "react"
import { getVersion } from "@tauri-apps/api/app"
import { DownloadIcon, RefreshCwIcon } from "lucide-react"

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
import { checkForUpdates, installUpdate } from "@/lib/ipc/updater"
import type { UpdateCheckResult } from "@/lib/ipc/types"
import { isTauri, useIsTauri } from "@/lib/tauri"

export function SettingsUpdates() {
  const tauri = useIsTauri()
  const [currentVersion, setCurrentVersion] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [result, setResult] = useState<UpdateCheckResult | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isTauri()) {
      return
    }
    let active = true
    getVersion()
      .then((version) => {
        if (active) setCurrentVersion(version)
      })
      .catch(() => {
        // Version is informational only.
      })
    return () => {
      active = false
    }
  }, [])

  async function handleCheck() {
    setChecking(true)
    setError(null)
    setStatus(null)
    try {
      const next = await checkForUpdates()
      setResult(next)
      setCurrentVersion(next.currentVersion)
      setStatus(
        next.available
          ? `Mise à jour ${next.version ?? ""} disponible.`
          : "Vous utilisez déjà la dernière version."
      )
    } catch (cause) {
      setResult(null)
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setChecking(false)
    }
  }

  async function handleInstall() {
    setInstalling(true)
    setError(null)
    setStatus("Téléchargement et installation de la mise à jour…")
    try {
      await installUpdate()
      setStatus("Mise à jour installée. Redémarrage de l’application…")
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setInstalling(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <RefreshCwIcon className="size-4" />
              Mises à jour
            </CardTitle>
            <CardDescription>
              Vérification manuelle uniquement : aucune mise à jour n’est
              recherchée ni installée automatiquement au démarrage.
            </CardDescription>
          </div>
          {currentVersion ? (
            <Badge variant="outline" className="font-mono">
              v{currentVersion}
            </Badge>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-3" aria-live="polite">
        {!tauri ? (
          <p className="text-sm text-muted-foreground">
            Disponible uniquement dans l’application desktop.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!tauri || checking || installing}
            onClick={() => void handleCheck()}
          >
            <RefreshCwIcon />
            {checking ? "Vérification…" : "Vérifier les mises à jour"}
          </Button>
          {result?.available ? (
            <Button
              size="sm"
              disabled={!tauri || installing}
              onClick={() => void handleInstall()}
            >
              <DownloadIcon />
              {installing ? "Installation…" : "Installer et redémarrer"}
            </Button>
          ) : null}
        </div>
        {status ? (
          <p className="text-sm text-muted-foreground">{status}</p>
        ) : null}
        {result?.available ? (
          <div className="space-y-1 rounded-lg border p-3 text-sm">
            <p className="font-medium">
              Version {result.version ?? "inconnue"} disponible
              {result.date ? ` · ${result.date}` : ""}
            </p>
            {result.body ? (
              <p className="text-xs whitespace-pre-wrap text-muted-foreground">
                {result.body}
              </p>
            ) : null}
          </div>
        ) : null}
        {error ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
