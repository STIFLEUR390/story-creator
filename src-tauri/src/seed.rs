use chrono::Utc;
use rusqlite::OptionalExtension;
use rusqlite::params;

use crate::error::ApiResult;

const DEFAULT_STYLE_SUFFIX: &str = "sans texte, sans filigrane, sans signature, aucun objet moderne, aucun anachronisme, cohérence des tenues et des visages";

pub fn seed_defaults(connection: &rusqlite::Connection) -> ApiResult<()> {
    let already_seeded: Option<String> = connection
        .query_row(
            "SELECT value FROM settings WHERE key = 'defaults_seeded_v1'",
            [],
            |row| row.get(0),
        )
        .optional()?;
    if already_seeded.as_deref() == Some("1") {
        // Keep the shipped default in sync with the deployed FreeLLMAPI endpoint
        // without overriding a value the user customized.
        connection.execute(
            "UPDATE provider_configs SET base_url = 'https://ia-freellmapi.applix.fr/v1', updated_at = ?1 WHERE id = 'freellmapi' AND base_url = 'http://localhost:3001/v1'",
            params![Utc::now().to_rfc3339()],
        )?;
        // The deployed FreeLLMAPI media catalog routes speech/images through
        // model "auto"; migrate the old provider-specific preset placeholders.
        connection.execute(
            "UPDATE voice_profiles SET model = 'auto', updated_at = ?1 WHERE provider_id = 'freellmapi' AND model IN ('elevenlabs/eleven-multilingual-v2', 'google/gemini-2.5-flash-preview-tts', 'azure/mai-voice-1')",
            params![Utc::now().to_rfc3339()],
        )?;
        return Ok(());
    }
    let timestamp = Utc::now().to_rfc3339();

    // Provider profiles: FreeLLMAPI first, OpenRouter as fallback.
    connection.execute(
        "INSERT OR IGNORE INTO provider_configs (id, name, base_url, kind, models_json, capabilities_json, is_default, priority, enabled, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, 10, 1, ?7, ?7)",
        params![
            "freellmapi",
            "FreeLLMAPI (priorité)",
            "https://ia-freellmapi.applix.fr/v1",
            "openai-compatible",
            r#"{"text":["auto","auto:smart","auto:fast","auto:balanced"],"image":["auto"],"tts":["auto"]}"#,
            r#"{"text":true,"image":true,"tts":true,"vision":true}"#,
            timestamp
        ],
    )?;
    connection.execute(
        "INSERT OR IGNORE INTO provider_configs (id, name, base_url, kind, models_json, capabilities_json, is_default, priority, enabled, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 20, 1, ?7, ?7)",
        params![
            "openrouter",
            "OpenRouter (secours)",
            "https://openrouter.ai/api/v1",
            "openrouter",
            r#"{"text":["openrouter/auto"],"image":["google/gemini-2.5-flash-image"],"tts":["openai/gpt-audio-mini"]}"#,
            r#"{"text":true,"image":true,"tts":true,"vision":true}"#,
            timestamp
        ],
    )?;

    let styles = [
        (
            "style-african-cinematic",
            "Peinture africaine cinématographique",
            "Huiles riches, lumière dorée de l'heure bleue, textures artisanales, motifs culturels authentiques.",
            "peinture africaine cinématographique, huiles riches, lumière dorée de l'heure bleue, textures artisanales, composition verticale cinématographique",
        ),
        (
            "style-photoreal",
            "Photoréaliste",
            "Rendu photographique réaliste, lumière naturelle et détails fins.",
            "photographie réaliste, objectif 35mm, lumière naturelle cinématographique, détail fin, profondeur de champ, composition verticale",
        ),
        (
            "style-engraving",
            "Estampe",
            "Gravure à l'encre, hachures fines et palette limitée.",
            "estampe gravée à l'encre, hachures fines, palette limitée, papier texturé, composition verticale",
        ),
        (
            "style-watercolor",
            "Aquarelle narrative",
            "Lavis lumineux, contours souples et papier grain fin.",
            "aquarelle narrative, lavis lumineux, contours souples, papier grain fin, composition verticale",
        ),
        (
            "style-animation-2d",
            "Animation 2D",
            "Illustration animée stylisée, aplats de couleur et lignes nettes.",
            "illustration animée 2D stylisée, aplats de couleur, lignes nettes, éclairage chaleureux, composition verticale",
        ),
    ];
    for (id, name, description, prefix) in styles {
        connection.execute(
            "INSERT OR IGNORE INTO style_presets (id, name, description, prompt_prefix, prompt_suffix, is_builtin, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?6)",
            params![id, name, description, prefix, DEFAULT_STYLE_SUFFIX, timestamp],
        )?;
    }

    let platforms = [
        (
            "platform-tiktok",
            "tiktok",
            "TikTok",
            r#"{"top":120,"bottom":420,"left":60,"right":60}"#,
        ),
        (
            "platform-youtube-shorts",
            "youtube-shorts",
            "YouTube Shorts",
            r#"{"top":140,"bottom":380,"left":60,"right":60}"#,
        ),
        (
            "platform-instagram-reels",
            "instagram-reels",
            "Instagram Reels",
            r#"{"top":140,"bottom":400,"left":60,"right":60}"#,
        ),
        (
            "platform-facebook-reels",
            "facebook-reels",
            "Facebook Reels",
            r#"{"top":120,"bottom":420,"left":60,"right":60}"#,
        ),
    ];
    for (id, slug, name, safe_zones) in platforms {
        connection.execute(
            "INSERT OR IGNORE INTO platform_presets (id, slug, name, aspect_ratio, width, height, fps, min_duration_s, max_duration_s, safe_zones_json, metadata_json, is_builtin, created_at, updated_at) VALUES (?1, ?2, ?3, '9:16', 1080, 1920, 30, 30, 90, ?4, '{}', 1, ?5, ?5)",
            params![id, slug, name, safe_zones, timestamp],
        )?;
    }

    let voices = [
        (
            "voice-preset-fr-elevenlabs",
            "Français — FreeLLMAPI (voix chaleureuse)",
            "auto",
            "nova",
            "Narration française chaleureuse, débit naturel, articulation soignée.",
        ),
        (
            "voice-preset-fr-gemini",
            "Français — FreeLLMAPI (voix posée)",
            "auto",
            "alloy",
            "Voix posée et claire, idéale pour un conte oral.",
        ),
        (
            "voice-preset-fr-azure",
            "Français — FreeLLMAPI (voix douce)",
            "auto",
            "shimmer",
            "Voix féminine douce et expressive.",
        ),
    ];
    for (id, name, model, voice, instructions) in voices {
        connection.execute(
            "INSERT OR IGNORE INTO voice_profiles (id, project_id, name, provider_id, model, voice, language, instructions, params_json, created_at, updated_at) VALUES (?1, NULL, ?2, 'freellmapi', ?3, ?4, 'fr', ?5, '{\"speed\":1.0,\"response_format\":\"mp3\"}', ?6, ?6)",
            params![id, name, model, voice, instructions, timestamp],
        )?;
    }

    connection.execute(
        "INSERT INTO settings (key, value, updated_at) VALUES ('defaults_seeded_v1', '1', ?1) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
        params![timestamp],
    )?;

    Ok(())
}
