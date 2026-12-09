import { describe, expect, test } from "bun:test"
import { createQwenServerState, transitionQwenServer } from "./qwen-server-machine"

describe("qwen server button", () => {
  test("a click starts one run and a second click does nothing until it finishes", () => {
    const started = transitionQwenServer(createQwenServerState(), { type: "start", action: "load" })
    expect(started.state).toEqual({ status: "running", action: "load", attempt: 1, loaded: false, held: false })
    expect(started.effects).toEqual([{ type: "run", action: "load", attempt: 1 }])

    const again = transitionQwenServer(started.state, { type: "start", action: "unload" })
    expect(again.state).toBe(started.state)
    expect(again.effects).toEqual([])
  })

  test("loading finishes as loaded and unloading finishes as unloaded", () => {
    const started = transitionQwenServer(createQwenServerState(), { type: "start", action: "load" })
    const loaded = transitionQwenServer(started.state, { type: "finished", attempt: 1, ok: true, message: "loaded" })
    expect(loaded.state).toEqual({ status: "idle", attempt: 1, loaded: true, held: false })

    const unloading = transitionQwenServer(loaded.state, { type: "start", action: "unload" })

    const unloaded = transitionQwenServer(unloading.state, {
      type: "finished",
      attempt: 2,
      ok: true,
      message: "unloaded",
    })

    expect(unloaded.state.loaded).toBe(false)
    expect(unloaded.state.held).toBe(true)

    const back = transitionQwenServer(unloaded.state, { type: "status", loaded: true })
    expect(back.state).toBe(unloaded.state)
  })

  test("a status check while idle updates whether the server is loaded", () => {
    const next = transitionQwenServer(createQwenServerState(), { type: "status", loaded: true })
    expect(next.state.loaded).toBe(true)

    const same = transitionQwenServer(next.state, { type: "status", loaded: true })
    expect(same.state).toBe(next.state)
  })

  test("a late result from an older click is ignored", () => {
    const first = transitionQwenServer(createQwenServerState(), { type: "start", action: "load" })
    const idle = transitionQwenServer(first.state, { type: "finished", attempt: 1, ok: true, message: "loaded" })
    const second = transitionQwenServer(idle.state, { type: "start", action: "load" })
    const late = transitionQwenServer(second.state, { type: "finished", attempt: 1, ok: false, message: "old" })
    expect(late.state).toBe(second.state)
    expect(late.effects).toEqual([])
  })
})
