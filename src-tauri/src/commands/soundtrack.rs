use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{
    SoundtrackMixResult, SoundtrackPreviewResult, SoundtrackSettings, UpdateSoundtrackInput,
};
use crate::soundtrack;
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn soundtrack_get(
    episode_id: String,
    state: State<'_, AppState>,
) -> ApiResult<SoundtrackSettings> {
    let connection = lock_db(&state)?;
    soundtrack::get_soundtrack(&connection, &episode_id)
}

#[tauri::command]
pub fn soundtrack_update(
    episode_id: String,
    input: UpdateSoundtrackInput,
    state: State<'_, AppState>,
) -> ApiResult<SoundtrackSettings> {
    let connection = lock_db(&state)?;
    soundtrack::update_soundtrack(&connection, &state.paths, &episode_id, input)
}

#[tauri::command]
pub fn soundtrack_import_music(
    episode_id: String,
    source_path: String,
    loop_music: Option<bool>,
    state: State<'_, AppState>,
) -> ApiResult<SoundtrackSettings> {
    let connection = lock_db(&state)?;
    soundtrack::import_music(
        &connection,
        &state.paths,
        &episode_id,
        &source_path,
        loop_music,
    )
}

#[tauri::command]
pub fn soundtrack_preview(
    episode_id: String,
    state: State<'_, AppState>,
) -> ApiResult<SoundtrackPreviewResult> {
    let connection = lock_db(&state)?;
    soundtrack::preview_episode(&connection, &state.paths, &episode_id)
}

#[tauri::command]
pub fn soundtrack_mix(
    episode_id: String,
    state: State<'_, AppState>,
) -> ApiResult<SoundtrackMixResult> {
    let connection = lock_db(&state)?;
    soundtrack::mix_episode(&connection, &state.paths, &episode_id)
}
