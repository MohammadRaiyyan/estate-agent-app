import { Button as BaseButton, type ButtonProps as BaseButtonProps } from "@ui-sdk/solid/button";
import { omit } from "solid-js";

const variants = {
  solid: "border-transparent bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border-input bg-card text-foreground hover:bg-muted",
  soft: "border-transparent bg-muted text-foreground hover:bg-muted/60",
  ghost:
    "border-transparent bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
};

const sizes = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  icon: "size-10 p-0",
  "icon-sm": "size-8 p-0",
};

export type ButtonProps = Omit<BaseButtonProps, "class"> & {
  class?: string;
  variant?: keyof typeof variants;
  size: keyof typeof sizes;
};

export function Button(props: ButtonProps) {
  const rest = omit(props, "variant", "size", "class");
  return (
    <BaseButton
      {...rest}
      class={[
        "rounded-full font-medium transition-[background-color,color,transform] duration-200 ease-out-soft active:scale-[0.97]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:opacity-40 data-pending:opacity-70",
        variants[props.variant ?? "outline"],
        sizes[props.size],
        props.class,
      ]}
    />
  );
}
