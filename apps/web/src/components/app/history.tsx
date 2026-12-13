import type { ChatSummary } from "@estate/shared/schemas";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/solid/drawer";
import { createSignal, For, Match, Switch, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { deleteChat, fetchChats } from "../../lib/api.ts";
import { toaster } from "../../lib/toaster.ts";
import { ChatsIcon, CloseIcon, PlusIcon, TrashIcon } from "../ui/icons.tsx";
import { Loading, Skeleton } from "../ui/skeleton.tsx";

type HistoryProps = {
  currentChatId: string;
  onSelect: (chatId: string) => void;
  onNewChat: () => void;
};

// A plain promise, not an async memo: loading the list in the background must never hold up typing.
function createChatList() {
  const [chats, setChats] = createSignal<ChatSummary[] | undefined>(undefined, {
    name: "history.chats",
  });
  const [failed, setFailed] = createSignal(false, { name: "history.failed" });

  const load = () =>
    fetchChats().then(
      (list) => {
        setChats(list);
        setFailed(false);
      },
      () => setFailed(true),
    );

  const remove = (chatId: string) => {
    const before = chats();
    setChats(before?.filter((chat) => chat.id !== chatId));
    return deleteChat(chatId).catch((error: unknown) => {
      setChats(before);
      throw error;
    });
  };

  void load();
  return { chats, failed, load, remove };
}

export function HistoryDrawer(props: HistoryProps) {
  const i18n = useContext(I18nContext);
  const list = createChatList();

  const remove = async (chatId: string) => {
    try {
      await list.remove(chatId);
      if (chatId === props.currentChatId) props.onNewChat();
      toaster(i18n.t("history.deleted"));
    } catch {
      toaster.error(i18n.t("chat.error"));
    }
  };

  return (
    <Drawer side="start" onOpenChange={(open) => open && void list.load()}>
      <DrawerTrigger
        aria-label={i18n.t("history.open")}
        class="grid size-9 place-items-center rounded-full border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ChatsIcon class="size-5" />
      </DrawerTrigger>
      <DrawerBackdrop class="bg-black/30 backdrop-blur-[2px]" />
      <DrawerContent class="flex h-dvh w-[min(22rem,88vw)] flex-col border-e border-border bg-background shadow-2xl">
        <div class="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
          <DrawerTitle class="font-display text-xl font-semibold">
            {i18n.t("history.title")}
          </DrawerTitle>
          <DrawerClose
            aria-label={i18n.t("dialog.close")}
            class="grid size-9 place-items-center rounded-full border-0 bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <CloseIcon class="size-5" />
          </DrawerClose>
        </div>
        <div class="p-3">
          <DrawerClose
            onClick={() => props.onNewChat()}
            class="flex h-10 w-full items-center justify-center gap-2 rounded-full border-0 bg-primary text-sm font-medium text-primary-foreground transition-transform active:scale-[0.98]"
          >
            <PlusIcon />
            {i18n.t("app.newChat")}
          </DrawerClose>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          <Switch>
            <Match when={list.chats()}>
              {(chats) => (
                <ChatList
                  chats={chats()}
                  currentChatId={props.currentChatId}
                  onSelect={props.onSelect}
                  onDelete={(chatId) => void remove(chatId)}
                />
              )}
            </Match>
            <Match when={list.failed()}>
              <p class="px-2 py-6 text-center text-sm text-muted-foreground" role="alert">
                {i18n.t("history.loadError")}{" "}
                <button type="button" class="underline" onClick={() => void list.load()}>
                  {i18n.t("chat.retry")}
                </button>
              </p>
            </Match>
            <Match when={true}>
              <HistorySkeleton />
            </Match>
          </Switch>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function ChatList(props: {
  chats: ChatSummary[];
  currentChatId: string;
  onSelect: (chatId: string) => void;
  onDelete: (chatId: string) => void;
}) {
  const i18n = useContext(I18nContext);
  return (
    <Switch>
      <Match when={props.chats.length === 0}>
        <p class="px-2 py-8 text-center text-sm text-muted-foreground">{i18n.t("history.empty")}</p>
      </Match>
      <Match when={true}>
        <ul class="space-y-0.5">
          <For each={props.chats} keyed={(chat) => chat.id}>
            {(item) => {
              const chat = item;
              const current = () => chat().id === props.currentChatId;
              return (
                <li class="group/chat relative">
                  <DrawerClose
                    onClick={() => props.onSelect(chat().id)}
                    aria-current={current() ? "page" : undefined}
                    class={[
                      "flex h-auto w-full flex-col items-stretch gap-0.5 rounded-xl border-0 py-2.5 ps-3 pe-11 text-start transition-colors",
                      current() ? "bg-accent-soft" : "bg-transparent hover:bg-muted",
                    ]}
                  >
                    <span class="block truncate text-sm font-medium">{chat().title}</span>
                    <span class="block text-xs text-muted-foreground">
                      {current() ? `${i18n.t("history.current")} · ` : ""}
                      {i18n.formatTimestamp(chat().updatedAt)}
                    </span>
                  </DrawerClose>
                  <button
                    type="button"
                    aria-label={`${i18n.t("history.delete")}: ${chat().title}`}
                    data-agent-confirm={i18n.t("history.delete")}
                    onClick={() => props.onDelete(chat().id)}
                    class="absolute end-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground opacity-0 transition-opacity group-hover/chat:opacity-100 hover:bg-background hover:text-destructive focus-visible:opacity-100 max-sm:opacity-100"
                  >
                    <TrashIcon class="size-4" />
                  </button>
                </li>
              );
            }}
          </For>
        </ul>
      </Match>
    </Switch>
  );
}

function HistorySkeleton() {
  const i18n = useContext(I18nContext);
  return (
    <Loading label={i18n.t("history.loading")}>
      <div class="space-y-1">
        <For each={[0, 1, 2, 3]}>
          {() => (
            <div class="space-y-2 rounded-xl px-3 py-3">
              <Skeleton class="h-3.5 w-4/5" />
              <Skeleton class="h-3 w-1/3" />
            </div>
          )}
        </For>
      </div>
    </Loading>
  );
}
