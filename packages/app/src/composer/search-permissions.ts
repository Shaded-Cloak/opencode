import type { Permission } from "@opencode/schema/permission"

const STORAGE_KEY = "opencode.composer.searchEnabled"

/** Session rules written when search is off in the composer. */
export const SEARCH_OFF_RULES = [
  { action: "websearch", resource: "*", effect: "deny" },
  { action: "duckduckgo_duckduckgo_search", resource: "*", effect: "deny" },
  { action: "mcp.use", resource: "duckduckgo", effect: "deny" },
] as const satisfies readonly Permission.Rule[]

export function readSearchDefault() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)

    if (value === "0" || value === "false") return false

    if (value === "1" || value === "true") return true
  } catch {
    // ignore
  }

  return true
}

export function writeSearchDefault(enabled: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0")
  } catch {
    // ignore
  }
}

export function isSearchOffRule(rule: Permission.Rule) {
  return SEARCH_OFF_RULES.some(
    (item) => item.action === rule.action && item.resource === rule.resource && item.effect === rule.effect,
  )
}

export function searchEnabledFromPermissions(rules: readonly Permission.Rule[] | undefined) {
  if (!rules?.length) return readSearchDefault()

  return !rules.some(isSearchOffRule)
}

export function permissionsForNewSession() {
  if (readSearchDefault()) return undefined

  return [...SEARCH_OFF_RULES]
}

export function reconcileSearchPermissions(
  current: readonly Permission.Rule[] | undefined,
  enabled: boolean,
): Permission.Rule[] | undefined {
  const kept = (current ?? []).filter((rule) => !isSearchOffRule(rule))
  const next = enabled ? kept : [...kept, ...SEARCH_OFF_RULES]
  const previous = current ?? []

  const unchanged =
    next.length === previous.length &&
    next.every(
      (rule, index) =>
        rule.action === previous[index]?.action &&
        rule.resource === previous[index]?.resource &&
        rule.effect === previous[index]?.effect,
    )

  return unchanged ? undefined : next
}