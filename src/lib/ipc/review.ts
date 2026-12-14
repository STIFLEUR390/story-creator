import { invokeCommand } from "./client"
import type {
  ContactSheetResult,
  StoryboardResult,
  UpdateReviewInput,
} from "./types"

export function updateShotReview(shotId: string, input: UpdateReviewInput) {
  return invokeCommand<StoryboardResult>("review_update_shot", {
    shotId,
    input,
  })
}

export function generateContactSheet(episodeId: string) {
  return invokeCommand<ContactSheetResult>("review_generate_contact_sheet", {
    episodeId,
  })
}
