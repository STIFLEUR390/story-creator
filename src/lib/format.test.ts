import { expect, test } from "bun:test"

import { formatDuration, formatMs } from "@/lib/format"

test("formatDuration formats milliseconds as m:ss", () => {
  expect(formatDuration(0)).toBe("0:00")
  expect(formatDuration(61_500)).toBe("1:02")
  expect(formatDuration(-500)).toBe("0:00")
})

test("formatMs switches to seconds above one second", () => {
  expect(formatMs(750)).toBe("750 ms")
  expect(formatMs(1250)).toBe("1.3 s")
})
