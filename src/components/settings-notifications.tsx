"use client"

import { useEffect, useState } from "react"
import { BellIcon, CheckCircle2Icon, SendIcon, XCircleIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendNotification,
} from "@/lib/ipc/notifications"
import type { NotificationPermission } from "@/lib/ipc/types"
import {
  areJobNotificationsEnabled,
  setJobNotificationsEnabled,
} from "@/lib/notifications"
import { isTauri, useIsTauri } from "@/lib/tauri"

const PERMISSION_LABELS: Record<NotificationPermission, string> = {
  granted: "Autorisées",
  denied: "Refusées",
  prompt: "À demander",
}

export function SettingsNotifications() {
  const tauri = useIsTauri()
  const [permission, setPermission] = useState<NotificationPermission | null>(
    null
  )
  const [enabled, setEnabled] = useState(() => areJobNotificationsEnabled())
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isTauri()) {
      return
    }
    let active = true
    getNotificationPermission()
      .then((next) => {
        if (active) setPermission(next)
      })
      .catch((cause: unknown) => {
        if (active) setError(getIpcErrorMessage(cause))
      })
    return () => {
      active = false
    }
  }, [])

  async function requestPermission() {
    setBusy(true)
    setError(null)
    try {
      const next = await requestNotificationPermission()
      setPermission(next)
      setStatus(
        next === "granted"
          ? "Notifications autorisées."
          : "Notifications refusées par le système."
      )
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function sendTest() {
    setBusy(true)
    setError(null)
    try {
      if (isTauri() && permission !== "granted") {
        const next = await requestNotificationPermission()
        setPermission(next)
        if (next !== "granted") {
          throw new Error("Notifications refusées par le système.")
        }
      }
      await sendNotification(
        "Story Creator",
        "Les notifications système fonctionnent."
      )
      setStatus("Notification de test envoyée.")
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BellIcon className="size-4" />
              Notifications système
            </CardTitle>
            <CardDescription>
              Notifications natives via le plugin Tauri, envoyées lorsque les
              traitements longs se terminent en arrière-plan.
            </CardDescription>
          </div>
          {permission ? (
            <Badge variant={permission === "granted" ? "secondary" : "outline"}>
              {permission === "granted" ? (
                <CheckCircle2Icon />
              ) : (
                <XCircleIcon />
              )}
              {PERMISSION_LABELS[permission]}
            </Badge>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4" aria-live="polite">
        {!tauri ? (
          <p className="text-sm text-muted-foreground">
            Disponible uniquement dans l’application desktop.
          </p>
        ) : null}
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-primary"
            checked={enabled}
            onChange={(event) => {
              const next = event.target.checked
              setEnabled(next)
              setJobNotificationsEnabled(next)
            }}
          />
          <span>
            <Label className="text-sm font-medium">
              Notifier les fins de traitement en arrière-plan
            </Label>
            <span className="block text-xs text-muted-foreground">
              Aucune notification n’est envoyée quand la fenêtre est active.
            </span>
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          {permission !== "granted" ? (
            <Button
              variant="outline"
              size="sm"
              disabled={!tauri || busy}
              onClick={() => void requestPermission()}
            >
              Demander l’autorisation
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            disabled={!tauri || busy}
            onClick={() => void sendTest()}
          >
            <SendIcon />
            Envoyer un test
          </Button>
        </div>
        {status ? (
          <p className="text-sm text-muted-foreground">{status}</p>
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
