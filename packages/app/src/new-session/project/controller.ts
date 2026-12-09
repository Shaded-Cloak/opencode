import { createMemo } from "solid-js"
import { useDirectoryPicker } from "@/workspaces/selection/picker"
import { useLanguage } from "@/runtime/i18n/language"
import { usePlatform } from "@/runtime/platform/platform"
import { type ServerCtx, useGlobal } from "@/runtime/server/runtime"
import type { Project } from "@/runtime/server/types"
import { useServer } from "@/runtime/server/current"
import { useServerSDK } from "@/runtime/server/client"
import { ServerConnection, useServers } from "@/runtime/server/registry"
import { isServerFailed } from "@/runtime/server/health-machine"
import { useWorkspaceLocation } from "@/workspaces/location"
import { workspaceSelectionDestination } from "@/workspaces/paths"
import { useTabs } from "@/shell/tabs/tabs"
import type { PromptProjectControls, PromptServer } from "./selector"

export function createComposerProjectControls(props: { draftId: string; worktree: () => string }) {
  const servers = useServers()
  const serverSDK = useServerSDK()
  const location = useWorkspaceLocation()
  const tabs = useTabs()
  const global = useGlobal()
  const pickDirectory = useDirectoryPicker()
  const platform = usePlatform()
  const language = useLanguage()
  const projectServer = () => serverSDK.server
  const projectServerCtx = useServer().ctx

  // Every server project, one per directory, marked as used by this client or not; the selector orders them.
  const listed = (ctx: ServerCtx, server?: PromptServer) => {
    const used = ctx.projects.used()
    const ids = new Set(used.map((project) => project.id))

    return [
      ...used.map((project) => ({ ...project, used: true, server })),
      ...ctx.projects
        .unique()
        .filter((project) => !ids.has(project.id))
        .map((project) => ({ ...project, used: false, server })),
    ]
  }

  function promptServer(connection: ServerConnection.Any): PromptServer {
    return {
      key: ServerConnection.key(connection),
      name: servers.label(connection),
      hint: servers.hint(connection),
      kind: servers.current(connection) ? "current" : connection.type === "plugin" ? "plugin" : "remote",
      label: connection.label,
    }
  }

  // Servers that are down or still connecting contribute nothing.
  const ready = createMemo(() =>
    servers.visible.filter(
      (connection) =>
        !!ServerConnection.http(connection) && !isServerFailed(global.servers.health[ServerConnection.key(connection)]),
    ),
  )

  const projects = createMemo(() => {
    if (servers.visible.length <= 1) return listed(projectServerCtx)

    return ready().flatMap((connection) => {
      const ctx = global.serverCtx(ServerConnection.key(connection))

      return ctx ? listed(ctx, promptServer(connection)) : []
    })
  })

  const selectProject = (directory: string, serverKey?: string, workspace?: string) => {
    const connection = serverKey
      ? servers.list.find((connection) => ServerConnection.key(connection) === serverKey)
      : projectServer()

    if (!connection) return

    global.serverCtx(ServerConnection.key(connection))?.projects.touch(directory)
    tabs.updateDraft(props.draftId, {
      server: ServerConnection.key(connection),
      directory,
      worktree: workspace ?? workspaceSelectionDestination(props.worktree(), location().directory),
      branch: undefined,
    })
  }

  const addProject = (title: string, serverKey?: string) => {
    const connection = serverKey
      ? servers.list.find((connection) => ServerConnection.key(connection) === serverKey)
      : projectServer()

    if (!connection) return
    pickDirectory({
      server: connection,
      location: ServerConnection.key(connection) === ServerConnection.key(projectServer()) ? location().ref : undefined,
      title,
      onSelect: (result) => {
        const directory = Array.isArray(result) ? result[0] : result

        if (!directory) return
        void global.serverCtx(ServerConnection.key(connection))?.projects.add(directory)
        selectProject(directory, serverKey)
      },
    })
  }

  const startFromScratch = async (serverKey?: string) => {
    const directory = await platform.createScratchFolder?.()

    if (!directory) return

    const connection = serverKey
      ? servers.list.find((item) => ServerConnection.key(item) === serverKey)
      : projectServer()

    if (!connection) return
    const ctx = global.serverCtx(ServerConnection.key(connection))
    const project = await ctx?.projects.add(directory)

    if (ctx && project) await nameScratchProject(ctx, project, language.t("session.new.project.scratch"))
    selectProject(directory, serverKey)
  }

  return createMemo<PromptProjectControls>(() => ({
    available: projects(),
    servers: servers.visible.length > 1 ? ready().map(promptServer) : undefined,
    directory: location().directory,
    projectID: location().current?.project.id,
    server: servers.visible.length > 1 ? ServerConnection.key(projectServer()) : undefined,
    select: selectProject,
    add: addProject,
    scratch: (serverKey) => void startFromScratch(serverKey),
  }))
}

async function nameScratchProject(ctx: ServerCtx, project: Project, name: string) {
  if (!project.id || project.id === "global") {
    ctx.sync.project.meta(project.worktree, { name })

    return
  }

  const updated = await ctx.sdk.api.project.update({ projectID: project.id, name })
  ctx.sync.project.update(updated)
}
