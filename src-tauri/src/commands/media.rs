use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::images;
use crate::models::{
    CreateVoiceProfileInput, ImageBatchInput, ImageBatchResult, TtsSynthesizeInput,
    TtsSynthesizeResult, TtsVoiceOption, UpdateVoiceProfileInput, VoiceProfile,
};
use crate::presets;
use crate::state::AppState;
use crate::tts;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn voice_profiles_list(
    project_id: Option<String>,
    state: State<'_, AppState>,
) -> ApiResult<Vec<VoiceProfile>> {
    let connection = lock_db(&state)?;
    presets::list_voice_profiles(&connection, project_id.as_deref())
}

#[tauri::command]
pub fn voice_profile_create(
    input: CreateVoiceProfileInput,
    state: State<'_, AppState>,
) -> ApiResult<VoiceProfile> {
    let connection = lock_db(&state)?;
    presets::create_voice_profile(&connection, input)
}

#[tauri::command]
pub fn voice_profile_update(
    id: String,
    input: UpdateVoiceProfileInput,
    state: State<'_, AppState>,
) -> ApiResult<VoiceProfile> {
    let connection = lock_db(&state)?;
    presets::update_voice_profile(&connection, &id, input)
}

#[tauri::command]
pub fn voice_profile_delete(id: String, state: State<'_, AppState>) -> ApiResult<()> {
    let connection = lock_db(&state)?;
    presets::delete_voice_profile(&connection, &id)
}

#[tauri::command]
pub fn tts_list_voices() -> Vec<TtsVoiceOption> {
    presets::tts_voice_catalog()
}

#[tauri::command]
pub async fn media_synthesize_speech(
    input: TtsSynthesizeInput,
    state: State<'_, AppState>,
) -> ApiResult<TtsSynthesizeResult> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    let client = state.http.clone();
    tts::synthesize_speech_default(db, &paths, &client, input).await
}

#[tauri::command]
pub async fn media_generate_images(
    input: ImageBatchInput,
    state: State<'_, AppState>,
) -> ApiResult<ImageBatchResult> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    let client = state.http.clone();
    images::generate_images_batch_default(db, &paths, &client, input).await
}
