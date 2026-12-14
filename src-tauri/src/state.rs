use std::sync::{Arc, Mutex};

use rusqlite::Connection;

use crate::jobs::JobManager;
use crate::storage::StoragePaths;

pub struct AppState {
    pub db: Arc<Mutex<Connection>>,
    pub paths: StoragePaths,
    pub jobs: Arc<JobManager>,
    pub http: reqwest::Client,
}
