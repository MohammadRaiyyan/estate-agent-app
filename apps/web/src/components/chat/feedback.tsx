import { Input } from "@ui-sdk/solid/input";
import { Toggle, ToggleIcon } from "@ui-sdk/solid/toggle";
import { action, createOptimistic, createSignal, Match, Show, Switch, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { sendFeedback } from "../../lib/api.ts";
import { toaster } from "../../lib/toaster.ts";
import { Button } from "../ui/button.tsx";
import { CloseIcon, ThumbDownIcon, ThumbUpIcon } from "../ui/icons.tsx";

type Rating = "up" | "down";

const toggleClass =
  "grid size-8 place-items-center rounded-full border-0 bg-transparent text-muted-foreground transition-[background-color,color,transform] duration-200 hover:bg-muted hover:text-foreground active:scale-90 aria-pressed:bg-accent-soft aria-pressed:text-primary";

export function Feedback(props: { chatId: string; messageId: string }) {
  const i18n = useContext(I18nContext);

  // `rating` shows the choice at once and falls back to `saved` if saving fails.
  const [saved, setSaved] = createSignal<Rating | undefined>(undefined, { name: "feedback.saved" });
  const [rating, setRating] = createOptimistic(() => saved(), { name: "feedback.rating" });
  const [commented, setCommented] = createSignal(false, { name: "feedback.commented" });
  const [comment, setComment] = createSignal("", { name: "feedback.comment" });
  const [dismissed, setDismissed] = createSignal(false, { name: "feedback.dismissed" });

  const rate = action(function* (value: Rating, text?: string) {
    setRating(value);
    try {
      yield sendFeedback({
        chatId: props.chatId,
        messageId: props.messageId,
        rating: value,
        comment: text,
      });
      setSaved(value);
      if (text !== undefined) setCommented(true);
    } catch {
      toaster.error(i18n.t("feedback.failed"));
    }
  });

  const RatingToggle = (toggle: { value: Rating; label: string; icon: typeof ThumbUpIcon }) => (
    <Toggle
      aria-label={toggle.label}
      pressed={rating() === toggle.value}
      onPressedChange={(pressed) => {
        if (pressed) void rate(toggle.value);
        else setDismissed(false);
      }}
      class={toggleClass}
    >
      <ToggleIcon>
        <toggle.icon class="size-4" />
      </ToggleIcon>
    </Toggle>
  );

  return (
    <Switch>
      <Match when={saved() === "up" || commented()}>
        <p class="animate-rise text-xs text-muted-foreground" role="status">
          {i18n.t("feedback.thanks")}
        </p>
      </Match>
      <Match when={true}>
        <div class="flex flex-wrap items-center gap-1 opacity-70 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100">
          <RatingToggle value="up" label={i18n.t("feedback.up")} icon={ThumbUpIcon} />
          <RatingToggle value="down" label={i18n.t("feedback.down")} icon={ThumbDownIcon} />
          <Show when={rating() === "down" && !dismissed()}>
            <form
              class="ms-1 flex animate-rise items-center gap-1.5"
              onKeyDown={(event) => event.key === "Escape" && setDismissed(true)}
              onSubmit={(event) => {
                event.preventDefault();
                void rate("down", comment().trim());
              }}
            >
              <Input
                class="h-8 w-60 rounded-full border border-input bg-card px-3 text-[13px]"
                aria-label={i18n.t("feedback.commentPlaceholder")}
                placeholder={i18n.t("feedback.commentPlaceholder")}
                maxlength={1000}
                value={comment()}
                onValueChange={setComment}
              />
              <Button type="submit" size="sm">
                {i18n.t("feedback.send")}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={i18n.t("feedback.close")}
                onClick={() => setDismissed(true)}
              >
                <CloseIcon class="size-4" />
              </Button>
            </form>
          </Show>
        </div>
      </Match>
    </Switch>
  );
}
