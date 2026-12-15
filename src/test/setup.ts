import { mock } from "bun:test"

import { mockEmit, mockInvoke } from "@/test/ipc-mock"

mock.module("@/lib/tauri", () => ({
  trackedInvoke: mockInvoke,
  trackedEmit: mockEmit,
  isTauri: () => false,
  useIsTauri: () => false,
}))
