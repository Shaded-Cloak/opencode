import { createContext, createSignal, onCleanup, onMount, useContext, type ParentProps } from "solid-js"
import { useI18n } from "@opencode/ui/context/i18n"
import { usePlatform } from "@/runtime/platform/platform"
import { showToast } from "@/shell/notifications/toast"
import {
  createQwenServerState,
  transitionQwenServer,
  type QwenServerEffect,
  type QwenServerEvent,
  type QwenServerState,
} from "./qwen-server-machine"
import {
  QWEN_IDLE_CHECK_MS,
  QWEN_IDLE_UNLOAD_MS,
  registerQwenActivityTouch,
  shouldIdleUnload,
  unregisterQwenActivityTouch,
} from "./qwen-server-idle"

type QwenServerContextValue = {
  state: () => QwenServerState
  dispatch: (event: QwenServerEvent) => void
}

const QwenServerContext = createContext<QwenServerContextValue>()

export function useQwenServer() {
  return useContext(QwenServerContext)
}

export function QwenServerProvider(props: ParentProps) {
  const platform = usePlatform()
  const i18n = useI18n()
  const run = platform.runQwenServer

  const [state, setState] = createSignal<QwenServerState>(createQwenServerState())
  const [lastActivity, setLastActivity] = createSignal(Date.now())
  let current = createQwenServerState()

  const touchActivity = () => setLastActivity(Date.now())

  const dispatch = (event: QwenServerEvent) => {
    const prev = current
    const next = transitionQwenServer(current, event)
    current = next.state
    setState(current)

    for (const effect of next.effects) void runEffect(effect)

    if (event.type === "status" && event.loaded && !prev.loaded) touchActivity()

    if (event.type === "finished" && event.ok && current.status === "idle" && current.loaded) {
      touchActivity()
    }
  }

  const runEffect = (effect: QwenServerEffect) => {
    if (!run) return

    if (effect.type === "notify") {
      void platform.notify(
        i18n.t(effect.ok ? "ui.promptInput.qwenReady" : "ui.promptInput.qwenFailed"),
        effect.message || undefined,
      )

      return
    }

    void run(effect.action).then(
      (result) => dispatch({ type: "finished", attempt: effect.attempt, ok: result.ok, message: result.message }),
      () => dispatch({ type: "finished", attempt: effect.attempt, ok: false, message: "" }),
    )
  }

  onMount(() => {
    if (!run) return

    registerQwenActivityTouch(touchActivity)

    const tick = () => {
      if (current.status !== "idle") return
      void platform.qwenServerLoaded?.().then((loaded) => dispatch({ type: "status", loaded }))
    }

    tick()
    const statusTimer = setInterval(tick, 2000)

    const idleTimer = setInterval(() => {
      const now = Date.now()

      if (
        !shouldIdleUnload(
          current.loaded,
          current.status === "running",
          lastActivity(),
          now,
          QWEN_IDLE_UNLOAD_MS,
        )
      ) {
        return
      }

      touchActivity()
      dispatch({ type: "start", action: "unload" })
      showToast({ title: i18n.t("ui.promptInput.qwenIdleUnload") })
    }, QWEN_IDLE_CHECK_MS)

    onCleanup(() => {
      unregisterQwenActivityTouch(touchActivity)
      clearInterval(statusTimer)
      clearInterval(idleTimer)
    })
  })

  const context: QwenServerContextValue | undefined = run ? { state, dispatch } : undefined

  return <QwenServerContext.Provider value={context}>{props.children}</QwenServerContext.Provider>
}