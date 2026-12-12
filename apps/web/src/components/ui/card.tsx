import type { JSX } from "@solidjs/web";

export function Card(props: { class?: string; children: JSX.Element }) {
  return (
    <div class={["rounded-2xl border border-border bg-card shadow-card", props.class]}>
      {props.children}
    </div>
  );
}

export function Badge(props: { class?: string; children: JSX.Element }) {
  return (
    <span
      class={[
        "inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground",
        props.class,
      ]}
    >
      {props.children}
    </span>
  );
}
