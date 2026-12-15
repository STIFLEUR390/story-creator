use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};

use futures::StreamExt;
use rusqlite::Connection;
use sha2::{Digest, Sha256};

use crate::error::{ApiError, ApiResult};
use crate::models::LocalTtsVoice;
use crate::security;
use crate::storage::{StoragePaths, read_setting};

const DEFAULT_VOICE: &str = "fr_FR-siwis-medium";

struct VoiceSpec {
    id: &'static str,
    label: &'static str,
    language: &'static str,
    quality: &'static str,
    license: &'static str,
    attribution: Option<&'static str>,
    bytes: i64,
    sha256: &'static str,
    config_bytes: i64,
    config_sha256: &'static str,
    default: bool,
}

const CATALOG: &[VoiceSpec] = &[
    VoiceSpec {
        id: DEFAULT_VOICE,
        label: "Siwis — français (moyenne, recommandée)",
        language: "fr_FR",
        quality: "medium",
        license: "CC-BY 4.0",
        attribution: Some("Voix SIWIS (Université d'Édimbourg), licence CC-BY 4.0"),
        bytes: 63_221_984,
        sha256: "b1d946fd68d0347155fa59bce0a018924abbef3c1561181db45ca463d83963ef",
        config_bytes: 6_369,
        config_sha256: "3b3efdbcdcae930c40d8255527170ec5c87bf05e510b67f53d75fd028df40f43",
        default: true,
    },
    VoiceSpec {
        id: "fr_FR-mls-medium",
        label: "MLS — français (moyenne)",
        language: "fr_FR",
        quality: "medium",
        license: "CC-BY 4.0",
        attribution: Some("Voix MLS (LibriVox/MLS), licence CC-BY 4.0"),
        bytes: 76_733_750,
        sha256: "0ed223f78466917f2bae05ee90096ce69ab1fdeb251f55590d0e7422d234e162",
        config_bytes: 7_036,
        config_sha256: "252b0b0a6e4cc4949e23eccb956f9c779986c32f934f2f7e2191e5fdc2edca61",
        default: false,
    },
    VoiceSpec {
        id: "fr_FR-gilles-low",
        label: "Gilles — français (légère, rapide)",
        language: "fr_FR",
        quality: "low",
        license: "CC0",
        attribution: None,
        bytes: 63_104_526,
        sha256: "5cd711846720e261c2a176f6924c198a7424d0a75dd4b0a5357a5fb9cb739285",
        config_bytes: 4_158,
        config_sha256: "5a47cc0789e91267d17666bbec842dd92950669271a09023eb6970ee364cf88a",
        default: false,
    },
];

fn voice_url(id: &str, config: bool) -> String {
    let (locale, name, quality) = if id == "fr_FR-siwis-medium" {
        ("fr/fr_FR", "siwis", "medium")
    } else if id == "fr_FR-mls-medium" {
        ("fr/fr_FR", "mls", "medium")
    } else {
        ("fr/fr_FR", "gilles", "low")
    };
    let suffix = if config { ".onnx.json" } else { ".onnx" };
    format!(
        "https://huggingface.co/rhasspy/piper-voices/resolve/main/{locale}/{name}/{quality}/{id}{suffix}"
    )
}

fn find_spec(voice_id: &str) -> ApiResult<&'static VoiceSpec> {
    CATALOG
        .iter()
        .find(|spec| spec.id == voice_id)
        .ok_or_else(|| ApiError::not_found(format!("Voix locale inconnue: {voice_id}")))
}

pub fn voices_dir(paths: &StoragePaths) -> PathBuf {
    paths.app_data_dir.join("models").join("piper")
}

pub fn voice_model_path(paths: &StoragePaths, voice_id: &str) -> PathBuf {
    voices_dir(paths).join(format!("{voice_id}.onnx"))
}

pub fn voice_config_path(paths: &StoragePaths, voice_id: &str) -> PathBuf {
    voices_dir(paths).join(format!("{voice_id}.onnx.json"))
}

pub fn voice_installed(paths: &StoragePaths, voice_id: &str) -> bool {
    let model = voice_model_path(paths, voice_id);
    let config = voice_config_path(paths, voice_id);
    model.is_file()
        && config.is_file()
        && std::fs::metadata(&model)
            .map(|m| m.len() > 0)
            .unwrap_or(false)
        && std::fs::metadata(&config)
            .map(|m| m.len() > 0)
            .unwrap_or(false)
}

fn to_option(paths: &StoragePaths, spec: &VoiceSpec) -> LocalTtsVoice {
    LocalTtsVoice {
        id: spec.id.to_string(),
        label: spec.label.to_string(),
        language: spec.language.to_string(),
        quality: spec.quality.to_string(),
        license: spec.license.to_string(),
        attribution: spec.attribution.map(str::to_string),
        bytes: spec.bytes,
        url: voice_url(spec.id, false),
        sha256: spec.sha256.to_string(),
        config_bytes: spec.config_bytes,
        config_url: voice_url(spec.id, true),
        config_sha256: spec.config_sha256.to_string(),
        downloaded: voice_installed(paths, spec.id),
        default: spec.default,
    }
}

pub fn list_voices(paths: &StoragePaths) -> Vec<LocalTtsVoice> {
    CATALOG.iter().map(|spec| to_option(paths, spec)).collect()
}

pub fn delete_voice(paths: &StoragePaths, voice_id: &str) -> ApiResult<Vec<LocalTtsVoice>> {
    find_spec(voice_id)?;
    let dir = voices_dir(paths);
    for path in [
        voice_model_path(paths, voice_id),
        voice_config_path(paths, voice_id),
        dir.join(format!("{voice_id}.onnx.part")),
        dir.join(format!("{voice_id}.onnx.json.part")),
    ] {
        if path.is_file() {
            std::fs::remove_file(&path)?;
        }
    }
    Ok(list_voices(paths))
}

fn sha256_file(path: &Path) -> ApiResult<String> {
    let mut file = std::fs::File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buffer = [0u8; 64 * 1024];
    loop {
        let read = file.read(&mut buffer)?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

pub fn download_client() -> ApiResult<reqwest::Client> {
    reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::limited(10))
        .build()
        .map_err(|error| ApiError::internal(format!("Client de téléchargement: {error}")))
}

pub async fn download_file(
    client: &reqwest::Client,
    url: &str,
    destination: &Path,
    sha256: &str,
    expected_bytes: u64,
    cancel: &AtomicBool,
    mut on_progress: impl FnMut(u64),
) -> ApiResult<()> {
    if let Some(parent) = destination.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let part = destination.with_file_name(format!(
        "{}.part",
        destination
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
            .unwrap_or_else(|| "download".to_string())
    ));
    let existing = std::fs::metadata(&part).map(|meta| meta.len()).unwrap_or(0);
    if existing >= expected_bytes && expected_bytes > 0 {
        let _ = std::fs::remove_file(&part);
    }
    let resume_from = std::fs::metadata(&part).map(|meta| meta.len()).unwrap_or(0);
    if resume_from > 0 && resume_from < expected_bytes {
        on_progress(resume_from);
    } else if resume_from >= expected_bytes && expected_bytes > 0 {
        on_progress(0);
    }
    let mut request = client.get(url);
    if resume_from > 0 {
        request = request.header(reqwest::header::RANGE, format!("bytes={resume_from}-"));
    }
    let response = request.send().await.map_err(|error| {
        ApiError::new("DOWNLOAD_ERROR", format!("Téléchargement voix: {error}"))
    })?;
    if !response.status().is_success() {
        return Err(ApiError::new(
            "DOWNLOAD_ERROR",
            format!("Téléchargement voix: HTTP {}", response.status()),
        ));
    }
    let append = resume_from > 0 && response.status() == reqwest::StatusCode::PARTIAL_CONTENT;
    let mut downloaded = if append { resume_from } else { 0 };
    let mut file = if append {
        std::fs::OpenOptions::new().append(true).open(&part)?
    } else {
        std::fs::File::create(&part)?
    };
    let mut stream = response.bytes_stream();
    while let Some(chunk) = stream.next().await {
        if cancel.load(Ordering::SeqCst) {
            return Err(ApiError::new("DOWNLOAD_CANCELLED", "Téléchargement annulé"));
        }
        let chunk = chunk.map_err(|error| {
            ApiError::new(
                "DOWNLOAD_ERROR",
                format!("Lecture du téléchargement: {error}"),
            )
        })?;
        file.write_all(&chunk)?;
        downloaded += chunk.len() as u64;
        on_progress(downloaded);
    }
    file.flush()?;
    drop(file);
    if downloaded != expected_bytes {
        return Err(ApiError::new(
            "DOWNLOAD_ERROR",
            format!(
                "Taille incorrecte pour {}: {downloaded} au lieu de {expected_bytes}",
                destination.display()
            ),
        ));
    }
    let actual = sha256_file(&part)?;
    if actual != sha256 {
        let _ = std::fs::remove_file(&part);
        return Err(ApiError::new(
            "DOWNLOAD_HASH_MISMATCH",
            format!("SHA-256 incorrect pour {}: {actual}", destination.display()),
        ));
    }
    if destination.exists() {
        let _ = std::fs::remove_file(destination);
    }
    std::fs::rename(&part, destination)?;
    Ok(())
}

pub fn piper_binary(connection: &Connection, paths: &StoragePaths) -> ApiResult<PathBuf> {
    if let Ok(Some(configured)) = read_setting(connection, "piper_path") {
        let configured = configured.trim();
        if !configured.is_empty() {
            return security::validate_executable_path(configured).map_err(|error| {
                ApiError::new(
                    "PIPER_UNAVAILABLE",
                    format!("piper configuré invalide: {}", error.message),
                )
            });
        }
    }
    for key in ["STORY_CREATOR_PIPER_PATH", "PIPER_PATH"] {
        if let Ok(value) = std::env::var(key) {
            let trimmed = value.trim();
            if !trimmed.is_empty() {
                if let Ok(path) = security::validate_executable_path(trimmed) {
                    return Ok(path);
                }
            }
        }
    }
    let candidate = paths
        .app_data_dir
        .join("bin")
        .join(format!("piper{}", std::env::consts::EXE_SUFFIX));
    if candidate.is_file() {
        if let Ok(path) = security::validate_executable_path(&candidate.to_string_lossy()) {
            return Ok(path);
        }
    }
    let file_name = format!("piper{}", std::env::consts::EXE_SUFFIX);
    if let Some(path_env) = std::env::var_os("PATH") {
        for directory in std::env::split_paths(&path_env) {
            let candidate = directory.join(&file_name);
            if candidate.is_file() {
                if let Ok(path) = security::validate_executable_path(&candidate.to_string_lossy()) {
                    return Ok(path);
                }
            }
        }
    }
    Err(ApiError::new(
        "PIPER_UNAVAILABLE",
        "Binaire piper introuvable (installez-le, ou configurez piper_path / STORY_CREATOR_PIPER_PATH)",
    ))
}

pub fn synthesize_wav(
    connection: &Connection,
    paths: &StoragePaths,
    voice_id: &str,
    text: &str,
    output: &Path,
    speed: Option<f32>,
) -> ApiResult<()> {
    let spec = find_spec(voice_id)?;
    if !voice_installed(paths, voice_id) {
        return Err(ApiError::new(
            "LOCAL_VOICE_MISSING",
            format!(
                "La voix locale {} n'est pas téléchargée (Réglages → Voix)",
                spec.label
            ),
        ));
    }
    let piper = piper_binary(connection, paths)?;
    if let Some(parent) = output.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let mut command = Command::new(&piper);
    command
        .arg("-m")
        .arg(voice_model_path(paths, voice_id))
        .arg("-c")
        .arg(voice_config_path(paths, voice_id))
        .arg("-f")
        .arg(output)
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());
    if let Some(speed) = speed {
        let clamped = speed.clamp(0.25, 4.0);
        command
            .arg("--length-scale")
            .arg(format!("{:.3}", 1.0 / clamped));
    }
    let mut child = command
        .spawn()
        .map_err(|error| ApiError::new("PIPER_ERROR", format!("Lancement piper: {error}")))?;
    if let Some(mut stdin) = child.stdin.take() {
        stdin
            .write_all(text.as_bytes())
            .map_err(|error| ApiError::new("PIPER_ERROR", format!("Entrée piper: {error}")))?;
    }
    let result = child
        .wait_with_output()
        .map_err(|error| ApiError::new("PIPER_ERROR", format!("Attente piper: {error}")))?;
    if !result.status.success() {
        let stderr = String::from_utf8_lossy(&result.stderr);
        return Err(ApiError::new(
            "PIPER_ERROR",
            format!(
                "Synthèse locale échouée: {}",
                stderr.chars().take(600).collect::<String>()
            ),
        ));
    }
    if !output.is_file() {
        return Err(ApiError::new(
            "PIPER_ERROR",
            "Piper n'a produit aucun fichier audio",
        ));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::TcpListener;
    use std::thread;
    use tempfile::tempdir;

    #[test]
    fn catalog_hashes_are_sha256_and_excludes_agpl_voice() {
        assert!(
            list_voices(&StoragePaths::new(tempdir().unwrap().path().join("data")))
                .iter()
                .all(|voice| voice.sha256.len() == 64 && voice.config_sha256.len() == 64)
        );
        assert!(find_spec("fr_FR-tom-medium").is_err());
        assert!(find_spec("fr_FR-upmc-medium").is_err());
    }

    #[tokio::test]
    async fn download_client_follows_cross_origin_redirect() {
        let target = TcpListener::bind("127.0.0.1:0").unwrap();
        let target_addr = target.local_addr().unwrap();
        let payload = b"redirected-voice".to_vec();
        let payload_clone = payload.clone();
        let target_handle = thread::spawn(move || {
            let (mut stream, _) = target.accept().unwrap();
            let mut buffer = [0u8; 1024];
            let _ = stream.read(&mut buffer);
            let head = format!(
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                payload_clone.len()
            );
            let _ = stream.write_all(head.as_bytes());
            let _ = stream.write_all(&payload_clone);
        });
        let source = TcpListener::bind("127.0.0.1:0").unwrap();
        let source_addr = source.local_addr().unwrap();
        let source_handle = thread::spawn(move || {
            let (mut stream, _) = source.accept().unwrap();
            let mut buffer = [0u8; 1024];
            let _ = stream.read(&mut buffer);
            let head = format!(
                "HTTP/1.1 302 Found\r\nLocation: http://{target_addr}/voice.bin\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
            );
            let _ = stream.write_all(head.as_bytes());
        });
        let dir = tempdir().unwrap();
        let destination = dir.path().join("voice.bin");
        let digest = format!("{:x}", Sha256::digest(&payload));
        let cancel = AtomicBool::new(false);
        let client = download_client().unwrap();
        download_file(
            &client,
            &format!("http://{source_addr}/voice.bin"),
            &destination,
            &digest,
            payload.len() as u64,
            &cancel,
            |_| {},
        )
        .await
        .unwrap();
        source_handle.join().unwrap();
        target_handle.join().unwrap();
        assert_eq!(std::fs::read(&destination).unwrap(), payload);
    }

    #[tokio::test]
    async fn downloads_resumes_and_verifies_hash() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        let payload = b"0123456789abcdef".to_vec();
        let payload_for_server = payload.clone();
        let handle = thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut buffer = [0u8; 4096];
            let read = stream.read(&mut buffer).unwrap_or(0);
            let request = String::from_utf8_lossy(&buffer[..read]).to_string();
            let start = request
                .lines()
                .find_map(|line| {
                    line.to_lowercase()
                        .strip_prefix("range: bytes=")
                        .map(|v| v.to_string())
                })
                .and_then(|value| {
                    value
                        .split('-')
                        .next()
                        .and_then(|v| v.trim().parse::<usize>().ok())
                })
                .unwrap_or(0);
            let body = &payload_for_server[start..];
            let status = if start > 0 {
                "206 Partial Content"
            } else {
                "200 OK"
            };
            let extra = if start > 0 {
                format!(
                    "Content-Range: bytes {start}-{}/{}\r\n",
                    payload_for_server.len() - 1,
                    payload_for_server.len()
                )
            } else {
                String::new()
            };
            let head = format!(
                "HTTP/1.1 {status}\r\nContent-Length: {}\r\n{extra}Connection: close\r\n\r\n",
                body.len()
            );
            let _ = stream.write_all(head.as_bytes());
            let _ = stream.write_all(body);
        });
        let dir = tempdir().unwrap();
        let destination = dir.path().join("voice.bin");
        let part = dir.path().join("voice.bin.part");
        std::fs::write(&part, &payload[..5]).unwrap();
        let digest = format!("{:x}", Sha256::digest(&payload));
        let cancel = AtomicBool::new(false);
        let client = reqwest::Client::new();
        download_file(
            &client,
            &format!("http://{addr}/voice.bin"),
            &destination,
            &digest,
            payload.len() as u64,
            &cancel,
            |_| {},
        )
        .await
        .unwrap();
        handle.join().unwrap();
        assert_eq!(std::fs::read(&destination).unwrap(), payload);
        assert!(!part.exists());
    }
    #[cfg(unix)]
    #[tokio::test]
    async fn synthesizes_locally_without_api_key_and_caches() {
        use crate::db::open_database;
        use crate::models::{CreateProjectInput, TtsSynthesizeInput};
        use crate::storage::{create_project, write_setting};
        use std::os::unix::fs::PermissionsExt;

        let dir = tempdir().unwrap();
        let paths = StoragePaths::new(dir.path().join("app-data"));
        let connection = open_database(&paths.db_path).unwrap();
        let project = create_project(
            &connection,
            &paths,
            CreateProjectInput {
                name: "Local".into(),
                ..Default::default()
            },
        )
        .unwrap();
        let model_dir = voices_dir(&paths);
        std::fs::create_dir_all(&model_dir).unwrap();
        for voice in CATALOG {
            std::fs::write(voice_model_path(&paths, voice.id), b"model").unwrap();
            std::fs::write(voice_config_path(&paths, voice.id), b"{}").unwrap();
        }
        let fixture = dir.path().join("fake.wav");
        std::fs::write(&fixture, b"RIFFfakewavdata").unwrap();
        let script = dir.path().join("piper");
        std::fs::write(
            &script,
            format!(
                "#!/bin/sh\nout=\"\"\nwhile [ $# -gt 0 ]; do\n  if [ \"$1\" = \"-f\" ]; then shift; out=\"$1\"; fi\n  shift\ndone\ncp '{}' \"$out\"\n",
                fixture.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&script, std::fs::Permissions::from_mode(0o755)).unwrap();
        write_setting(&connection, "piper_path", script.to_str().unwrap()).unwrap();
        let ffprobe = dir.path().join("ffprobe");
        std::fs::write(&ffprobe, "#!/bin/sh\necho 1.250000\n").unwrap();
        std::fs::set_permissions(&ffprobe, std::fs::Permissions::from_mode(0o755)).unwrap();
        write_setting(&connection, "ffprobe_path", ffprobe.to_str().unwrap()).unwrap();
        let db = std::sync::Arc::new(std::sync::Mutex::new(connection));
        let client = reqwest::Client::new();
        let input = TtsSynthesizeInput {
            project_id: Some(project.id.clone()),
            voice_profile_id: Some("voice-preset-local-siwis".into()),
            text: "Makeda marche vers le fleuve.".into(),
            ..Default::default()
        };
        let first = crate::tts::synthesize_speech_default(
            std::sync::Arc::clone(&db),
            &paths,
            &client,
            input.clone(),
        )
        .await
        .unwrap();
        assert_eq!(first.provider_id, "local-piper");
        assert_eq!(first.format, "wav");
        assert_eq!(first.duration_ms, 1250);
        assert!(!first.cached);
        assert!(Path::new(&first.path).is_file());
        let second = crate::tts::synthesize_speech_default(
            std::sync::Arc::clone(&db),
            &paths,
            &client,
            input,
        )
        .await
        .unwrap();
        assert!(second.cached);
        assert_eq!(second.cache_key, first.cache_key);
    }
}
