use tauri::AppHandle;
use tauri_plugin_notification::{NotificationExt, PermissionState};

use crate::error::{ApiError, ApiResult};

fn permission_label(state: PermissionState) -> String {
    match state {
        PermissionState::Granted => "granted",
        PermissionState::Denied => "denied",
        PermissionState::Prompt => "prompt",
        _ => "prompt",
    }
    .to_string()
}

#[tauri::command]
pub fn notification_permission(app: AppHandle) -> ApiResult<String> {
    app.notification()
        .permission_state()
        .map(permission_label)
        .map_err(|error| ApiError::new("NOTIFICATION_ERROR", error.to_string()))
}

#[tauri::command]
pub fn notification_request_permission(app: AppHandle) -> ApiResult<String> {
    app.notification()
        .request_permission()
        .map(permission_label)
        .map_err(|error| ApiError::new("NOTIFICATION_ERROR", error.to_string()))
}

#[tauri::command]
pub fn notification_send(title: String, body: String, app: AppHandle) -> ApiResult<()> {
    let title = title.trim();
    let body = body.trim();
    if title.is_empty() || title.chars().count() > 120 {
        return Err(ApiError::validation(
            "Titre de notification invalide (1-120 caractères)",
        ));
    }
    if body.is_empty() || body.chars().count() > 1000 {
        return Err(ApiError::validation(
            "Message de notification invalide (1-1000 caractères)",
        ));
    }
    app.notification()
        .builder()
        .title(title)
        .body(body)
        .show()
        .map_err(|error| {
            ApiError::new(
                "NOTIFICATION_ERROR",
                format!("Impossible d'afficher la notification: {error}"),
            )
        })
}
