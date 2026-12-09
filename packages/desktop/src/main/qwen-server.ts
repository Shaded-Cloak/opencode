import { execFile } from "node:child_process"
import net from "node:net"

const scripts = {
  load: "C:\\Users\\micah\\llm-setup\\qwen4-load.ps1",
  unload: "C:\\Users\\micah\\llm-setup\\qwen4-unload.ps1",
} as const

export function qwenServerLoaded() {
  return new Promise<boolean>((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port: 8080 })

    const done = (loaded: boolean) => {
      socket.removeAllListeners()
      socket.destroy()
      resolve(loaded)
    }

    socket.once("connect", () => done(true))
    socket.once("error", () => done(false))
  })
}

export function runQwenScript(action: keyof typeof scripts) {
  return new Promise<{ ok: boolean; message: string }>((resolve) => {
    if (process.platform !== "win32") {
      resolve({ ok: false, message: "" })

      return
    }

    const args = ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scripts[action]]

    if (action === "load") args.push("-Intent")

    execFile(
      "powershell.exe",
      args,
      { windowsHide: true, timeout: 5 * 60 * 1000, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        const message = `${stdout ?? ""}${stderr ?? ""}`.trim()
        resolve({ ok: !error, message: message || (error ? error.message : "") })
      },
    )
  })
}
