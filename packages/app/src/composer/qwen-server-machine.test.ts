import { describe, expect, test } from "bun:test"
import { createQwenServerState, transitionQwenServer } from "./qwen-server-machine"

describe("qwen server buttons", () => {
  test("a click starts one run and a second click does nothing until it finishes", () => {
    const started = transitionQwenServer(createQwenServerState(), { type: "start", action: "load" })
    expect(started.state).toEqual({ status: "running", action: "load", attempt: 1 })
    expect(started.effects).toEqual([{ type: "run", action: "load", attempt: 1 }])

    const again = transitionQwenServer(started.state, { type: "start", action: "unload" })
    expect(again.state).toBe(started.state)
    expect(again.effects).toEqual([])
  })

  test("the matching result returns to idle and reports the script output", () => {
    const started = transitionQwenServer(createQwenServerState(), { type: "start", action: "unload" })
    const done = transitionQwenServer(started.state, {
      type: "finished",
      attempt: 1,
      ok: true,
      message: "Qwen4 unloaded.",
    })
    expect(done.state).toEqual({ status: "idle", attempt: 1 })
    expect(done.effects).toEqual([{ type: "notify", ok: true, message: "Qwen4 unloaded." }])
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
