import { Preferences } from "@ui-sdk/solid/preferences";
import { Toast, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast";
import { createMemo, createSignal, Errored, Loading, Show, useContext } from "solid-js";
import { Header } from "./components/app/header.tsx";
import { ChatView } from "./components/chat/chat-view.tsx";
import { Button } from "./components/ui/button.tsx";
import { InfoIcon } from "./components/ui/icons.tsx";
import { Loading as LoadingStatus } from "./components/ui/skeleton.tsx";
import { ConversationSkeleton } from "./components/widgets/skeletons.tsx";
import { I18nContext, I18nProvider } from "./i18n/i18n.tsx";
import {
  createAgentChat,
  currentChatId,
  loadConversation,
  newChatId,
  openChat,
} from "./lib/agent-chat.ts";
import { colorScheme } from "./lib/color-scheme.ts";
import { toaster } from "./lib/toaster.ts";

export function App() {
  return (
    <Preferences preferences={[colorScheme]}>
      <I18nProvider>
        <Shell />
      </I18nProvider>
    </Preferences>
  );
}

function Shell() {
  const i18n = useContext(I18nContext);
  const [chatId, setChatId] = createSignal(currentChatId(), { name: "chatId" });
  const startNewChat = () => setChatId(newChatId());

  // Ready at once for a new chat; otherwise async, so <Loading> and <Errored> apply.
  const conversation = createMemo(() => loadConversation(chatId()), { name: "conversation" });

  return (
    <div class="flex h-dvh flex-col bg-background text-foreground">
      <Header
        currentChatId={chatId()}
        onSelectChat={(id) => setChatId(openChat(id))}
        onNewChat={startNewChat}
      />

      <Errored
        fallback={(_error, reset) => (
          <div
            class="mx-auto flex max-w-sm flex-col items-center gap-4 py-24 text-center"
            role="alert"
          >
            <span class="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
              <InfoIcon class="size-5" />
            </span>
            <p class="font-display text-xl">{i18n.t("chat.loadError")}</p>
            <div class="flex gap-2">
              <Button size="md" onClick={reset}>
                {i18n.t("chat.retry")}
              </Button>
              <Button variant="solid" size="md" onClick={startNewChat}>
                {i18n.t("app.newChat")}
              </Button>
            </div>
          </div>
        )}
      >
        <Loading
          on={chatId()}
          fallback={
            <LoadingStatus label={i18n.t("chat.loading")}>
              <ConversationSkeleton />
            </LoadingStatus>
          }
        >
          {/* Keyed: each loaded conversation gets its own chat instance. */}
          <Show when={conversation()} keyed>
            {(loaded) => {
              const agent = createAgentChat({
                chatId: loaded.id,
                messages: loaded.messages,
                locale: i18n.locale,
              });
              return <ChatView agent={agent} />;
            }}
          </Show>
        </Loading>
      </Errored>

      <ToastRegion
        toaster={toaster}
        class="fixed bottom-24 start-1/2 z-50 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 rtl:translate-x-1/2"
      >
        {() => (
          <Toast class="flex items-start gap-3 rounded-2xl bg-foreground px-4 py-3 text-sm text-background shadow-card">
            <InfoIcon class="mt-0.5" />
            <div>
              <ToastTitle class="font-medium" />
              <ToastDescription class="opacity-80" />
            </div>
          </Toast>
        )}
      </ToastRegion>
    </div>
  );
}
