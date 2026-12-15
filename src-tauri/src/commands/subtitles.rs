use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{SubtitleResult, SubtitleStyle, UpdateSubtitleStyleInput};
use crate::state::AppState;
use crate::subtitles;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn subtitle_style_get(
    project_id: String,
    state: State<'_, AppState>,
) -> ApiResult<SubtitleStyle> {
    let connection = lock_db(&state)?;
    subtitles::get_subtitle_style(&connection, &project_id)
}

#[tauri::command]
pub fn subtitle_style_update(
    project_id: String,
    input: UpdateSubtitleStyleInput,
    state: State<'_, AppState>,
) -> ApiResult<SubtitleStyle> {
    let connection = lock_db(&state)?;
    subtitles::update_subtitle_style(&connection, &state.paths, &project_id, input)
}

#[tauri::command]
pub fn subtitle_fonts_list() -> Vec<String> {
    subtitles::list_fonts()
}

#[tauri::command]
pub fn subtitles_generate(
    episode_id: String,
    platform_preset_id: Option<String>,
    state: State<'_, AppState>,
) -> ApiResult<SubtitleResult> {
    let connection = lock_db(&state)?;
    subtitles::generate_subtitles(
        &connection,
        &state.paths,
        &episode_id,
        platform_preset_id.as_deref(),
    )
}
