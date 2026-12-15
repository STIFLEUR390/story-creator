"use client"

import { useState } from "react"
import { CheckIcon } from "lucide-react"

import { LocalVoices } from "@/components/local-voices"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useVoiceProfiles } from "@/hooks/use-voice-profiles"
import { getIpcErrorMessage } from "@/lib/ipc/client"

export function SettingsVoices() {
  const { profiles, voices, loading, error, updateProfile } = useVoiceProfiles()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function selectVoice(
    profileId: string,
    voice: string,
    model: string | null
  ) {
    setBusyId(profileId)
    setMessage(null)
    try {
      await updateProfile(profileId, { voice, model })
      setMessage(`Voix mise à jour pour le profil ${profileId}`)
    } catch (cause) {
      setMessage(getIpcErrorMessage(cause))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="voices-heading">
      <div>
        <h2 id="voices-heading" className="font-heading text-lg font-semibold">
          Voix off françaises
        </h2>
        <p className="text-sm text-muted-foreground">
          Voix locales Piper téléchargeables (priorité hors ligne, 0 €) et
          presets TTS cloud OpenAI-compatible (/audio/speech) en secours.
        </p>
      </div>
      {error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="text-sm text-muted-foreground">{message}</p>
      ) : null}
      <LocalVoices />
      {loading && !profiles.length ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        {profiles.map((profile) => (
          <Card key={`${profile.id}-${profile.updatedAt}`}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {profile.name}
                <Badge variant="outline">{profile.language}</Badge>
              </CardTitle>
              <CardDescription>
                <span className="font-mono">
                  {profile.model ?? "modèle auto"}
                </span>{" "}
                ·{" "}
                <span className="font-mono">
                  {profile.voice ?? "voix non définie"}
                </span>
                {profile.providerId ? ` · ${profile.providerId}` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {profile.instructions ? (
                <p className="text-muted-foreground">{profile.instructions}</p>
              ) : null}
              <div className="max-h-32 space-y-1 overflow-y-auto">
                {voices
                  .filter((voice) =>
                    profile.model
                      ? voice.modelHint === profile.model ||
                        profile.model.includes(voice.family)
                      : voice.language === profile.language
                  )
                  .map((voice) => (
                    <Button
                      key={voice.id}
                      variant={
                        profile.voice === voice.id ? "secondary" : "outline"
                      }
                      size="sm"
                      disabled={busyId === profile.id}
                      onClick={() =>
                        void selectVoice(profile.id, voice.id, voice.modelHint)
                      }
                      title={voice.notes}
                    >
                      {profile.voice === voice.id ? <CheckIcon /> : null}
                      {voice.label}
                    </Button>
                  ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Catalogue complet des voix</p>
        <div className="flex flex-wrap gap-2">
          {voices.map((voice) => (
            <Badge key={voice.id} variant="outline" title={voice.notes}>
              {voice.label} · <span className="font-mono">{voice.id}</span>
            </Badge>
          ))}
        </div>
      </div>
    </section>
  )
}
