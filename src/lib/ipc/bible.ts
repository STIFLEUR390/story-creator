import { invokeCommand } from "./client"
import type {
  Character,
  CreateCharacterInput,
  ProjectBible,
  UpdateCharacterInput,
  UpdateProjectBibleInput,
} from "./types"

export function getProjectBible(projectId: string) {
  return invokeCommand<ProjectBible>("project_bible_get", { projectId })
}

export function updateProjectBible(
  projectId: string,
  input: UpdateProjectBibleInput
) {
  return invokeCommand<ProjectBible>("project_bible_update", {
    projectId,
    input,
  })
}

export function listCharacters(projectId: string) {
  return invokeCommand<Character[]>("characters_list", { projectId })
}

export function createCharacter(input: CreateCharacterInput) {
  return invokeCommand<Character>("character_create", { input })
}

export function updateCharacter(id: string, input: UpdateCharacterInput) {
  return invokeCommand<Character>("character_update", { id, input })
}

export function deleteCharacter(id: string) {
  return invokeCommand<void>("character_delete", { id })
}
