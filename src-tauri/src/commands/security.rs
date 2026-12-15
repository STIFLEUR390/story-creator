use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

use crate::error::{ApiError, ApiResult};
use crate::security;

#[tauri::command]
pub fn open_external_url(url: String, app: AppHandle) -> ApiResult<()> {
    let external = security::validate_external_url(&url)?;
    app.opener()
        .open_url(external.as_str(), None::<&str>)
        .map_err(|error| ApiError::internal(format!("Impossible d'ouvrir le lien: {error}")))
}
