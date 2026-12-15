"use client"

import { useState } from "react"
import {
  CheckCircle2Icon,
  ImageIcon,
  MessageSquareIcon,
  MicIcon,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useProviders } from "@/hooks/use-providers"
import { useVoiceProfiles } from "@/hooks/use-voice-profiles"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { generateImages, synthesizeSpeech } from "@/lib/ipc/media"
import { generateProviderText } from "@/lib/ipc/providers"
import { previewCacheFile } from "@/lib/ipc/settings"
import type { ImageBatchItem, TtsSynthesizeResult } from "@/lib/ipc/types"
import { useIsTauri } from "@/lib/tauri"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

export function SettingsSamples() {
  const tauri = useIsTauri()
  const { providers } = useProviders()
  const { voices } = useVoiceProfiles()
  const [providerId, setProviderId] = useState("")
  const [voiceId, setVoiceId] = useState("")
  const [chatPrompt, setChatPrompt] = useState("Réponds uniquement par : OK")
  const [imagePrompt, setImagePrompt] = useState(
    "Un baobab au coucher du soleil, peinture africaine cinématographique, composition verticale"
  )
  const [ttsText, setTtsText] = useState(
    "Bonjour, ceci est un échantillon de voix pour Story Creator."
  )
  const [busy, setBusy] = useState<"chat" | "image" | "tts" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [chatResult, setChatResult] = useState<string | null>(null)
  const [imageItem, setImageItem] = useState<ImageBatchItem | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [ttsResult, setTtsResult] = useState<TtsSynthesizeResult | null>(null)
  const [ttsPreview, setTtsPreview] = useState<string | null>(null)

  const enabledProviders = providers.filter((provider) => provider.enabled)
  const selectedProviderId =
    providerId ||
    enabledProviders.find((provider) => provider.isDefault)?.id ||
    enabledProviders[0]?.id ||
    providers[0]?.id ||
    ""
  const selectedVoiceId =
    voiceId ||
    voices.find((voice) => voice.language === "fr")?.id ||
    voices[0]?.id ||
    "nova"

  async function testChat() {
    setBusy("chat")
    setError(null)
    setChatResult(null)
    try {
      const result = await generateProviderText({
        providerId: selectedProviderId || null,
        prompt: chatPrompt,
        temperature: 0.2,
      })
      setChatResult(
        `${result.text.trim()}\n\nProvider : ${result.providerId} · modèle : ${result.model}`
      )
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function testImage() {
    setBusy("image")
    setError(null)
    setImageItem(null)
    setImagePreview(null)
    try {
      const result = await generateImages({
        providerId: selectedProviderId || null,
        prompts: [imagePrompt],
        aspectRatio: "9:16",
        resolution: "1K",
        responseFormat: "b64_json",
      })
      const item = result.items[0] ?? null
      setImageItem(item)
      if (item?.ok && item.result?.path) {
        const preview = await previewCacheFile(item.result.path)
        setImagePreview(preview.dataUrl)
      }
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function testTts() {
    setBusy("tts")
    setError(null)
    setTtsResult(null)
    setTtsPreview(null)
    try {
      const result = await synthesizeSpeech({
        providerId: selectedProviderId || null,
        voice: selectedVoiceId,
        model: "auto",
        language: "fr",
        text: ttsText,
        responseFormat: "mp3",
      })
      setTtsResult(result)
      const preview = await previewCacheFile(result.path)
      setTtsPreview(preview.dataUrl)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tests d’échantillons (chat, image, TTS)</CardTitle>
        <CardDescription>
          Vérifiez qu’un provider configuré fonctionne sans quitter Réglages :
          texte, image verticale et voix française.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4" aria-live="polite">
        {!tauri ? (
          <p className="text-sm text-muted-foreground">
            Disponible uniquement dans l’application desktop.
          </p>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sample-provider">Provider</Label>
            <select
              id="sample-provider"
              value={selectedProviderId}
              onChange={(event) => setProviderId(event.target.value)}
              className={selectClassName}
            >
              {!providers.length ? (
                <option value="">Aucun provider configuré</option>
              ) : null}
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                  {provider.enabled ? "" : " (désactivé)"}
                  {provider.hasApiKey ? "" : " — clé absente"}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sample-voice">Voix TTS</Label>
            <select
              id="sample-voice"
              value={selectedVoiceId}
              onChange={(event) => setVoiceId(event.target.value)}
              className={selectClassName}
            >
              {voices.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.label} ({voice.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div className="space-y-2 rounded-lg border p-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <MessageSquareIcon className="size-4" />
            Test chat
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Prompt de test chat"
              value={chatPrompt}
              onChange={(event) => setChatPrompt(event.target.value)}
            />
            <Button
              variant="outline"
              disabled={!tauri || busy !== null || !chatPrompt.trim()}
              onClick={() => void testChat()}
            >
              {busy === "chat" ? "Test…" : "Tester le chat"}
            </Button>
          </div>
          {chatResult ? (
            <p className="rounded-md bg-muted/40 p-2 text-sm whitespace-pre-wrap">
              {chatResult}
            </p>
          ) : null}
        </div>

        <div className="space-y-2 rounded-lg border p-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <ImageIcon className="size-4" />
            Test image (9:16)
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Prompt de test image"
              value={imagePrompt}
              onChange={(event) => setImagePrompt(event.target.value)}
            />
            <Button
              variant="outline"
              disabled={!tauri || busy !== null || !imagePrompt.trim()}
              onClick={() => void testImage()}
            >
              {busy === "image" ? "Génération…" : "Tester l’image"}
            </Button>
          </div>
          {imageItem ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                {imageItem.ok ? (
                  <Badge variant="secondary">
                    <CheckCircle2Icon />
                    Image générée
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <XCircleIcon />
                    Échec
                  </Badge>
                )}
                {imageItem.result ? (
                  <span className="text-xs text-muted-foreground">
                    {imageItem.result.mimeType} · {imageItem.result.bytes} o
                    {imageItem.result.cached ? " · cache" : ""}
                  </span>
                ) : null}
              </div>
              {imageItem.error ? (
                <p className="text-xs text-destructive">{imageItem.error}</p>
              ) : null}
              {imageItem.result ? (
                <p className="font-mono text-xs break-all text-muted-foreground">
                  {imageItem.result.path}
                </p>
              ) : null}
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Échantillon généré"
                  className="max-h-72 w-auto rounded-md border"
                />
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="space-y-2 rounded-lg border p-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <MicIcon className="size-4" />
            Test TTS français
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Texte de test TTS"
              value={ttsText}
              onChange={(event) => setTtsText(event.target.value)}
            />
            <Button
              variant="outline"
              disabled={!tauri || busy !== null || !ttsText.trim()}
              onClick={() => void testTts()}
            >
              {busy === "tts" ? "Synthèse…" : "Tester la voix"}
            </Button>
          </div>
          {ttsResult ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant="secondary">
                  {ttsResult.providerId} · {ttsResult.model}
                </Badge>
                <Badge variant="outline">voix {ttsResult.voice}</Badge>
                <Badge variant="outline">
                  {Math.round(ttsResult.durationMs / 100) / 10} s
                </Badge>
                {ttsResult.cached ? (
                  <Badge variant="outline">cache</Badge>
                ) : null}
              </div>
              <p className="font-mono text-xs break-all text-muted-foreground">
                {ttsResult.path}
              </p>
              {ttsPreview ? (
                <audio controls src={ttsPreview} className="w-full" />
              ) : null}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
