use tauri::State;

use crate::bible;
use crate::error::{ApiError, ApiResult};
use crate::models::{
    Character, CreateCharacterInput, ProjectBible, UpdateCharacterInput, UpdateProjectBibleInput,
};
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn project_bible_get(
    project_id: String,
    state: State<'_, AppState>,
) -> ApiResult<ProjectBible> {
    let connection = lock_db(&state)?;
    bible::get_project_bible(&connection, &project_id)
}

#[tauri::command]
pub fn project_bible_update(
    project_id: String,
    input: UpdateProjectBibleInput,
    state: State<'_, AppState>,
) -> ApiResult<ProjectBible> {
    let connection = lock_db(&state)?;
    bible::update_project_bible(&connection, &state.paths, &project_id, input)
}

#[tauri::command]
pub fn characters_list(
    project_id: String,
    state: State<'_, AppState>,
) -> ApiResult<Vec<Character>> {
    let connection = lock_db(&state)?;
    bible::list_characters(&connection, &project_id)
}

#[tauri::command]
pub fn character_create(
    input: CreateCharacterInput,
    state: State<'_, AppState>,
) -> ApiResult<Character> {
    let connection = lock_db(&state)?;
    bible::create_character(&connection, &state.paths, input)
}

#[tauri::command]
pub fn character_update(
    id: String,
    input: UpdateCharacterInput,
    state: State<'_, AppState>,
) -> ApiResult<Character> {
    let connection = lock_db(&state)?;
    bible::update_character(&connection, &state.paths, &id, input)
}

#[tauri::command]
pub fn character_delete(id: String, state: State<'_, AppState>) -> ApiResult<()> {
    let connection = lock_db(&state)?;
    bible::delete_character(&connection, &state.paths, &id)
}
