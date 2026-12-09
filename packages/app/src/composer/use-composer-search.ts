import { createMemo, createSignal, type Accessor } from "solid-js"
import { useData } from "@/runtime/server/current"
import { useServerSDK } from "@/runtime/server/client"
import {
  reconcileSearchPermissions,
  readSearchDefault,
  searchEnabledFromPermissions,
  writeSearchDefault,
} from "./search-permissions"

export function useComposerSearch(sessionID: Accessor<string | undefined>) {
  const data = useData()
  const server = useServerSDK()
  const [defaultEnabled, setDefaultEnabled] = createSignal(readSearchDefault())

  const enabled = createMemo(() => {
    const id = sessionID()

    if (!id) return defaultEnabled()
    const session = data.session.get(id)

    return searchEnabledFromPermissions(session?.permissions)
  })

  const setEnabled = (value: boolean) => {
    writeSearchDefault(value)
    setDefaultEnabled(value)
    const id = sessionID()

    if (!id) return Promise.resolve()

    const session = data.session.get(id)
    const permissions = reconcileSearchPermissions(session?.permissions, value)

    if (permissions === undefined) return Promise.resolve()

    return server.api.session.update({ sessionID: id, permissions }).then(() => undefined)
  }

  return { enabled, setEnabled }
}