import { expect, test } from "bun:test"

import { serializeDebugValue, serializeError } from "@/lib/debug-events"

test("serializeDebugValue redacts sensitive keys recursively", () => {
  const serialized = serializeDebugValue({
    apiKey: "secret-key",
    nested: { authorization: "Bearer token", token_count: 2 },
    headers: { Password: "p@ss", model: "nova" },
  })
  expect(serialized).toEqual({
    apiKey: "[REDACTED]",
    nested: { authorization: "[REDACTED]", token_count: "[REDACTED]" },
    headers: { Password: "[REDACTED]", model: "nova" },
  })
})

test("serializeDebugValue truncates long strings and serializes errors", () => {
  const long = "a".repeat(600)
  expect(serializeDebugValue(long)).toBe(`${"a".repeat(500)}…`)
  expect(serializeError(new Error("boom"))).toMatchObject({
    name: "Error",
    message: "boom",
  })
  expect(serializeError("failed")).toEqual({ name: "Error", message: "failed" })
})
