import type { AgentPart, AgentTools } from "@estate/shared/messages";
import type { JSX } from "@solidjs/web";
import { type Accessor, type Component, Match, Switch, useContext } from "solid-js";
import { I18nContext } from "../../i18n/i18n.tsx";
import { InfoIcon } from "../ui/icons.tsx";
import { Loading } from "../ui/skeleton.tsx";

export type ToolPart<Name extends keyof AgentTools> = Extract<AgentPart, { type: `tool-${Name}` }>;
type Output<P> = Extract<P, { state: "output-available" }> extends { output: infer O } ? O : never;

export function ToolResult<P extends ToolPart<keyof AgentTools>>(props: {
  part: P;
  pendingLabel: string;
  icon: Component<{ class?: string }>;
  skeleton: () => JSX.Element;
  children: (output: Accessor<Output<P>>) => JSX.Element;
}) {
  return (
    <Switch
      fallback={
        <Loading label={props.pendingLabel} icon={props.icon}>
          {props.skeleton()}
        </Loading>
      }
    >
      <Match when={props.part.state === "output-available" && (props.part.output as Output<P>)}>
        {(output) => <div class="animate-fade">{props.children(output)}</div>}
      </Match>
      <Match when={props.part.state === "output-error" && props.part.errorText}>
        {(error) => <ToolError error={error()} />}
      </Match>
    </Switch>
  );
}

export function ToolError(props: { error: string }) {
  const i18n = useContext(I18nContext);
  return (
    <p class="flex items-center gap-2 text-sm text-destructive" role="alert">
      <InfoIcon />
      {i18n.t("tool.failed", { error: props.error })}
    </p>
  );
}
