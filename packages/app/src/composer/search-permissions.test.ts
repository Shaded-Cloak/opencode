import { describe, expect, test } from "bun:test"
import { reconcileSearchPermissions, searchEnabledFromPermissions, SEARCH_OFF_RULES } from "./search-permissions"

describe("search-permissions", () => {
  test("reconcile adds deny rules when search is off", () => {
    const next = reconcileSearchPermissions([], false)
    expect(next).toEqual([...SEARCH_OFF_RULES])
  })

  test("reconcile removes composer search denies when search is on", () => {
    const next = reconcileSearchPermissions([...SEARCH_OFF_RULES], true)
    expect(next).toEqual([])
  })

  test("searchEnabledFromPermissions respects deny rules", () => {
    expect(searchEnabledFromPermissions([...SEARCH_OFF_RULES])).toBe(false)
    expect(searchEnabledFromPermissions([])).toBe(true)
  })
})