import { sendNotification } from "@/lib/ipc/notifications"

const JOB_NOTIFICATIONS_KEY = "story-creator:job-notifications-enabled"

export function areJobNotificationsEnabled() {
  try {
    return window.localStorage.getItem(JOB_NOTIFICATIONS_KEY) !== "false"
  } catch {
    return true
  }
}

export function setJobNotificationsEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(JOB_NOTIFICATIONS_KEY, String(enabled))
  } catch {
    // Storage unavailable: the default (enabled) still applies.
  }
}

export async function notifyBackgroundJob(title: string, body: string) {
  if (!areJobNotificationsEnabled()) {
    return
  }
  await sendNotification(title, body)
}
