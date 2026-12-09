import { createSignal } from "solid-js"

export const CHAT_AGENT = "Chat"

export function chatRoot(home: string) {
  const sep = home.includes("\\") ? "\\" : "/"

  return `${home.replace(/[\\/]+$/, "")}${sep}opencode-chats`
}

export function isChatDirectory(directory: string, home: string) {
  if (!home) return false
  const root = chatRoot(home).replace(/\\/g, "/").toLowerCase()
  const dir = directory.replace(/\\/g, "/").toLowerCase().replace(/\/$/, "")

  return dir === root || dir.startsWith(`${root}/`)
}

export function isScratchDirectory(directory: string) {
  return directory.replace(/\\/g, "/").toLowerCase().includes("/opencode-scratch/")
}

const storageKey = "opencode.surface"

function readSurface() {
  try {
    return localStorage.getItem(storageKey) === "chat" ? "chat" : "agent"
  } catch {
    return "agent"
  }
}

const [surface, setSurface] = createSignal<"chat" | "agent">(readSurface())

let restoreAgent = "Build"

export function chatMode() {
  return surface() === "chat"
}

export function toggleChatSurface() {
  const next = surface() === "chat" ? "agent" : "chat"
  setSurface(next)

  try {
    localStorage.setItem(storageKey, next)
  } catch {
    // The toggle still applies for this window when storage is unavailable.
  }
}

export function rememberAgent(name: string) {
  if (name !== CHAT_AGENT) restoreAgent = name
}

export function agentAfterChat() {
  return restoreAgent
}

let agentRoute: string | undefined

export function rememberAgentRoute(href: string) {
  agentRoute = href
}

export function savedAgentRoute() {
  return agentRoute
}
