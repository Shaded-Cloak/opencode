# OpenCode repository (always-on, keep short)

- Default branch: **`dev`** (`origin/dev`). No `.changeset` files.
- **HttpApi / Protocol** change → `bun run generate` from `packages/client` (never edit generated client).
- **Dependencies:** Schema → Core & Protocol → Server; Client → Schema & Protocol only; `sdk` composes Client, Core, and Server.
- **Code:** small focused diffs; match surrounding style; no `any`; prefer Bun APIs; early returns; no import aliases.
- **Verify:** `bun run check` from repo root when done. GUI packages (`packages/app`, `packages/desktop`, `packages/gui-plugins`, `packages/plugin/src/gui`, `packages/ui`, `packages/session-ui`) → also `bun run lint:changed`. Run tests from the **package** directory, not repo root.
- **Git:** do not commit or push unless Micah asks. Desktop fork work → load **`micah-fork`** skill.

## Use skills (load before deep work)

| When | Skill |
| --- | --- |
| Open PR / gh | `pull-request` |
| bun / Playwright tests | `unit-tests`, `tui-tests`, `app-e2e-tests`, `component-tests` |
| CLI / TUI / server debug | `opencode-dev` |
| Effect in core | `effect` |
| Session core, flags, experimental API, full style guide, TUI theme/stories | `contributor-guide` |

If the task touches **packages/core** session execution, new HTTP API surface, or **packages/tui** theme/stories, load **`contributor-guide`** first.