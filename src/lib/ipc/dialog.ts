import { invokeCommand } from "./client"
import type { TextFileSelection } from "./types"

export type DialogFilePurpose =
  "text" | "image" | "audio" | "media" | "archive" | "executable" | "json"

export function pickFile(purpose: DialogFilePurpose) {
  return invokeCommand<string | null>("dialog_pick_file", { purpose })
}

export function pickTextFile() {
  return invokeCommand<TextFileSelection | null>("dialog_pick_text_file")
}

export function pickLexiconFile() {
  return invokeCommand<TextFileSelection | null>("dialog_pick_lexicon_file")
}

export function saveFile(
  purpose: "archive" | "json",
  defaultName?: string | null
) {
  return invokeCommand<string | null>("dialog_save_file", {
    purpose,
    defaultName: defaultName ?? null,
  })
}
