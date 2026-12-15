import { invokeCommand } from "./client"
import type { NotificationPermission } from "./types"

export function getNotificationPermission() {
  return invokeCommand<NotificationPermission>("notification_permission")
}

export function requestNotificationPermission() {
  return invokeCommand<NotificationPermission>(
    "notification_request_permission"
  )
}

export function sendNotification(title: string, body: string) {
  return invokeCommand<void>("notification_send", { title, body })
}
