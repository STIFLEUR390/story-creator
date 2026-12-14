use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{RegenerateShotImageInput, StoryboardResult, UpdateShotInput};
use crate::state::AppState;
use crate::storyboard;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn storyboard_get(
    episode_id: String,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let connection = lock_db(&state)?;
    storyboard::get_storyboard(&connection, &episode_id)
}

#[tauri::command]
pub fn storyboard_generate(
    episode_id: String,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let connection = lock_db(&state)?;
    storyboard::generate_storyboard(&connection, &state.paths, &episode_id)
}

#[tauri::command]
pub fn storyboard_update_shot(
    shot_id: String,
    input: UpdateShotInput,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let connection = lock_db(&state)?;
    storyboard::update_shot(&connection, &state.paths, &shot_id, input)
}

#[tauri::command]
pub fn storyboard_regenerate_prompt(
    shot_id: String,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let connection = lock_db(&state)?;
    storyboard::regenerate_shot_prompt(&connection, &state.paths, &shot_id)
}

#[tauri::command]
pub async fn storyboard_regenerate_image(
    shot_id: String,
    input: RegenerateShotImageInput,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    let client = state.http.clone();
    storyboard::regenerate_shot_image(db, &paths, &client, &shot_id, input).await
}
