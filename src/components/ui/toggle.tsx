import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cn, focusRing } from "@/lib/utils";

function Toggle({ className, ...props }: TogglePrimitive.Props) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(
        "min-h-10 rounded-[var(--radius-md)] border border-border bg-surface px-3 text-left text-sm font-semibold text-muted select-none hover:border-border-strong data-pressed:border-accent data-pressed:bg-surface-2 data-pressed:text-fg",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}

export { Toggle };
