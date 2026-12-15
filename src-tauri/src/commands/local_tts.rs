use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{AppHandle, Emitter, State};

use crate::error::{ApiError, ApiResult};
use crate::local_tts;
use crate::models::{LocalTtsVoice, LocalVoiceDownloadEvent};
use crate::state::AppState;

pub const LOCAL_VOICE_DOWNLOAD_EVENT: &str = "local-tts://download";

#[tauri::command]
pub fn local_tts_list_voices(state: State<'_, AppState>) -> Vec<LocalTtsVoice> {
    local_tts::list_voices(&state.paths)
}

#[tauri::command]
pub fn local_tts_cancel_download(voice_id: String, state: State<'_, AppState>) -> bool {
    if let Ok(downloads) = state.downloads.lock() {
        if let Some(flag) = downloads.get(&voice_id) {
            flag.store(true, Ordering::SeqCst);
            return true;
        }
    }
    false
}

#[tauri::command]
pub fn local_tts_delete_voice(
    voice_id: String,
    state: State<'_, AppState>,
) -> ApiResult<Vec<LocalTtsVoice>> {
    local_tts::delete_voice(&state.paths, &voice_id)
}

#[tauri::command]
pub async fn local_tts_download_voice(
    voice_id: String,
    app: AppHandle,
    state: State<'_, AppState>,
) -> ApiResult<LocalTtsVoice> {
    let voices = local_tts::list_voices(&state.paths);
    let voice = voices
        .into_iter()
        .find(|entry| entry.id == voice_id)
        .ok_or_else(|| ApiError::not_found(format!("Voix locale inconnue: {voice_id}")))?;
    let cancel = Arc::new(AtomicBool::new(false));
    {
        let mut downloads = state
            .downloads
            .lock()
            .map_err(|_| ApiError::internal("Download registry poisoned"))?;
        if downloads.contains_key(&voice_id) {
            return Err(ApiError::conflict(format!(
                "Téléchargement déjà en cours pour {voice_id}"
            )));
        }
        downloads.insert(voice_id.clone(), Arc::clone(&cancel));
    }
    let total_bytes = (voice.bytes + voice.config_bytes).max(1) as u64;
    let emit = |file_name: &str, downloaded: u64, status: &str, error: Option<String>| {
        let _ = app.emit(
            LOCAL_VOICE_DOWNLOAD_EVENT,
            LocalVoiceDownloadEvent {
                voice_id: voice_id.clone(),
                file_name: file_name.to_string(),
                downloaded_bytes: downloaded.min(total_bytes),
                total_bytes,
                status: status.to_string(),
                error,
            },
        );
    };
    let result = async {
        let dir = local_tts::voices_dir(&state.paths);
        let model_path = local_tts::voice_model_path(&state.paths, &voice.id);
        let config_path = local_tts::voice_config_path(&state.paths, &voice.id);
        let model_part = dir.join(format!("{}.onnx.part", voice.id));
        let config_part = dir.join(format!("{}.onnx.json.part", voice.id));
        let resume_model = std::fs::metadata(&model_part).map(|m| m.len()).unwrap_or(0);
        emit(
            &format!("{}.onnx", voice.id),
            resume_model,
            "downloading",
            None,
        );
        let client = local_tts::download_client()?;
        local_tts::download_file(
            &client,
            &voice.url,
            &model_path,
            &voice.sha256,
            voice.bytes as u64,
            &cancel,
            |downloaded| {
                emit(
                    &format!("{}.onnx", voice.id),
                    downloaded,
                    "downloading",
                    None,
                )
            },
        )
        .await?;
        let resume_config = std::fs::metadata(&config_part)
            .map(|m| m.len())
            .unwrap_or(0);
        emit(
            &format!("{}.onnx.json", voice.id),
            voice.bytes as u64 + resume_config,
            "downloading",
            None,
        );
        local_tts::download_file(
            &client,
            &voice.config_url,
            &config_path,
            &voice.config_sha256,
            voice.config_bytes as u64,
            &cancel,
            |downloaded| {
                emit(
                    &format!("{}.onnx.json", voice.id),
                    voice.bytes as u64 + downloaded,
                    "downloading",
                    None,
                )
            },
        )
        .await?;
        emit(
            &format!("{}.onnx.json", voice.id),
            total_bytes,
            "done",
            None,
        );
        Ok::<(), ApiError>(())
    }
    .await;
    if let Ok(mut downloads) = state.downloads.lock() {
        downloads.remove(&voice_id);
    }
    if let Err(error) = result {
        let status = if error.code == "DOWNLOAD_CANCELLED" {
            "cancelled"
        } else {
            "error"
        };
        emit("", 0, status, Some(error.message.clone()));
        return Err(error);
    }
    Ok(local_tts::list_voices(&state.paths)
        .into_iter()
        .find(|entry| entry.id == voice_id)
        .ok_or_else(|| ApiError::not_found("Voix locale introuvable"))?)
}
