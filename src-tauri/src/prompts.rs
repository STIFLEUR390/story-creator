use rusqlite::{Connection, OptionalExtension, params};

use crate::error::{ApiError, ApiResult};
use crate::models::{PromptBuildInput, PromptBuildResult, PromptReference};
use crate::{presets, storage};

fn element_fragment(
    kind: &str,
    name: &str,
    description: Option<&str>,
    visual_markers: Option<&str>,
) -> String {
    let mut parts = vec![format!("{kind} récurrent « {} »", name.trim())];
    if let Some(description) = description.map(str::trim).filter(|value| !value.is_empty()) {
        parts.push(description.to_string());
    }
    if let Some(markers) = visual_markers
        .map(str::trim)
        .filter(|value| !value.is_empty())
    {
        parts.push(format!("marqueurs visuels stables : {markers}"));
    }
    format!("{}.", parts.join(" — "))
}

pub fn build_image_prompt(
    connection: &Connection,
    input: PromptBuildInput,
) -> ApiResult<PromptBuildResult> {
    let description = input.description.trim();
    if description.is_empty() {
        return Err(ApiError::validation(
            "La description de la scène ne peut pas être vide",
        ));
    }
    if description.chars().count() > 4000 {
        return Err(ApiError::validation(
            "La description de la scène ne peut pas dépasser 4000 caractères",
        ));
    }
    let extra_instructions = input
        .extra_instructions
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(ToOwned::to_owned);

    let project = storage::get_project(connection, &input.project_id)?;
    let style_id = match input.style_preset_id {
        Some(style_id) => style_id,
        None => match project.style_preset_id {
            Some(style_id) => style_id,
            None => connection
                .query_row(
                    "SELECT id FROM style_presets WHERE is_builtin = 1 ORDER BY created_at ASC LIMIT 1",
                    [],
                    |row| row.get::<_, String>(0),
                )
                .optional()?
                .ok_or_else(|| ApiError::not_found("Aucun preset de style disponible"))?,
        },
    };
    let style = presets::get_style(connection, &style_id)?;

    let mut characters = Vec::new();
    {
        let mut statement = connection.prepare(
            "SELECT id, name, description, visual_markers FROM characters WHERE project_id = ?1 ORDER BY name ASC, id ASC",
        )?;
        let rows = statement.query_map(params![project.id], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<String>>(3)?,
            ))
        })?;
        for row in rows {
            characters.push(row?);
        }
    }
    if let Some(selected_ids) = input.character_ids {
        let mut selected: Vec<(String, String, Option<String>, Option<String>)> = Vec::new();
        for id in selected_ids {
            let found = characters
                .iter()
                .find(|(character_id, ..)| character_id == &id)
                .cloned()
                .ok_or_else(|| {
                    ApiError::validation(format!(
                        "Le personnage '{id}' n'appartient pas au projet '{}'",
                        project.id
                    ))
                })?;
            if !selected.iter().any(|(existing_id, ..)| existing_id == &id) {
                selected.push(found);
            }
        }
        selected.sort_by(|left, right| left.1.cmp(&right.1).then(left.0.cmp(&right.0)));
        characters = selected;
    }

    let character_refs: Vec<PromptReference> = characters
        .iter()
        .map(|(id, name, description, markers)| PromptReference {
            id: id.clone(),
            name: name.clone(),
            fragment: element_fragment(
                "Personnage",
                name,
                description.as_deref(),
                markers.as_deref(),
            ),
        })
        .collect();

    let location_ref = match input.location_id {
        Some(location_id) => {
            let location = presets::get_location(connection, &location_id)?;
            if location.project_id != project.id {
                return Err(ApiError::validation(format!(
                    "Le lieu '{location_id}' n'appartient pas au projet '{}'",
                    project.id
                )));
            }
            Some(PromptReference {
                id: location.id.clone(),
                name: location.name.clone(),
                fragment: element_fragment(
                    "Lieu",
                    &location.name,
                    location.description.as_deref(),
                    location.visual_markers.as_deref(),
                ),
            })
        }
        None => None,
    };

    let mut sections = vec![
        style.prompt_prefix.trim().to_string(),
        description.to_string(),
    ];
    for reference in &character_refs {
        sections.push(reference.fragment.clone());
    }
    if let Some(location) = &location_ref {
        sections.push(location.fragment.clone());
    }
    sections.push(
        "Composition verticale 9:16, sujet centré dans la zone sûre, arrière-plan lisible, éclairage cohérent."
            .to_string(),
    );
    if let Some(extra) = extra_instructions {
        sections.push(extra);
    }
    sections.push(style.prompt_suffix.trim().to_string());

    Ok(PromptBuildResult {
        prompt: sections
            .into_iter()
            .filter(|section| !section.is_empty())
            .collect::<Vec<_>>()
            .join("\n"),
        style_preset_id: style.id,
        style_name: style.name,
        characters: character_refs,
        location: location_ref,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_database;
    use crate::models::CreateProjectInput;
    use crate::storage::{StoragePaths, create_project};
    use tempfile::tempdir;

    #[test]
    fn same_character_keeps_stable_fragment_across_prompts() {
        let dir = tempdir().unwrap();
        let paths = StoragePaths::new(dir.path().join("app-data"));
        let connection = open_database(&paths.db_path).unwrap();
        let project = create_project(
            &connection,
            &paths,
            CreateProjectInput {
                name: "Contes".into(),
                ..Default::default()
            },
        )
        .unwrap();
        let timestamp = "2026-01-01T00:00:00Z";
        connection
            .execute(
                "INSERT INTO characters (id, project_id, name, description, visual_markers, created_at, updated_at) VALUES ('char-1', ?1, 'Awa', 'Jeune fille curieuse', 'tresses ornées, pagne indigo', ?2, ?2)",
                params![project.id, timestamp],
            )
            .unwrap();
        let location = presets::create_location(
            &connection,
            crate::models::CreateLocationInput {
                project_id: project.id.clone(),
                name: "Village".into(),
                description: Some("Cases au bord du fleuve".into()),
                visual_markers: Some("baobab central, lumière dorée".into()),
            },
        )
        .unwrap();

        let first = build_image_prompt(
            &connection,
            PromptBuildInput {
                project_id: project.id.clone(),
                description: "Awa marche vers le fleuve".into(),
                location_id: Some(location.id.clone()),
                ..Default::default()
            },
        )
        .unwrap();
        let second = build_image_prompt(
            &connection,
            PromptBuildInput {
                project_id: project.id.clone(),
                style_preset_id: Some("style-watercolor".into()),
                description: "Awa observe la lune".into(),
                character_ids: Some(vec!["char-1".into()]),
                ..Default::default()
            },
        )
        .unwrap();

        assert_eq!(first.characters.len(), 1);
        assert!(first.prompt.contains(&first.characters[0].fragment));
        assert!(second.prompt.contains(&first.characters[0].fragment));
        assert!(first.prompt.contains("sans texte, sans filigrane"));
        assert!(first.prompt.contains("Lieu récurrent « Village »"));
        assert!(
            second.prompt.contains("style aquarelle") || second.style_name.contains("Aquarelle")
        );
        assert_eq!(first.style_preset_id, "style-african-cinematic");
        assert_eq!(second.style_preset_id, "style-watercolor");
    }

    #[test]
    fn validates_inputs_and_rejects_foreign_location() {
        let dir = tempdir().unwrap();
        let paths = StoragePaths::new(dir.path().join("app-data"));
        let connection = open_database(&paths.db_path).unwrap();
        let project = create_project(
            &connection,
            &paths,
            CreateProjectInput {
                name: "P1".into(),
                ..Default::default()
            },
        )
        .unwrap();
        let other = create_project(
            &connection,
            &paths,
            CreateProjectInput {
                name: "P2".into(),
                ..Default::default()
            },
        )
        .unwrap();
        let foreign_location = presets::create_location(
            &connection,
            crate::models::CreateLocationInput {
                project_id: other.id,
                name: "Ailleurs".into(),
                ..Default::default()
            },
        )
        .unwrap();
        let empty = build_image_prompt(
            &connection,
            PromptBuildInput {
                project_id: project.id.clone(),
                description: "  ".into(),
                ..Default::default()
            },
        )
        .unwrap_err();
        assert_eq!(empty.code, "VALIDATION_ERROR");
        let foreign = build_image_prompt(
            &connection,
            PromptBuildInput {
                project_id: project.id,
                description: "Scène".into(),
                location_id: Some(foreign_location.id),
                ..Default::default()
            },
        )
        .unwrap_err();
        assert_eq!(foreign.code, "VALIDATION_ERROR");
    }
}
