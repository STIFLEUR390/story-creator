use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{ContactSheetResult, StoryboardResult, UpdateReviewInput};
use crate::review;
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn review_update_shot(
    shot_id: String,
    input: UpdateReviewInput,
    state: State<'_, AppState>,
) -> ApiResult<StoryboardResult> {
    let connection = lock_db(&state)?;
    review::update_shot_review(&connection, &state.paths, &shot_id, input)
}

#[tauri::command]
pub fn review_generate_contact_sheet(
    episode_id: String,
    state: State<'_, AppState>,
) -> ApiResult<ContactSheetResult> {
    let connection = lock_db(&state)?;
    review::generate_contact_sheet(&connection, &state.paths, &episode_id)
}
