use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;

use crate::error::{ApiError, ApiResult};
use crate::models::TextFileSelection;
use crate::security;

fn path_string(path: tauri_plugin_dialog::FilePath) -> Option<String> {
    path.into_path()
        .ok()
        .map(|value| value.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn dialog_pick_file(purpose: String, app: AppHandle) -> ApiResult<Option<String>> {
    let purpose = purpose.trim().to_lowercase();
    let mut dialog = app.dialog().file();
    dialog = match purpose.as_str() {
        "text" => dialog.add_filter("Fichiers texte", &["txt", "md", "markdown"]),
        "image" => dialog.add_filter("Images", &["png", "jpg", "jpeg", "webp", "gif"]),
        "audio" => dialog.add_filter("Audio", &["wav", "mp3", "ogg", "flac", "m4a", "aac"]),
        "media" => dialog
            .add_filter("Images", &["png", "jpg", "jpeg", "webp", "gif"])
            .add_filter("Audio", &["wav", "mp3", "ogg", "flac", "m4a", "aac"]),
        "archive" => dialog.add_filter("Archives de projet", &["zip"]),
        "json" => dialog.add_filter("Lexique JSON", &["json"]),
        "executable" => {
            #[cfg(windows)]
            {
                dialog = dialog.add_filter("Exécutables", &["exe"]);
            }
            dialog
        }
        _ => return Err(ApiError::validation("Type de fichier demandé inconnu")),
    };
    let selected = dialog.blocking_pick_file().and_then(path_string);
    Ok(selected)
}

#[tauri::command]
pub async fn dialog_pick_text_file(app: AppHandle) -> ApiResult<Option<TextFileSelection>> {
    let Some(path) = app
        .dialog()
        .file()
        .add_filter("Fichiers texte", &["txt", "md", "markdown"])
        .blocking_pick_file()
        .and_then(path_string)
    else {
        return Ok(None);
    };
    let path_buf = std::path::PathBuf::from(&path);
    let bytes = security::read_file_limited(&path_buf, 1_500_000)?;
    let content = String::from_utf8(bytes)
        .map_err(|_| ApiError::validation("Le fichier texte doit être encodé en UTF-8"))?;
    let name = path_buf
        .file_name()
        .and_then(|value| value.to_str())
        .unwrap_or("source.txt")
        .to_string();
    Ok(Some(TextFileSelection {
        path,
        name,
        content,
    }))
}

#[tauri::command]
pub async fn dialog_pick_lexicon_file(app: AppHandle) -> ApiResult<Option<TextFileSelection>> {
    let Some(path) = app
        .dialog()
        .file()
        .add_filter("Lexique JSON", &["json"])
        .blocking_pick_file()
        .and_then(path_string)
    else {
        return Ok(None);
    };
    let path_buf = std::path::PathBuf::from(&path);
    let bytes = security::read_file_limited(&path_buf, 500_000)?;
    let content = String::from_utf8(bytes)
        .map_err(|_| ApiError::validation("Le lexique doit être encodé en UTF-8"))?;
    let name = path_buf
        .file_name()
        .and_then(|value| value.to_str())
        .unwrap_or("lexique.json")
        .to_string();
    Ok(Some(TextFileSelection {
        path,
        name,
        content,
    }))
}

fn sanitize_default_name(value: Option<String>, extension: &str) -> String {
    let cleaned: String = value
        .unwrap_or_default()
        .trim()
        .chars()
        .filter(|character| {
            !matches!(
                character,
                '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|'
            )
        })
        .take(80)
        .collect();
    let cleaned = cleaned.trim().trim_end_matches('.');
    let base = if cleaned.is_empty() {
        "story-creator".to_string()
    } else {
        cleaned.to_string()
    };
    if base
        .to_ascii_lowercase()
        .ends_with(&format!(".{extension}"))
    {
        base
    } else {
        format!("{base}.{extension}")
    }
}

#[tauri::command]
pub async fn dialog_save_file(
    purpose: String,
    default_name: Option<String>,
    app: AppHandle,
) -> ApiResult<Option<String>> {
    let purpose = purpose.trim().to_lowercase();
    let (extension, label) = match purpose.as_str() {
        "archive" => ("zip", "Archive de projet"),
        "json" => ("json", "Lexique JSON"),
        _ => return Err(ApiError::validation("Type d'export demandé inconnu")),
    };
    let file_name = sanitize_default_name(default_name, extension);
    let selected = app
        .dialog()
        .file()
        .add_filter(label, &[extension])
        .set_file_name(file_name)
        .blocking_save_file()
        .and_then(path_string);
    Ok(selected)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitizes_default_export_file_names() {
        assert_eq!(
            sanitize_default_name(Some("../conte: test".into()), "zip"),
            "..conte test.zip"
        );
        assert_eq!(
            sanitize_default_name(Some("mon_projet.zip".into()), "zip"),
            "mon_projet.zip"
        );
        assert_eq!(
            sanitize_default_name(Some("   ".into()), "zip"),
            "story-creator.zip"
        );
    }
}
