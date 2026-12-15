"use client"

import { useState } from "react"
import { CheckCircle2Icon, RefreshCwIcon, XCircleIcon } from "lucide-react"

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
import { useProviders } from "@/hooks/use-providers"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import type {
  ProviderCapabilities,
  ProviderConfig,
  ProviderConnectionTest,
  ProviderKind,
  ProviderModels,
  UpdateProviderInput,
} from "@/lib/ipc/types"

function splitModels(value: string) {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
}

function ProviderEditor({
  provider,
  onUpdate,
  onDelete,
  onSetDefault,
  onSetApiKey,
  onDeleteApiKey,
  onTest,
}: {
  provider: ProviderConfig
  onUpdate: (id: string, input: UpdateProviderInput) => Promise<ProviderConfig>
  onDelete: (id: string) => Promise<void>
  onSetDefault: (id: string) => Promise<void>
  onSetApiKey: (id: string, apiKey: string) => Promise<ProviderConfig>
  onDeleteApiKey: (id: string) => Promise<ProviderConfig>
  onTest: (id: string) => Promise<ProviderConnectionTest>
}) {
  const [name, setName] = useState(provider.name)
  const [baseUrl, setBaseUrl] = useState(provider.baseUrl)
  const [kind, setKind] = useState<ProviderKind>(provider.kind)
  const [priority, setPriority] = useState(String(provider.priority))
  const [enabled, setEnabled] = useState(provider.enabled)
  const [capabilities, setCapabilities] = useState<ProviderCapabilities>(
    provider.capabilities
  )
  const [textModels, setTextModels] = useState(provider.models.text.join(", "))
  const [imageModels, setImageModels] = useState(
    provider.models.image.join(", ")
  )
  const [ttsModels, setTtsModels] = useState(provider.models.tts.join(", "))
  const [apiKey, setApiKey] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<ProviderConnectionTest | null>(
    null
  )

  async function handleSave() {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const models: ProviderModels = {
        text: splitModels(textModels),
        image: splitModels(imageModels),
        tts: splitModels(ttsModels),
      }
      const updated = await onUpdate(provider.id, {
        name,
        baseUrl,
        kind,
        priority: Number(priority),
        enabled,
        capabilities,
        models,
      })
      setTextModels(updated.models.text.join(", "))
      setImageModels(updated.models.image.join(", "))
      setTtsModels(updated.models.tts.join(", "))
      setMessage("Provider enregistré")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveKey() {
    if (!apiKey.trim()) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await onSetApiKey(provider.id, apiKey)
      setApiKey("")
      setMessage("Clé API enregistrée dans le trousseau OS")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteKey() {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await onDeleteApiKey(provider.id)
      setMessage("Clé supprimée du trousseau OS")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleTest() {
    setBusy(true)
    setError(null)
    setTestResult(null)
    try {
      setTestResult(await onTest(provider.id))
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Supprimer le provider « ${provider.name} » ?`)) return
    setBusy(true)
    setError(null)
    try {
      await onDelete(provider.id)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
      setBusy(false)
    }
  }

  const missingModels = testResult
    ? [
        ...testResult.validation.text,
        ...testResult.validation.image,
        ...testResult.validation.tts,
      ].filter((entry) => !entry.available)
    : []

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {provider.name}
              <span className="font-mono text-xs text-muted-foreground">
                {provider.id}
              </span>
              {provider.isDefault ? <Badge>Par défaut</Badge> : null}
              <Badge variant={provider.enabled ? "secondary" : "outline"}>
                {provider.enabled ? "Activé" : "Désactivé"}
              </Badge>
              <Badge variant={provider.hasApiKey ? "secondary" : "destructive"}>
                {provider.hasApiKey
                  ? `Clé (${provider.apiKeySource ?? "keyring"})`
                  : "Clé absente"}
              </Badge>
            </CardTitle>
            <CardDescription>
              Priorité {provider.priority} · {provider.kind} ·{" "}
              {provider.baseUrl}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleTest()}
              disabled={busy}
            >
              <RefreshCwIcon />
              Tester la connexion
            </Button>
            {!provider.isDefault ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void onSetDefault(provider.id)}
                disabled={busy}
              >
                Définir par défaut
              </Button>
            ) : null}
            <Button
              variant="destructive"
              size="sm"
              onClick={() => void handleDelete()}
              disabled={busy}
            >
              Supprimer
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4" aria-live="polite">
        {provider.apiKeyError ? (
          <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
            {provider.apiKeyError}
          </p>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`provider-name-${provider.id}`}>Nom</Label>
            <Input
              id={`provider-name-${provider.id}`}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`provider-url-${provider.id}`}>URL de base</Label>
            <Input
              id={`provider-url-${provider.id}`}
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`provider-kind-${provider.id}`}>Adaptateur</Label>
            <select
              id={`provider-kind-${provider.id}`}
              value={kind}
              onChange={(event) => setKind(event.target.value as ProviderKind)}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              <option value="openai-compatible">OpenAI compatible</option>
              <option value="openrouter">OpenRouter (/images)</option>
              <option value="local-piper">Local Piper (hors ligne)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`provider-priority-${provider.id}`}>
              Priorité (petit = essayé d'abord)
            </Label>
            <Input
              id={`provider-priority-${provider.id}`}
              type="number"
              min={0}
              max={10000}
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`provider-text-models-${provider.id}`}>
              Modèles texte (séparés par des virgules)
            </Label>
            <Input
              id={`provider-text-models-${provider.id}`}
              value={textModels}
              onChange={(event) => setTextModels(event.target.value)}
              className="font-mono"
              placeholder="auto, auto:smart"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`provider-image-models-${provider.id}`}>
              Modèles image
            </Label>
            <Input
              id={`provider-image-models-${provider.id}`}
              value={imageModels}
              onChange={(event) => setImageModels(event.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`provider-tts-models-${provider.id}`}>
              Modèles TTS
            </Label>
            <Input
              id={`provider-tts-models-${provider.id}`}
              value={ttsModels}
              onChange={(event) => setTtsModels(event.target.value)}
              className="font-mono"
            />
          </div>
          <div className="flex flex-wrap gap-4 pt-6 text-sm">
            {(
              [
                ["text", "Texte"],
                ["image", "Image"],
                ["tts", "TTS"],
                ["vision", "Vision"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={capabilities[key]}
                  onChange={(event) =>
                    setCapabilities((current) => ({
                      ...current,
                      [key]: event.target.checked,
                    }))
                  }
                />
                {label}
              </label>
            ))}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
              />
              Activé
            </label>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void handleSave()} disabled={busy}>
            Enregistrer le provider
          </Button>
        </div>

        <div className="space-y-2 rounded-lg border p-3">
          <Label htmlFor={`provider-key-${provider.id}`}>
            Clé API (stockée dans le trousseau OS, jamais affichée)
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id={`provider-key-${provider.id}`}
              type="password"
              autoComplete="new-password"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={`Nouvelle clé — fallback dev : ${provider.envVar}`}
            />
            <Button
              variant="outline"
              onClick={() => void handleSaveKey()}
              disabled={busy || !apiKey.trim()}
            >
              Enregistrer la clé
            </Button>
            {provider.hasApiKey ? (
              <Button
                variant="destructive"
                onClick={() => void handleDeleteKey()}
                disabled={busy}
              >
                Supprimer la clé
              </Button>
            ) : null}
          </div>
        </div>

        {message ? (
          <p className="text-sm text-emerald-700 dark:text-emerald-400">
            {message}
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
        {testResult ? (
          <div className="space-y-2 rounded-lg border p-3 text-sm">
            <div className="flex items-center gap-2 font-medium">
              {testResult.ok ? (
                <CheckCircle2Icon className="size-4 text-emerald-600" />
              ) : (
                <XCircleIcon className="size-4 text-destructive" />
              )}
              {testResult.message}
            </div>
            <p className="text-xs text-muted-foreground">
              {testResult.modelsCount} modèles disponibles ·{" "}
              {testResult.latencyMs} ms
              {testResult.status ? ` · HTTP ${testResult.status}` : ""}
            </p>
            {missingModels.length ? (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Modèles configurés absents du catalogue :{" "}
                {missingModels.map((entry) => entry.model).join(", ")}
              </p>
            ) : null}
            {testResult.availableModels.length ? (
              <p className="max-h-24 overflow-y-auto font-mono text-xs text-muted-foreground">
                {testResult.availableModels.slice(0, 40).join(", ")}
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function AddProviderForm({
  onCreate,
}: {
  onCreate: (input: {
    name: string
    id: string
    baseUrl: string
    kind: ProviderKind
    priority: number
    models: ProviderModels
  }) => Promise<ProviderConfig>
}) {
  const [name, setName] = useState("")
  const [id, setId] = useState("")
  const [baseUrl, setBaseUrl] = useState("")
  const [kind, setKind] = useState<ProviderKind>("openai-compatible")
  const [priority, setPriority] = useState("100")
  const [models, setModels] = useState("auto")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleCreate() {
    setBusy(true)
    setError(null)
    try {
      await onCreate({
        name,
        id,
        baseUrl,
        kind,
        priority: Number(priority),
        models: {
          text: splitModels(models),
          image: [],
          tts: [],
        },
      })
      setName("")
      setId("")
      setBaseUrl("")
      setPriority("100")
      setModels("auto")
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ajouter un provider OpenAI-compatible</CardTitle>
        <CardDescription>
          Le premier provider par priorité est essayé en premier ; les suivants
          servent de secours automatique (ex. FreeLLMAPI puis OpenRouter).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="new-provider-name">Nom</Label>
            <Input
              id="new-provider-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Mon provider"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-provider-id">
              Identifiant (optionnel, pour le fallback env)
            </Label>
            <Input
              id="new-provider-id"
              value={id}
              onChange={(event) => setId(event.target.value)}
              className="font-mono"
              placeholder="mon-provider"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-provider-url">URL de base</Label>
            <Input
              id="new-provider-url"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              className="font-mono"
              placeholder="https://api.example.com/v1"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-provider-kind">Adaptateur</Label>
            <select
              id="new-provider-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as ProviderKind)}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              <option value="openai-compatible">OpenAI compatible</option>
              <option value="openrouter">OpenRouter (/images)</option>
              <option value="local-piper">Local Piper (hors ligne)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-provider-priority">Priorité</Label>
            <Input
              id="new-provider-priority"
              type="number"
              min={0}
              max={10000}
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-provider-models">
              Modèles texte (virgules)
            </Label>
            <Input
              id="new-provider-models"
              value={models}
              onChange={(event) => setModels(event.target.value)}
              className="font-mono"
            />
          </div>
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <Button
          onClick={() => void handleCreate()}
          disabled={busy || !name.trim() || !baseUrl.trim()}
        >
          Ajouter
        </Button>
      </CardContent>
    </Card>
  )
}

export function SettingsProviders() {
  const {
    providers,
    loading,
    error,
    refresh,
    createProvider,
    updateProvider,
    deleteProvider,
    setDefaultProvider,
    setApiKey,
    deleteApiKey,
    testConnection,
  } = useProviders()

  return (
    <section className="space-y-4" aria-labelledby="providers-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="providers-heading"
            className="font-heading text-lg font-semibold"
          >
            Fournisseurs IA
          </h2>
          <p className="text-sm text-muted-foreground">
            FreeLLMAPI local en priorité, OpenRouter en secours. Les clés ne
            sont jamais stockées dans les projets ni affichées en clair.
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
      {loading && !providers.length ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : null}
      {providers.map((provider) => (
        <ProviderEditor
          key={`${provider.id}-${provider.updatedAt}-${provider.name}-${provider.baseUrl}-${provider.priority}-${provider.enabled}-${provider.models.text.join(",")}-${provider.models.image.join(",")}-${provider.models.tts.join(",")}`}
          provider={provider}
          onUpdate={updateProvider}
          onDelete={deleteProvider}
          onSetDefault={setDefaultProvider}
          onSetApiKey={setApiKey}
          onDeleteApiKey={deleteApiKey}
          onTest={testConnection}
        />
      ))}
      <AddProviderForm
        onCreate={(input) =>
          createProvider({
            ...input,
            id: input.id.trim() || null,
            capabilities: { text: true, image: true, tts: true, vision: false },
          })
        }
      />
    </section>
  )
}
