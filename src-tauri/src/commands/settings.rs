use tauri::State;

use fs2::{available_space, total_space};

use crate::binaries;
use crate::error::{ApiError, ApiResult};
use base64::Engine;

use crate::models::{BinariesDiagnostic, MediaPreview, SystemDiagnostic};
use crate::state::AppState;
use crate::storage;

fn directory_writable(directory: &std::path::Path) -> bool {
    if std::fs::create_dir_all(directory).is_err() {
        return false;
    }
    let probe = directory.join(format!(".write-probe-{}", uuid::Uuid::new_v4()));
    let ok = std::fs::write(&probe, b"ok").is_ok();
    let _ = std::fs::remove_file(&probe);
    ok
}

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
pub fn settings_preview_cache_file(
    path: String,
    state: State<'_, AppState>,
) -> ApiResult<MediaPreview> {
    let cache_root = state.paths.app_data_dir.join("cache");
    std::fs::create_dir_all(&cache_root)?;
    let root_canonical = cache_root
        .canonicalize()
        .map_err(|_| ApiError::internal("Cache introuvable"))?;
    let candidate = std::path::PathBuf::from(path.trim());
    let canonical = candidate
        .canonicalize()
        .map_err(|_| ApiError::validation("Fichier d'échantillon introuvable"))?;
    if !canonical.starts_with(&root_canonical) {
        return Err(ApiError::validation(
            "L'aperçu est limité aux fichiers du cache applicatif",
        ));
    }
    let mime = match canonical
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase()
        .as_str()
    {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "wav" => "audio/wav",
        "mp3" => "audio/mpeg",
        "ogg" => "audio/ogg",
        "flac" => "audio/flac",
        _ => {
            return Err(ApiError::validation(
                "Format d'échantillon non supporté pour l'aperçu",
            ));
        }
    };
    let bytes = crate::security::read_file_limited(&canonical, 10 * 1024 * 1024)?;
    let encoded = base64::engine::general_purpose::STANDARD.encode(&bytes);
    Ok(MediaPreview {
        asset_id: "cache-sample".to_string(),
        mime_type: mime.to_string(),
        data_url: format!("data:{mime};base64,{encoded}"),
        bytes: bytes.len(),
    })
}

#[tauri::command]
pub fn settings_system_diagnostic(state: State<'_, AppState>) -> ApiResult<SystemDiagnostic> {
    let app_data_dir = &state.paths.app_data_dir;
    let available_bytes = available_space(app_data_dir).unwrap_or(0);
    let total_bytes = total_space(app_data_dir).unwrap_or(0);
    let cache_dir = state.paths.cache_dir(None, "diagnostic");
    Ok(SystemDiagnostic {
        app_data_dir: app_data_dir.to_string_lossy().to_string(),
        available_bytes,
        total_bytes,
        app_data_writable: directory_writable(app_data_dir),
        cache_writable: directory_writable(&cache_dir),
        temp_writable: directory_writable(&std::env::temp_dir()),
        platform: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
    })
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
