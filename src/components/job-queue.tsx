"use client"

import { useEffect, useState } from "react"
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useJobs } from "@/hooks/use-jobs"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import type { Job } from "@/lib/ipc/types"

function statusVariant(status: Job["status"]) {
  if (status === "done") return "secondary"
  if (status === "error") return "destructive"
  return "outline"
}

export function JobQueue({
  projectId,
  episodeId,
  title = "File de tâches",
}: {
  projectId: string
  episodeId?: string
  title?: string
}) {
  const { jobs, logs, loading, error, refresh, cancel, retry, loadLogs } =
    useJobs(projectId)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const visibleJobs = episodeId
    ? jobs.filter((job) => !job.episodeId || job.episodeId === episodeId)
    : jobs

  useEffect(() => {
    if (!expanded) return
    void loadLogs(expanded).catch((cause) => {
      setActionError(getIpcErrorMessage(cause))
    })
  }, [expanded, loadLogs])

  async function run(action: () => Promise<unknown>) {
    setActionError(null)
    try {
      await action()
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{title}</p>
        <Button
          variant="outline"
          size="xs"
          onClick={() => void run(() => refresh())}
          disabled={loading}
        >
          Rafraîchir
        </Button>
      </div>
      {error || actionError ? (
        <p
          className="rounded-md bg-destructive/10 p-2 text-xs text-destructive"
          role="alert"
        >
          {error ?? actionError}
        </p>
      ) : null}
      {visibleJobs.length ? (
        <div className="space-y-1.5">
          {visibleJobs.map((job) => {
            const isExpanded = expanded === job.id
            const jobLogs = logs[job.id] ?? []
            return (
              <div key={job.id} className="rounded-md border text-xs">
                <div className="flex flex-wrap items-center gap-2 p-2">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={
                      isExpanded ? "Masquer les logs" : "Afficher les logs"
                    }
                    onClick={() => setExpanded(isExpanded ? null : job.id)}
                  >
                    {isExpanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
                  </Button>
                  <Badge variant={statusVariant(job.status)}>
                    {job.status}
                  </Badge>
                  <span className="font-mono font-medium">{job.kind}</span>
                  <span className="font-mono">{job.progress.toFixed(0)}%</span>
                  <div className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, job.progress))}%`,
                      }}
                    />
                  </div>
                  <span className="max-w-48 min-w-0 truncate font-mono text-muted-foreground">
                    {job.id}
                  </span>
                  {job.error ? (
                    <span className="tracking-tight text-destructive">
                      {job.error}
                    </span>
                  ) : null}
                  {job.status === "running" || job.status === "queued" ? (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void run(() => cancel(job.id))}
                    >
                      Annuler
                    </Button>
                  ) : null}
                  {job.status === "error" || job.status === "cancelled" ? (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void run(() => retry(job.id))}
                    >
                      Reprendre
                    </Button>
                  ) : null}
                </div>
                {isExpanded ? (
                  <div className="border-t bg-muted/30 p-2 font-mono text-[11px]">
                    {jobLogs.length ? (
                      <div className="max-h-48 space-y-0.5 overflow-y-auto">
                        {jobLogs.map((entry) => (
                          <p key={entry.id}>
                            <span className="text-muted-foreground">
                              {entry.createdAt.slice(11, 19)}
                            </span>{" "}
                            [{entry.level}] {entry.message}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">Aucun log.</p>
                    )}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {loading ? "Chargement…" : "Aucune tâche pour le moment."}
        </p>
      )}
    </div>
  )
}
