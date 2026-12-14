use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::library;
use crate::models::{ImportMediaInput, MediaAsset, MediaPreview, StoryboardResult};
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn media_list(
    project_id: String,
    kind: Option<String>,
    favorites_only: Option<bool>,
    state: State<'_, AppState>,
) -> ApiResult<Vec<MediaAsset>> {
    let connection = lock_db(&state)?;
    library::list_media(
        &connection,
        &state.paths,
        &project_id,
        kind.as_deref().filter(|value| !value.trim().is_empty()),
        favorites_only.unwrap_or(false),
    )
}

#[tauri::command]
pub fn media_import_file(
    input: ImportMediaInput,
    state: State<'_, AppState>,
) -> ApiResult<MediaAsset> {
    let connection = lock_db(&state)?;
    library::import_media_file(&connection, &state.paths, input)
}

#[tauri::command]
pub fn media_delete(id: String, state: State<'_, AppState>) -> ApiResult<()> {
    let connection = lock_db(&state)?;
    library::delete_media(&connection, &state.paths, &id)
}

#[tauri::command]
pub fn media_set_favorite(
    id: String,
    favorite: bool,
    state: State<'_, AppState>,
) -> ApiResult<MediaAsset> {
    let connection = lock_db(&state)?;
    library::set_favorite(&connection, &state.paths, &id, favorite)
}

#[tauri::command]
pub fn media_preview(id: String, state: State<'_, AppState>) -> ApiResult<MediaPreview> {
    let connection = lock_db(&state)?;
    library::get_preview(&connection, &state.paths, &id)
}

#[tauri::command]
pub fn media_replace_shot_image(
    shot_id: String,
    asset_id: String,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let connection = lock_db(&state)?;
    library::replace_shot_image(&connection, &state.paths, &shot_id, &asset_id)
}

#[tauri::command]
pub fn media_replace_scene_image(
    scene_id: String,
    asset_id: String,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let connection = lock_db(&state)?;
    library::replace_scene_image(&connection, &state.paths, &scene_id, &asset_id)
}
