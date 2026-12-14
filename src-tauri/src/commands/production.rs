use tauri::State;

use crate::error::ApiResult;
use crate::models::{EpisodeImageRequest, EpisodeImagesResult};
use crate::production;
use crate::state::AppState;

#[tauri::command]
pub async fn storyboard_generate_episode_images(
    episode_id: String,
    input: EpisodeImageRequest,
    state: State<'_, AppState>,
) -> ApiResult<EpisodeImagesResult> {
    let db = std::sync::Arc::clone(&state.db);
    let paths = state.paths.clone();
    let client = state.http.clone();
    production::generate_episode_images_default(db, &paths, &client, &episode_id, input).await
}
