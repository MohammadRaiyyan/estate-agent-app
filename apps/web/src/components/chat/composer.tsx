import { MAX_MESSAGE_CHARS } from "@estate/shared/schemas";
import { Textarea } from "@ui-sdk/solid/textarea";
import { createSignal, onSettled, Show, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { Button } from "../ui/button.tsx";
import { SendIcon, StopIcon } from "../ui/icons.tsx";

export function Composer(props: {
  busy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const i18n = useContext(I18nContext);
  const [draft, setDraft] = createSignal("", { name: "composer.draft" });
  let textarea: HTMLTextAreaElement | undefined;

  // Focus is DOM work: wait for the next frame so it stays off Solid's flush.
  onSettled(() => {
    const frame = requestAnimationFrame(() => textarea?.focus());
    return () => cancelAnimationFrame(frame);
  });

  const submit = () => {
    const text = draft().trim();
    if (!text || props.busy) return;
    props.onSend(text);
    setDraft("");
  };

  return (
    <form
      class="flex items-end gap-2 rounded-[26px] border border-border bg-card p-2 shadow-card transition-shadow focus-within:border-ring/60 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--ring)_15%,transparent)]"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Textarea
        ref={(el: HTMLTextAreaElement) => (textarea = el)}
        rows={1}
        autoResize
        submitShortcut="enter"
        onSubmit={submit}
        maxlength={MAX_MESSAGE_CHARS}
        aria-label={i18n.t("composer.placeholder")}
        placeholder={i18n.t("composer.placeholder")}
        value={draft()}
        onValueChange={setDraft}
        class="max-h-48 min-h-10 flex-1 resize-none border-0 bg-transparent px-3 py-2 text-[15px] leading-6 shadow-none focus-visible:outline-none"
      />
      <Show
        when={props.busy}
        fallback={
          <Button
            type="submit"
            variant="solid"
            size="icon"
            aria-label={i18n.t("composer.send")}
            disabled={!draft().trim()}
          >
            <SendIcon class="size-[18px] rtl:-scale-x-100" />
          </Button>
        }
      >
        <Button
          variant="soft"
          size="icon"
          aria-label={i18n.t("composer.stop")}
          onClick={() => props.onStop()}
        >
          <StopIcon class="size-[18px]" />
        </Button>
      </Show>
    </form>
  );
}
