import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cn, focusRing } from "@/lib/utils";

function MenuRoot(props: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="menu" {...props} />;
}

function MenuTrigger(props: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="menu-trigger" {...props} />;
}

function MenuPortal(props: MenuPrimitive.Portal.Props) {
  return <MenuPrimitive.Portal data-slot="menu-portal" {...props} />;
}

function MenuPositioner({ className, ...props }: MenuPrimitive.Positioner.Props) {
  return (
    <MenuPrimitive.Positioner
      data-slot="menu-positioner"
      className={cn("isolate z-50 outline-none", className)}
      {...props}
    />
  );
}

function MenuPopup({ className, ...props }: MenuPrimitive.Popup.Props) {
  return (
    <MenuPrimitive.Popup
      data-slot="menu-popup"
      className={cn(
        "z-50 min-w-40 origin-(--transform-origin) rounded-[var(--radius-md)] border border-border bg-surface p-1 shadow-[var(--shadow-panel)] outline-none",
        className,
      )}
      {...props}
    />
  );
}

function MenuItem({ className, ...props }: MenuPrimitive.Item.Props) {
  return (
    <MenuPrimitive.Item
      data-slot="menu-item"
      className={cn(
        "flex min-h-10 cursor-default items-center rounded-[var(--radius-sm)] px-3 text-sm text-fg select-none data-highlighted:bg-surface-2 data-disabled:pointer-events-none data-disabled:opacity-50",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}

export const Menu = {
  Root: MenuRoot,
  Trigger: MenuTrigger,
  Portal: MenuPortal,
  Positioner: MenuPositioner,
  Popup: MenuPopup,
  Item: MenuItem,
};
