import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button, ButtonSize, ButtonVariant } from "@/components/ui/button";
import { gameName } from "@/game/arcade";
import { AsteroidAlley } from "@/game/asteroidAlley";
import { gameAudio } from "@/game/audio";
import type { GameInput } from "@/game/input";
import { OrbitHopper } from "@/game/orbitHopper";
import { loadSprites } from "@/game/sprites";
import { GameId, type HudSnapshot, type RunConfig, type RunResult } from "@/game/types";
import { WarpGates } from "@/game/warpGates";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/app";

const TOUCH_MQ = "(max-width: 639px)";

type Playable = {
  start: () => void;
  destroy: () => void;
  resize: () => void;
  setPaused: (p: boolean) => void;
  setJuice: (opts: { shake: boolean; reduced?: boolean }) => void;
  readonly input: GameInput;
};

function createPlayable(
  canvas: HTMLCanvasElement,
  sprites: Awaited<ReturnType<typeof loadSprites>>,
  run: RunConfig,
  hints: boolean,
  onHud: (h: HudSnapshot) => void,
  onOver: (r: RunResult) => void,
): Playable {
  const cfg = { ...run, hints };
  if (run.game === GameId.Hopper) return new OrbitHopper(canvas, sprites, cfg, onHud, onOver);
  if (run.game === GameId.Warp) return new WarpGates(canvas, sprites, cfg, onHud, onOver);
  return new AsteroidAlley(canvas, sprites, cfg, onHud, onOver);
}

export function PlayScreen() {
  const run = useApp((s) => s.run);
  const finish = useApp((s) => s.finish);
  const go = useApp((s) => s.go);
  const settings = useApp((s) => s.save.settings);
  const setSave = useApp((s) => s.setSave);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Playable | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!run) return;
    const canvas = canvasRef.current;
    const field = fieldRef.current;
    if (!canvas || !field) return;
    let dead = false;
    let game: Playable | null = null;
    loadSprites()
      .then((sprites) => {
        if (dead) return;
        game = createPlayable(
          canvas,
          sprites,
          run,
          settings.hints && run.rank <= 2,
          (h) => setHud({ ...h }),
          (r: RunResult) => finish(r),
        );
        game.setJuice({ shake: settings.shake });
        gameRef.current = game;
        const mq = window.matchMedia(TOUCH_MQ);
        game.input.setPointerFire(!mq.matches && run.game !== GameId.Hopper);
        game.start();
        setReady(true);
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : "Could not load flight."));
    const onResize = () => gameRef.current?.resize();
    const mq = window.matchMedia(TOUCH_MQ);
    const onMq = () =>
      gameRef.current?.input.setPointerFire(!mq.matches && run.game !== GameId.Hopper);
    mq.addEventListener("change", onMq);
    window.addEventListener("resize", onResize);
    const onVis = () => {
      if (document.hidden) gameRef.current?.setPaused(true);
    };
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(onResize);
    ro.observe(field);
    return () => {
      dead = true;
      mq.removeEventListener("change", onMq);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      game?.destroy();
      gameRef.current = null;
    };
  }, [run, finish, settings.hints, settings.shake]);

  if (!run) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg text-muted">
        <Button onClick={() => go("hub")}>Back to hub</Button>
      </div>
    );
  }

  const timerMode = run.durationSec > 0;
  const mission = run.goal > 0;
  const endless = !timerMode && !mission;
  const action = run.game === GameId.Hopper ? "hop" : run.game === GameId.Warp ? "steer" : "fire";

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-bg text-fg">
      <div ref={fieldRef} className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full touch-none"
          style={{ touchAction: "none" }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="pointer-events-auto mx-auto flex max-w-3xl flex-wrap items-start justify-between gap-2">
            <div className="rounded-[var(--radius-lg)] border border-border bg-bg/70 px-3 py-2 backdrop-blur-sm">
              <p className="font-display text-2xl tabular-nums leading-none sm:text-3xl">
                {hud?.prompt || "…"}
              </p>
              {hud?.feedback && (
                <p
                  className={
                    "mt-1 text-xs font-extrabold " + (hud.feedbackOk ? "text-ok" : "text-danger")
                  }
                >
                  {hud.feedback}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Stat label="Score" value={String(hud?.score ?? 0)} />
              {run.lives > 0 && <Stat label="Lives" value={String(hud?.lives ?? run.lives)} />}
              <Stat label="Wave" value={String(hud?.wave ?? 1)} />
              {timerMode && (
                <Stat label="Time" value={`${Math.ceil(hud?.remaining ?? run.durationSec)}s`} />
              )}
              {mission && (
                <Stat
                  label="Clear"
                  value={`${Math.min(run.goal, hud?.remaining ?? 0)}/${run.goal}`}
                />
              )}
              <Button
                variant={ButtonVariant.Quiet}
                size={ButtonSize.Icon}
                className="bg-bg/70"
                aria-label={settings.muted ? "Turn sound on" : "Mute"}
                onClick={() => {
                  gameAudio.unlock();
                  const next = !settings.muted;
                  setSave((s) => ({ ...s, settings: { ...s.settings, muted: next } }));
                }}
              >
                {settings.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </Button>
              <Button
                variant={ButtonVariant.Quiet}
                size={ButtonSize.Icon}
                className="bg-bg/70"
                aria-label={hud?.paused ? "Resume" : "Pause"}
                onClick={() => gameRef.current?.setPaused(!hud?.paused)}
              >
                {hud?.paused ? <Play size={16} /> : <Pause size={16} />}
              </Button>
            </div>
          </div>
          <div className="mx-auto mt-2 flex max-w-3xl items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-accent">
              {hud?.biome ?? "Nebula Drift"}
            </p>
            {(hud?.combo ?? 0) > 1 && (
              <p className="text-sm font-extrabold text-accent tabular-nums">Combo ×{hud?.combo}</p>
            )}
          </div>
        </div>
        {hud?.banner && (
          <div className="pointer-events-none absolute inset-x-0 top-24 grid place-items-center px-4">
            <p className="rounded-full border border-accent/40 bg-bg/80 px-4 py-1.5 font-display text-lg text-fg backdrop-blur-sm sm:text-xl">
              {hud.banner}
            </p>
          </div>
        )}
      </div>

      <ControlDeck
        action={action}
        onLeft={(h) => gameRef.current?.input.setPad("left", h)}
        onRight={(h) => gameRef.current?.input.setPad("right", h)}
        onFire={(h) => gameRef.current?.input.setPad("fire", h)}
        onHop={(h) => gameRef.current?.input.setPad("hop", h)}
      />

      {hud?.paused && (
        <div className="absolute inset-0 grid place-items-center bg-bg/70 p-6">
          <div className="w-full max-w-sm rounded-[var(--radius-xl)] border border-border bg-surface p-5">
            <h2 className="font-display text-2xl">Paused</h2>
            <p className="mt-1 text-sm text-muted">
              {gameName(run.game)} · Wave {hud.wave} · {hud.biome}
            </p>
            <p className="mt-2 text-sm text-muted">
              {endless
                ? "Endless flight. Waves 1–3 are warmup. After that it steps up every three waves, like Tetris — and only ends when lives run out."
                : mission
                  ? `Mission: solve ${run.goal} problems to clear. Progress is the Clear counter.`
                  : "Speed round. The clock is the only stop."}
            </p>
            <p className="mt-2 text-sm text-muted">
              {action === "hop"
                ? "A / Left and D / Right move. Space or Hop jumps to the next pad. Each pad is a different way to make the target."
                : action === "steer"
                  ? "A / Left and D / Right pick the expression that makes the target. The tunnel comes to you."
                  : "A / Left, D / Right, Space to fire."}
            </p>
            <div className="mt-4 grid gap-2">
              <Button onClick={() => gameRef.current?.setPaused(false)}>Resume</Button>
              <Button variant={ButtonVariant.Quiet} onClick={() => go("hub")}>
                Abort to hub
              </Button>
            </div>
          </div>
        </div>
      )}

      {!ready && !err && (
        <div className="absolute inset-0 grid place-items-center bg-bg text-muted">Launching…</div>
      )}
      {err && (
        <div className="absolute inset-0 grid place-items-center bg-bg p-6 text-center">
          <p className="text-danger">{err}</p>
          <Button className="mt-4" onClick={() => go("hub")}>
            Hub
          </Button>
        </div>
      )}
    </div>
  );
}

function ControlDeck({
  action,
  onLeft,
  onRight,
  onFire,
  onHop,
}: {
  action: "fire" | "hop" | "steer";
  onLeft: (held: boolean) => void;
  onRight: (held: boolean) => void;
  onFire: (held: boolean) => void;
  onHop: (held: boolean) => void;
}) {
  return (
    <nav
      aria-label="Flight controls"
      className="relative z-10 shrink-0 border-t border-border-strong bg-surface sm:hidden"
      style={{ touchAction: "none" }}
    >
      <div className="h-px bg-accent/40" />
      <div className="flex items-center justify-between gap-4 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex overflow-hidden rounded-[var(--radius-lg)] border border-border-strong bg-bg">
          <HoldButton
            label="Left"
            onHold={onLeft}
            className="h-16 w-16 data-[held=true]:bg-surface-2 data-[held=true]:text-accent"
          >
            <ChevronLeft size={32} strokeWidth={2.5} />
          </HoldButton>
          <div className="w-px self-stretch bg-border-strong" />
          <HoldButton
            label="Right"
            onHold={onRight}
            className="h-16 w-16 data-[held=true]:bg-surface-2 data-[held=true]:text-accent"
          >
            <ChevronRight size={32} strokeWidth={2.5} />
          </HoldButton>
        </div>
        {action === "fire" && (
          <HoldButton
            label="Fire"
            onHold={onFire}
            className="h-16 min-w-28 rounded-full border border-accent/50 bg-bg px-6 font-display text-lg tracking-wide text-accent data-[held=true]:bg-accent data-[held=true]:text-accent-fg"
          >
            Fire
          </HoldButton>
        )}
        {action === "hop" && (
          <HoldButton
            label="Hop"
            onHold={onHop}
            className="h-16 min-w-28 rounded-full border border-accent/50 bg-bg px-6 font-display text-lg tracking-wide text-accent data-[held=true]:bg-accent data-[held=true]:text-accent-fg"
          >
            Hop
          </HoldButton>
        )}
        {action === "steer" && (
          <p className="max-w-[9rem] text-right text-xs font-semibold text-muted">
            Steer into the matching gate
          </p>
        )}
      </div>
    </nav>
  );
}

function HoldButton({
  label,
  onHold,
  className,
  children,
}: {
  label: string;
  onHold: (held: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const [held, setHeld] = useState(false);
  const heldRef = useRef(false);
  const set = (v: boolean) => {
    if (heldRef.current === v) return;
    heldRef.current = v;
    setHeld(v);
    onHold(v);
  };
  return (
    <Button
      aria-label={label}
      aria-pressed={held}
      className={cn("grid place-items-center text-fg select-none active:scale-100", className)}
      data-held={held ? "true" : "false"}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </Button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-border bg-bg/70 px-2 py-1 text-right">
      <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{label}</p>
      <p className="font-mono text-sm tabular-nums leading-tight">{value}</p>
    </div>
  );
}
