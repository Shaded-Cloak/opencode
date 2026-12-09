import { useLocation } from "@solidjs/router"
import { Button } from "@opencode/ui/button"
import { useLanguage } from "@/runtime/i18n/language"
import { chatMode, rememberAgentRoute, toggleChatSurface } from "@/shell/chat-mode"

export function ChatSurfaceToggle() {
  const language = useLanguage()
  const location = useLocation()
  const label = () => language.t(chatMode() ? "titlebar.surface.agent" : "titlebar.surface.chat")

  const onClick = () => {
    if (!chatMode()) {
      rememberAgentRoute(`${location.pathname}${location.search}`)
      toggleChatSurface()

      return
    }

    toggleChatSurface()
  }

  return (
    <Button
      data-action="chat-surface"
      type="button"
      variant="ghost-faint"
      size="small"
      class="px-1.5 [app-region:no-drag]"
      aria-pressed={false}
      aria-label={label()}
      onClick={onClick}
    >
      {label()}
    </Button>
  )
}
