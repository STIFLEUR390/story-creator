"use client"

import { useState } from "react"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PlusIcon,
  RefreshCwIcon,
  SparklesIcon,
  Trash2Icon,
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
import type { ScriptEditorApi } from "@/hooks/use-script-editor"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { formatDuration } from "@/lib/format"
import type {
  Character,
  ScriptEpisode,
  ScriptLine,
  ScriptScene,
} from "@/lib/ipc/types"

const textareaClassName =
  "min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function LineEditor({
  line,
  characters,
  episodeLineIds,
  episodeId,
  actions,
  onChanged,
}: {
  line: ScriptLine
  characters: Character[]
  episodeLineIds: string[]
  episodeId: string
  actions: ScriptEditorApi
  onChanged?: () => void
}) {
  const [text, setText] = useState(line.text)
  const [speaker, setSpeaker] = useState(line.speakerCharacterId ?? "")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(
    action: () => Promise<unknown>,
    savedLabel = "Enregistré"
  ) {
    setBusy(true)
    setError(null)
    setStatus("Sauvegarde…")
    try {
      await action()
      setStatus(savedLabel)
      onChanged?.()
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  const index = episodeLineIds.indexOf(line.id)
  function move(direction: -1 | 1) {
    const target = index + direction
    if (index < 0 || target < 0 || target >= episodeLineIds.length) return
    const next = [...episodeLineIds]
    ;[next[index], next[target]] = [next[target], next[index]]
    void run(() => actions.reorderLines(episodeId, next))
  }

  return (
    <div className="space-y-1.5 rounded-lg border p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          Ligne {line.position} · {formatDuration(line.durationMs)}
          {line.audioPath ? " · audio" : ""}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Monter la ligne"
            disabled={busy || index <= 0}
            onClick={() => move(-1)}
          >
            <ArrowUpIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Descendre la ligne"
            disabled={busy || index < 0 || index >= episodeLineIds.length - 1}
            onClick={() => move(1)}
          >
            <ArrowDownIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Regénérer la ligne avec le LLM"
            disabled={busy}
            onClick={() =>
              void run(
                () => actions.regenerateLine(line.id, {}),
                "Ligne regénérée"
              )
            }
          >
            <SparklesIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Supprimer la ligne"
            disabled={busy}
            onClick={() =>
              void run(() => actions.deleteLine(line.id), "Ligne supprimée")
            }
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>
      <textarea
        aria-label={`Texte de la ligne ${line.position}`}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          if (text.trim() && text !== line.text)
            void run(() => actions.updateLine(line.id, { text }))
        }}
        className={textareaClassName}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor={`line-speaker-${line.id}`} className="text-xs">
          Personnage
        </Label>
        <select
          id={`line-speaker-${line.id}`}
          value={speaker}
          onChange={(event) => {
            const value = event.target.value
            setSpeaker(value)
            void run(() =>
              actions.updateLine(line.id, {
                speakerCharacterId: value,
              })
            )
          }}
          className="h-7 rounded-lg border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        >
          <option value="">Narration (aucun)</option>
          {characters.map((character) => (
            <option key={character.id} value={character.id}>
              {character.name}
            </option>
          ))}
        </select>
        {line.speakerName ? (
          <Badge variant="outline">{line.speakerName}</Badge>
        ) : null}
      </div>
      {status ? (
        <p className="text-xs text-emerald-700 dark:text-emerald-400">
          {status}
        </p>
      ) : null}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function SceneEditor({
  scene,
  episode,
  characters,
  actions,
  onChanged,
  onMoveScene,
  canMoveUp,
  canMoveDown,
}: {
  scene: ScriptScene
  episode: ScriptEpisode
  characters: Character[]
  actions: ScriptEditorApi
  onChanged?: () => void
  onMoveScene: (direction: -1 | 1) => void
  canMoveUp: boolean
  canMoveDown: boolean
}) {
  const [title, setTitle] = useState(scene.title)
  const [description, setDescription] = useState(scene.description ?? "")
  const [newLineText, setNewLineText] = useState("")
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const episodeLineIds = episode.scenes.flatMap((entry) =>
    entry.lines.map((line) => line.id)
  )

  async function run(
    action: () => Promise<unknown>,
    savedLabel = "Enregistré"
  ) {
    setBusy(true)
    setError(null)
    setStatus("Sauvegarde…")
    try {
      await action()
      setStatus(savedLabel)
      onChanged?.()
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Scène {scene.position}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Monter la scène"
            disabled={busy || !canMoveUp}
            onClick={() => onMoveScene(-1)}
          >
            <ArrowUpIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Descendre la scène"
            disabled={busy || !canMoveDown}
            onClick={() => onMoveScene(1)}
          >
            <ArrowDownIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Supprimer la scène"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  `Supprimer la scène « ${scene.title} » et ses lignes ?`
                )
              ) {
                void run(() => actions.deleteScene(scene.id), "Scène supprimée")
              }
            }}
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor={`scene-title-${scene.id}`}>Titre de la scène</Label>
          <Input
            id={`scene-title-${scene.id}`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => {
              if (title.trim() && title !== scene.title)
                void run(() => actions.updateScene(scene.id, { title }))
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`scene-desc-${scene.id}`}>Description visuelle</Label>
          <Input
            id={`scene-desc-${scene.id}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            onBlur={() => {
              if (description !== (scene.description ?? ""))
                void run(() => actions.updateScene(scene.id, { description }))
            }}
          />
        </div>
      </div>
      <div className="space-y-2">
        {scene.lines.map((line) => (
          <LineEditor
            key={`${line.id}-${line.updatedAt}-${line.text}-${line.speakerCharacterId ?? ""}-${line.position}`}
            line={line}
            characters={characters}
            episodeLineIds={episodeLineIds}
            episodeId={episode.id}
            actions={actions}
            onChanged={onChanged}
          />
        ))}
        {!scene.lines.length ? (
          <p className="text-xs text-muted-foreground">
            Aucune ligne dans cette scène.
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          aria-label="Nouvelle ligne de narration"
          placeholder="Ajouter une ligne de narration…"
          value={newLineText}
          onChange={(event) => setNewLineText(event.target.value)}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !newLineText.trim()}
          onClick={() => {
            const text = newLineText
            void run(async () => {
              await actions.createLine({
                episodeId: episode.id,
                sceneId: scene.id,
                text,
              })
              setNewLineText("")
            }, "Ligne ajoutée")
          }}
        >
          <PlusIcon />
          Ajouter la ligne
        </Button>
      </div>
      {status ? (
        <p className="text-xs text-emerald-700 dark:text-emerald-400">
          {status}
        </p>
      ) : null}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function EpisodeEditor({
  episode,
  episodeIndex,
  episodeCount,
  characters,
  actions,
  onChanged,
}: {
  episode: ScriptEpisode
  episodeIndex: number
  episodeCount: number
  characters: Character[]
  actions: ScriptEditorApi
  onChanged?: () => void
}) {
  const [title, setTitle] = useState(episode.title)
  const [summary, setSummary] = useState(episode.summary ?? "")
  const [newSceneTitle, setNewSceneTitle] = useState("")
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(
    action: () => Promise<unknown>,
    savedLabel = "Enregistré"
  ) {
    setBusy(true)
    setError(null)
    setStatus("Sauvegarde…")
    try {
      await action()
      setStatus(savedLabel)
      onChanged?.()
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  const sceneIds = episode.scenes.map((scene) => scene.id)
  function moveScene(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= sceneIds.length) return
    const next = [...sceneIds]
    ;[next[index], next[target]] = [next[target], next[index]]
    void run(() => actions.reorderScenes(episode.id, next))
  }

  function moveEpisode(direction: -1 | 1) {
    if (!actions.manifest) return
    const ids = actions.manifest.episodes.map((entry) => entry.id)
    const target = episodeIndex + direction
    if (target < 0 || target >= ids.length) return
    ;[ids[episodeIndex], ids[target]] = [ids[target], ids[episodeIndex]]
    void run(() => actions.reorderEpisodes(ids))
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="flex flex-wrap items-center gap-2">
              Épisode {episode.number}
              <Badge variant="outline">
                {formatDuration(episode.estimatedDurationMs)}
              </Badge>
            </CardTitle>
            <CardDescription>
              {episode.scenes.length} scène(s) ·{" "}
              {episode.scenes.reduce(
                (sum, scene) => sum + scene.lines.length,
                0
              )}{" "}
              ligne(s)
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Monter l'épisode"
              disabled={busy || episodeIndex <= 0}
              onClick={() => moveEpisode(-1)}
            >
              <ArrowUpIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Descendre l'épisode"
              disabled={busy || episodeIndex >= episodeCount - 1}
              onClick={() => moveEpisode(1)}
            >
              <ArrowDownIcon />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 md:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor={`episode-title-${episode.id}`}>Titre</Label>
            <Input
              id={`episode-title-${episode.id}`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => {
                if (title.trim() && title !== episode.title)
                  void run(() => actions.updateEpisode(episode.id, { title }))
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`episode-summary-${episode.id}`}>Résumé</Label>
            <Input
              id={`episode-summary-${episode.id}`}
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              onBlur={() => {
                if (summary !== (episode.summary ?? ""))
                  void run(() => actions.updateEpisode(episode.id, { summary }))
              }}
            />
          </div>
        </div>
        <div className="space-y-3">
          {episode.scenes.map((scene, sceneIndex) => (
            <SceneEditor
              key={`${scene.id}-${scene.updatedAt}-${scene.title}-${scene.description ?? ""}-${scene.lines.map((line) => `${line.id}:${line.updatedAt}`).join(",")}`}
              scene={scene}
              episode={episode}
              characters={characters}
              actions={actions}
              onChanged={onChanged}
              onMoveScene={(direction) => moveScene(sceneIndex, direction)}
              canMoveUp={sceneIndex > 0}
              canMoveDown={sceneIndex < episode.scenes.length - 1}
            />
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-label="Titre de la nouvelle scène"
            placeholder="Nouvelle scène…"
            value={newSceneTitle}
            onChange={(event) => setNewSceneTitle(event.target.value)}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !newSceneTitle.trim()}
            onClick={() => {
              const title = newSceneTitle
              void run(async () => {
                await actions.createScene({
                  episodeId: episode.id,
                  title,
                  description: title,
                })
                setNewSceneTitle("")
              }, "Scène ajoutée")
            }}
          >
            <PlusIcon />
            Ajouter la scène
          </Button>
        </div>
        {status ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            {status}
          </p>
        ) : null}
        {error ? (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function StudioScript({
  actions,
  characters,
  onChanged,
}: {
  actions: ScriptEditorApi
  characters: Character[]
  onChanged?: () => void
}) {
  const [splitting, setSplitting] = useState(false)
  const [splitStatus, setSplitStatus] = useState<string | null>(null)
  const [splitError, setSplitError] = useState<string | null>(null)

  async function handleSplit() {
    setSplitting(true)
    setSplitError(null)
    setSplitStatus(
      "Découpage du récit via le LLM (épisodes de 55-90 s, style oral)…"
    )
    try {
      const next = await actions.splitText({})
      setSplitStatus(
        `${next.episodes.length} épisode(s) généré(s) et enregistré(s)`
      )
      onChanged?.()
    } catch (cause) {
      setSplitStatus(null)
      setSplitError(getIpcErrorMessage(cause))
    } finally {
      setSplitting(false)
    }
  }

  const manifest = actions.manifest

  return (
    <section className="space-y-4" aria-labelledby="script-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="script-heading"
            className="font-heading text-lg font-semibold"
          >
            Scénario et édition manuelle
          </h2>
          <p className="text-sm text-muted-foreground">
            Découpage LLM en épisodes/scènes/lignes, puis édition directe avec
            sauvegarde automatique dans le manifeste.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void actions.refresh()}
            disabled={actions.loading}
          >
            <RefreshCwIcon />
            Recharger
          </Button>
          <Button
            size="sm"
            onClick={() => void handleSplit()}
            disabled={splitting}
          >
            <SparklesIcon />
            {manifest?.episodes.length
              ? "Re-découper le récit"
              : "Découper le récit"}
          </Button>
        </div>
      </div>
      {actions.error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {actions.error}
        </p>
      ) : null}
      {splitStatus ? (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {splitStatus}
        </p>
      ) : null}
      {splitError ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {splitError}
        </p>
      ) : null}
      {actions.loading && !manifest ? (
        <p className="text-sm text-muted-foreground">Chargement du scénario…</p>
      ) : null}
      {!manifest?.episodes.length && !actions.loading ? (
        <p className="text-sm text-muted-foreground">
          Aucun épisode : renseignez le texte source du projet puis cliquez sur
          « Découper le récit ».
        </p>
      ) : null}
      {manifest?.episodes.map((episode, index) => (
        <EpisodeEditor
          key={`${episode.id}-${episode.updatedAt}-${episode.title}-${episode.summary ?? ""}-${episode.number}`}
          episode={episode}
          episodeIndex={index}
          episodeCount={manifest.episodes.length}
          characters={characters}
          actions={actions}
          onChanged={onChanged}
        />
      ))}
    </section>
  )
}
