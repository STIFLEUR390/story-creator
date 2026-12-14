mod binaries;
mod commands;
mod db;
mod error;
mod jobs;
mod models;
mod state;
mod storage;

use std::sync::{Arc, Mutex};

use tauri::webview::PageLoadEvent;
use tauri::{Emitter, Manager};
use tauri_plugin_log::{Target, TargetKind};
use tauri_plugin_opener::OpenerExt;

use crate::jobs::{EventEmitter, JobManager};
use crate::state::AppState;
use crate::storage::StoragePaths;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

fn external_navigation_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::<R>::new("external-navigation")
        .on_navigation(|webview, url| {
            let is_internal_host = matches!(
                url.host_str(),
                Some("localhost") | Some("127.0.0.1") | Some("tauri.localhost") | Some("::1")
            );

            let is_internal = url.scheme() == "tauri" || is_internal_host;

            if is_internal {
                return true;
            }

            let is_external_link = matches!(url.scheme(), "http" | "https" | "mailto" | "tel");

            if is_external_link {
                log::info!("opening external link in system browser: {}", url);
                let _ = webview.opener().open_url(url.as_str(), None::<&str>);
                return false;
            }

            true
        })
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_log::Builder::new()
                .targets([
                    Target::new(TargetKind::Stdout),
                    Target::new(TargetKind::LogDir { file_name: None }),
                    Target::new(TargetKind::Webview),
                ])
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .plugin(external_navigation_plugin())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            let paths = StoragePaths::new(data_dir);
            let connection = db::open_database(&paths.db_path)?;
            let db = Arc::new(Mutex::new(connection));

            let handle = app.handle().clone();
            let emitter: EventEmitter = Arc::new(move |event, payload| {
                if let Err(error) = handle.emit(event, payload) {
                    log::error!("failed to emit {event}: {error}");
                }
            });
            let jobs = Arc::new(JobManager::new(Arc::clone(&db), emitter));
            if let Err(error) = jobs.recover() {
                log::error!("failed to recover jobs: {error}");
            }

            app.manage(AppState { db, paths, jobs });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            commands::projects::projects_list,
            commands::projects::project_get,
            commands::projects::project_create,
            commands::projects::project_update,
            commands::projects::project_delete,
            commands::projects::project_duplicate,
            commands::projects::project_export_zip,
            commands::projects::project_import_zip,
            commands::projects::project_cleanup_orphans,
            commands::jobs::jobs_list,
            commands::jobs::job_get,
            commands::jobs::job_logs,
            commands::jobs::job_cancel,
            commands::jobs::job_retry,
            commands::settings::settings_get,
            commands::settings::settings_set,
            commands::settings::settings_delete,
            commands::settings::settings_binaries_diagnostic,
            commands::settings::settings_set_binary_path,
        ])
        .on_page_load(|webview, payload| {
            if webview.label() == "main" && matches!(payload.event(), PageLoadEvent::Finished) {
                log::info!("main webview finished loading");
                let _ = webview.window().show();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
