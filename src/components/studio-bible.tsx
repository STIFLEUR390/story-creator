"use client"

import { useState } from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"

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
import { useProjectBible } from "@/hooks/use-project-bible"
import { useStylePresets } from "@/hooks/use-style-presets"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import type {
  Character,
  Location,
  ProjectBible,
  UpdateProjectBibleInput,
} from "@/lib/ipc/types"

function SaveStatus({
  status,
  error,
}: {
  status: string | null
  error: string | null
}) {
  if (error) {
    return (
      <p className="text-xs text-destructive" role="alert">
        {error}
      </p>
    )
  }
  if (status) {
    return (
      <p className="text-xs text-emerald-700 dark:text-emerald-400">{status}</p>
    )
  }
  return null
}

function BibleProjectFields({
  bible,
  styleOptions,
  onUpdate,
  onPromptsChanged,
}: {
  bible: ProjectBible
  styleOptions: { id: string; name: string }[]
  onUpdate: (input: UpdateProjectBibleInput) => Promise<ProjectBible>
  onPromptsChanged?: () => void
}) {
  const [tone, setTone] = useState(bible.project.tone ?? "")
  const [era, setEra] = useState(bible.project.era ?? "")
  const [palette, setPalette] = useState(bible.project.palette ?? "")
  const [stylePresetId, setStylePresetId] = useState(
    bible.project.stylePresetId ?? ""
  )
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function save(input: UpdateProjectBibleInput) {
    setError(null)
    setStatus("Sauvegarde…")
    try {
      await onUpdate(input)
      setStatus("Enregistré — prompts mis à jour, images obsolètes signalées")
      onPromptsChanged?.()
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bible du projet</CardTitle>
        <CardDescription>
          Ton, époque, palette et style sont injectés dans les prompts LLM et
          images. Toute modification met à jour les prompts concernés et signale
          les images à regénérer.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="bible-tone">Ton narratif</Label>
            <Input
              id="bible-tone"
              value={tone}
              onChange={(event) => setTone(event.target.value)}
              onBlur={() => {
                if (tone !== (bible.project.tone ?? "")) void save({ tone })
              }}
              placeholder="Conte oral chaleureux, suspense…"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bible-era">Époque</Label>
            <Input
              id="bible-era"
              value={era}
              onChange={(event) => setEra(event.target.value)}
              onBlur={() => {
                if (era !== (bible.project.era ?? "")) void save({ era })
              }}
              placeholder="Afrique précoloniale, ère moderne…"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bible-palette">Palette</Label>
            <Input
              id="bible-palette"
              value={palette}
              onChange={(event) => setPalette(event.target.value)}
              onBlur={() => {
                if (palette !== (bible.project.palette ?? ""))
                  void save({ palette })
              }}
              placeholder="Or, indigo, terre cuite…"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bible-style">Style visuel</Label>
            <select
              id="bible-style"
              value={stylePresetId}
              onChange={(event) => {
                const value = event.target.value
                setStylePresetId(value)
                void save({ stylePresetId: value })
              }}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              <option value="">Style par défaut</option>
              {styleOptions.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <SaveStatus status={status} error={error} />
      </CardContent>
    </Card>
  )
}

function CharacterEditor({
  character,
  onUpdate,
  onDelete,
  onPromptsChanged,
}: {
  character: Character
  onUpdate: (
    id: string,
    input: {
      name?: string | null
      description?: string | null
      visualMarkers?: string | null
    }
  ) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onPromptsChanged?: () => void
}) {
  const [name, setName] = useState(character.name)
  const [description, setDescription] = useState(character.description ?? "")
  const [visualMarkers, setVisualMarkers] = useState(
    character.visualMarkers ?? ""
  )
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function save(input: {
    name?: string | null
    description?: string | null
    visualMarkers?: string | null
  }) {
    setError(null)
    setStatus("Sauvegarde…")
    try {
      await onUpdate(character.id, input)
      setStatus("Enregistré")
      onPromptsChanged?.()
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    }
  }

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Fiche personnage
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Supprimer ${character.name}`}
          onClick={() => {
            if (
              window.confirm(`Supprimer le personnage « ${character.name} » ?`)
            ) {
              void onDelete(character.id).then(() => onPromptsChanged?.())
            }
          }}
        >
          <Trash2Icon />
        </Button>
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor={`char-name-${character.id}`}>Nom</Label>
          <Input
            id={`char-name-${character.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => {
              if (name.trim() && name !== character.name) void save({ name })
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`char-desc-${character.id}`}>Description</Label>
          <Input
            id={`char-desc-${character.id}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            onBlur={() => {
              if (description !== (character.description ?? ""))
                void save({ description })
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`char-markers-${character.id}`}>
            Marqueurs physiques / tenue
          </Label>
          <Input
            id={`char-markers-${character.id}`}
            value={visualMarkers}
            onChange={(event) => setVisualMarkers(event.target.value)}
            onBlur={() => {
              if (visualMarkers !== (character.visualMarkers ?? ""))
                void save({ visualMarkers })
            }}
          />
        </div>
      </div>
      <SaveStatus status={status} error={error} />
    </div>
  )
}

function LocationEditor({
  location,
  onUpdate,
  onDelete,
  onPromptsChanged,
}: {
  location: Location
  onUpdate: (
    id: string,
    input: {
      name?: string | null
      description?: string | null
      visualMarkers?: string | null
    }
  ) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onPromptsChanged?: () => void
}) {
  const [name, setName] = useState(location.name)
  const [description, setDescription] = useState(location.description ?? "")
  const [visualMarkers, setVisualMarkers] = useState(
    location.visualMarkers ?? ""
  )
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function save(input: {
    name?: string | null
    description?: string | null
    visualMarkers?: string | null
  }) {
    setError(null)
    setStatus("Sauvegarde…")
    try {
      await onUpdate(location.id, input)
      setStatus("Enregistré")
      onPromptsChanged?.()
    } catch (cause) {
      setStatus(null)
      setError(getIpcErrorMessage(cause))
    }
  }

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Fiche lieu
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Supprimer ${location.name}`}
          onClick={() => {
            if (window.confirm(`Supprimer le lieu « ${location.name} » ?`)) {
              void onDelete(location.id).then(() => onPromptsChanged?.())
            }
          }}
        >
          <Trash2Icon />
        </Button>
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor={`loc-name-${location.id}`}>Nom</Label>
          <Input
            id={`loc-name-${location.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => {
              if (name.trim() && name !== location.name) void save({ name })
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`loc-desc-${location.id}`}>Description</Label>
          <Input
            id={`loc-desc-${location.id}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            onBlur={() => {
              if (description !== (location.description ?? ""))
                void save({ description })
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`loc-markers-${location.id}`}>
            Marqueurs visuels
          </Label>
          <Input
            id={`loc-markers-${location.id}`}
            value={visualMarkers}
            onChange={(event) => setVisualMarkers(event.target.value)}
            onBlur={() => {
              if (visualMarkers !== (location.visualMarkers ?? ""))
                void save({ visualMarkers })
            }}
          />
        </div>
      </div>
      <SaveStatus status={status} error={error} />
    </div>
  )
}

export function StudioBible({
  projectId,
  onPromptsChanged,
}: {
  projectId: string
  onPromptsChanged?: () => void
}) {
  const {
    bible,
    loading,
    error,
    refresh,
    updateBible,
    createCharacter,
    updateCharacter,
    deleteCharacter,
    createLocation,
    updateLocation,
    deleteLocation,
  } = useProjectBible(projectId)
  const { styles } = useStylePresets()
  const [newCharacterName, setNewCharacterName] = useState("")
  const [newCharacterMarkers, setNewCharacterMarkers] = useState("")
  const [newLocationName, setNewLocationName] = useState("")
  const [newLocationMarkers, setNewLocationMarkers] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)

  if (loading && !bible) {
    return (
      <p className="text-sm text-muted-foreground">Chargement de la bible…</p>
    )
  }
  if (!bible) {
    return (
      <div className="space-y-2">
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <Button variant="outline" size="sm" onClick={() => void refresh()}>
          Réessayer
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <BibleProjectFields
        key={`${bible.project.id}-${bible.project.updatedAt}`}
        bible={bible}
        styleOptions={styles.map((style) => ({
          id: style.id,
          name: style.name,
        }))}
        onUpdate={async (input) => {
          const next = await updateBible(input)
          await refresh()
          return next
        }}
        onPromptsChanged={onPromptsChanged}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Personnages
              <Badge variant="outline">{bible.characters.length}</Badge>
            </CardTitle>
            <CardDescription>
              Descriptions et marqueurs stables réutilisés dans chaque prompt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {bible.characters.map((character) => (
              <CharacterEditor
                key={`${character.id}-${character.updatedAt}-${character.name}-${character.description ?? ""}-${character.visualMarkers ?? ""}`}
                character={character}
                onUpdate={updateCharacter}
                onDelete={deleteCharacter}
                onPromptsChanged={onPromptsChanged}
              />
            ))}
            {!bible.characters.length ? (
              <p className="text-sm text-muted-foreground">
                Aucun personnage dans la bible.
              </p>
            ) : null}
            <div className="space-y-2 rounded-lg border border-dashed p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Ajouter un personnage
              </p>
              <div className="grid gap-2 md:grid-cols-2">
                <Input
                  aria-label="Nom du nouveau personnage"
                  placeholder="Nom"
                  value={newCharacterName}
                  onChange={(event) => setNewCharacterName(event.target.value)}
                />
                <Input
                  aria-label="Marqueurs du nouveau personnage"
                  placeholder="Marqueurs visuels / tenue"
                  value={newCharacterMarkers}
                  onChange={(event) =>
                    setNewCharacterMarkers(event.target.value)
                  }
                />
              </div>
              <Button
                size="sm"
                disabled={!newCharacterName.trim()}
                onClick={() => {
                  setActionError(null)
                  void createCharacter({
                    projectId,
                    name: newCharacterName,
                    visualMarkers: newCharacterMarkers,
                  })
                    .then(() => {
                      setNewCharacterName("")
                      setNewCharacterMarkers("")
                      onPromptsChanged?.()
                    })
                    .catch((cause) => setActionError(getIpcErrorMessage(cause)))
                }}
              >
                <PlusIcon />
                Ajouter le personnage
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Lieux
              <Badge variant="outline">{bible.locations.length}</Badge>
            </CardTitle>
            <CardDescription>
              Décors récurrents injectés automatiquement dans les prompts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {bible.locations.map((location) => (
              <LocationEditor
                key={`${location.id}-${location.updatedAt}-${location.name}-${location.description ?? ""}-${location.visualMarkers ?? ""}`}
                location={location}
                onUpdate={async (id, input) => {
                  await updateLocation(id, input)
                }}
                onDelete={deleteLocation}
                onPromptsChanged={onPromptsChanged}
              />
            ))}
            {!bible.locations.length ? (
              <p className="text-sm text-muted-foreground">
                Aucun lieu dans la bible.
              </p>
            ) : null}
            <div className="space-y-2 rounded-lg border border-dashed p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Ajouter un lieu
              </p>
              <div className="grid gap-2 md:grid-cols-2">
                <Input
                  aria-label="Nom du nouveau lieu"
                  placeholder="Nom"
                  value={newLocationName}
                  onChange={(event) => setNewLocationName(event.target.value)}
                />
                <Input
                  aria-label="Marqueurs du nouveau lieu"
                  placeholder="Marqueurs visuels"
                  value={newLocationMarkers}
                  onChange={(event) =>
                    setNewLocationMarkers(event.target.value)
                  }
                />
              </div>
              <Button
                size="sm"
                disabled={!newLocationName.trim()}
                onClick={() => {
                  setActionError(null)
                  void createLocation({
                    projectId,
                    name: newLocationName,
                    visualMarkers: newLocationMarkers,
                  })
                    .then(() => {
                      setNewLocationName("")
                      setNewLocationMarkers("")
                      onPromptsChanged?.()
                    })
                    .catch((cause) => setActionError(getIpcErrorMessage(cause)))
                }}
              >
                <PlusIcon />
                Ajouter le lieu
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      {actionError ? (
        <p className="text-sm text-destructive" role="alert">
          {actionError}
        </p>
      ) : null}
    </div>
  )
}
