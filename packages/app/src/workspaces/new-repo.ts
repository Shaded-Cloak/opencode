import type { Platform } from "@/runtime/platform/platform"
import type { ServerCtx } from "@/runtime/server/runtime"

export type NewRepoTarget =
  | { kind: "session"; sessionID: string }
  | { kind: "draft"; draftID: string; server: string; apply: (directory: string) => void }

export async function runNewRepo(input: {
  platform: Platform
  ctx: ServerCtx
  target: NewRepoTarget
}): Promise<
  | { ok: true; directory: string }
  | { ok: false; reason: "unavailable" }
  | { ok: false; reason: "error"; cause: unknown }
> {
  const directory = await input.platform.createVibeCodingRepo?.()

  if (!directory) return { ok: false, reason: "unavailable" }

  try {
    await input.ctx.projects.add(directory)

    if (input.target.kind === "session") {
      await input.ctx.sdk.api.session.move({ sessionID: input.target.sessionID, directory })
      await input.ctx.data.session.sync(input.target.sessionID).catch(() => undefined)
    } else {
      input.ctx.projects.touch(directory)
      input.target.apply(directory)
    }

    return { ok: true, directory }
  } catch (cause) {
    return { ok: false, reason: "error", cause }
  }
}