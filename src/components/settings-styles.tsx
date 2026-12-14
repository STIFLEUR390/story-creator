"use client"

import { useState } from "react"
import { LockIcon, RefreshCwIcon } from "lucide-react"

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
import { useStylePresets } from "@/hooks/use-style-presets"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import type {
  CreateStylePresetInput,
  StylePreset,
  UpdateStylePresetInput,
} from "@/lib/ipc/types"

const textareaClassName =
  "min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function StyleEditor({
  style,
  onUpdate,
  onDelete,
}: {
  style: StylePreset
  onUpdate: (id: string, input: UpdateStylePresetInput) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [name, setName] = useState(style.name)
  const [description, setDescription] = useState(style.description ?? "")
  const [promptPrefix, setPromptPrefix] = useState(style.promptPrefix)
  const [promptSuffix, setPromptSuffix] = useState(style.promptSuffix)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await onUpdate(style.id, {
        name,
        description,
        promptPrefix,
        promptSuffix,
      })
      setMessage("Style enregistré")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Supprimer le style « ${style.name} » ?`)) return
    setBusy(true)
    setError(null)
    try {
      await onDelete(style.id)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {style.name}
          {style.isBuiltin ? (
            <Badge variant="outline">
              <LockIcon />
              Intégré
            </Badge>
          ) : null}
        </CardTitle>
        <CardDescription>
          Phrase de style fixe + suffixe anti-anachronisme/filigrane, réutilisés
          dans chaque prompt d'image.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`style-name-${style.id}`}>Nom</Label>
            <Input
              id={`style-name-${style.id}`}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`style-description-${style.id}`}>Description</Label>
            <Input
              id={`style-description-${style.id}`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`style-prefix-${style.id}`}>
            Phrase de style (préfixe)
          </Label>
          <textarea
            id={`style-prefix-${style.id}`}
            value={promptPrefix}
            onChange={(event) => setPromptPrefix(event.target.value)}
            className={textareaClassName}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`style-suffix-${style.id}`}>
            Suffixe (anti-anachronisme / filigrane)
          </Label>
          <textarea
            id={`style-suffix-${style.id}`}
            value={promptSuffix}
            onChange={(event) => setPromptSuffix(event.target.value)}
            className={textareaClassName}
          />
        </div>
        {message ? (
          <p className="text-sm text-emerald-700 dark:text-emerald-400">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void handleSave()} disabled={busy}>
            Enregistrer
          </Button>
          {!style.isBuiltin ? (
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={busy}
            >
              Supprimer
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

function AddStyleForm({
  onCreate,
}: {
  onCreate: (input: CreateStylePresetInput) => Promise<StylePreset>
}) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [promptPrefix, setPromptPrefix] = useState("")
  const [promptSuffix, setPromptSuffix] = useState(
    "sans texte, sans filigrane, sans signature, aucun objet moderne, aucun anachronisme"
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleCreate() {
    setBusy(true)
    setError(null)
    try {
      await onCreate({ name, description, promptPrefix, promptSuffix })
      setName("")
      setDescription("")
      setPromptPrefix("")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nouveau preset de style</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="new-style-name">Nom</Label>
            <Input
              id="new-style-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-style-description">Description</Label>
            <Input
              id="new-style-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-style-prefix">Phrase de style</Label>
          <textarea
            id="new-style-prefix"
            value={promptPrefix}
            onChange={(event) => setPromptPrefix(event.target.value)}
            className={textareaClassName}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-style-suffix">Suffixe</Label>
          <textarea
            id="new-style-suffix"
            value={promptSuffix}
            onChange={(event) => setPromptSuffix(event.target.value)}
            className={textareaClassName}
          />
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <Button
          onClick={() => void handleCreate()}
          disabled={busy || !name.trim() || !promptPrefix.trim()}
        >
          Créer le style
        </Button>
      </CardContent>
    </Card>
  )
}

export function SettingsStyles() {
  const {
    styles,
    loading,
    error,
    refresh,
    createStyle,
    updateStyle,
    deleteStyle,
  } = useStylePresets()

  return (
    <section className="space-y-4" aria-labelledby="styles-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="styles-heading"
            className="font-heading text-lg font-semibold"
          >
            Styles narratifs et visuels
          </h2>
          <p className="text-sm text-muted-foreground">
            Les descriptions stables des personnages et des lieux sont ajoutées
            automatiquement aux prompts par le constructeur de prompt.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          disabled={loading}
        >
          <RefreshCwIcon />
          Rafraîchir
        </Button>
      </div>
      {error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {loading && !styles.length ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : null}
      {styles.map((style) => (
        <StyleEditor
          key={`${style.id}-${style.updatedAt}-${style.name}-${style.promptPrefix}`}
          style={style}
          onUpdate={async (id, input) => {
            await updateStyle(id, input)
          }}
          onDelete={deleteStyle}
        />
      ))}
      <AddStyleForm
        onCreate={async (input) => {
          return createStyle(input)
        }}
      />
    </section>
  )
}
