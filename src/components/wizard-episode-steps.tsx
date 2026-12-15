"use client"

import { useState, type ReactNode } from "react"
import { ImagePlusIcon, MicIcon, MusicIcon, SparklesIcon } from "lucide-react"

import { JobQueue } from "@/components/job-queue"
import { RenderPreviewButton } from "@/components/render-preview"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { usePlatforms } from "@/hooks/use-platforms"
import { useRender } from "@/hooks/use-render"
import type { ScriptEditorApi } from "@/hooks/use-script-editor"
import { useSoundtrack } from "@/hooks/use-soundtrack"
import { useStoryboard } from "@/hooks/use-storyboard"
import { useVoiceProduction } from "@/hooks/use-voice-production"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { formatDuration } from "@/lib/format"
import type { Project } from "@/lib/ipc/types"

export type WizardConfig = {
  platformId: string
  styleId: string
  voiceProfileId: string
  animationPresetId: string
  subtitlesEnabled: boolean
  soundtrackMode: "none" | "synth" | "music"
  musicPath: string
}

function ConfirmBox({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}) {
  return (
    <label className="flex items-start gap-2 rounded-md border border-dashed p-2 text-xs">
      <input
        type="checkbox"
        className="mt-0.5 size-3.5 accent-primary"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  )
}

function EstimateBox({
  durationLabel,
  costLabel,
  children,
}: {
  durationLabel: string
  costLabel: string
  children?: ReactNode
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3 text-xs">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span>
          <strong>Temps estimé :</strong> {durationLabel}
        </span>
        <span>
          <strong>Coût estimé :</strong> {costLabel}
        </span>
      </div>
      {children ? (
        <div className="mt-2 text-muted-foreground">{children}</div>
      ) : null}
    </div>
  )
}

export function WizardScriptStep({
  project,
  actions,
}: {
  project: Project
  actions: ScriptEditorApi
}) {
  const [confirmed, setConfirmed] = useState(false)
  const [splitting, setSplitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const source = project.sourceText?.trim() ?? ""
  const words = source ? source.split(/\s+/).filter(Boolean).length : 0
  const estimatedEpisodes = Math.min(20, Math.max(1, Math.round(words / 300)))
  const episodes = actions.manifest?.episodes ?? []
  const linesCount = episodes.reduce(
    (total, episode) =>
      total +
      episode.scenes.reduce((sum, scene) => sum + scene.lines.length, 0),
    0
  )

  async function split() {
    setSplitting(true)
    setError(null)
    setStatus("Découpage du récit via le LLM…")
    try {
      const next = await actions.splitText({})
      setStatus(
        `${next.episodes.length} épisode(s), ${next.episodes.reduce(
          (total, episode) =>
            total +
            episode.scenes.reduce((sum, scene) => sum + scene.lines.length, 0),
          0
        )} ligne(s) générée(s).`
      )
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setSplitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>1. Scénario</CardTitle>
          <CardDescription>
            Le texte source est découpé en épisodes, scènes et lignes adaptés au
            format vertical.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-h-64 overflow-y-auto rounded-lg border bg-muted/20 p-3 text-sm whitespace-pre-wrap">
            {source ||
              "Aucun texte source : revenez au cadrage pour le saisir."}
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">{words} mots</Badge>
            <Badge variant="outline">{source.length} caractères</Badge>
            <Badge variant="outline">
              ~{estimatedEpisodes} épisode(s) attendu(s)
            </Badge>
            {episodes.length ? (
              <Badge variant="secondary">
                {episodes.length} épisode(s), {linesCount} ligne(s) existants
              </Badge>
            ) : null}
          </div>
          <EstimateBox
            durationLabel={`${Math.max(
              15,
              Math.round(estimatedEpisodes * 25 + words / 20)
            )} s`}
            costLabel="1 appel texte LLM (selon provider, souvent inclus/faible)"
          >
            Le prompt inclut la bible, le style et la langue du projet.
          </EstimateBox>
          <ConfirmBox
            checked={confirmed}
            onChange={setConfirmed}
            label="Je confirme vouloir lancer la génération du scénario par le fournisseur IA."
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!source || splitting || !confirmed}
              onClick={() => void split()}
            >
              <SparklesIcon />
              {splitting || actions.loading
                ? "Découpage…"
                : episodes.length
                  ? "Re-découper le récit"
                  : "Découper le récit"}
            </Button>
            <Button
              variant="outline"
              disabled={actions.loading}
              onClick={() => void actions.refresh()}
            >
              Rafraîchir
            </Button>
          </div>
          {status ? (
            <p className="text-sm text-muted-foreground">{status}</p>
          ) : null}
          {error || actions.error ? (
            <p
              className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
              role="alert"
            >
              {error ?? actions.error}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {episodes.length ? (
        <div className="space-y-3">
          {episodes.slice(0, 4).map((episode) => (
            <Card key={episode.id}>
              <CardHeader>
                <CardTitle className="text-base">
                  Épisode {episode.number} — {episode.title}
                </CardTitle>
                <CardDescription>
                  {episode.scenes.length} scène(s) ·{" "}
                  {formatDuration(episode.estimatedDurationMs)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {episode.scenes.map((scene) => (
                  <div key={scene.id} className="rounded-md border p-2">
                    <p className="text-xs font-medium">{scene.title}</p>
                    <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                      {scene.lines.map((line) => (
                        <li key={line.id}>{line.text}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
          {episodes.length > 4 ? (
            <p className="text-xs text-muted-foreground">
              + {episodes.length - 4} autre(s) épisode(s) — retrouvez tout dans
              le Studio.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function WizardStoryboardStep({
  episodeId,
  estimatedDurationMs,
}: {
  episodeId: string
  estimatedDurationMs: number
}) {
  const api = useStoryboard(episodeId)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const storyboard = api.storyboard

  async function generate() {
    setBusy(true)
    setError(null)
    setStatus("Génération du storyboard…")
    try {
      const next = await api.generate()
      setStatus(
        `${next.shots.length} plan(s) créé(s), ${next.imageCount} image(s) à produire.`
      )
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  const estimatedImages = Math.max(1, Math.ceil(estimatedDurationMs / 3600))

  return (
    <Card>
      <CardHeader>
        <CardTitle>2. Storyboard</CardTitle>
        <CardDescription>
          Découpage visuel de l’épisode en plans de ~3,6 s avec descriptions et
          prompts d’images cohérents.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {storyboard?.shots.length ? (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">
                {storyboard.shots.length} plan(s)
              </Badge>
              <Badge variant="outline">
                {formatDuration(storyboard.totalDurationMs)}
              </Badge>
              <Badge variant="outline">
                {storyboard.shots.filter((shot) => shot.imageAssetId).length}/
                {storyboard.shots.length} image(s)
              </Badge>
            </div>
            <div className="max-h-80 space-y-1.5 overflow-y-auto">
              {storyboard.shots.map((shot) => (
                <div key={shot.id} className="rounded-md border p-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-medium">
                      Plan #{shot.position}
                    </span>
                    <span className="text-muted-foreground">
                      {formatDuration(shot.startMs)} →{" "}
                      {formatDuration(shot.endMs)} (
                      {formatDuration(shot.durationMs)})
                    </span>
                    <Badge variant="outline">
                      {shot.sceneTitle ?? "Scène"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {shot.description.slice(0, 220)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucun storyboard pour cet épisode.
          </p>
        )}
        <EstimateBox
          durationLabel="5–20 s (déterministe, sans IA)"
          costLabel="0 €"
        >
          {storyboard?.shots.length ? storyboard.shots.length : estimatedImages}{" "}
          prompt(s) seront calculés localement.
        </EstimateBox>
        <ConfirmBox
          checked={confirmed}
          onChange={setConfirmed}
          label="Je confirme générer / mettre à jour le storyboard de l’épisode."
        />
        <Button disabled={busy || !confirmed} onClick={() => void generate()}>
          <SparklesIcon />
          {busy
            ? "Génération…"
            : storyboard?.shots.length
              ? "Regénérer le storyboard"
              : "Générer le storyboard"}
        </Button>
        {status ? (
          <p className="text-sm text-muted-foreground">{status}</p>
        ) : null}
        {error || api.error ? (
          <p
            className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
            role="alert"
          >
            {error ?? api.error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function WizardGenerationStep({
  project,
  episodeId,
  config,
  estimatedDurationMs,
  linesCount,
}: {
  project: Project
  episodeId: string
  config: WizardConfig
  estimatedDurationMs: number
  linesCount: number
}) {
  const storyboard = useStoryboard(episodeId)
  const voice = useVoiceProduction(episodeId)
  const soundtrack = useSoundtrack(episodeId)
  const [confirmVoice, setConfirmVoice] = useState(false)
  const [confirmImages, setConfirmImages] = useState(false)
  const [imageStatus, setImageStatus] = useState<string | null>(null)
  const [soundtrackStatus, setSoundtrackStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const shots = storyboard.storyboard?.shots ?? []
  const missingImages = shots.filter((shot) => !shot.imageAssetId).length

  async function generateVoice() {
    setError(null)
    try {
      const result = await voice.generate({
        voiceProfileId: config.voiceProfileId || null,
      })
      setImageStatus(null)
      if (result.failed) {
        setError(`${result.failed} ligne(s) en échec de synthèse vocale.`)
      }
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    }
  }

  async function generateImages() {
    setError(null)
    setImageStatus("Génération des images par lots de 3…")
    try {
      const result = await storyboard.generateImages({ force: false })
      setImageStatus(
        `${result.generated} générée(s), ${result.cached} en cache, ${result.failed} échec(s).`
      )
    } catch (cause) {
      setImageStatus(null)
      setError(getIpcErrorMessage(cause))
    }
  }

  async function applySoundtrack() {
    setError(null)
    setSoundtrackStatus("Application de la bande son…")
    try {
      if (config.soundtrackMode === "music") {
        if (!config.musicPath.trim()) {
          throw new Error("Renseignez un chemin de musique au cadrage.")
        }
        await soundtrack.importMusic(config.musicPath.trim(), true)
      } else {
        await soundtrack.update({ mode: config.soundtrackMode })
      }
      setSoundtrackStatus("Bande son configurée pour cet épisode.")
    } catch (cause) {
      setSoundtrackStatus(null)
      setError(getIpcErrorMessage(cause))
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>3. Génération</CardTitle>
          <CardDescription>
            Voix off (durées exactes), images du storyboard et bande son. Chaque
            action payante ou longue demande une confirmation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant="outline">{linesCount} ligne(s)</Badge>
            <Badge variant="outline">
              {voice.timings
                ? formatDuration(voice.timings.totalDurationMs)
                : formatDuration(estimatedDurationMs)}
            </Badge>
            <Badge variant="outline">{shots.length} plan(s)</Badge>
            <Badge variant={missingImages ? "outline" : "secondary"}>
              {missingImages} image(s) manquante(s)
            </Badge>
            <Badge variant="outline">
              {config.subtitlesEnabled
                ? "Sous-titres ACTIVÉS"
                : "Sous-titres désactivés"}
            </Badge>
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <MicIcon className="size-4" />
              Voix off
            </p>
            <EstimateBox
              durationLabel={`${Math.max(10, Math.round(linesCount * 2))} s`}
              costLabel="1 appel TTS par ligne (provider configuré)"
            >
              Profil :{" "}
              {project.voiceProfileId || config.voiceProfileId || "défaut"}
            </EstimateBox>
            <ConfirmBox
              checked={confirmVoice}
              onChange={setConfirmVoice}
              label="Je confirme lancer la synthèse vocale des lignes de l’épisode."
            />
            <Button
              size="sm"
              disabled={voice.generating || !confirmVoice || !linesCount}
              onClick={() => void generateVoice()}
            >
              <MicIcon />
              {voice.generating ? "Synthèse…" : "Générer la voix off"}
            </Button>
            {voice.result ? (
              <p className="text-xs text-muted-foreground">
                {voice.result.generated} générée(s), {voice.result.skipped} en
                cache, {voice.result.failed} échec(s).
              </p>
            ) : null}
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <ImagePlusIcon className="size-4" />
              Images du storyboard
            </p>
            <EstimateBox
              durationLabel={`${Math.max(8, Math.round(missingImages * 4))} s`}
              costLabel={`${missingImages} image(s) via provider image`}
            >
              Les lots de 3 sont repris depuis le cache en cas de relance.
            </EstimateBox>
            <ConfirmBox
              checked={confirmImages}
              onChange={setConfirmImages}
              label="Je confirme générer les images manquantes du storyboard."
            />
            <Button
              size="sm"
              disabled={!confirmImages || !shots.length}
              onClick={() => void generateImages()}
            >
              <ImagePlusIcon />
              Générer les images manquantes
            </Button>
            {imageStatus ? (
              <p className="text-xs text-muted-foreground">{imageStatus}</p>
            ) : null}
            {storyboard.episodeImages ? (
              <p className="text-xs text-muted-foreground">
                Dernier lot : {storyboard.episodeImages.generated} générée(s),{" "}
                {storyboard.episodeImages.cached} en cache,{" "}
                {storyboard.episodeImages.failed} échec(s).
              </p>
            ) : null}
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <MusicIcon className="size-4" />
              Bande son
            </p>
            <p className="text-xs text-muted-foreground">
              Mode : {config.soundtrackMode}
              {config.soundtrackMode === "music" && config.musicPath
                ? ` — ${config.musicPath}`
                : ""}
            </p>
            <Button
              size="sm"
              variant="outline"
              disabled={soundtrack.busy}
              onClick={() => void applySoundtrack()}
            >
              Appliquer la bande son
            </Button>
            {soundtrackStatus ? (
              <p className="text-xs text-muted-foreground">
                {soundtrackStatus}
              </p>
            ) : null}
            {soundtrack.settings ? (
              <p className="text-xs text-muted-foreground">
                Mode actuel : {soundtrack.settings.mode}
                {soundtrack.settings.assetId ? " (musique sélectionnée)" : ""}
              </p>
            ) : null}
          </div>

          {voice.error || storyboard.error || soundtrack.error || error ? (
            <p
              className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
              role="alert"
            >
              {error ?? voice.error ?? storyboard.error ?? soundtrack.error}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

export function WizardRenderStep({
  projectId,
  episodeId,
  config,
  estimatedDurationMs,
}: {
  projectId: string
  episodeId: string
  config: WizardConfig
  estimatedDurationMs: number
}) {
  const { platforms } = usePlatforms()
  const api = useRender(projectId, episodeId)
  const [confirmed, setConfirmed] = useState(false)
  const [includeSubtitles, setIncludeSubtitles] = useState(
    config.subtitlesEnabled
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [validateError, setValidateError] = useState<string | null>(null)
  const [validation, setValidation] = useState<Record<string, string>>({})

  const platformIds = config.platformId
    ? [config.platformId]
    : platforms.map((platform) => platform.id)
  const selectedPlatform =
    platforms.find((platform) => platform.id === config.platformId) ??
    platforms[0]

  async function start() {
    setBusy(true)
    setError(null)
    setStatus("Rendu ajouté à la file de tâches…")
    try {
      const job = await api.start({
        platformPresetIds: platformIds,
        includeSubtitles,
      })
      setStatus(`Job ${job.id.slice(0, 8)} en file (${job.status}).`)
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function validate(platformId: string) {
    setValidateError(null)
    try {
      const report = await api.validate(platformId)
      setValidation((current) => ({
        ...current,
        [platformId]: report.ok
          ? "QA OK"
          : `QA erreurs : ${report.errors.join(" ; ")}`,
      }))
    } catch (cause) {
      setValidateError(getIpcErrorMessage(cause))
    }
  }

  const latest = api.latestOutput

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>4. Rendu</CardTitle>
          <CardDescription>
            Export MP4 vertical H.264/AAC avec sous-titres ASS, mix audio et QA
            automatique. Le rendu est local.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant="outline">
              {selectedPlatform
                ? `${selectedPlatform.name} · ${selectedPlatform.width}×${selectedPlatform.height} · ${selectedPlatform.fps} fps`
                : "Plateforme par défaut"}
            </Badge>
            <Badge variant="outline">
              Durée ~ {formatDuration(estimatedDurationMs)}
            </Badge>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={includeSubtitles}
              onChange={(event) => setIncludeSubtitles(event.target.checked)}
            />
            Brûler les sous-titres ASS
          </label>
          <EstimateBox
            durationLabel={`${Math.max(
              10,
              Math.round((estimatedDurationMs / 1000) * 0.8)
            )} s (ffmpeg local)`}
            costLabel="0 € (aucun appel réseau)"
          >
            Sortie : out/&lt;ep&gt;-&lt;plateforme&gt;.mp4 + métadonnées + QA.
          </EstimateBox>
          <ConfirmBox
            checked={confirmed}
            onChange={setConfirmed}
            label="Je confirme lancer le rendu final de l’épisode."
          />
          <Button
            disabled={busy || !confirmed || !platformIds.length}
            onClick={() => void start()}
          >
            Lancer le rendu
          </Button>
          {status ? (
            <p className="text-sm text-muted-foreground">{status}</p>
          ) : null}
          {error || validateError || api.error ? (
            <p
              className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
              role="alert"
            >
              {error ?? validateError ?? api.error}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Suivi du rendu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <JobQueue
            projectId={projectId}
            episodeId={episodeId}
            title="File de tâches de l’épisode"
          />
          {latest ? (
            <div className="space-y-3">
              {latest.outputs.map((output) => (
                <div
                  key={output.platformId}
                  className="space-y-2 rounded-lg border p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{output.platformName}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      {output.relativePath}
                    </span>
                    <Badge variant={output.qa.ok ? "secondary" : "destructive"}>
                      {output.qa.ok ? "QA OK" : "QA erreurs"}
                    </Badge>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void validate(output.platformId)}
                    >
                      Revalider la QA
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatDuration(output.durationMs)} · {output.width}×
                    {output.height} · {output.fps} fps · {output.bitrateKbps}{" "}
                    kb/s
                  </p>
                  {validation[output.platformId] ? (
                    <p className="text-xs">{validation[output.platformId]}</p>
                  ) : null}
                  <RenderPreviewButton
                    episodeId={episodeId}
                    platformId={output.platformId}
                  />
                </div>
              ))}
              {latest.errors.length ? (
                <ul className="list-disc pl-5 text-xs text-destructive">
                  {latest.errors.map((entry) => (
                    <li key={`${entry.platformId}-${entry.message}`}>
                      {entry.platformId}: {entry.message}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Lancez le rendu pour suivre la progression, les logs et l’aperçu
              vidéo ici.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
