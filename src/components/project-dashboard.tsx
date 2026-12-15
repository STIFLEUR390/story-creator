"use client"

import { useEffect, useMemo, useState, type ChangeEvent } from "react"
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CopyIcon,
  FilmIcon,
  FolderOpenIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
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
import { useProjectOverview } from "@/hooks/use-project-overview"
import { getIpcErrorMessage } from "@/lib/ipc/client"
import { pickFile, pickTextFile, saveFile } from "@/lib/ipc/dialog"
import { getMediaPreview } from "@/lib/ipc/library"
import { exportProjectZip } from "@/lib/ipc/projects"
import type { Project, ProjectOverview } from "@/lib/ipc/types"
import { useIsTauri } from "@/lib/tauri"

const textareaClassName =
  "min-h-28 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

const selectClassName =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

type ProjectFilter = "active" | "archived" | "all"

function ProjectCover({ overview }: { overview: ProjectOverview }) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    const assetId = overview.coverAssetId
    if (!assetId) {
      return
    }
    let active = true
    getMediaPreview(assetId)
      .then((preview) => {
        if (active) setSrc(preview.dataUrl)
      })
      .catch(() => {
        if (active) setSrc(null)
      })
    return () => {
      active = false
    }
  }, [overview.coverAssetId])

  return (
    <div className="flex aspect-[9/12] w-full items-center justify-center overflow-hidden rounded-t-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-amber-900">
      {src ? (
        <img
          src={src}
          alt={`Jaquette de ${overview.project.name}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <FilmIcon className="size-10 text-white/50" />
      )}
    </div>
  )
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)
}

function statusVariant(statusCode: string) {
  if (statusCode === "rendered" || statusCode === "ready") return "secondary"
  if (statusCode === "images_missing" || statusCode === "storyboard_pending") {
    return "outline"
  }
  return "outline"
}

function ProjectCard({
  overview,
  busy,
  onDuplicate,
  onDelete,
  onArchive,
  onExport,
}: {
  overview: ProjectOverview
  busy: boolean
  onDuplicate: (project: Project) => Promise<void>
  onDelete: (project: Project) => Promise<void>
  onArchive: (project: Project, archived: boolean) => Promise<void>
  onExport: (project: Project) => Promise<void>
}) {
  const { project } = overview
  return (
    <Card className="overflow-hidden">
      <ProjectCover overview={overview} />
      <CardHeader className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="truncate">{project.name}</CardTitle>
            <CardDescription className="mt-1 line-clamp-2">
              {project.description?.trim() ||
                project.sourceText?.trim()?.slice(0, 140) ||
                "Projet sans texte source"}
            </CardDescription>
          </div>
          <Badge variant={statusVariant(overview.statusCode)}>
            {overview.status}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-1">
          {overview.platformNames.map((name) => (
            <Badge key={name} variant="outline">
              {name}
            </Badge>
          ))}
          <Badge variant="outline">{project.language}</Badge>
          {project.isArchived ? <Badge variant="outline">Archivé</Badge> : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <dl className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
          <div>
            <dt className="inline">Épisodes : </dt>
            <dd className="inline font-mono text-foreground">
              {overview.episodesCount}
            </dd>
          </div>
          <div>
            <dt className="inline">Scènes : </dt>
            <dd className="inline font-mono text-foreground">
              {overview.scenesCount}
            </dd>
          </div>
          <div>
            <dt className="inline">Lignes : </dt>
            <dd className="inline font-mono text-foreground">
              {overview.linesCount}
            </dd>
          </div>
          <div>
            <dt className="inline">Images : </dt>
            <dd className="inline font-mono text-foreground">
              {overview.imagesCount}/{overview.shotsCount}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="inline">Modifié le : </dt>
            <dd className="inline text-foreground">
              {formatDate(project.updatedAt)}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            render={<a href={`/studio?project=${project.id}`} />}
          >
            <FolderOpenIcon />
            Ouvrir
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant="outline"
            size="xs"
            disabled={busy}
            onClick={() => void onDuplicate(project)}
          >
            <CopyIcon />
            Dupliquer
          </Button>
          <Button
            variant="outline"
            size="xs"
            disabled={busy}
            onClick={() => void onArchive(project, !project.isArchived)}
          >
            {project.isArchived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            {project.isArchived ? "Désarchiver" : "Archiver"}
          </Button>
          <Button
            variant="outline"
            size="xs"
            disabled={busy}
            onClick={() => void onExport(project)}
          >
            <UploadIcon />
            Exporter
          </Button>
          <Button
            variant="destructive"
            size="xs"
            disabled={busy}
            onClick={() => void onDelete(project)}
          >
            <Trash2Icon />
            Supprimer
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function ProjectDashboard() {
  const tauri = useIsTauri()
  const {
    overviews,
    loading,
    error,
    refresh,
    createProject,
    duplicateProject,
    deleteProject,
    archiveProject,
    importZip,
  } = useProjectOverview()
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<ProjectFilter>("active")
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [sourceText, setSourceText] = useState("")
  const [importedFileName, setImportedFileName] = useState<string | null>(null)
  const [zipPath, setZipPath] = useState("")
  const [creating, setCreating] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const activeCount = overviews.filter(
    (entry) => !entry.project.isArchived
  ).length
  const archivedCount = overviews.length - activeCount

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return overviews.filter((entry) => {
      if (filter === "active" && entry.project.isArchived) return false
      if (filter === "archived" && !entry.project.isArchived) return false
      if (!query) return true
      return (
        entry.project.name.toLowerCase().includes(query) ||
        (entry.project.description ?? "").toLowerCase().includes(query) ||
        (entry.project.sourceText ?? "").toLowerCase().includes(query)
      )
    })
  }, [filter, overviews, search])

  async function handleFileImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setActionError(null)
    if (file.size > 1_500_000) {
      setActionError("Fichier texte trop volumineux (max 1,5 Mo)")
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
      setActionError(getIpcErrorMessage(cause))
    } finally {
      event.target.value = ""
    }
  }

  async function handleDesktopTextPick() {
    setActionError(null)
    try {
      const selection = await pickTextFile()
      if (!selection) return
      setSourceText(selection.content)
      setImportedFileName(selection.name)
      if (!name.trim()) {
        setName(selection.name.replace(/\.[^.]+$/, ""))
      }
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    }
  }

  async function handleDesktopZipPick() {
    setActionError(null)
    try {
      const selected = await pickFile("archive")
      if (selected) setZipPath(selected)
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    }
  }

  async function handleExport(project: Project) {
    setBusyId(project.id)
    setActionError(null)
    setStatus(null)
    try {
      const destination = await saveFile("archive", `${project.name}.zip`)
      if (!destination) return
      await exportProjectZip(project.id, destination)
      setStatus(`Projet exporté : ${destination}`)
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    } finally {
      setBusyId(null)
    }
  }

  async function handleCreate() {
    setCreating(true)
    setActionError(null)
    setStatus(null)
    try {
      const project = await createProject({
        name,
        description: description.trim() || null,
        sourceText: sourceText.trim() || null,
      })
      setName("")
      setDescription("")
      setSourceText("")
      setImportedFileName(null)
      setShowCreate(false)
      setStatus(`Projet « ${project.name} » créé.`)
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    } finally {
      setCreating(false)
    }
  }

  async function handleZipImport() {
    if (!zipPath.trim()) return
    setCreating(true)
    setActionError(null)
    setStatus(null)
    try {
      const project = await importZip(zipPath.trim())
      setZipPath("")
      setStatus(`Projet importé : « ${project.name} ».`)
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    } finally {
      setCreating(false)
    }
  }

  async function handleAction(
    project: Project,
    action: () => Promise<unknown>,
    successMessage: string
  ) {
    setBusyId(project.id)
    setActionError(null)
    setStatus(null)
    try {
      await action()
      setStatus(successMessage)
    } catch (cause) {
      setActionError(getIpcErrorMessage(cause))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-semibold">
            <img
              src="/logo.png"
              alt=""
              width={32}
              height={32}
              className="size-8 rounded-lg"
            />
            Mes projets
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gérez vos contes et créez des vidéos verticales de bout en bout.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => setShowCreate((current) => !current)}
          >
            <PlusIcon />
            Nouveau projet
          </Button>
          <Button variant="outline" size="sm" render={<a href="/wizard" />}>
            <SparklesIcon />
            Assistant de création
          </Button>
          <Button variant="outline" size="sm" render={<a href="/settings" />}>
            <SettingsIcon />
            Réglages
          </Button>
        </div>
      </div>

      {status ? (
        <p className="rounded-md border bg-muted/40 p-3 text-sm">{status}</p>
      ) : null}
      {actionError || error ? (
        <p
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {actionError ?? error}
        </p>
      ) : null}

      {showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>Créer un projet</CardTitle>
            <CardDescription>
              Collez un texte, importez un fichier texte ou une archive de
              projet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="dashboard-project-name">Nom du projet</Label>
                <Input
                  id="dashboard-project-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Le baobab magique"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dashboard-project-description">
                  Description (optionnel)
                </Label>
                <Input
                  id="dashboard-project-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Conte du soir pour enfants"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="dashboard-project-source">Texte source</Label>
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
                id="dashboard-project-source"
                value={sourceText}
                onChange={(event) => setSourceText(event.target.value)}
                className={textareaClassName}
                placeholder="Collez ici le conte ou le récit à transformer en épisodes…"
              />
              {importedFileName ? (
                <p className="text-xs text-muted-foreground">
                  Fichier importé : {importedFileName} ({sourceText.length}{" "}
                  caractères)
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => void handleCreate()}
                disabled={creating || !name.trim()}
              >
                <PlusIcon />
                Créer le projet
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowCreate(false)}
                disabled={creating}
              >
                Annuler
              </Button>
            </div>
            <div className="space-y-2 border-t pt-3">
              <Label htmlFor="dashboard-import-zip">
                Importer une archive de projet (.zip)
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="dashboard-import-zip"
                  value={zipPath}
                  onChange={(event) => setZipPath(event.target.value)}
                  placeholder="/chemin/vers/projet.zip"
                  className="font-mono"
                />
                {tauri ? (
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => void handleDesktopZipPick()}
                  >
                    Choisir…
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  disabled={creating || !zipPath.trim()}
                  onClick={() => void handleZipImport()}
                >
                  Importer l’archive
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 py-4">
          <div className="min-w-56 flex-1 space-y-1.5">
            <Label htmlFor="dashboard-search">Rechercher</Label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
              <Input
                id="dashboard-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nom, description ou texte source…"
                className="pl-8"
              />
            </div>
          </div>
          <div className="min-w-40 space-y-1.5">
            <Label htmlFor="dashboard-filter">Afficher</Label>
            <select
              id="dashboard-filter"
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as ProjectFilter)
              }
              className={selectClassName}
            >
              <option value="active">Projets actifs ({activeCount})</option>
              <option value="archived">Archivés ({archivedCount})</option>
              <option value="all">Tous ({overviews.length})</option>
            </select>
          </div>
          <Button
            variant="outline"
            onClick={() => void refresh()}
            disabled={loading}
          >
            <RefreshCwIcon />
            Rafraîchir
          </Button>
        </CardContent>
      </Card>

      {loading && !overviews.length ? (
        <p className="text-sm text-muted-foreground">Chargement des projets…</p>
      ) : null}

      {!loading && !filtered.length ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <FilmIcon className="size-8 text-muted-foreground" />
            <p className="font-medium">
              {overviews.length
                ? "Aucun projet ne correspond à votre recherche."
                : "Aucun projet pour le moment."}
            </p>
            <p className="text-sm text-muted-foreground">
              Créez un projet ou utilisez l’assistant pour produire votre
              premier épisode.
            </p>
            {!overviews.length ? (
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setShowCreate(true)}>
                  <PlusIcon />
                  Nouveau projet
                </Button>
                <Button variant="outline" render={<a href="/wizard" />}>
                  <SparklesIcon />
                  Assistant de création
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((overview) => (
          <ProjectCard
            key={`${overview.project.id}-${overview.project.updatedAt}-${overview.statusCode}-${overview.project.isArchived}`}
            overview={overview}
            busy={busyId === overview.project.id}
            onDuplicate={(project) =>
              handleAction(
                project,
                () => duplicateProject(project.id),
                `Projet « ${project.name} » dupliqué.`
              )
            }
            onDelete={(project) => {
              if (
                !window.confirm(
                  `Supprimer définitivement « ${project.name} » ?`
                )
              ) {
                return Promise.resolve()
              }
              return handleAction(
                project,
                () => deleteProject(project.id),
                `Projet « ${project.name} » supprimé.`
              )
            }}
            onArchive={(project, archived) =>
              handleAction(
                project,
                () => archiveProject(project.id, archived),
                archived
                  ? `Projet « ${project.name} » archivé.`
                  : `Projet « ${project.name} » désarchivé.`
              )
            }
            onExport={handleExport}
          />
        ))}
      </div>
    </div>
  )
}
