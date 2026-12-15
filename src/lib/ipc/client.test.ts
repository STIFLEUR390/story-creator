import { expect, test } from "bun:test"

import { getIpcErrorMessage } from "@/lib/ipc/client"

test("getIpcErrorMessage extracts serialized API errors", () => {
  expect(getIpcErrorMessage("plain")).toBe("plain")
  expect(getIpcErrorMessage({ code: "X", message: "Erreur API" })).toBe(
    "Erreur API"
  )
  expect(getIpcErrorMessage({ code: "X" })).toBe("Erreur inconnue")
  expect(getIpcErrorMessage(null)).toBe("Erreur inconnue")
})
