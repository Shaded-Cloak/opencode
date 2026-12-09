import { Show, type Accessor } from "solid-js"
import { Button } from "@opencode/ui/button"
import { Icon } from "@opencode/ui/icon"
import { Menu } from "@opencode/ui/menu"
import { Tooltip } from "@opencode/ui/tooltip"
import { useI18n } from "@opencode/ui/context/i18n"
import { chatMode } from "@/shell/chat-mode"
import { useComposerSearch } from "../use-composer-search"

export function ComposerCapabilities(props: { sessionID: Accessor<string | undefined> }) {
  const i18n = useI18n()
  const search = useComposerSearch(props.sessionID)

  const searchLabel = () => i18n.t("ui.promptInput.capability.search")

  return (
    <>
      <Show when={chatMode()}>
        <Tooltip placement="top" value={searchLabel()}>
          <Button
            type="button"
            data-action="composer-search-toggle"
            size="normal"
            variant="ghost-muted"
            class="gap-1.5 px-1.5 capitalize justify-start ![font-weight:530]"
            aria-pressed={search.enabled()}
            classList={{
              "text-v2-text-text-faint": !search.enabled(),
              "text-v2-text-text-base": search.enabled(),
            }}
            onClick={() => void search.setEnabled(!search.enabled())}
          >
            <Icon
              name="globe"
              classList={{
                "text-v2-icon-icon-muted": !search.enabled(),
                "text-v2-icon-icon-base": search.enabled(),
              }}
            />
            <span class="hidden sm:inline truncate leading-5">{searchLabel()}</span>
          </Button>
        </Tooltip>
      </Show>
      <Show when={!chatMode()}>
        <Menu gutter={6} modal={false} placement="top-start">
          <Menu.Trigger
            as={Button}
            type="button"
            data-action="composer-capabilities"
            size="normal"
            variant="ghost-muted"
            class="gap-1 justify-start capitalize ![font-weight:440]"
            aria-label={i18n.t("ui.promptInput.capabilities")}
          >
            <Icon name="sliders" />
            <span class="truncate leading-5">{i18n.t("ui.promptInput.capabilities")}</span>
            <Icon name="chevron-down" class="-ms-0.5 -me-1 shrink-0" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content class="min-w-44">
              <Menu.Group>
                <Menu.GroupLabel>{i18n.t("ui.promptInput.capabilities")}</Menu.GroupLabel>
                <Menu.CheckboxItem
                  closeOnSelect={false}
                  checked={search.enabled()}
                  onChange={(value) => void search.setEnabled(value)}
                >
                  {searchLabel()}
                </Menu.CheckboxItem>
              </Menu.Group>
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </Show>
    </>
  )
}