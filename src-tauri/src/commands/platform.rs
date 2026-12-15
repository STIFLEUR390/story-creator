use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{
    AnimationPreset, PlatformPreset, ProjectAnimation, UpdateProjectAnimationInput,
};
use crate::platform;
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn platform_presets_list(state: State<'_, AppState>) -> ApiResult<Vec<PlatformPreset>> {
    let connection = lock_db(&state)?;
    platform::list_platforms(&connection)
}

#[tauri::command]
pub fn platform_preset_get(id: String, state: State<'_, AppState>) -> ApiResult<PlatformPreset> {
    let connection = lock_db(&state)?;
    platform::get_platform(&connection, &id)
}

#[tauri::command]
pub fn animation_presets_list(state: State<'_, AppState>) -> ApiResult<Vec<AnimationPreset>> {
    let connection = lock_db(&state)?;
    platform::list_animation_presets(&connection)
}

#[tauri::command]
pub fn project_animation_get(
    project_id: String,
    state: State<'_, AppState>,
) -> ApiResult<ProjectAnimation> {
    let connection = lock_db(&state)?;
    platform::get_project_animation(&connection, &project_id)
}

#[tauri::command]
pub fn project_animation_update(
    project_id: String,
    input: UpdateProjectAnimationInput,
    state: State<'_, AppState>,
) -> ApiResult<ProjectAnimation> {
    let connection = lock_db(&state)?;
    platform::update_project_animation(&connection, &state.paths, &project_id, input)
}
