mod ai_http;
mod bible;
mod binaries;
mod commands;
mod db;
mod error;
mod images;
mod jobs;
mod library;
mod local_tts;
mod models;
mod platform;
mod presets;
mod production;
mod prompts;
mod pronunciation;
mod providers;
mod qa;
mod render;
mod review;
mod script;
mod secrets;
mod security;
mod seed;
mod soundtrack;
mod state;
mod storage;
mod storyboard;
mod subtitles;
mod tts;
mod voice;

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
fn external_navigation_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::<R>::new("external-navigation")
        .on_navigation(|webview, url| {
            if security::is_internal_navigation_url(url, cfg!(debug_assertions)) {
                return true;
            }
            match security::validate_external_url(url.as_str()) {
                Ok(external) => {
                    log::info!("opening external link in system browser: {}", external);
                    let _ = webview.opener().open_url(external.as_str(), None::<&str>);
                }
                Err(error) => {
                    log::warn!("blocked navigation: {error}");
                }
            }
            false
        })
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }));
    }
    #[cfg(debug_assertions)]
    {
        builder = builder.plugin(
            tauri_plugin_mcp_bridge::Builder::new()
                .bind_address("127.0.0.1")
                .build(),
        );
    }
    builder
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
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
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
            let render_paths = paths.clone();
            jobs.register_handler("render", move |context| {
                render::run_render_job(&context, &render_paths)
            })?;
            if let Err(error) = jobs.recover() {
                log::error!("failed to recover jobs: {error}");
            }

            let http = ai_http::ai_http_client()?;
            app.manage(AppState {
                db,
                paths,
                jobs,
                http,
                downloads: Arc::new(Mutex::new(std::collections::HashMap::new())),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::projects::projects_list,
            commands::projects::projects_overview,
            commands::projects::project_get,
            commands::projects::project_create,
            commands::projects::project_update,
            commands::projects::project_delete,
            commands::projects::project_duplicate,
            commands::projects::project_export_zip,
            commands::projects::project_import_zip,
            commands::projects::project_cleanup_orphans,
            commands::projects::project_set_provider,
            commands::projects::project_set_archived,
            commands::security::open_external_url,
            commands::dialog::dialog_pick_file,
            commands::dialog::dialog_pick_text_file,
            commands::dialog::dialog_pick_lexicon_file,
            commands::dialog::dialog_save_file,
            commands::notifications::notification_permission,
            commands::notifications::notification_request_permission,
            commands::notifications::notification_send,
            commands::updater::update_check,
            commands::updater::update_install,
            commands::jobs::jobs_list,
            commands::jobs::job_get,
            commands::jobs::job_logs,
            commands::jobs::job_cancel,
            commands::jobs::job_retry,
            commands::settings::settings_get,
            commands::settings::settings_set,
            commands::settings::settings_delete,
            commands::settings::settings_binaries_diagnostic,
            commands::settings::settings_system_diagnostic,
            commands::settings::settings_preview_cache_file,
            commands::settings::settings_set_binary_path,
            commands::providers::providers_list,
            commands::providers::provider_get,
            commands::providers::provider_create,
            commands::providers::provider_update,
            commands::providers::provider_delete,
            commands::providers::provider_set_default,
            commands::providers::provider_set_api_key,
            commands::providers::provider_delete_api_key,
            commands::providers::provider_test_connection,
            commands::providers::provider_list_models,
            commands::providers::provider_generate_text,
            commands::styles::style_presets_list,
            commands::styles::style_preset_get,
            commands::styles::style_preset_create,
            commands::styles::style_preset_update,
            commands::styles::style_preset_delete,
            commands::styles::locations_list,
            commands::styles::location_create,
            commands::styles::location_update,
            commands::styles::location_delete,
            commands::styles::prompt_build_image,
            commands::media::voice_profiles_list,
            commands::media::voice_profile_create,
            commands::media::voice_profile_update,
            commands::media::voice_profile_delete,
            commands::media::tts_list_voices,
            commands::media::media_synthesize_speech,
            commands::media::media_generate_images,
            commands::bible::project_bible_get,
            commands::bible::project_bible_update,
            commands::bible::characters_list,
            commands::bible::character_create,
            commands::bible::character_update,
            commands::bible::character_delete,
            commands::script::script_get,
            commands::script::script_split_text,
            commands::script::episode_update,
            commands::script::episodes_reorder,
            commands::script::scene_create,
            commands::script::scene_update,
            commands::script::scene_delete,
            commands::script::scenes_reorder,
            commands::script::line_create,
            commands::script::line_update,
            commands::script::line_delete,
            commands::script::lines_reorder,
            commands::script::line_regenerate,
            commands::storyboard::storyboard_get,
            commands::storyboard::storyboard_generate,
            commands::storyboard::storyboard_update_shot,
            commands::storyboard::storyboard_regenerate_prompt,
            commands::storyboard::storyboard_regenerate_image,
            commands::library::media_list,
            commands::library::media_import_file,
            commands::library::media_delete,
            commands::library::media_set_favorite,
            commands::library::media_preview,
            commands::library::media_replace_shot_image,
            commands::library::media_replace_scene_image,
            commands::local_tts::local_tts_list_voices,
            commands::local_tts::local_tts_download_voice,
            commands::local_tts::local_tts_cancel_download,
            commands::local_tts::local_tts_delete_voice,
            commands::voice::voice_get_timings,
            commands::voice::voice_generate_episode,
            commands::voice::voice_regenerate_line,
            commands::pronunciation::pronunciation_rules_list,
            commands::pronunciation::pronunciation_rule_save,
            commands::pronunciation::pronunciation_rule_delete,
            commands::pronunciation::pronunciation_rules_seed,
            commands::pronunciation::pronunciation_preview,
            commands::pronunciation::pronunciation_synthesize_preview,
            commands::pronunciation::pronunciation_lexicon_export,
            commands::pronunciation::pronunciation_lexicon_export_file,
            commands::pronunciation::pronunciation_lexicon_import,
            commands::production::storyboard_generate_episode_images,
            commands::review::review_update_shot,
            commands::review::review_generate_contact_sheet,
            commands::soundtrack::soundtrack_get,
            commands::soundtrack::soundtrack_update,
            commands::soundtrack::soundtrack_import_music,
            commands::soundtrack::soundtrack_preview,
            commands::soundtrack::soundtrack_mix,
            commands::platform::platform_presets_list,
            commands::platform::platform_preset_get,
            commands::platform::animation_presets_list,
            commands::platform::project_animation_get,
            commands::platform::project_animation_update,
            commands::subtitles::subtitle_style_get,
            commands::subtitles::subtitle_style_update,
            commands::subtitles::subtitle_fonts_list,
            commands::subtitles::subtitles_generate,
            commands::render::render_start,
            commands::render::render_preview,
            commands::render::render_validate,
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
