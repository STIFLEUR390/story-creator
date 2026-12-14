use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{
    CreateLineInput, CreateSceneInput, RegenerateLineInput, ScriptManifest, ScriptSplitInput,
    UpdateEpisodeInput, UpdateLineInput, UpdateSceneInput,
};
use crate::script;
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn script_get(project_id: String, state: State<'_, AppState>) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::script_get(&connection, &project_id)
}

#[tauri::command]
pub async fn script_split_text(
    input: ScriptSplitInput,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    script::split_text(db, &paths, input).await
}

#[tauri::command]
pub fn episode_update(
    id: String,
    input: UpdateEpisodeInput,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::update_episode(&connection, &state.paths, &id, input)
}

#[tauri::command]
pub fn episodes_reorder(
    project_id: String,
    ordered_ids: Vec<String>,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::reorder_episodes(&connection, &state.paths, &project_id, &ordered_ids)
}

#[tauri::command]
pub fn scene_create(
    input: CreateSceneInput,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::create_scene(&connection, &state.paths, input)
}

#[tauri::command]
pub fn scene_update(
    id: String,
    input: UpdateSceneInput,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::update_scene(&connection, &state.paths, &id, input)
}

#[tauri::command]
pub fn scene_delete(id: String, state: State<'_, AppState>) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::delete_scene(&connection, &state.paths, &id)
}

#[tauri::command]
pub fn scenes_reorder(
    episode_id: String,
    ordered_ids: Vec<String>,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::reorder_scenes(&connection, &state.paths, &episode_id, &ordered_ids)
}

#[tauri::command]
pub fn line_create(
    input: CreateLineInput,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::create_line(&connection, &state.paths, input)
}

#[tauri::command]
pub fn line_update(
    id: String,
    input: UpdateLineInput,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::update_line(&connection, &state.paths, &id, input)
}

#[tauri::command]
pub fn line_delete(id: String, state: State<'_, AppState>) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::delete_line(&connection, &state.paths, &id)
}

#[tauri::command]
pub fn lines_reorder(
    episode_id: String,
    ordered_ids: Vec<String>,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let connection = lock_db(&state)?;
    script::reorder_lines(&connection, &state.paths, &episode_id, &ordered_ids)
}

#[tauri::command]
pub async fn line_regenerate(
    id: String,
    input: RegenerateLineInput,
    state: State<'_, AppState>,
) -> ApiResult<ScriptManifest> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    script::regenerate_line(db, &paths, &id, input).await
}
