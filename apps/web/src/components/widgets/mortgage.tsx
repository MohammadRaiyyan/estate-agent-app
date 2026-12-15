import { calculateMortgage, type MortgageBreakdown } from "@estate/shared/mortgage";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/solid/slider";
import { createMemo, createSignal, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { Card } from "../ui/card.tsx";
import { CalculatorIcon } from "../ui/icons.tsx";
import { MortgageSkeleton } from "./skeletons.tsx";
import { type ToolPart, ToolResult } from "./tool-result.tsx";

export function MortgageWidget(props: { part: ToolPart<"calculateMortgage"> }) {
  const i18n = useContext(I18nContext);
  return (
    <ToolResult
      part={props.part}
      pendingLabel={i18n.t("tool.calculating")}
      icon={CalculatorIcon}
      skeleton={MortgageSkeleton}
    >
      {(output) => <MortgageCard result={output()} />}
    </ToolResult>
  );
}

function MortgageCard(props: { result: MortgageBreakdown }) {
  const i18n = useContext(I18nContext);
  const [downPercent, setDownPercent] = createSignal(() => props.result.downPaymentPercent);
  const breakdown = createMemo(() =>
    calculateMortgage({ ...props.result, downPaymentPercent: downPercent() }),
  );

  return (
    <Card class="max-w-sm space-y-5 p-5">
      <div class="space-y-1">
        <p class="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
          <CalculatorIcon class="size-3.5" />
          {i18n.t("mortgage.title")}
        </p>
        <p class="flex items-baseline gap-2">
          <span class="font-display text-4xl font-semibold tabular">
            {i18n.formatMoney(breakdown().monthlyPayment)}
          </span>
          <span class="text-sm text-muted-foreground">{i18n.t("mortgage.monthly")}</span>
        </p>
        <p class="text-[13px] text-muted-foreground">
          {i18n.t("mortgage.terms", {
            rate: breakdown().annualRatePercent,
            years: breakdown().years,
          })}
        </p>
      </div>

      <Slider
        value={downPercent()}
        onValueChange={(value) => setDownPercent(value)}
        min={0}
        max={50}
        step={1}
        class="space-y-3"
      >
        <div class="flex justify-between text-sm">
          <span>{i18n.t("mortgage.downPayment")}</span>
          <span class="font-medium tabular">
            {downPercent()}% · {i18n.formatMoney(breakdown().downPayment)}
          </span>
        </div>
        <SliderControl class="flex h-5 items-center">
          <SliderTrack class="relative h-1.5 w-full rounded-full bg-muted">
            <SliderIndicator class="h-full rounded-full bg-primary" />
            <SliderThumb
              aria-label={i18n.t("mortgage.downPayment")}
              class="size-5 rounded-full border-2 border-primary bg-background shadow-card transition-transform has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring data-dragging:scale-110"
            />
          </SliderTrack>
        </SliderControl>
      </Slider>

      <dl class="grid grid-cols-2 gap-y-1.5 border-t border-border pt-4 text-sm">
        <dt class="text-muted-foreground">{i18n.t("mortgage.loan")}</dt>
        <dd class="text-end tabular">{i18n.formatMoney(breakdown().loanAmount)}</dd>
        <dt class="text-muted-foreground">{i18n.t("mortgage.interest")}</dt>
        <dd class="text-end tabular">{i18n.formatMoney(breakdown().totalInterest)}</dd>
      </dl>
    </Card>
  );
}
