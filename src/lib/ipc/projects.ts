import { invokeCommand } from "./client"
import type {
  CleanupReport,
  CreateProjectInput,
  Project,
  ProjectOverview,
  UpdateProjectInput,
} from "./types"

export function listProjects() {
  return invokeCommand<Project[]>("projects_list")
}

export function listProjectsOverview() {
  return invokeCommand<ProjectOverview[]>("projects_overview")
}

export function setProjectArchived(id: string, archived: boolean) {
  return invokeCommand<Project>("project_set_archived", { id, archived })
}

export function getProject(id: string) {
  return invokeCommand<Project>("project_get", { id })
}

export function createProject(input: CreateProjectInput) {
  return invokeCommand<Project>("project_create", { input })
}

export function updateProject(id: string, input: UpdateProjectInput) {
  return invokeCommand<Project>("project_update", { id, input })
}

export function deleteProject(id: string) {
  return invokeCommand<void>("project_delete", { id })
}

export function duplicateProject(id: string) {
  return invokeCommand<Project>("project_duplicate", { id })
}

export function exportProjectZip(id: string, destination: string) {
  return invokeCommand<string>("project_export_zip", { id, destination })
}

export function importProjectZip(zipPath: string) {
  return invokeCommand<Project>("project_import_zip", { zipPath })
}

export function cleanupProjectOrphans() {
  return invokeCommand<CleanupReport>("project_cleanup_orphans")
}

export function setProjectProvider(id: string, providerId: string | null) {
  return invokeCommand<Project>("project_set_provider", { id, providerId })
}
