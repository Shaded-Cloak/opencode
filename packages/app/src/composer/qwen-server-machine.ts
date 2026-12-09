export type QwenServerAction = "load" | "unload"

export type QwenServerState =
  | { status: "idle"; attempt: number; loaded: boolean; held: boolean }
  | { status: "running"; action: QwenServerAction; attempt: number; loaded: boolean; held: boolean }

export type QwenServerEvent =
  | { type: "start"; action: QwenServerAction }
  | { type: "finished"; attempt: number; ok: boolean; message: string }
  | { type: "status"; loaded: boolean }

export type QwenServerEffect =
  | { type: "run"; action: QwenServerAction; attempt: number }
  | { type: "notify"; ok: boolean; message: string }

export type QwenServerTransition = { state: QwenServerState; effects: QwenServerEffect[] }

export function createQwenServerState(): QwenServerState {
  return { status: "idle", attempt: 0, loaded: false, held: false }
}

export function transitionQwenServer(state: QwenServerState, event: QwenServerEvent): QwenServerTransition {
  if (event.type === "status") {
    // After Unload, a port that comes back must not flip the button to Unload.
    if (state.status !== "idle" || state.held || state.loaded === event.loaded) return { state, effects: [] }

    return { state: { ...state, loaded: event.loaded }, effects: [] }
  }

  if (event.type === "start") {
    if (state.status === "running") return { state, effects: [] }
    const attempt = state.attempt + 1

    return {
      state: { status: "running", action: event.action, attempt, loaded: state.loaded, held: state.held },
      effects: [{ type: "run", action: event.action, attempt }],
    }
  }

  if (state.status !== "running" || state.attempt !== event.attempt) return { state, effects: [] }

  return {
    state: {
      status: "idle",
      attempt: state.attempt,
      loaded: event.ok ? state.action === "load" : state.loaded,
      held: event.ok ? state.action === "unload" : state.held,
    },
    effects: [{ type: "notify", ok: event.ok, message: event.message }],
  }
}
