import { render } from "@solidjs/web";
import type { JSX } from "@solidjs/web";
import { type ChatActions, ChatActionsContext } from "../components/chat/chat-actions.ts";
import { I18nProvider } from "../i18n/i18n.tsx";

const disposers: (() => void)[] = [];

export function renderUI(ui: () => JSX.Element) {
  const container = document.createElement("div");
  document.body.append(container);
  disposers.push(render(ui, container));
  return container;
}

/** Mounts a component the way the app does: with i18n and (fake) chat actions. */
export function renderWithChat(ui: () => JSX.Element, actions?: Partial<ChatActions>) {
  const chatActions: ChatActions = {
    sendText: actions?.sendText ?? (() => {}),
    findListing: actions?.findListing ?? (() => undefined),
    respondToApproval: actions?.respondToApproval ?? (() => {}),
  };
  return renderUI(() => (
    <I18nProvider>
      <ChatActionsContext value={chatActions}>{ui()}</ChatActionsContext>
    </I18nProvider>
  ));
}

export function cleanupRenders() {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.innerHTML = "";
}
