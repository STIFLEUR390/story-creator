"use client"

import { useEffect, useState } from "react"
import {
  CheckCircle2Icon,
  HardDriveIcon,
  RefreshCwIcon,
  XCircleIcon,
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
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { getSystemDiagnostic } from "@/lib/ipc/settings"
import type { SystemDiagnostic } from "@/lib/ipc/types"
import { isTauri, useIsTauri } from "@/lib/tauri"

function formatBytes(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "0 o"
  const units = ["o", "Ko", "Mo", "Go", "To"]
  let amount = value
  let unit = 0
  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024
    unit += 1
  }
  return `${amount.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`
}

function WriteBadge({ label, ok }: { label: string; ok: boolean }) {
  return (
    <Badge variant={ok ? "secondary" : "destructive"}>
      {ok ? <CheckCircle2Icon /> : <XCircleIcon />}
      {label} : {ok ? "accessible" : "refusé"}
    </Badge>
  )
}

export function SettingsSystem() {
  const tauri = useIsTauri()
  const [diagnostic, setDiagnostic] = useState<SystemDiagnostic | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    if (!isTauri()) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      setDiagnostic(await getSystemDiagnostic())
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isTauri()) return
    let active = true
    getSystemDiagnostic()
      .then((next) => {
        if (active) setDiagnostic(next)
      })
      .catch((cause: unknown) => {
        if (active) setError(getIpcErrorMessage(cause))
      })
    return () => {
      active = false
    }
  }, [])

  const usedPercent =
    diagnostic && diagnostic.totalBytes > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((diagnostic.totalBytes - diagnostic.availableBytes) /
              diagnostic.totalBytes) *
              100
          )
        )
      : 0

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <HardDriveIcon className="size-4" />
              Espace disque et permissions
            </CardTitle>
            <CardDescription>
              Dossier de données, espace disponible et droits d’écriture
              (données, cache, dossier temporaire).
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={!tauri || loading}
            onClick={() => void load()}
          >
            <RefreshCwIcon />
            Rafraîchir
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3" aria-live="polite">
        {!tauri ? (
          <p className="text-sm text-muted-foreground">
            Disponible uniquement dans l’application desktop.
          </p>
        ) : null}
        {error ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        {diagnostic ? (
          <>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">Dossier :</span>{" "}
                <span className="font-mono">{diagnostic.appDataDir}</span>
              </p>
              <p>
                Plateforme : {diagnostic.platform} / {diagnostic.arch}
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap justify-between gap-2 text-xs">
                <span>
                  {formatBytes(diagnostic.availableBytes)} libres sur{" "}
                  {formatBytes(diagnostic.totalBytes)}
                </span>
                <span>{usedPercent.toFixed(1)} % utilisé</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${usedPercent}%` }}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <WriteBadge label="Données" ok={diagnostic.appDataWritable} />
              <WriteBadge label="Cache" ok={diagnostic.cacheWritable} />
              <WriteBadge label="Temporaire" ok={diagnostic.tempWritable} />
            </div>
          </>
        ) : tauri && loading ? (
          <p className="text-sm text-muted-foreground">Analyse en cours…</p>
        ) : null}
      </CardContent>
    </Card>
  )
}
