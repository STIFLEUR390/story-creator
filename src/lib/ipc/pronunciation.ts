import { invokeCommand } from "./client"
import type {
  PronunciationPreview,
  PronunciationRule,
  PronunciationRuleInput,
  PronunciationSynthesizePreview,
  TtsSynthesizeInput,
} from "./types"

export function listPronunciationRules(projectId: string) {
  return invokeCommand<PronunciationRule[]>("pronunciation_rules_list", {
    projectId,
  })
}

export function savePronunciationRule(
  projectId: string,
  input: PronunciationRuleInput
) {
  return invokeCommand<PronunciationRule[]>("pronunciation_rule_save", {
    projectId,
    input,
  })
}

export function deletePronunciationRule(projectId: string, id: string) {
  return invokeCommand<PronunciationRule[]>("pronunciation_rule_delete", {
    projectId,
    id,
  })
}

export function seedPronunciationRules(projectId: string) {
  return invokeCommand<PronunciationRule[]>("pronunciation_rules_seed", {
    projectId,
  })
}

export function previewPronunciation(projectId: string, text: string) {
  return invokeCommand<PronunciationPreview>("pronunciation_preview", {
    projectId,
    text,
  })
}

export function synthesizePronunciationPreview(
  projectId: string,
  input: TtsSynthesizeInput
) {
  return invokeCommand<PronunciationSynthesizePreview>(
    "pronunciation_synthesize_preview",
    { projectId, input }
  )
}

export function exportPronunciationLexicon(projectId: string) {
  return invokeCommand<string>("pronunciation_lexicon_export", { projectId })
}

export function exportPronunciationLexiconFile(
  projectId: string,
  destination: string
) {
  return invokeCommand<string>("pronunciation_lexicon_export_file", {
    projectId,
    destination,
  })
}

export function importPronunciationLexicon(projectId: string, json: string) {
  return invokeCommand<PronunciationRule[]>("pronunciation_lexicon_import", {
    projectId,
    json,
  })
}
