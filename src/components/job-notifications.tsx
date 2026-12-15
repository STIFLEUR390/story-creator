"use client"

import { useEffect } from "react"
import { listen } from "@tauri-apps/api/event"

import { isTauri } from "@/lib/tauri"
import { notifyBackgroundJob } from "@/lib/notifications"
import { JOB_UPDATED_EVENT, type Job } from "@/lib/ipc/types"

function jobLabel(kind: string) {
  if (kind === "render") {
    return "Rendu vidéo"
  }
  return kind.trim() ? `Tâche « ${kind} »` : "Tâche"
}

function isWindowInBackground() {
  return document.visibilityState !== "visible" || !document.hasFocus()
}

export function JobNotifications() {
  useEffect(() => {
    if (!isTauri()) {
      return
    }

    let disposed = false
    let unlisten: (() => void) | undefined

    void listen<Job>(JOB_UPDATED_EVENT, (event) => {
      if (disposed) {
        return
      }
      const job = event.payload
      if (job.status !== "done" && job.status !== "error") {
        return
      }
      if (!isWindowInBackground()) {
        return
      }
      const label = jobLabel(job.kind)
      const title =
        job.status === "done" ? `${label} terminé` : `${label} en erreur`
      const body =
        job.status === "done"
          ? "Le traitement est terminé. Ouvrez Story Creator pour consulter le résultat."
          : (job.error ?? "Le traitement a échoué.").slice(0, 500)
      void notifyBackgroundJob(title, body).catch(() => {
        // Notification failures must never break job updates.
      })
    }).then((stop) => {
      if (disposed) stop()
      else unlisten = stop
    })

    return () => {
      disposed = true
      unlisten?.()
    }
  }, [])

  return null
}
