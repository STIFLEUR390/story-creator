use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{
    CreateProviderInput, ProviderConfig, ProviderConnectionTest, ProviderTextRequest,
    ProviderTextResponse, UpdateProviderInput,
};
use crate::providers;
use crate::secrets;
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn providers_list(state: State<'_, AppState>) -> ApiResult<Vec<ProviderConfig>> {
    let connection = lock_db(&state)?;
    providers::list_providers(&connection)
}

#[tauri::command]
pub fn provider_get(id: String, state: State<'_, AppState>) -> ApiResult<ProviderConfig> {
    let connection = lock_db(&state)?;
    providers::get_provider(&connection, &id)
}

#[tauri::command]
pub fn provider_create(
    input: CreateProviderInput,
    state: State<'_, AppState>,
) -> ApiResult<ProviderConfig> {
    let connection = lock_db(&state)?;
    providers::create_provider(&connection, input)
}

#[tauri::command]
pub fn provider_update(
    id: String,
    input: UpdateProviderInput,
    state: State<'_, AppState>,
) -> ApiResult<ProviderConfig> {
    let connection = lock_db(&state)?;
    providers::update_provider(&connection, &id, input)
}

#[tauri::command]
pub fn provider_delete(id: String, state: State<'_, AppState>) -> ApiResult<()> {
    let connection = lock_db(&state)?;
    providers::delete_provider(&connection, &id)
}

#[tauri::command]
pub fn provider_set_default(id: String, state: State<'_, AppState>) -> ApiResult<ProviderConfig> {
    let connection = lock_db(&state)?;
    providers::set_default_provider(&connection, &id)
}

#[tauri::command]
pub fn provider_set_api_key(
    provider_id: String,
    api_key: String,
    state: State<'_, AppState>,
) -> ApiResult<ProviderConfig> {
    let connection = lock_db(&state)?;
    providers::get_provider(&connection, &provider_id)?;
    secrets::store_api_key(&provider_id, &api_key)?;
    providers::get_provider(&connection, &provider_id)
}

#[tauri::command]
pub fn provider_delete_api_key(
    provider_id: String,
    state: State<'_, AppState>,
) -> ApiResult<ProviderConfig> {
    let connection = lock_db(&state)?;
    providers::get_provider(&connection, &provider_id)?;
    secrets::delete_api_key(&provider_id)?;
    providers::get_provider(&connection, &provider_id)
}

#[tauri::command]
pub async fn provider_test_connection(
    id: String,
    state: State<'_, AppState>,
) -> ApiResult<ProviderConnectionTest> {
    let provider = {
        let connection = lock_db(&state)?;
        providers::get_provider(&connection, &id)?
    };
    let client = state.http.clone();
    Ok(providers::test_provider_connection(&client, &provider).await)
}

#[tauri::command]
pub async fn provider_list_models(
    id: String,
    state: State<'_, AppState>,
) -> ApiResult<Vec<String>> {
    let provider = {
        let connection = lock_db(&state)?;
        providers::get_provider(&connection, &id)?
    };
    let api_key = secrets::require_api_key(&provider.id)?;
    let client = state.http.clone();
    providers::fetch_provider_models(
        &client,
        &provider,
        &api_key,
        crate::ai_http::DEFAULT_RETRY_BASE_MS,
    )
    .await
    .map_err(|error| error.to_api_error())
}

#[tauri::command]
pub async fn provider_generate_text(
    request: ProviderTextRequest,
    state: State<'_, AppState>,
) -> ApiResult<ProviderTextResponse> {
    let db = std::sync::Arc::clone(&state.db);
    providers::generate_text(db, request).await
}
