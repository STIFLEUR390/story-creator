"use client"

import { useState, type ChangeEvent } from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  FolderOpenIcon,
  SettingsIcon,
  UploadIcon,
} from "lucide-react"

import {
  WizardGenerationStep,
  WizardRenderStep,
  WizardScriptStep,
  WizardStoryboardStep,
  type WizardConfig,
} from "@/components/wizard-episode-steps"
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
import { usePlatforms } from "@/hooks/use-platforms"
import { useScriptEditor } from "@/hooks/use-script-editor"
import { useStylePresets } from "@/hooks/use-style-presets"
import { useVoiceProfiles } from "@/hooks/use-voice-profiles"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { pickFile, pickTextFile } from "@/lib/ipc/dialog"
import { updateProjectAnimation } from "@/lib/ipc/platform"
import { createProject, updateProject } from "@/lib/ipc/projects"
import type { Project } from "@/lib/ipc/types"
import { useIsTauri } from "@/lib/tauri"
import { cn } from "@/lib/utils"

const STEPS = [
  { id: 0, title: "Cadrage" },
  { id: 1, title: "Scénario" },
  { id: 2, title: "Storyboard" },
  { id: 3, title: "Génération" },
  { id: 4, title: "Rendu" },
]

const textareaClassName =
  "min-h-36 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function WizardStepper({
  step,
  onSelect,
}: {
  step: number
  onSelect: (step: number) => void
}) {
  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label="Étapes">
      {STEPS.map((entry) => {
        const done = entry.id < step
        const current = entry.id === step
        return (
          <li key={entry.id} className="flex items-center gap-2">
            <button
              type="button"
              disabled={!done}
              onClick={() => done && onSelect(entry.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                current && "border-primary bg-primary text-primary-foreground",
                done && "border-primary/40 text-foreground hover:bg-muted",
                !current && !done && "text-muted-foreground"
              )}
              aria-current={current ? "step" : undefined}
            >
              <span className="flex size-4 items-center justify-center rounded-full border text-[10px]">
                {done ? <CheckIcon className="size-3" /> : entry.id + 1}
              </span>
              {entry.title}
            </button>
            {entry.id < STEPS.length - 1 ? (
              <span className="h-px w-3 bg-border" aria-hidden />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

function WizardCadrage({
  initialProject,
  initialConfig,
  onDone,
}: {
  initialProject?: Project | null
  initialConfig?: WizardConfig | null
  onDone: (project: Project, config: WizardConfig) => void
}) {
  const tauri = useIsTauri()
  const { platforms, animations } = usePlatforms()
  const { styles } = useStylePresets()
  const { profiles } = useVoiceProfiles()
  const [name, setName] = useState(initialProject?.name ?? "")
  const [description, setDescription] = useState(
    initialProject?.description ?? ""
  )
  const [sourceText, setSourceText] = useState(initialProject?.sourceText ?? "")
  const [importedFileName, setImportedFileName] = useState<string | null>(null)
  const [platformId, setPlatformId] = useState(initialConfig?.platformId ?? "")
  const [styleId, setStyleId] = useState(initialConfig?.styleId ?? "")
  const [voiceId, setVoiceId] = useState(initialConfig?.voiceProfileId ?? "")
  const [animationId, setAnimationId] = useState(
    initialConfig?.animationPresetId ?? ""
  )
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(
    initialConfig?.subtitlesEnabled ?? true
  )
  const [soundtrackMode, setSoundtrackMode] = useState<
    WizardConfig["soundtrackMode"]
  >(initialConfig?.soundtrackMode ?? "synth")
  const [musicPath, setMusicPath] = useState(initialConfig?.musicPath ?? "")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const globalProfiles = profiles.filter(
    (profile) =>
      profile.projectId === null ||
      (initialProject ? profile.projectId === initialProject.id : false)
  )
  const selectableProfiles = globalProfiles.length ? globalProfiles : profiles
  const effectivePlatformId =
    platformId || initialConfig?.platformId || platforms[0]?.id || ""
  const effectiveStyleId =
    styleId ||
    initialConfig?.styleId ||
    styles.find((style) => style.isBuiltin)?.id ||
    styles[0]?.id ||
    ""
  const effectiveVoiceId =
    voiceId || initialConfig?.voiceProfileId || selectableProfiles[0]?.id || ""
  const effectiveAnimationId =
    animationId || initialConfig?.animationPresetId || animations[0]?.id || ""

  const selectedPlatform = platforms.find(
    (platform) => platform.id === effectivePlatformId
  )
  const words = sourceText.trim()
    ? sourceText.trim().split(/\s+/).filter(Boolean).length
    : 0
  const estimatedEpisodes = Math.min(20, Math.max(1, Math.round(words / 300)))
  const estimatedMinutes = Math.max(0.5, words / 150)
  const estimatedImages = Math.max(1, Math.ceil((estimatedMinutes * 60) / 3.6))

  async function handleFileImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setError(null)
    if (file.size > 1_500_000) {
      setError("Fichier texte trop volumineux (max 1,5 Mo)")
      return
    }
    try {
      const text = await file.text()
      setSourceText(text)
      setImportedFileName(file.name)
      if (!name.trim()) {
        setName(file.name.replace(/\.[^.]+$/, ""))
      }
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      event.target.value = ""
    }
  }

  async function handleDesktopTextPick() {
    setError(null)
    try {
      const selection = await pickTextFile()
      if (!selection) return
      setSourceText(selection.content)
      setImportedFileName(selection.name)
      if (!name.trim()) {
        setName(selection.name.replace(/\.[^.]+$/, ""))
      }
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    }
  }

  async function handleMusicPick() {
    setError(null)
    try {
      const selected = await pickFile("audio")
      if (selected) setMusicPath(selected)
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    }
  }

  async function handleContinue() {
    setBusy(true)
    setError(null)
    try {
      if (!name.trim()) {
        throw new Error("Donnez un nom au projet.")
      }
      if (!sourceText.trim()) {
        throw new Error("Ajoutez le texte source du conte.")
      }
      if (soundtrackMode === "music" && !musicPath.trim()) {
        throw new Error(
          "Indiquez le chemin de la musique ou choisissez une autre option."
        )
      }
      let project = initialProject ?? null
      if (!project) {
        project = await createProject({
          name: name.trim(),
          description: description.trim() || null,
          language: "fr",
          sourceText: sourceText.trim(),
        })
      } else {
        project = await updateProject(project.id, {
          name: name.trim(),
          description: description.trim(),
          language: "fr",
          sourceText: sourceText.trim(),
        })
      }
      project = await updateProject(project.id, {
        stylePresetId: effectiveStyleId || null,
        platformPresetId: effectivePlatformId || null,
        voiceProfileId: effectiveVoiceId || null,
      })
      if (effectiveAnimationId) {
        await updateProjectAnimation(project.id, {
          animationPresetId: effectiveAnimationId,
        })
      }
      onDone(project, {
        platformId: effectivePlatformId,
        styleId: effectiveStyleId,
        voiceProfileId: effectiveVoiceId,
        animationPresetId: effectiveAnimationId,
        subtitlesEnabled,
        soundtrackMode,
        musicPath: musicPath.trim(),
      })
    } catch (cause) {
      setError(getIpcErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Cadrage du projet</CardTitle>
          <CardDescription>
            Choisissez la plateforme, le format, le style, les sous-titres, la
            musique et la voix avant de lancer les générations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="wizard-name">Nom du projet</Label>
              <Input
                id="wizard-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Le baobab magique"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wizard-description">
                Description (optionnel)
              </Label>
              <Input
                id="wizard-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Conte oral pour enfants"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="wizard-source">Texte source</Label>
              {tauri ? (
                <Button
                  variant="outline"
                  size="xs"
                  type="button"
                  onClick={() => void handleDesktopTextPick()}
                >
                  <UploadIcon />
                  Choisir un fichier texte
                </Button>
              ) : (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium hover:bg-muted">
                  <UploadIcon className="size-3.5" />
                  Importer un fichier texte
                  <input
                    type="file"
                    accept=".txt,.md,.markdown,text/plain,text/markdown"
                    className="sr-only"
                    onChange={(event) => void handleFileImport(event)}
                  />
                </label>
              )}
            </div>
            <textarea
              id="wizard-source"
              value={sourceText}
              onChange={(event) => setSourceText(event.target.value)}
              className={textareaClassName}
              placeholder="Collez ici le conte à adapter…"
            />
            {importedFileName ? (
              <p className="text-xs text-muted-foreground">
                Fichier importé : {importedFileName} ({sourceText.length}{" "}
                caractères)
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="wizard-platform">Plateforme / format</Label>
              <select
                id="wizard-platform"
                value={effectivePlatformId}
                onChange={(event) => setPlatformId(event.target.value)}
                className={selectClassName}
              >
                {platforms.map((platform) => (
                  <option key={platform.id} value={platform.id}>
                    {platform.name} · {platform.aspectRatio} · {platform.width}×
                    {platform.height}
                  </option>
                ))}
              </select>
              {selectedPlatform ? (
                <p className="text-xs text-muted-foreground">
                  {selectedPlatform.fps} fps · {selectedPlatform.bitrateKbps}{" "}
                  kb/s · durée cible {selectedPlatform.minDurationS}–
                  {selectedPlatform.maxDurationS} s
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wizard-style">Style visuel</Label>
              <select
                id="wizard-style"
                value={effectiveStyleId}
                onChange={(event) => setStyleId(event.target.value)}
                className={selectClassName}
              >
                {styles.map((style) => (
                  <option key={style.id} value={style.id}>
                    {style.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wizard-animation">Animations / transitions</Label>
              <select
                id="wizard-animation"
                value={effectiveAnimationId}
                onChange={(event) => setAnimationId(event.target.value)}
                className={selectClassName}
              >
                {animations.map((animation) => (
                  <option key={animation.id} value={animation.id}>
                    {animation.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wizard-voice">Voix off</Label>
              <select
                id="wizard-voice"
                value={effectiveVoiceId}
                onChange={(event) => setVoiceId(event.target.value)}
                className={selectClassName}
              >
                {!selectableProfiles.length ? (
                  <option value="">Aucun profil de voix</option>
                ) : null}
                {selectableProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name} ({profile.voice ?? profile.model ?? "auto"})
                    {profile.providerId === "local-piper"
                      ? " — hors ligne, 0 €"
                      : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wizard-soundtrack">Musique / bande son</Label>
              <select
                id="wizard-soundtrack"
                value={soundtrackMode}
                onChange={(event) =>
                  setSoundtrackMode(
                    event.target.value as WizardConfig["soundtrackMode"]
                  )
                }
                className={selectClassName}
              >
                <option value="none">Voix seule</option>
                <option value="synth">Nappe synthétique</option>
                <option value="music">Musique importée</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Sous-titres ASS</Label>
              <label className="flex h-8 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={subtitlesEnabled}
                  onChange={(event) =>
                    setSubtitlesEnabled(event.target.checked)
                  }
                />
                Brûler les sous-titres au rendu
              </label>
            </div>
          </div>

          {soundtrackMode === "music" ? (
            <div className="space-y-1.5">
              <Label htmlFor="wizard-music-path">
                Chemin de la musique (MP3/WAV/OGG/FLAC/M4A)
              </Label>
              <div className="flex gap-2">
                <Input
                  id="wizard-music-path"
                  value={musicPath}
                  onChange={(event) => setMusicPath(event.target.value)}
                  className="font-mono"
                  placeholder="/chemin/vers/musique.mp3"
                />
                {tauri ? (
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => void handleMusicPick()}
                  >
                    Choisir…
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="rounded-lg border bg-muted/30 p-3 text-xs">
            <p className="font-medium">Estimations avant génération</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
              <span>{words} mots</span>
              <span>~{estimatedEpisodes} épisode(s)</span>
              <span>~{estimatedMinutes.toFixed(1)} min de narration</span>
              <span>~{estimatedImages} image(s)</span>
              <span>
                Voix :{" "}
                {selectableProfiles.find(
                  (profile) => profile.id === effectiveVoiceId
                )?.providerId === "local-piper"
                  ? "locale hors ligne (0 €)"
                  : "1 appel TTS cloud par ligne"}
              </span>
              <span>Rendu : local (0 €)</span>
            </div>
            <p className="mt-1 text-muted-foreground">
              Le coût réel des appels LLM/image/TTS dépend du fournisseur
              configuré dans Réglages. Chaque étape payante demandera une
              confirmation.
            </p>
          </div>

          {error ? (
            <p
              className="rounded-md bg-destructive/10 p-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          <Button disabled={busy} onClick={() => void handleContinue()}>
            {initialProject
              ? "Mettre à jour le cadrage"
              : "Créer le projet et continuer"}
            <ArrowRightIcon />
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function WizardProjectSteps({
  project,
  config,
  step,
  onStepChange,
  onBackToCadrage,
}: {
  project: Project
  config: WizardConfig
  step: number
  onStepChange: (step: number) => void
  onBackToCadrage: () => void
}) {
  const script = useScriptEditor(project.id)
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(
    null
  )
  const episodes = script.manifest?.episodes ?? []
  const activeEpisode =
    episodes.find((episode) => episode.id === selectedEpisodeId) ??
    episodes[0] ??
    null
  const estimatedDurationMs = activeEpisode
    ? activeEpisode.scenes.reduce(
        (total, scene) =>
          total + scene.lines.reduce((sum, line) => sum + line.durationMs, 0),
        0
      )
    : 0
  const linesCount = activeEpisode
    ? activeEpisode.scenes.reduce(
        (total, scene) => total + scene.lines.length,
        0
      )
    : 0

  return (
    <div className="space-y-4">
      {step >= 2 ? (
        <Card>
          <CardContent className="flex flex-wrap items-end gap-3 py-4">
            <div className="min-w-64 flex-1 space-y-1.5">
              <Label htmlFor="wizard-episode">Épisode à produire</Label>
              <select
                id="wizard-episode"
                value={activeEpisode?.id ?? ""}
                onChange={(event) => setSelectedEpisodeId(event.target.value)}
                className={selectClassName}
              >
                {!episodes.length ? (
                  <option value="">Aucun épisode — découpez le récit</option>
                ) : null}
                {episodes.map((episode) => (
                  <option key={episode.id} value={episode.id}>
                    Épisode {episode.number} — {episode.title}
                  </option>
                ))}
              </select>
            </div>
            {activeEpisode ? (
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{linesCount} ligne(s)</Badge>
                <Badge variant="outline">
                  {Math.round(estimatedDurationMs / 1000)} s estimées
                </Badge>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {step === 1 ? (
        <WizardScriptStep project={project} actions={script} />
      ) : null}
      {step === 2 && activeEpisode ? (
        <WizardStoryboardStep
          key={activeEpisode.id}
          episodeId={activeEpisode.id}
          estimatedDurationMs={estimatedDurationMs}
        />
      ) : null}
      {step === 3 && activeEpisode ? (
        <WizardGenerationStep
          key={activeEpisode.id}
          project={project}
          episodeId={activeEpisode.id}
          config={config}
          estimatedDurationMs={estimatedDurationMs}
          linesCount={linesCount}
        />
      ) : null}
      {step === 4 && activeEpisode ? (
        <WizardRenderStep
          key={activeEpisode.id}
          projectId={project.id}
          episodeId={activeEpisode.id}
          config={config}
          estimatedDurationMs={estimatedDurationMs}
        />
      ) : null}
      {step >= 2 && !activeEpisode ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Découpez d’abord le récit à l’étape Scénario pour obtenir un
            épisode.
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={() => {
            if (step === 1) onBackToCadrage()
            else onStepChange(step - 1)
          }}
        >
          <ArrowLeftIcon />
          Précédent
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            render={<a href={`/studio?project=${project.id}`} />}
          >
            <FolderOpenIcon />
            Ouvrir dans le Studio
          </Button>
          {step < 4 ? (
            <Button onClick={() => onStepChange(step + 1)}>
              Continuer
              <ArrowRightIcon />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function CreationWizard() {
  const [step, setStep] = useState(0)
  const [project, setProject] = useState<Project | null>(null)
  const [config, setConfig] = useState<WizardConfig | null>(null)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">
            Assistant de création
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Cadrage → scénario → storyboard → génération → rendu, sans quitter
            l’assistant.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<a href="/" />}>
            <ArrowLeftIcon />
            Mes projets
          </Button>
          <Button variant="outline" size="sm" render={<a href="/settings" />}>
            <SettingsIcon />
            Réglages
          </Button>
        </div>
      </div>

      <WizardStepper
        step={step}
        onSelect={(nextStep) => {
          if (nextStep < step) setStep(nextStep)
        }}
      />

      {step === 0 ? (
        <WizardCadrage
          initialProject={project}
          initialConfig={config}
          onDone={(nextProject, nextConfig) => {
            setProject(nextProject)
            setConfig(nextConfig)
            setStep(1)
          }}
        />
      ) : null}
      {step > 0 && project && config ? (
        <WizardProjectSteps
          project={project}
          config={config}
          step={step}
          onStepChange={setStep}
          onBackToCadrage={() => setStep(0)}
        />
      ) : null}
    </div>
  )
}
