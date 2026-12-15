import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible";
import { For, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { BookIcon } from "../ui/icons.tsx";
import { SourcesSkeleton } from "./skeletons.tsx";
import { type ToolPart, ToolResult } from "./tool-result.tsx";

export function SourcesWidget(props: { part: ToolPart<"searchKnowledge"> }) {
  const i18n = useContext(I18nContext);
  return (
    <ToolResult
      part={props.part}
      pendingLabel={i18n.t("tool.searchingKnowledge")}
      icon={BookIcon}
      skeleton={SourcesSkeleton}
    >
      {(output) => (
        <Collapsible class="text-sm">
          <CollapsibleTrigger class="inline-flex h-8 items-center gap-2 rounded-full border border-border bg-card px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
            <BookIcon class="size-3.5" />
            {i18n.t("sources.title", { count: output().sources.length })}
          </CollapsibleTrigger>
          <CollapsiblePanel class="overflow-hidden">
            <ul class="mt-3 space-y-3 border-s-2 border-border ps-4">
              <For each={output().sources}>
                {(source) => (
                  <li class="space-y-0.5">
                    <p class="font-medium">{source.title}</p>
                    <p class="text-muted-foreground">{source.content}</p>
                  </li>
                )}
              </For>
            </ul>
          </CollapsiblePanel>
        </Collapsible>
      )}
    </ToolResult>
  );
}
