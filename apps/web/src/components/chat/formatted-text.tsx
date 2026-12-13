import { createMemo, For, Match, Switch } from "solid-js";
import { toInlineSegments, toTextBlocks } from "../../lib/text-blocks.ts";

export function FormattedText(props: { text: string }) {
  const blocks = createMemo(() => toTextBlocks(props.text));
  return (
    <div class="space-y-2 leading-relaxed">
      <For each={blocks()}>
        {(block) => (
          <Switch>
            <Match when={block.type === "list" && block}>
              {(list) => (
                <ul class="list-disc space-y-1 ps-5">
                  <For each={list().items}>
                    {(item) => (
                      <li>
                        <Inline text={item} />
                      </li>
                    )}
                  </For>
                </ul>
              )}
            </Match>
            <Match when={block.type === "paragraph" && block}>
              {(paragraph) => (
                <p class="whitespace-pre-wrap">
                  <Inline text={paragraph().text} />
                </p>
              )}
            </Match>
          </Switch>
        )}
      </For>
    </div>
  );
}

function Inline(props: { text: string }) {
  return (
    <For each={toInlineSegments(props.text)}>
      {(segment) =>
        segment.bold ? <strong class="font-semibold">{segment.text}</strong> : segment.text
      }
    </For>
  );
}
