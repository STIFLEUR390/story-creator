use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{
    CreateLocationInput, CreateStylePresetInput, Location, PromptBuildInput, PromptBuildResult,
    StylePreset, UpdateLocationInput, UpdateStylePresetInput,
};
use crate::presets;
use crate::prompts;
use crate::state::AppState;
use crate::storage;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

fn sync_all_manifests(connection: &rusqlite::Connection, state: &AppState) -> ApiResult<()> {
    let mut statement = connection.prepare("SELECT id FROM projects")?;
    let rows = statement.query_map([], |row| row.get::<_, String>(0))?;
    let mut project_ids = Vec::new();
    for row in rows {
        project_ids.push(row?);
    }
    for project_id in project_ids {
        storage::sync_project_manifest(connection, &state.paths, &project_id)?;
    }
    Ok(())
}

#[tauri::command]
pub fn style_presets_list(state: State<'_, AppState>) -> ApiResult<Vec<StylePreset>> {
    let connection = lock_db(&state)?;
    presets::list_styles(&connection)
}

#[tauri::command]
pub fn style_preset_get(id: String, state: State<'_, AppState>) -> ApiResult<StylePreset> {
    let connection = lock_db(&state)?;
    presets::get_style(&connection, &id)
}

#[tauri::command]
pub fn style_preset_create(
    input: CreateStylePresetInput,
    state: State<'_, AppState>,
) -> ApiResult<StylePreset> {
    let connection = lock_db(&state)?;
    presets::create_style(&connection, input)
}

#[tauri::command]
pub fn style_preset_update(
    id: String,
    input: UpdateStylePresetInput,
    state: State<'_, AppState>,
) -> ApiResult<StylePreset> {
    let connection = lock_db(&state)?;
    let style = presets::update_style(&connection, &id, input)?;
    sync_all_manifests(&connection, &state)?;
    Ok(style)
}

#[tauri::command]
pub fn style_preset_delete(id: String, state: State<'_, AppState>) -> ApiResult<()> {
    let connection = lock_db(&state)?;
    presets::delete_style(&connection, &id)?;
    sync_all_manifests(&connection, &state)
}

#[tauri::command]
pub fn locations_list(
    project_id: Option<String>,
    state: State<'_, AppState>,
) -> ApiResult<Vec<Location>> {
    let connection = lock_db(&state)?;
    presets::list_locations(&connection, project_id.as_deref())
}

#[tauri::command]
pub fn location_create(
    input: CreateLocationInput,
    state: State<'_, AppState>,
) -> ApiResult<Location> {
    let connection = lock_db(&state)?;
    let project_id = input.project_id.clone();
    let location = presets::create_location(&connection, input)?;
    storage::sync_project_manifest(&connection, &state.paths, &project_id)?;
    Ok(location)
}

#[tauri::command]
pub fn location_update(
    id: String,
    input: UpdateLocationInput,
    state: State<'_, AppState>,
) -> ApiResult<Location> {
    let connection = lock_db(&state)?;
    let location = presets::update_location(&connection, &id, input)?;
    storage::sync_project_manifest(&connection, &state.paths, &location.project_id)?;
    Ok(location)
}

#[tauri::command]
pub fn location_delete(id: String, state: State<'_, AppState>) -> ApiResult<()> {
    let connection = lock_db(&state)?;
    let location = presets::get_location(&connection, &id)?;
    presets::delete_location(&connection, &id)?;
    storage::sync_project_manifest(&connection, &state.paths, &location.project_id)
}

#[tauri::command]
pub fn prompt_build_image(
    input: PromptBuildInput,
    state: State<'_, AppState>,
) -> ApiResult<PromptBuildResult> {
    let connection = lock_db(&state)?;
    prompts::build_image_prompt(&connection, input)
}
