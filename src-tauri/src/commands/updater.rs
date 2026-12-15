use std::time::Duration;

use tauri::AppHandle;
use tauri_plugin_updater::{Error as UpdaterError, UpdaterExt};

use crate::error::{ApiError, ApiResult};
use crate::models::UpdateCheckResult;

fn map_updater_error(error: UpdaterError) -> ApiError {
    let message = match error {
        UpdaterError::EmptyEndpoints => {
            "Aucune source de mise à jour configurée pour cette application".to_string()
        }
        other => format!("Mise à jour impossible: {other}"),
    };
    ApiError::new("UPDATE_ERROR", message)
}

#[tauri::command]
pub async fn update_check(app: AppHandle) -> ApiResult<UpdateCheckResult> {
    let current_version = app.package_info().version.to_string();
    let updater = app
        .updater_builder()
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(map_updater_error)?;
    let update = updater.check().await.map_err(map_updater_error)?;
    Ok(match update {
        Some(update) => UpdateCheckResult {
            available: true,
            current_version: update.current_version.clone(),
            version: Some(update.version.clone()),
            date: update.date.map(|date| date.to_string()),
            body: update.body.clone(),
        },
        None => UpdateCheckResult {
            available: false,
            current_version,
            version: None,
            date: None,
            body: None,
        },
    })
}

#[tauri::command]
pub async fn update_install(app: AppHandle) -> ApiResult<()> {
    let updater = app
        .updater_builder()
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(map_updater_error)?;
    let Some(update) = updater.check().await.map_err(map_updater_error)? else {
        return Err(ApiError::validation(
            "Aucune mise à jour disponible à installer",
        ));
    };
    let version = update.version.clone();
    log::info!("updating application to version {version}");
    update
        .download_and_install(
            |chunk, total| {
                log::debug!("update download chunk {chunk}/{total:?}");
            },
            || log::info!("update downloaded, installing"),
        )
        .await
        .map_err(map_updater_error)?;
    log::info!("update installed, restarting application");
    app.restart();
}
