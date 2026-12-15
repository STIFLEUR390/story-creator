use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{
    CleanupReport, CreateProjectInput, Project, ProjectOverview, UpdateProjectInput,
};
use crate::state::AppState;
use crate::storage;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn projects_list(state: State<'_, AppState>) -> ApiResult<Vec<Project>> {
    let connection = lock_db(&state)?;
    storage::list_projects(&connection)
}

#[tauri::command]
pub fn projects_overview(state: State<'_, AppState>) -> ApiResult<Vec<ProjectOverview>> {
    let connection = lock_db(&state)?;
    storage::list_projects_overview(&connection)
}

#[tauri::command]
pub fn project_set_archived(
    id: String,
    archived: bool,
    state: State<'_, AppState>,
) -> ApiResult<Project> {
    let connection = lock_db(&state)?;
    storage::set_project_archived(&connection, &state.paths, &id, archived)
}

#[tauri::command]
pub fn project_get(id: String, state: State<'_, AppState>) -> ApiResult<Project> {
    let connection = lock_db(&state)?;
    storage::get_project(&connection, &id)
}

#[tauri::command]
pub fn project_create(input: CreateProjectInput, state: State<'_, AppState>) -> ApiResult<Project> {
    let connection = lock_db(&state)?;
    storage::create_project(&connection, &state.paths, input)
}

#[tauri::command]
pub fn project_update(
    id: String,
    input: UpdateProjectInput,
    state: State<'_, AppState>,
) -> ApiResult<Project> {
    let connection = lock_db(&state)?;
    let project = storage::update_project(&connection, &state.paths, &id, input)?;
    crate::prompts::refresh_project_storyboard_prompts(&connection, &id)?;
    storage::sync_project_manifest(&connection, &state.paths, &id)?;
    Ok(project)
}

#[tauri::command]
pub fn project_delete(id: String, state: State<'_, AppState>) -> ApiResult<()> {
    let connection = lock_db(&state)?;
    storage::delete_project(&connection, &state.paths, &id)
}

#[tauri::command]
pub fn project_duplicate(id: String, state: State<'_, AppState>) -> ApiResult<Project> {
    let connection = lock_db(&state)?;
    storage::duplicate_project(&connection, &state.paths, &id)
}

#[tauri::command]
pub fn project_export_zip(
    id: String,
    destination: String,
    state: State<'_, AppState>,
) -> ApiResult<String> {
    let connection = lock_db(&state)?;
    storage::export_project_zip(&connection, &state.paths, &id, &destination)
}

#[tauri::command]
pub fn project_import_zip(zip_path: String, state: State<'_, AppState>) -> ApiResult<Project> {
    let connection = lock_db(&state)?;
    storage::import_project_zip(&connection, &state.paths, &zip_path)
}

#[tauri::command]
pub fn project_cleanup_orphans(state: State<'_, AppState>) -> ApiResult<CleanupReport> {
    let connection = lock_db(&state)?;
    storage::cleanup_orphans(&connection, &state.paths)
}

#[tauri::command]
pub fn project_set_provider(
    id: String,
    provider_id: Option<String>,
    state: State<'_, AppState>,
) -> ApiResult<Project> {
    let connection = lock_db(&state)?;
    storage::set_project_provider(&connection, &state.paths, &id, provider_id)
}
