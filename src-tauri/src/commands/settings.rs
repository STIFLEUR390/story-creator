use tauri::State;

use crate::binaries;
use crate::error::{ApiError, ApiResult};
use crate::models::BinariesDiagnostic;
use crate::state::AppState;
use crate::storage;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn settings_get(key: String, state: State<'_, AppState>) -> ApiResult<Option<String>> {
    let key = crate::security::validate_setting_key(&key)?;
    let connection = lock_db(&state)?;
    storage::read_setting(&connection, key)
}

#[tauri::command]
pub fn settings_set(key: String, value: String, state: State<'_, AppState>) -> ApiResult<()> {
    let key = crate::security::validate_setting_key(&key)?;
    let value = crate::security::validate_setting_value(key, &value)?;
    let connection = lock_db(&state)?;
    storage::write_setting(&connection, key, &value)
}

#[tauri::command]
pub fn settings_delete(key: String, state: State<'_, AppState>) -> ApiResult<()> {
    let key = crate::security::validate_setting_key(&key)?;
    let connection = lock_db(&state)?;
    storage::delete_setting(&connection, key)
}

// Registered on the settings domain so the Settings screen can inspect binaries in one call.
#[tauri::command]
pub fn settings_binaries_diagnostic(state: State<'_, AppState>) -> ApiResult<BinariesDiagnostic> {
    let connection = lock_db(&state)?;
    Ok(binaries::diagnose(&connection))
}

#[tauri::command]
pub fn settings_set_binary_path(
    tool: String,
    path: Option<String>,
    state: State<'_, AppState>,
) -> ApiResult<BinariesDiagnostic> {
    let key = match tool.trim() {
        "ffmpeg" => "ffmpeg_path",
        "ffprobe" => "ffprobe_path",
        other => {
            return Err(ApiError::validation(format!(
                "Outil inconnu '{other}' (attendu: ffmpeg ou ffprobe)"
            )));
        }
    };
    let connection = lock_db(&state)?;
    match path {
        Some(value) if !value.trim().is_empty() => {
            let validated = crate::security::validate_setting_value(key, value.trim())?;
            storage::write_setting(&connection, key, &validated)?;
        }
        _ => storage::delete_setting(&connection, key)?,
    }
    Ok(binaries::diagnose(&connection))
}
