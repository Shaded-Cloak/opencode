export type QwenServerAction = "load" | "unload"

export type QwenServerState =
  | { status: "idle"; attempt: number }
  | { status: "running"; action: QwenServerAction; attempt: number }

export type QwenServerEvent =
  | { type: "start"; action: QwenServerAction }
  | { type: "finished"; attempt: number; ok: boolean; message: string }

export type QwenServerEffect =
  | { type: "run"; action: QwenServerAction; attempt: number }
  | { type: "notify"; ok: boolean; message: string }

export type QwenServerTransition = { state: QwenServerState; effects: QwenServerEffect[] }

export function createQwenServerState(): QwenServerState {
  return { status: "idle", attempt: 0 }
}

export function transitionQwenServer(state: QwenServerState, event: QwenServerEvent): QwenServerTransition {
  if (event.type === "start") {
    if (state.status === "running") return { state, effects: [] }
    const attempt = state.attempt + 1
    return {
      state: { status: "running", action: event.action, attempt },
      effects: [{ type: "run", action: event.action, attempt }],
    }
  }

  if (state.status !== "running" || state.attempt !== event.attempt) return { state, effects: [] }

  return {
    state: { status: "idle", attempt: state.attempt },
    effects: [{ type: "notify", ok: event.ok, message: event.message }],
  }
}
