import type { SessionInfo } from "@opencode/client/promise"
import { useQueryClient } from "@tanstack/solid-query"
import { Button } from "@opencode/ui/button"
import { useDialog } from "@opencode/ui/context/dialog"
import { Dialog, DialogFooter, DialogHeader, DialogTitleGroup } from "@opencode/ui/dialog"
import { Icon } from "@opencode/ui/icon"
import { IconButton } from "@opencode/ui/icon-button"
import { Menu } from "@opencode/ui/menu"
import { Schema } from "effect"
import { useNavigate } from "@solidjs/router"
import { For, Show, createEffect, createMemo, onCleanup } from "solid-js"
import { useLanguage } from "@/runtime/i18n/language"
import { Persistence } from "@/runtime/persistence/schema"
import { Persist, persisted } from "@/runtime/persistence/storage"
import { usePlatform } from "@/runtime/platform/platform"
import { ServerConnection, useServers } from "@/runtime/server/registry"
import { useGlobal } from "@/runtime/server/runtime"
import { createSessionRenamer } from "@/session/commands/rename-session"
import { sessionTreeIDs } from "@/session/requests/session-request-tree"
import { sessionLabel } from "@/session/title"
import { useCommand } from "@/shell/commands/command"
import { errorMessage } from "@/shell/layout/helpers"
import { showToast } from "@/shell/notifications/toast"
import { useLayout } from "@/shell/state/layout"
import { ChatSurfaceToggle } from "@/shell/chat-surface"
import { chatMode, chatRoot, isChatDirectory, savedAgentRoute } from "@/shell/chat-mode"
import { notifySessionTabsRemoved } from "@/shell/titlebar/session-events"
import { RenameDialog } from "@/shell/titlebar/project-session-row"
import { WindowsAppMenu } from "@/shell/titlebar/windows-menu"
import { sessionTabTitle } from "@/shell/titlebar/tab-title"
import { useTabs } from "@/shell/tabs/tabs"

const ChatPins = Persistence.struct({
  pins: Persistence.array(Schema.String),
})

export function ChatSidebar() {
  const language = useLanguage()
  const platform = usePlatform()
  const command = useCommand()
  const servers = useServers()
  const global = useGlobal()
  const tabs = useTabs()
  const layout = useLayout()

  const home = () => platform.homeDirectory ?? ""
  const server = () => servers.list[0]

  const [pins, setPins] = persisted(Persist.global("chat.pins"), ChatPins, { pins: [] })

  const sessions = createMemo(() => {
    const current = server()
    const root = home()

    if (!current || !root) return []
    const ctx = global.serverCtx(ServerConnection.key(current))

    const listed = (ctx?.data.session.list() ?? [])
      .filter((session) => !session.parentID && isChatDirectory(session.location.directory, root))
      .toSorted((a, b) => (b.time.updated ?? b.time.created) - (a.time.updated ?? a.time.created))

    const pinned = new Set(pins.pins)

    return [
      ...pins.pins.flatMap((id) => listed.filter((session) => session.id === id)),
      ...listed.filter((session) => !pinned.has(session.id)),
    ]
  })

  const serverKey = () => {
    const current = server()

    if (!current) return

    return ServerConnection.key(current)
  }

  const currentID = () => {
    const route = layout.route()

    return route.type === "session" ? route.sessionId : undefined
  }

  const openNew = async () => {
    const current = server()

    if (!current) return
    const directory = (await platform.ensureChatRoot?.()) ?? (home() ? chatRoot(home()) : undefined)

    if (!directory) return
    const key = ServerConnection.key(current)
    const draft = tabs.store.find((tab) => tab.type === "draft" && isChatDirectory(tab.directory, home()))

    if (draft) {
      tabs.select(draft)

      return
    }

    await tabs.newDraft({ server: key, directory })
  }

  const open = (sessionID: string) => {
    const current = server()

    if (!current) return
    tabs.select(tabs.addSessionTab({ server: ServerConnection.key(current), sessionId: sessionID }))
  }

  const openAfterRemoved = (sessionIDs: string[]) => {
    const remaining = sessions().filter((session) => !sessionIDs.includes(session.id))
    const next = remaining[0]

    if (next) {
      open(next.id)

      return
    }

    void openNew()
  }

  onCleanup(
    tabs.setRemovedSessionSuccessor((detail) => {
      const root = home()

      if (!root || !isChatDirectory(detail.directory, root)) return false
      openAfterRemoved(detail.sessionIDs)

      return true
    }),
  )

  let aligning = false
  createEffect(() => {
    const current = server()
    const root = home()
    const route = layout.route()
    const known = sessions()

    if (!current || !root) return
    const key = ServerConnection.key(current)

    if (route.type === "draft") {
      const tab = tabs.store.find((item) => item.type === "draft" && item.draftID === route.draftID)

      if (!tab) return

      if (tab.type === "draft" && isChatDirectory(tab.directory, root)) {
        aligning = false

        return
      }
    }

    if (route.type === "session") {
      if (tabs.pendingSession(key, route.sessionId)) {
        aligning = false

        return
      }

      const ctx = global.serverCtx(key)
      const session = ctx?.data.session.get(route.sessionId)

      if (!session) {
        if (ctx?.data.session.creating(route.sessionId)) {
          aligning = false

          return
        }

        if (aligning) return
        aligning = true
        openAfterRemoved([route.sessionId])

        return
      }

      if (isChatDirectory(session.location.directory, root)) {
        aligning = false

        return
      }
    }

    if (aligning) return
    aligning = true
    const latest = known[0]

    if (latest) {
      open(latest.id)

      return
    }

    void openNew()
  })

  return (
    <div
      data-slot="chat-sidebar"
      class="flex h-full min-h-0 w-[260px] shrink-0 flex-col border-e border-v2-border-border-strong bg-v2-background-bg-deep px-2 pb-3 pt-2"
      data-tauri-drag-region
    >
      <div data-slot="chat-sidebar-bar" class="mb-1 flex h-9 items-center gap-0.5">
        <Show when={platform.os === "windows" || platform.os === "linux"}>
          <WindowsAppMenu command={command} platform={platform} />
        </Show>
        <ChatSurfaceToggle />
      </div>
      <button
        type="button"
        data-action="chat-new"
        class="flex h-9 w-full items-center gap-2 rounded-[6px] px-2 text-[13px] text-v2-text-text-base hover:bg-v2-background-bg-layer-02 [app-region:no-drag]"
        onClick={() => void openNew()}
      >
        <Icon name="plus" />
        {language.t("session.chat.new")}
      </button>
      <div class="mt-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        <Show
          when={sessions().length > 0}
          fallback={<p class="px-2 py-3 text-[13px] text-v2-text-text-faint">{language.t("session.chat.empty")}</p>}
        >
          <For each={sessions()}>
            {(session) => (
              <ChatRow
                session={session}
                current={currentID() === session.id}
                pinned={pins.pins.includes(session.id)}
                server={serverKey()}
                onOpen={() => open(session.id)}
                onPin={() =>
                  setPins("pins", (current) =>
                    current.includes(session.id) ? current.filter((id) => id !== session.id) : [session.id, ...current],
                  )
                }
                onDeleted={(ids) => {
                  setPins("pins", (current) => current.filter((id) => !ids.includes(id)))

                  if (currentID() === session.id) openAfterRemoved(ids)
                }}
              />
            )}
          </For>
        </Show>
      </div>
    </div>
  )
}

export function AgentChatGuard() {
  const platform = usePlatform()
  const servers = useServers()
  const global = useGlobal()
  const tabs = useTabs()
  const layout = useLayout()
  const navigate = useNavigate()
  let leaving = false

  createEffect(() => {
    if (chatMode()) {
      leaving = false

      return
    }

    const current = servers.list[0]
    const root = platform.homeDirectory ?? ""

    if (!current || !root) return
    const route = layout.route()
    const key = ServerConnection.key(current)
    const ctx = global.serverCtx(key)
    let onChatRoute = false

    if (route.type === "draft") {
      const tab = tabs.store.find((item) => item.type === "draft" && item.draftID === route.draftID)

      if (!tab || tab.type !== "draft") return

      if (!isChatDirectory(tab.directory, root)) {
        leaving = false

        return
      }

      onChatRoute = true
    }

    if (route.type === "session") {
      const session = ctx?.data.session.get(route.sessionId)

      if (!session) return

      if (!isChatDirectory(session.location.directory, root)) {
        leaving = false

        return
      }

      onChatRoute = true
    }

    if (!onChatRoute) return

    if (leaving) return
    leaving = true
    const back = savedAgentRoute()

    if (back) {
      navigate(back)

      return
    }

    const latest = (ctx?.data.session.list() ?? [])
      .filter((session) => !session.parentID && !isChatDirectory(session.location.directory, root))
      .toSorted((a, b) => (b.time.updated ?? b.time.created) - (a.time.updated ?? a.time.created))[0]

    if (latest) {
      tabs.select(tabs.addSessionTab({ server: key, sessionId: latest.id }))

      return
    }

    const scratch = ctx?.projects
      .used()
      .find((project) => project.worktree.replace(/\\/g, "/").toLowerCase().includes("/opencode-scratch/"))

    if (scratch) {
      void tabs.newDraft({ server: key, directory: scratch.worktree })

      return
    }

    void platform.createScratchFolder?.().then((directory) => {
      void tabs.newDraft({ server: key, directory })
    })
  })

  return null
}

function ChatRow(props: {
  session: SessionInfo
  current: boolean
  pinned: boolean
  server: ServerConnection.Key | undefined
  onOpen: () => void
  onPin: () => void
  onDeleted: (ids: string[]) => void
}) {
  const language = useLanguage()
  const global = useGlobal()
  const dialog = useDialog()
  const queryClient = useQueryClient()
  const rename = createSessionRenamer()
  const ctx = () => (props.server ? global.serverCtx(props.server) : undefined)
  const title = () => sessionTabTitle(props.session.title, language.t("session.chat.new"))

  const remove = () => {
    const current = ctx()
    const server = props.server
    dialog.close()

    if (!current || !server) return
    const ids = sessionTreeIDs(current.data.session.list(), props.session.id)
    const conn = global.servers.list().find((item) => ServerConnection.key(item) === server)
    queryClient.setQueryData<SessionInfo[]>(["home-sessions", conn], (sessions) =>
      sessions?.filter((session) => !ids.includes(session.id)),
    )
    void current.data.session
      .remove(props.session.id)
      .then(() => {
        notifySessionTabsRemoved({ server, directory: props.session.location.directory, sessionIDs: ids })
        props.onDeleted(ids)
      })
      .catch((cause) => {
        showToast({
          title: language.t("session.delete.failed.title"),
          description: errorMessage(cause, language.t("session.delete.failed.title")),
        })
      })
  }

  return (
    <div
      data-action="chat-open"
      data-session={props.session.id}
      data-current={props.current ? "" : undefined}
      class="group flex h-8 w-full items-center rounded-[6px] pe-1.5 text-[13px] text-v2-text-text-base hover:bg-v2-background-bg-layer-02 data-[current]:bg-v2-background-bg-layer-02 [app-region:no-drag]"
    >
      <button
        type="button"
        class="flex h-full min-w-0 flex-1 items-center gap-1.5 px-2 text-start"
        onClick={props.onOpen}
      >
        <Show when={props.pinned}>
          <Icon name="pin" size="small" class="shrink-0 text-v2-icon-icon-muted" />
        </Show>
        <span class="min-w-0 flex-1 truncate">{title()}</span>
      </button>
      <Menu gutter={4} placement="bottom-end">
        <Menu.Trigger
          as={IconButton}
          icon={<Icon name="outline-dots" />}
          size="small"
          variant="ghost-muted"
          aria-label={language.t("common.moreOptions")}
          class="shrink-0 [app-region:no-drag]"
          onClick={(event: MouseEvent) => event.stopPropagation()}
        />
        <Menu.Portal>
          <Menu.Content>
            <Menu.Item onSelect={props.onPin}>
              {language.t(props.pinned ? "navigation.rowAction.undo.pin" : "navigation.rowAction.pin")}
            </Menu.Item>
            <Menu.Item
              disabled={!props.server}
              onSelect={() => {
                const server = props.server

                if (!server) return
                dialog.show(() => (
                  <RenameDialog
                    title={sessionLabel(props.session)}
                    onRename={(next) => rename(server, props.session, next)}
                  />
                ))
              }}
            >
              {language.t("common.rename")}
            </Menu.Item>
            <Menu.Separator />
            <Menu.Item
              disabled={!ctx()}
              onSelect={() =>
                dialog.show(() => (
                  <Dialog fit>
                    <DialogHeader hideClose>
                      <DialogTitleGroup
                        title={language.t("session.delete.title")}
                        description={language.t("session.delete.confirm", { name: title() })}
                      />
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="ghost" autofocus onClick={() => dialog.close()}>
                        {language.t("common.cancel")}
                      </Button>
                      <Button variant="danger" onClick={remove}>
                        {language.t("session.delete.button")}
                      </Button>
                    </DialogFooter>
                  </Dialog>
                ))
              }
            >
              {language.t("common.delete")}
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </div>
  )
}
