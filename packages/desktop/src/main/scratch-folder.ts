import { mkdir } from "node:fs/promises"
import { homedir } from "node:os"
import path from "node:path"

export async function ensureChatRoot() {
  const directory = path.join(homedir(), "opencode-chats")
  await mkdir(directory, { recursive: true })

  return directory
}

export async function createScratchFolder() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, "0")
  const name = `scratch-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const directory = path.join(homedir(), "opencode-scratch", name)
  await mkdir(directory, { recursive: true })

  return directory
}

const vibeCodingRoot = () =>
  process.env.OPENCODE_VIBE_CODING_ROOT ?? path.join(homedir(), "VibeCoding", "OPENCODE")

export async function createVibeCodingRepo() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, "0")
  const name = `repo-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const directory = path.join(vibeCodingRoot(), name)

  await mkdir(directory, { recursive: true })

  return directory
}
