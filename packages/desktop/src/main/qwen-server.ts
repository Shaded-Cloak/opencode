import { execFile } from "node:child_process"

const scripts = {
  load: "C:\\Users\\micah\\llm-setup\\qwen4-load.ps1",
  unload: "C:\\Users\\micah\\llm-setup\\qwen4-unload.ps1",
} as const

export function runQwenScript(action: keyof typeof scripts) {
  return new Promise<{ ok: boolean; message: string }>((resolve) => {
    if (process.platform !== "win32") {
      resolve({ ok: false, message: "" })
      return
    }

    execFile(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scripts[action]],
      { windowsHide: true, timeout: 5 * 60 * 1000, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        const message = `${stdout ?? ""}${stderr ?? ""}`.trim()
        resolve({ ok: !error, message: message || (error ? error.message : "") })
      },
    )
  })
}
