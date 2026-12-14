use tauri::State;

use crate::error::{ApiError, ApiResult};
use crate::jobs;
use crate::models::{Job, JobLog};
use crate::state::AppState;

fn lock_db(state: &AppState) -> ApiResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    state
        .db
        .lock()
        .map_err(|_| ApiError::internal("Database lock poisoned"))
}

#[tauri::command]
pub fn jobs_list(project_id: Option<String>, state: State<'_, AppState>) -> ApiResult<Vec<Job>> {
    let connection = lock_db(&state)?;
    jobs::list_jobs(&connection, project_id.as_deref())
}

#[tauri::command]
pub fn job_get(id: String, state: State<'_, AppState>) -> ApiResult<Job> {
    let connection = lock_db(&state)?;
    jobs::get_job(&connection, &id)
}

#[tauri::command]
pub fn job_logs(id: String, state: State<'_, AppState>) -> ApiResult<Vec<JobLog>> {
    let connection = lock_db(&state)?;
    jobs::list_job_logs(&connection, &id)
}

#[tauri::command]
pub fn job_cancel(id: String, state: State<'_, AppState>) -> ApiResult<Job> {
    state.jobs.cancel(&id)
}

#[tauri::command]
pub fn job_retry(id: String, state: State<'_, AppState>) -> ApiResult<Job> {
    state.jobs.retry(&id)
}
