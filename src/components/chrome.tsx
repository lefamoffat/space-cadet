import { Button, ButtonSize, ButtonVariant } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Star } from "lucide-react";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";

function AuthSkeleton() {
  return <div className="h-8 w-28 rounded-full bg-surface-2" aria-hidden />;
}

/** Header chip. Pass `active` once boot is done so we don't fetch session early. */
export function AuthChip({ active = true, onReady }: { active?: boolean; onReady?: () => void }) {
  const [Live, setLive] = useState<ComponentType<{ onReady?: () => void }> | null>(null);
  useEffect(() => {
    if (!active) return;
    let on = true;
    void import("@/components/auth-chip-live").then((m) => {
      if (on) setLive(() => m.AuthChipLive);
    });
    return () => {
      on = false;
    };
  }, [active]);
  if (!active || !Live) return <AuthSkeleton />;
  return <Live onReady={onReady} />;
}

export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= n ? "fill-star text-star" : "text-faint"}
          strokeWidth={2}
        />
      ))}
    </span>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-xl)] border border-border bg-surface/90 p-5 shadow-[var(--shadow-panel)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function BackRow({ onBack, right }: { onBack: () => void; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.Sm}
        className="border-0 px-2 text-muted hover:text-fg"
        onClick={onBack}
      >
        Back
      </Button>
      {right}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg text-fg">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-40"
        style={{ backgroundImage: "url(/art/nebula.jpg)" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg/40 via-bg/70 to-bg" />
      <div className="relative mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}
