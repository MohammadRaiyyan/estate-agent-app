import type { AgentPart, AgentUIMessage } from "@estate/shared/messages";
import { dynamic } from "@solidjs/web";
import { type Component, Errored, For, Show, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { ShieldIcon } from "../ui/icons.tsx";
import { BookingWidget } from "../widgets/booking.tsx";
import { ListingsWidget } from "../widgets/listings.tsx";
import { MortgageWidget } from "../widgets/mortgage.tsx";
import { SourcesWidget } from "../widgets/sources.tsx";
import { Feedback } from "./feedback.tsx";
import { FormattedText } from "./formatted-text.tsx";

type PartOf<T extends AgentPart["type"]> = Extract<AgentPart, { type: T }>;
type PartRenderers = { [T in AgentPart["type"]]?: Component<{ part: PartOf<T> }> };

const partRenderers = {
  text: (props) => (
    <div class="max-w-[72ch]">
      <FormattedText text={props.part.text} />
    </div>
  ),
  "tool-searchListings": ListingsWidget,
  "tool-calculateMortgage": MortgageWidget,
  "tool-scheduleViewing": BookingWidget,
  "tool-searchKnowledge": SourcesWidget,
} satisfies PartRenderers;

function rendererFor(type: AgentPart["type"]): Component<{ part: AgentPart }> | null {
  return (
    (partRenderers[type as keyof typeof partRenderers] as Component<{ part: AgentPart }>) ?? null
  );
}

export function Message(props: { message: AgentUIMessage; chatId: string; isStreaming: boolean }) {
  const i18n = useContext(I18nContext);
  const isUser = () => props.message.role === "user";

  // An assistant reply takes over from the thinking row in place, so only the user's message rises in.
  return (
    <article
      class={[
        "group/message flex flex-col gap-2",
        isUser() ? "animate-rise items-end" : "animate-fade",
      ]}
    >
      <Show when={props.message.metadata?.guardrail}>
        {(guardrail) => (
          <p
            class="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground"
            role="note"
          >
            <ShieldIcon class="size-3.5" />
            {guardrail().action === "blocked"
              ? i18n.t("guardrail.blocked")
              : i18n.t("guardrail.redacted", { reason: guardrail().reason })}
          </p>
        )}
      </Show>

      <div
        class={[
          "flex flex-col gap-4",
          isUser()
            ? "max-w-[85%] rounded-[22px] rounded-ee-md bg-primary px-4 py-2.5 text-[15px] text-primary-foreground"
            : "w-full text-[15px] leading-7",
        ]}
      >
        {/* Parts change on every streamed chunk; non-keyed keeps their DOM stable. */}
        <For each={props.message.parts} keyed={false}>
          {(part) => (
            <Errored fallback={<p class="text-sm text-destructive">{i18n.t("chat.partError")}</p>}>
              <MessagePart part={part()} />
            </Errored>
          )}
        </For>
      </div>

      <div class={["flex h-8 items-center gap-2", { "flex-row-reverse": isUser() }]}>
        <Show when={props.message.metadata?.createdAt}>
          {(createdAt) => (
            <time
              class="text-xs text-muted-foreground tabular"
              datetime={new Date(createdAt()).toISOString()}
            >
              {i18n.formatTimestamp(createdAt())}
            </time>
          )}
        </Show>
        <Show when={!isUser() && !props.isStreaming}>
          <Feedback chatId={props.chatId} messageId={props.message.id} />
        </Show>
      </div>
    </article>
  );
}

function MessagePart(props: { part: AgentPart }) {
  const Renderer = dynamic(() => rendererFor(props.part.type));
  return <Renderer part={props.part} />;
}
