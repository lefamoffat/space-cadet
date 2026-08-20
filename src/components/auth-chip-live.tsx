import { ButtonSize, ButtonVariant, buttonVariants } from "@/components/ui/button";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { useEffect } from "react";

export function AuthChipLive({ onReady }: { onReady?: () => void }) {
  const { user, isPending } = useCurrentUserState();
  useEffect(() => {
    if (!isPending) onReady?.();
  }, [isPending, onReady]);
  if (isPending) {
    return <div className="h-8 w-28 rounded-full bg-surface-2" aria-hidden />;
  }
  if (user) {
    return <UserButton />;
  }
  return (
    <Link
      to="/login"
      className={cn(buttonVariants({ variant: ButtonVariant.Quiet, size: ButtonSize.Sm }))}
    >
      Sign in
    </Link>
  );
}
