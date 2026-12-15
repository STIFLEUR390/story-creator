"use client"

import { useCallback, useEffect, useState } from "react"
import { BookOpenIcon, RefreshCwIcon, UploadIcon } from "lucide-react"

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
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { pickLexiconFile, saveFile } from "@/lib/ipc/dialog"
import {
  deletePronunciationRule,
  exportPronunciationLexiconFile,
  importPronunciationLexicon,
  listPronunciationRules,
  previewPronunciation,
  savePronunciationRule,
  seedPronunciationRules,
  synthesizePronunciationPreview,
} from "@/lib/ipc/pronunciation"
import type {
  LineTiming,
  PronunciationMode,
  PronunciationPreview,
  PronunciationRule,
} from "@/lib/ipc/types"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

export function PronunciationLexicon({
  projectId,
  lines,
  onRegenerateLine,
}: {
  projectId: string
  lines: LineTiming[]
  onRegenerateLine: (lineId: string) => Promise<void>
}) {
  const [rules, setRules] = useState<PronunciationRule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [source, setSource] = useState("")
  const [replacement, setReplacement] = useState("")
  const [mode, setMode] = useState<PronunciationMode>("orthographic")
  const [busy, setBusy] = useState<string | null>(null)
  const [previews, setPreviews] = useState<
    Record<string, PronunciationPreview>
  >({})
  const [audios, setAudios] = useState<Record<string, string>>({})

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setRules(await listPronunciationRules(projectId))
      setError(null)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    let active = true
    listPronunciationRules(projectId)
      .then((next) => {
        if (!active) return
        setRules(next)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (active) setError(getIpcErrorMessage(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [projectId])

  async function handleSave() {
    setBusy("save")
    setError(null)
    setStatus(null)
    try {
      const next = await savePronunciationRule(projectId, {
        source,
        replacement,
        mode,
      })
      setRules(next)
      setSource("")
      setReplacement("")
      setStatus("Règle enregistrée")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete(id: string) {
    setBusy(id)
    setError(null)
    try {
      setRules(await deletePronunciationRule(projectId, id))
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleSeed() {
    setBusy("seed")
    setError(null)
    try {
      setRules(await seedPronunciationRules(projectId))
      setStatus("Noms du conte ajoutés au lexique")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleExport() {
    setError(null)
    try {
      const destination = await saveFile("json", "lexique-prononciation.json")
      if (!destination) return
      await exportPronunciationLexiconFile(projectId, destination)
      setStatus(`Lexique exporté vers ${destination}`)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    }
  }

  async function handleImport() {
    setError(null)
    try {
      const selection = await pickLexiconFile()
      if (!selection) return
      setRules(await importPronunciationLexicon(projectId, selection.content))
      setStatus(`Lexique importé depuis ${selection.name}`)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    }
  }

  async function handlePreview(line: LineTiming) {
    setBusy(`preview-${line.lineId}`)
    setError(null)
    try {
      const next = await previewPronunciation(projectId, line.text)
      setPreviews((current) => ({ ...current, [line.lineId]: next }))
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handlePronounce(line: LineTiming) {
    setBusy(`say-${line.lineId}`)
    setError(null)
    try {
      const next = await synthesizePronunciationPreview(projectId, {
        text: line.text,
      })
      setPreviews((current) => ({
        ...current,
        [line.lineId]: {
          original: next.original,
          transformed: next.transformed,
          appliedRules: next.appliedRules,
          candidates: [],
        },
      }))
      setAudios((current) => ({ ...current, [line.lineId]: next.dataUrl }))
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleRegenerate(line: LineTiming) {
    setBusy(`regen-${line.lineId}`)
    setError(null)
    try {
      await onRegenerateLine(line.lineId)
      setStatus(`Ligne ${line.position} regénérée avec le lexique`)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BookOpenIcon className="size-4" />
              Lexique de prononciation
            </CardTitle>
            <CardDescription>
              Réécritures orthographiques ou phonèmes IPA appliqués uniquement
              au moteur TTS. Les lignes et sous-titres gardent le texte
              original.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleSeed()}
              disabled={busy !== null}
            >
              Noms du conte
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleImport()}
              disabled={busy !== null}
            >
              <UploadIcon />
              Importer JSON
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleExport()}
              disabled={busy !== null}
            >
              Exporter JSON
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading || busy !== null}
            >
              <RefreshCwIcon />
              Recharger
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        {status ? (
          <p className="text-sm text-muted-foreground">{status}</p>
        ) : null}
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto_auto] md:items-end">
          <div className="space-y-1">
            <Label htmlFor="pronunciation-source">Mot ou expression</Label>
            <Input
              id="pronunciation-source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder="Makeda"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pronunciation-replacement">Prononciation</Label>
            <Input
              id="pronunciation-replacement"
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
              placeholder="Makéda ou makˈeda"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pronunciation-mode">Mode</Label>
            <select
              id="pronunciation-mode"
              value={mode}
              onChange={(event) =>
                setMode(event.target.value as PronunciationMode)
              }
              className={selectClassName}
            >
              <option value="orthographic">Réécriture</option>
              <option value="ipa">Phonèmes IPA (Piper)</option>
            </select>
          </div>
          <Button
            onClick={() => void handleSave()}
            disabled={busy !== null || !source.trim() || !replacement.trim()}
          >
            Ajouter la règle
          </Button>
        </div>
        {loading && !rules.length ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : null}
        {!rules.length && !loading ? (
          <p className="text-sm text-muted-foreground">
            Aucune règle : ajoutez un mot ou cliquez sur « Noms du conte ».
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {rules.map((rule) => (
            <span
              key={rule.id}
              className="inline-flex items-center gap-2 rounded-md border px-2 py-1 text-xs"
            >
              <span className="font-medium">{rule.source}</span>
              <span aria-hidden>→</span>
              <span className="font-mono">{rule.replacement}</span>
              <Badge variant="outline">
                {rule.mode === "ipa" ? "IPA" : "ortho"}
              </Badge>
              <button
                type="button"
                className="text-destructive underline-offset-2 hover:underline"
                onClick={() => void handleDelete(rule.id)}
                disabled={busy !== null}
                aria-label={`Supprimer la règle ${rule.source}`}
              >
                supprimer
              </button>
            </span>
          ))}
        </div>
        {lines.length ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">Aperçu par ligne</p>
            <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
              {lines.map((line) => {
                const preview = previews[line.lineId]
                const audio = audios[line.lineId]
                return (
                  <div
                    key={line.lineId}
                    className="space-y-1 rounded-md border p-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="font-mono text-muted-foreground">
                          #{line.position}
                        </span>{" "}
                        {line.text}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={busy !== null}
                          onClick={() => void handlePreview(line)}
                        >
                          Aperçu
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={busy !== null}
                          onClick={() => void handlePronounce(line)}
                        >
                          Prononcer
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={busy !== null}
                          onClick={() => void handleRegenerate(line)}
                        >
                          Regénérer la ligne
                        </Button>
                      </div>
                    </div>
                    {preview ? (
                      <div className="space-y-1 text-muted-foreground">
                        <p>
                          <span className="font-medium text-foreground">
                            TTS :
                          </span>{" "}
                          {preview.transformed}
                        </p>
                        {preview.appliedRules.length ? (
                          <p>
                            Règles :{" "}
                            {preview.appliedRules
                              .map(
                                (entry) =>
                                  `${entry.source} → ${entry.replacement} (${entry.mode})`
                              )
                              .join(", ")}
                          </p>
                        ) : null}
                        {preview.candidates.length ? (
                          <div className="flex flex-wrap items-center gap-1">
                            <span>Candidats :</span>
                            {preview.candidates.map((candidate) => (
                              <button
                                key={candidate}
                                type="button"
                                className="rounded border px-1 font-mono hover:bg-muted"
                                onClick={() => setSource(candidate)}
                              >
                                {candidate}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                    {audio ? (
                      <audio controls autoPlay src={audio} className="w-full" />
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
