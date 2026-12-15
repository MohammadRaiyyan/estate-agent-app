/**
 * A Solid 2 binding for the AI SDK's framework-agnostic `AbstractChat`
 * (the same approach the official React/Vue/Svelte bindings use).
 *
 * Plain fields are the source of truth for the SDK: it writes state and reads
 * it back immediately, while Solid writes only become visible after a flush.
 * Every write is mirrored for the UI: messages into a store, merged leaf by
 * leaf, so a streamed chunk updates only the text that changed and every
 * message and part keeps its identity.
 */
import { AbstractChat, type ChatInit, type ChatState, type ChatStatus, type UIMessage } from "ai";
import { type Accessor, createSignal, createStore, type Setter } from "solid-js";
import { mergeInto } from "./merge-into.ts";

export class SolidChatState<M extends UIMessage> implements ChatState<M> {
  #messages: M[];
  #status: ChatStatus = "ready";
  #error: Error | undefined;

  readonly view: { messages: M[] };
  readonly statusSignal: Accessor<ChatStatus>;
  readonly errorSignal: Accessor<Error | undefined>;
  readonly #setView: (update: (draft: { messages: M[] }) => void) => void;
  readonly #setStatus: Setter<ChatStatus>;
  readonly #setError: Setter<Error | undefined>;

  constructor(initialMessages: M[]) {
    this.#messages = initialMessages;

    // Seeded at creation: no write happens while a component is rendering.
    const [view, setView] = createStore(
      { messages: this.snapshot(initialMessages) },
      { name: "chat.view" },
    );
    const [status, setStatus] = createSignal<ChatStatus>("ready", { name: "chat.status" });
    const [error, setError] = createSignal<Error | undefined>(undefined, { name: "chat.error" });

    this.view = view;
    this.#setView = setView;
    this.statusSignal = status;
    this.errorSignal = error;
    this.#setStatus = setStatus;
    this.#setError = setError;
  }

  get messages() {
    return this.#messages;
  }
  set messages(messages: M[]) {
    this.#messages = messages;
    // The SDK keeps mutating the message it streams into, so the store gets a copy.
    const copy = this.snapshot(messages);
    this.#setView((draft) => mergeInto(draft.messages, copy));
  }

  get status() {
    return this.#status;
  }
  set status(status: ChatStatus) {
    this.#status = status;
    this.#setStatus(status);
  }

  get error() {
    return this.#error;
  }
  set error(error: Error | undefined) {
    this.#error = error;
    this.#setError(() => error);
  }

  pushMessage = (message: M) => {
    this.messages = [...this.#messages, message];
  };
  popMessage = () => {
    this.messages = this.#messages.slice(0, -1);
  };
  replaceMessage = (index: number, message: M) => {
    this.messages = this.#messages.with(index, message);
  };
  snapshot = <T>(value: T): T => structuredClone(value);
}

class SolidChat<M extends UIMessage> extends AbstractChat<M> {}

export type SolidChatApi<M extends UIMessage> = {
  /** The underlying chat: sendMessage, stop, regenerate, addToolApprovalResponse… */
  chat: AbstractChat<M>;
  /** Reactive, fine-grained messages (a store: stable identities). */
  messages: Accessor<M[]>;
  status: Accessor<ChatStatus>;
  error: Accessor<Error | undefined>;
};

export function createChat<M extends UIMessage>({
  messages = [],
  ...init
}: ChatInit<M>): SolidChatApi<M> {
  const state = new SolidChatState<M>(messages);
  return {
    chat: new SolidChat<M>({ ...init, state }),
    messages: () => state.view.messages,
    status: state.statusSignal,
    error: state.errorSignal,
  };
}
