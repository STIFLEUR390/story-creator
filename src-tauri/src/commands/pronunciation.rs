use std::sync::Arc;

use base64::Engine;
use rusqlite::Connection;
use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{
    PronunciationPreview, PronunciationRule, PronunciationRuleInput,
    PronunciationSynthesizePreview, TtsSynthesizeInput,
};
use crate::state::AppState;
use crate::tts;
use crate::{presets, pronunciation};

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn pronunciation_rules_list(
    project_id: String,
    state: State<'_, AppState>,
) -> ApiResult<Vec<PronunciationRule>> {
    let connection = lock_db(&state)?;
    pronunciation::list_rules(&connection, &project_id)
}

#[tauri::command]
pub fn pronunciation_rule_save(
    project_id: String,
    input: PronunciationRuleInput,
    state: State<'_, AppState>,
) -> ApiResult<Vec<PronunciationRule>> {
    let connection = lock_db(&state)?;
    let rules = pronunciation::save_rule(&connection, &project_id, input)?;
    crate::storage::sync_project_manifest(&connection, &state.paths, &project_id)?;
    Ok(rules)
}

#[tauri::command]
pub fn pronunciation_rule_delete(
    project_id: String,
    id: String,
    state: State<'_, AppState>,
) -> ApiResult<Vec<PronunciationRule>> {
    let connection = lock_db(&state)?;
    let rules = pronunciation::delete_rule(&connection, &project_id, &id)?;
    crate::storage::sync_project_manifest(&connection, &state.paths, &project_id)?;
    Ok(rules)
}

#[tauri::command]
pub fn pronunciation_rules_seed(
    project_id: String,
    state: State<'_, AppState>,
) -> ApiResult<Vec<PronunciationRule>> {
    let connection = lock_db(&state)?;
    let rules = pronunciation::seed_default_rules(&connection, &project_id)?;
    crate::storage::sync_project_manifest(&connection, &state.paths, &project_id)?;
    Ok(rules)
}

#[tauri::command]
pub fn pronunciation_preview(
    project_id: String,
    text: String,
    state: State<'_, AppState>,
) -> ApiResult<PronunciationPreview> {
    let connection = lock_db(&state)?;
    pronunciation::preview(&connection, &project_id, &text)
}

#[tauri::command]
pub async fn pronunciation_synthesize_preview(
    project_id: String,
    input: TtsSynthesizeInput,
    state: State<'_, AppState>,
) -> ApiResult<PronunciationSynthesizePreview> {
    let db = Arc::clone(&state.db);
    let (transformed, applied_rules, allow_ipa, resolved_profile_id) = {
        let connection = lock_db(&state)?;
        let project = crate::storage::get_project(&connection, &project_id)?;
        let profile_id = input
            .voice_profile_id
            .clone()
            .filter(|value| !value.trim().is_empty())
            .or(project.voice_profile_id.clone())
            .or_else(|| {
                presets::list_voice_profiles(&connection, Some(&project_id))
                    .ok()
                    .and_then(|profiles| profiles.into_iter().next().map(|profile| profile.id))
            });
        let profile = match profile_id.as_deref() {
            Some(profile_id) => Some(presets::get_voice_profile(&connection, profile_id)?),
            None => None,
        };
        let provider_id = input.provider_id.clone().or_else(|| {
            profile
                .as_ref()
                .and_then(|profile| profile.provider_id.clone())
        });
        let allow_ipa = pronunciation::allows_ipa(&connection, provider_id.as_deref())
            && profile
                .as_ref()
                .and_then(|profile| profile.voice.as_deref())
                .is_some_and(|voice| crate::local_tts::voice_installed(&state.paths, voice));
        let rules = pronunciation::list_rules(&connection, &project_id)?;
        let (transformed, applied) = pronunciation::apply_rules(&input.text, &rules, allow_ipa);
        (transformed, applied, allow_ipa, profile_id)
    };
    let original = input.text.clone();
    let mut request = input;
    request.project_id = Some(project_id);
    if request.voice_profile_id.is_none() {
        request.voice_profile_id = resolved_profile_id;
    }
    request.text = transformed.clone();
    request.response_format = Some("wav".to_string());
    let result = tts::synthesize_speech_default(db, &state.paths, &state.http, request).await?;
    let _ = allow_ipa;
    let bytes =
        crate::security::read_file_limited(std::path::Path::new(&result.path), 20 * 1024 * 1024)?;
    let data_url = format!(
        "data:audio/wav;base64,{}",
        base64::engine::general_purpose::STANDARD.encode(&bytes)
    );
    Ok(PronunciationSynthesizePreview {
        original,
        transformed,
        applied_rules,
        result,
        mime_type: "audio/wav".to_string(),
        data_url,
    })
}

#[tauri::command]
pub fn pronunciation_lexicon_export(
    project_id: String,
    state: State<'_, AppState>,
) -> ApiResult<String> {
    let connection = lock_db(&state)?;
    pronunciation::export_json(&connection, &project_id)
}

#[tauri::command]
pub fn pronunciation_lexicon_export_file(
    project_id: String,
    destination: String,
    state: State<'_, AppState>,
) -> ApiResult<String> {
    let connection = lock_db(&state)?;
    let content = pronunciation::export_json(&connection, &project_id)?;
    pronunciation::export_file(&project_id, &destination, &content)
}

#[tauri::command]
pub fn pronunciation_lexicon_import(
    project_id: String,
    json: String,
    state: State<'_, AppState>,
) -> ApiResult<Vec<PronunciationRule>> {
    let connection = lock_db(&state)?;
    let rules = pronunciation::import_json(&connection, &project_id, &json)?;
    crate::storage::sync_project_manifest(&connection, &state.paths, &project_id)?;
    Ok(rules)
}
