use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{EpisodeTimings, VoiceGenerateInput, VoiceGenerationResult};
use crate::state::AppState;
use crate::voice;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn voice_get_timings(
    episode_id: String,
    state: State<'_, AppState>,
) -> ApiResult<EpisodeTimings> {
    let connection = lock_db(&state)?;
    voice::get_episode_timings(&connection, &episode_id)
}

#[tauri::command]
pub async fn voice_generate_episode(
    episode_id: String,
    input: VoiceGenerateInput,
    state: State<'_, AppState>,
) -> ApiResult<VoiceGenerationResult> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    let client = state.http.clone();
    voice::generate_episode_voice(db, &paths, &client, &episode_id, input).await
}

#[tauri::command]
pub async fn voice_regenerate_line(
    episode_id: String,
    line_id: String,
    input: VoiceGenerateInput,
    state: State<'_, AppState>,
) -> ApiResult<VoiceGenerationResult> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    let client = state.http.clone();
    let mut input = input;
    input.line_ids = Some(vec![line_id]);
    input.force = Some(true);
    voice::generate_episode_voice(db, &paths, &client, &episode_id, input).await
}
