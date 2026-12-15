import { dynamic, type JSX } from "@solidjs/web";
import { type Component, For, Show } from "solid-js";

export function Skeleton(props: { class?: string }) {
  return <div aria-hidden="true" class={["skeleton rounded-md", props.class]} />;
}

// The shimmer is decorative; screen readers hear the label.
export function Loading(props: {
  label: string;
  icon?: Component<{ class?: string }>;
  children: JSX.Element;
}) {
  const StatusIcon = dynamic(() => props.icon);
  return (
    <div role="status" aria-label={props.label} class="animate-fade space-y-3">
      <Show when={props.icon}>
        <p aria-hidden="true" class="flex items-center gap-2 text-[13px] text-muted-foreground">
          <span class="grid size-6 animate-breathe place-items-center rounded-full bg-accent-soft text-primary">
            <StatusIcon class="size-3.5" />
          </span>
          {props.label}
        </p>
      </Show>
      {props.children}
    </div>
  );
}

export function TextSkeleton(props: { lines: number }) {
  return (
    <div class="space-y-2.5 py-1">
      <For each={Array.from({ length: props.lines }, (_, index) => index)}>
        {(line) => <Skeleton class={line === props.lines - 1 ? "h-3.5 w-2/5" : "h-3.5 w-full"} />}
      </For>
    </div>
  );
}
