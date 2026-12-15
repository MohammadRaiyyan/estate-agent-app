import { photoUrl } from "@estate/shared/schemas";
import { Match, Show, Switch, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { ChatActionsContext } from "../chat/chat-actions.ts";
import { Button } from "../ui/button.tsx";
import { Card } from "../ui/card.tsx";
import { CalendarIcon, CheckIcon } from "../ui/icons.tsx";
import { Loading } from "../ui/skeleton.tsx";
import { BookingSkeleton } from "./skeletons.tsx";
import { type ToolPart, ToolError } from "./tool-result.tsx";

export function BookingWidget(props: { part: ToolPart<"scheduleViewing"> }) {
  const i18n = useContext(I18nContext);
  const actions = useContext(ChatActionsContext);
  const slot = (value: "morning" | "afternoon" | "evening") => i18n.t(`booking.slot.${value}`);

  return (
    <Switch
      fallback={
        <Loading label={i18n.t("tool.preparingBooking")} icon={CalendarIcon}>
          <BookingSkeleton />
        </Loading>
      }
    >
      <Match when={props.part.state === "approval-requested" && props.part}>
        {(part) => (
          <Card class="max-w-sm space-y-4 p-5">
            <div class="flex items-start gap-3">
              <span class="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
                <CalendarIcon class="size-[18px]" />
              </span>
              <div>
                <p class="font-display text-lg font-semibold">{i18n.t("booking.title")}</p>
                <p class="text-[13px] text-muted-foreground">{i18n.t("booking.check")}</p>
              </div>
            </div>
            <Show when={actions.findListing(part().input.listingId)}>
              {(listing) => (
                <div class="flex items-center gap-3">
                  <Show when={listing().photos[0]}>
                    {(photo) => (
                      <img
                        src={photoUrl(photo(), 500)}
                        alt=""
                        class="size-14 shrink-0 rounded-xl object-cover"
                      />
                    )}
                  </Show>
                  <div class="min-w-0">
                    <p class="line-clamp-1 font-medium">{listing().title}</p>
                    <p class="line-clamp-1 text-[13px] text-muted-foreground">
                      {listing().address}, {listing().city} · {i18n.formatMoney(listing().price)}
                    </p>
                  </div>
                </div>
              )}
            </Show>
            <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-muted px-4 py-3 text-sm">
              <Show when={!actions.findListing(part().input.listingId)}>
                <dt class="text-muted-foreground">{i18n.t("booking.listing")}</dt>
                <dd class="font-medium">{part().input.listingId}</dd>
              </Show>
              <dt class="text-muted-foreground">{i18n.t("booking.when")}</dt>
              <dd class="font-medium">
                {i18n.formatDate(part().input.date)} · {slot(part().input.timeSlot)}
              </dd>
              <dt class="text-muted-foreground">{i18n.t("booking.name")}</dt>
              <dd class="font-medium">{part().input.contactName}</dd>
            </dl>
            <div class="flex gap-2">
              <Button
                variant="solid"
                size="md"
                data-agent-confirm={i18n.t("booking.agentConfirm")}
                onClick={() => actions.respondToApproval(part().approval.id, true)}
              >
                {i18n.t("booking.approve")}
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={() => actions.respondToApproval(part().approval.id, false)}
              >
                {i18n.t("booking.decline")}
              </Button>
            </div>
          </Card>
        )}
      </Match>
      <Match when={props.part.state === "approval-responded" && props.part.approval.approved}>
        <Loading label={i18n.t("booking.waiting")} icon={CalendarIcon}>
          <BookingSkeleton />
        </Loading>
      </Match>
      <Match when={props.part.state === "output-available" && props.part.output}>
        {(output) => (
          <p class="flex max-w-md items-center gap-2.5 rounded-2xl bg-accent-soft px-4 py-3 text-sm text-primary">
            <CheckIcon class="size-[18px]" />
            {i18n.t("booking.confirmed", {
              title: output().listingTitle,
              date: i18n.formatDate(output().date),
              slot: slot(output().timeSlot),
            })}
          </p>
        )}
      </Match>
      <Match
        when={props.part.state === "output-denied" || props.part.state === "approval-responded"}
      >
        <p class="text-sm text-muted-foreground">{i18n.t("booking.declined")}</p>
      </Match>
      <Match when={props.part.state === "output-error" && props.part.errorText}>
        {(error) => <ToolError error={error()} />}
      </Match>
    </Switch>
  );
}
