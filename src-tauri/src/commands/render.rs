use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::models::{Job, RenderInput, RenderPreview, RenderQaReport};
use crate::render;
use crate::state::AppState;
use crate::{platform, qa, storage, subtitles};

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn render_start(input: RenderInput, state: State<'_, AppState>) -> ApiResult<Job> {
    let project_id = {
        let connection = lock_db(&state)?;
        render::episode_project_id(&connection, &input.episode_id)?
    };
    render::render_start(&state.jobs, project_id, input)
}

#[tauri::command]
pub fn render_preview(
    episode_id: String,
    platform_preset_id: String,
    state: State<'_, AppState>,
) -> ApiResult<RenderPreview> {
    let connection = lock_db(&state)?;
    render::render_preview(&connection, &state.paths, &episode_id, &platform_preset_id)
}

#[tauri::command]
pub fn render_validate(
    episode_id: String,
    platform_preset_id: String,
    state: State<'_, AppState>,
) -> ApiResult<RenderQaReport> {
    let connection = lock_db(&state)?;
    let (project_id, episode_number): (String, i64) = connection
        .query_row(
            "SELECT project_id, number FROM episodes WHERE id = ?1",
            rusqlite::params![episode_id],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(|_| ApiError::not_found("Épisode introuvable"))?;
    let platform = platform::get_platform(&connection, &platform_preset_id)?;
    let relative = format!("out/{episode_number:02}-{}.mp4", platform.slug);
    let video_path =
        crate::security::resolve_inside_project(&state.paths, &project_id, &relative, &["out"])?;
    if !video_path.is_file() {
        return Err(ApiError::not_found(format!(
            "Rendu introuvable: {relative}"
        )));
    }
    let subtitle = subtitles::generate_subtitles(
        &connection,
        &state.paths,
        &episode_id,
        Some(&platform_preset_id),
    )
    .ok();
    storage::get_project(&connection, &project_id)?;
    qa::validate_render(
        &connection,
        &state.paths,
        &episode_id,
        &platform_preset_id,
        &video_path,
        subtitle.as_ref(),
    )
}
