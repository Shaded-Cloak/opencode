import { expect, test } from "bun:test"
import { QWEN_IDLE_UNLOAD_MS, shouldIdleUnload } from "./qwen-server-idle"

test("shouldIdleUnload when loaded and idle long enough", () => {
  const now = 1_000_000
  const last = now - QWEN_IDLE_UNLOAD_MS
  expect(shouldIdleUnload(true, false, last, now)).toBe(true)
})

test("shouldIdleUnload rejects while running", () => {
  const now = 1_000_000
  expect(shouldIdleUnload(true, true, 0, now)).toBe(false)
})

test("shouldIdleUnload rejects when not loaded", () => {
  const now = 1_000_000
  expect(shouldIdleUnload(false, false, 0, now)).toBe(false)
})