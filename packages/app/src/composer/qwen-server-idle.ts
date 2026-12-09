/** Unload the local Qwen llama-server after this much idle time (no llama.cpp prompts). */
export const QWEN_IDLE_UNLOAD_MS = 15 * 60 * 1000

export const QWEN_IDLE_CHECK_MS = 60 * 1000

export function shouldIdleUnload(
  loaded: boolean,
  running: boolean,
  lastActivityMs: number,
  nowMs: number,
  idleMs = QWEN_IDLE_UNLOAD_MS,
) {
  if (!loaded || running) return false

  return nowMs - lastActivityMs >= idleMs
}

let touchActivity: (() => void) | undefined

export function registerQwenActivityTouch(fn: () => void) {
  touchActivity = fn
}

export function unregisterQwenActivityTouch(fn: () => void) {
  if (touchActivity === fn) touchActivity = undefined
}

export function touchLocalLlmActivity(providerID: string) {
  if (providerID !== "llama.cpp") return
  touchActivity?.()
}