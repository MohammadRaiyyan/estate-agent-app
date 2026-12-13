import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/solid/scroll-area";
import { createMemo, For, Show, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import type { Listing } from "@estate/shared/schemas";
import type { AgentChat } from "../../lib/agent-chat.ts";
import { hasVisibleContent } from "../../lib/message-content.ts";
import { Button } from "../ui/button.tsx";
import {
  ArrowDownIcon,
  BookIcon,
  CalculatorIcon,
  HavenMark,
  InfoIcon,
  MapPinIcon,
  SearchIcon,
} from "../ui/icons.tsx";
import { Loading } from "../ui/skeleton.tsx";
import { type ChatActions, ChatActionsContext } from "./chat-actions.ts";
import { Composer } from "./composer.tsx";
import { Message } from "./message.tsx";

export function ChatView(props: { agent: AgentChat }) {
  const i18n = useContext(I18nContext);
  const busy = () => props.agent.status() === "submitted" || props.agent.status() === "streaming";
  const visibleMessages = createMemo(
    () =>
      props.agent
        .messages()
        .filter((message) => message.role === "user" || hasVisibleContent(message)),
    {
      name: "visibleMessages",
      equals: (a, b) => a.length === b.length && a.every((message, i) => message === b[i]),
    },
  );
  const streamingId = createMemo(() => (busy() ? visibleMessages().at(-1)?.id : undefined), {
    name: "streamingId",
  });
  // One stable row from send until the reply has something to show.
  const thinking = () => {
    const last = props.agent.messages().at(-1);
    return busy() && (last?.role !== "assistant" || !hasVisibleContent(last));
  };

  const listingsById = createMemo(
    () => {
      const found = new Map<string, Listing>();
      for (const message of props.agent.messages()) {
        for (const part of message.parts) {
          if (part.type !== "tool-searchListings" || part.state !== "output-available") continue;
          for (const listing of part.output.listings) found.set(listing.id, listing);
        }
      }
      return found;
    },
    { name: "listingsById" },
  );

  const actions: ChatActions = {
    findListing: (id) => listingsById().get(id),
    sendText: (text) =>
      void props.agent.chat.sendMessage({ text, metadata: { createdAt: Date.now() } }),
    respondToApproval: (id, approved) =>
      void props.agent.chat.addToolApprovalResponse({ id, approved }),
  };

  return (
    <ChatActionsContext value={actions}>
      <div class="flex min-h-0 flex-1 flex-col">
        <ScrollArea stickToEnd class="relative min-h-0 flex-1 rounded-none border-0 bg-transparent">
          <ScrollAreaViewport
            role="log"
            aria-label={i18n.t("chat.conversation")}
            class="size-full overscroll-contain"
          >
            <ScrollAreaContent class="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-8">
              <Show
                when={props.agent.messages().length > 0}
                fallback={<EmptyState onPick={actions.sendText} />}
              >
                {/* A store: rows keep their identity while text streams in. */}
                <For each={visibleMessages()}>
                  {(message) => (
                    <Message
                      message={message}
                      chatId={props.agent.chat.id}
                      isStreaming={message.id === streamingId()}
                    />
                  )}
                </For>
              </Show>

              <Show when={thinking()}>
                <Loading label={i18n.t("chat.thinking")}>
                  <div class="flex h-7 items-center gap-3">
                    <span class="grid size-7 animate-breathe place-items-center rounded-full bg-accent-soft text-primary">
                      <HavenMark class="size-3.5" />
                    </span>
                    <span class="text-[13px] text-muted-foreground" aria-hidden="true">
                      {i18n.t("chat.thinking")}
                    </span>
                  </div>
                </Loading>
              </Show>

              <Show when={props.agent.error()}>
                <div
                  role="alert"
                  class="flex items-center justify-between gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                >
                  <span class="flex items-center gap-2">
                    <InfoIcon />
                    {i18n.t("chat.error")}
                  </span>
                  <Button size="sm" onClick={() => void props.agent.chat.regenerate()}>
                    {i18n.t("chat.retry")}
                  </Button>
                </div>
              </Show>
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar class="w-2.5 p-0.5 opacity-0 transition-opacity data-visible:opacity-100">
            <ScrollAreaThumb class="rounded-full bg-foreground/20" />
          </ScrollAreaScrollbar>
          <ScrollAreaScrollToEnd
            aria-label={i18n.t("chat.latest")}
            class="absolute bottom-4 start-1/2 grid size-9 -translate-x-1/2 translate-y-2 place-items-center rounded-full border border-border bg-card text-foreground opacity-0 shadow-card transition-[opacity,translate] duration-300 ease-out-soft data-visible:translate-y-0 data-visible:opacity-100 rtl:translate-x-1/2"
          >
            <ArrowDownIcon />
          </ScrollAreaScrollToEnd>
        </ScrollArea>

        <div class="mx-auto w-full max-w-5xl space-y-2 px-4 pb-4 sm:px-8">
          <Composer
            busy={busy()}
            onSend={actions.sendText}
            onStop={() => void props.agent.chat.stop()}
          />
          <p class="text-center text-xs text-muted-foreground">{i18n.t("composer.hint")}</p>
        </div>
      </div>
    </ChatActionsContext>
  );
}

function EmptyState(props: { onPick: (text: string) => void }) {
  const i18n = useContext(I18nContext);
  const suggestions = () => [
    { text: i18n.t("empty.suggestion1"), icon: SearchIcon },
    { text: i18n.t("empty.suggestion4"), icon: MapPinIcon },
    { text: i18n.t("empty.suggestion3"), icon: CalculatorIcon },
    { text: i18n.t("empty.suggestion2"), icon: BookIcon },
  ];

  return (
    <div class="flex flex-col gap-8 pt-[8vh]">
      <div class="animate-rise space-y-3">
        <span class="grid size-11 place-items-center rounded-[14px] bg-primary text-primary-foreground">
          <HavenMark class="size-6" />
        </span>
        <h2 class="max-w-lg font-display text-4xl leading-[1.1] font-semibold text-balance sm:text-5xl">
          {i18n.t("empty.title")}
        </h2>
        <p class="max-w-md text-[15px] text-muted-foreground">{i18n.t("empty.body")}</p>
      </div>
      <div class="grid gap-2.5 sm:grid-cols-2">
        <For each={suggestions()}>
          {(suggestion, index) => (
            <button
              type="button"
              class="group/suggestion flex animate-rise items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 text-start text-sm shadow-card transition-[border-color,translate] duration-300 ease-out-soft hover:-translate-y-0.5 hover:border-ring/40 active:scale-[0.98]"
              style={{ "animation-delay": `${80 + index() * 60}ms` }}
              onClick={() => props.onPick(suggestion.text)}
            >
              <span class="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-primary transition-colors duration-300 group-hover/suggestion:bg-primary group-hover/suggestion:text-primary-foreground">
                <suggestion.icon class="size-4" />
              </span>
              {suggestion.text}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}
