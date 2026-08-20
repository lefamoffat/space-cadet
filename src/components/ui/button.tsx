import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn, focusRing } from "@/lib/utils";

export enum ButtonVariant {
  Primary = "primary",
  Ghost = "ghost",
  Danger = "danger",
  Quiet = "quiet",
}

export enum ButtonSize {
  Md = "md",
  Lg = "lg",
  Sm = "sm",
  Icon = "icon",
}

const buttonVariants = cva(
  cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-[var(--radius-md)] font-sans font-bold text-sm tracking-wide transition-[transform,color,background-color] select-none disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:shrink-0",
    focusRing,
  ),
  {
    variants: {
      variant: {
        [ButtonVariant.Primary]: "bg-accent text-accent-fg hover:brightness-110",
        [ButtonVariant.Ghost]: "bg-transparent text-fg border border-border hover:bg-surface-2",
        [ButtonVariant.Danger]: "bg-danger text-fg hover:brightness-110",
        [ButtonVariant.Quiet]:
          "bg-surface-2 text-fg border border-border hover:border-border-strong",
      },
      size: {
        [ButtonSize.Md]: "min-h-11 px-4",
        [ButtonSize.Lg]: "min-h-12 px-5 text-base",
        [ButtonSize.Sm]: "min-h-9 px-3 text-xs",
        [ButtonSize.Icon]: "size-11 p-0",
      },
    },
    defaultVariants: {
      variant: ButtonVariant.Primary,
      size: ButtonSize.Md,
    },
  },
);

function Button({
  className,
  variant = ButtonVariant.Primary,
  size = ButtonSize.Md,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      type="button"
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
