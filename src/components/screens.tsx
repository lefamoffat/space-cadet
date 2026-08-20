import { ArrowLeft, ArrowRight, Gamepad2, Keyboard, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthChip, BackRow, Panel, Shell, Stars } from "@/components/chrome";
import { Button, ButtonSize, ButtonVariant } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { GAMES, gameName } from "@/game/arcade";
import { isUnlocked, MISSIONS, missionById, RANKS, SECTORS } from "@/game/curriculum";
import { ACADEMY } from "@/lib/academy";
import { getLeaderboard, type LeaderboardRow } from "@/lib/progress";
import { useApp } from "@/store/app";

const OPS = [
  { id: "add" as const, label: "Add" },
  { id: "sub" as const, label: "Subtract" },
  { id: "mul" as const, label: "Multiply" },
  { id: "div" as const, label: "Divide" },
  { id: "mixed" as const, label: "Mixed" },
];

export function HubScreen() {
  const go = useApp((s) => s.go);
  const save = useApp((s) => s.save);
  const earned = Object.values(save.stars).reduce((a, b) => a + b, 0);
  return (
    <Shell>
      <BackRow onBack={() => go("title")} right={<AuthChip />} />
      <div className="mt-4">
        <h1 className="font-display text-3xl">Mission Control</h1>
        <p className="mt-1 text-sm text-muted">
          {earned} academy stars · {save.totalCorrect} problems solved
        </p>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <ModeCard
          title="Campaign"
          copy="Eighteen missions across three games. Unlock the next rank as you go."
          onClick={() => go("campaign")}
        />
        <ModeCard
          title="Arcade"
          copy="Asteroid Alley, Orbit Hopper, Warp Gates. Endless — play until the ship is lost."
          onClick={() => go("setup")}
        />
        <ModeCard
          title="Fact Flash"
          copy="No flying — four answers and a clock. Calmer practice."
          onClick={() => go("setup")}
        />
        <ModeCard
          title="Leaderboard"
          copy="Best flights from signed-in cadets."
          onClick={() => go("board")}
        />
      </div>
      <div className="mt-4 flex gap-2">
        <Button variant={ButtonVariant.Quiet} className="flex-1" onClick={() => go("how")}>
          How to play
        </Button>
      </div>
    </Shell>
  );
}

function ModeCard({ title, copy, onClick }: { title: string; copy: string; onClick: () => void }) {
  return (
    <Button
      variant={ButtonVariant.Quiet}
      onClick={onClick}
      className="h-auto flex-col items-start p-4 text-left font-sans font-normal tracking-normal"
    >
      <span className="font-extrabold text-fg">{title}</span>
      <span className="mt-1 text-sm font-normal text-muted">{copy}</span>
    </Button>
  );
}

export function CampaignScreen() {
  const go = useApp((s) => s.go);
  const start = useApp((s) => s.startMission);
  const stars = useApp((s) => s.save.stars);
  return (
    <Shell>
      <BackRow onBack={() => go("hub")} />
      <h1 className="mt-3 font-display text-3xl">Campaign</h1>
      <p className="mt-1 text-sm text-muted">
        Clear a mission to open the next sector. Each sector rotates the game.
      </p>
      <div className="mt-5 space-y-6">
        {SECTORS.map((sector) => {
          const list = MISSIONS.filter((m) => m.sector === sector);
          const rank = RANKS[(list[0]?.rank ?? 1) - 1];
          return (
            <section key={sector}>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-accent">
                Sector {sector} · {rank?.name}
              </h2>
              <div className="mt-2 grid gap-2">
                {list.map((m) => {
                  const open = isUnlocked(m.id, stars);
                  const n = stars[m.id] ?? 0;
                  return (
                    <Button
                      key={m.id}
                      variant={ButtonVariant.Quiet}
                      disabled={!open}
                      onClick={() => start(m.id)}
                      className="h-auto w-full items-center justify-between gap-3 px-4 py-3 text-left font-sans font-normal tracking-normal"
                    >
                      <span>
                        <span className="block font-extrabold">{m.name}</span>
                        <span className="block text-sm font-normal text-muted">
                          {gameName(m.game)} · {m.blurb}
                        </span>
                      </span>
                      {open ? <Stars n={n} /> : <span className="text-xs text-faint">Locked</span>}
                    </Button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </Shell>
  );
}

export function SetupScreen() {
  const go = useApp((s) => s.go);
  const rank = useApp((s) => s.setupRank);
  const op = useApp((s) => s.setupOp);
  const game = useApp((s) => s.setupGame);
  const startFree = useApp((s) => s.startFree);
  const startSpeed = useApp((s) => s.startSpeed);
  const startPractice = useApp((s) => s.startPractice);
  const startFlash = useApp((s) => s.startFlash);
  const set = useApp.setState;
  return (
    <Shell>
      <BackRow onBack={() => go("hub")} />
      <h1 className="mt-3 font-display text-3xl">Loadout</h1>
      <p className="mt-1 text-sm text-muted">
        Pick a game, then a rank. Arcade flights last until you lose your lives.
      </p>
      <h2 className="mt-6 text-xs font-extrabold uppercase tracking-[0.2em] text-muted">Game</h2>
      <ToggleGroup
        className="mt-2 grid gap-2"
        value={[game]}
        onValueChange={(next) => {
          const id = GAMES.find((g) => g.id === next[0])?.id;
          if (id) set({ setupGame: id });
        }}
      >
        {GAMES.map((g) => (
          <Toggle key={g.id} value={g.id} className="flex-col items-start px-4 py-3">
            <span className="block font-extrabold">{g.name}</span>
            <span className="block text-sm font-normal text-muted">{g.blurb}</span>
          </Toggle>
        ))}
      </ToggleGroup>
      <h2 className="mt-6 text-xs font-extrabold uppercase tracking-[0.2em] text-muted">Rank</h2>
      <ToggleGroup
        className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
        value={[String(rank)]}
        onValueChange={(next) => {
          const id = RANKS.find((r) => String(r.id) === next[0])?.id;
          if (id) set({ setupRank: id });
        }}
      >
        {RANKS.map((r) => (
          <Toggle key={r.id} value={String(r.id)} className="flex-col items-start px-3 py-3">
            <span className="block text-sm font-extrabold">{r.name}</span>
            <span className="block text-xs font-normal text-muted">{r.ages}</span>
          </Toggle>
        ))}
      </ToggleGroup>
      <p className="mt-2 text-sm text-muted">{RANKS[rank - 1]?.blurb}</p>
      <h2 className="mt-6 text-xs font-extrabold uppercase tracking-[0.2em] text-muted">
        Operation
      </h2>
      <ToggleGroup
        className="mt-2"
        value={[op]}
        onValueChange={(next) => {
          const id = OPS.find((o) => o.id === next[0])?.id;
          if (id) set({ setupOp: id });
        }}
      >
        {OPS.map((o) => (
          <Toggle key={o.id} value={o.id} className="rounded-full px-3">
            {o.label}
          </Toggle>
        ))}
      </ToggleGroup>
      <div className="mt-6 grid gap-2">
        <Button size={ButtonSize.Lg} onClick={startFree}>
          Launch endless
        </Button>
        <Button variant={ButtonVariant.Quiet} onClick={startSpeed}>
          Speed Round · 60s
        </Button>
        <Button variant={ButtonVariant.Quiet} onClick={startPractice}>
          Practice · no fail
        </Button>
        <Button variant={ButtonVariant.Quiet} onClick={startFlash}>
          Fact Flash
        </Button>
      </div>
    </Shell>
  );
}

export function HowScreen() {
  const go = useApp((s) => s.go);
  return (
    <Shell>
      <BackRow onBack={() => go("title")} />
      <h1 className="mt-3 font-display text-3xl">How to play</h1>
      <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
        <Panel>
          <h2 className="flex items-center gap-2 font-extrabold text-fg">
            <Sparkles size={16} /> Waves never quota-stop
          </h2>
          <p className="mt-2">
            Arcade flights are endless. Waves 1–3 are the same slow warmup so you can settle in.
            Then every three waves it steps up a gear, like Tetris, and the map shifts — Nebula, Ice
            Ring, Solar Wake, Debris Field, Void Storm.
          </p>
          <p className="mt-2">
            Three lives. The flight ends when they are gone. Campaign missions still have a Clear
            target, shown as 8/12 on the HUD.
          </p>
        </Panel>
        <Panel>
          <h2 className="flex items-center gap-2 font-extrabold text-fg">
            <Gamepad2 size={16} /> Asteroid Alley
          </h2>
          <p className="mt-2">Blast the asteroid that matches the answer.</p>
          <ul className="mt-3 space-y-1">
            <li className="flex items-center gap-2">
              <ArrowLeft size={14} /> / A — left
            </li>
            <li className="flex items-center gap-2">
              <ArrowRight size={14} /> / D — right
            </li>
            <li className="flex items-center gap-2">
              <Keyboard size={14} /> Space or Fire — shoot
            </li>
          </ul>
        </Panel>
        <Panel>
          <h2 className="flex items-center gap-2 font-extrabold text-fg">
            <Gamepad2 size={16} /> Orbit Hopper
          </h2>
          <p className="mt-2">
            The top says <span className="text-fg">Make 8</span>. Every pad is a different fact that
            equals 8 — 3+5, then 10−2, then 4+4. Hop only the true ones to the hangar. Cadet stays
            on addition bonds; later ranks mix subtraction, times, and divide.
          </p>
          <p className="mt-2">
            A / D to slide. Space or Hop to jump a lane. If nothing is under you yet, wait — the
            next pad is coming. Hopping empty won’t cost a life.
          </p>
        </Panel>
        <Panel>
          <h2 className="flex items-center gap-2 font-extrabold text-fg">
            <Gamepad2 size={16} /> Warp Gates
          </h2>
          <p className="mt-2">
            Same math as Hopper, faster: pick a lane. Cadet is two wide gates (left or right). Later
            ranks add more gates. Sitting in the gap misses — you have time to commit.
          </p>
        </Panel>
        <Panel>
          <h2 className="flex items-center gap-2 font-extrabold text-fg">Ranks</h2>
          <p className="mt-2">
            Cadet starts with sums to 10. Admiral ends with mixed operations, decimals, and order of
            operations. Rank is the ceiling — waves still ease you in before they get mean.
          </p>
        </Panel>
        <Panel>
          <h2 className="font-extrabold text-fg">The academy is free</h2>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            {ACADEMY.pledges.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Panel>
      </div>
      <Button className="mt-6 w-full" onClick={() => go("hub")}>
        Got it
      </Button>
    </Shell>
  );
}

export function ResultScreen() {
  const go = useApp((s) => s.go);
  const result = useApp((s) => s.result);
  const startMission = useApp((s) => s.startMission);
  const startFree = useApp((s) => s.startFree);
  if (!result) {
    return (
      <Shell>
        <p className="text-muted">No flight recorded.</p>
        <Button className="mt-4" onClick={() => go("hub")}>
          Hub
        </Button>
      </Shell>
    );
  }
  const total = result.correct + result.wrong;
  const acc = total === 0 ? 0 : Math.round((result.correct / total) * 100);
  const mission = result.config.missionId ? missionById(result.config.missionId) : undefined;
  const endless = result.config.goal === 0 && result.config.durationSec === 0;
  const title = mission
    ? result.passed
      ? "Mission complete"
      : "Ship repaired"
    : endless
      ? `Wave ${result.wave} reached`
      : result.passed
        ? "Time up"
        : "Flight over";
  return (
    <Shell>
      <h1 className="font-display text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-muted">
        {mission ? mission.name : gameName(result.game)} · {result.config.mode}
      </p>
      <Panel className="mt-5">
        <div className="flex items-center justify-between">
          <span className="text-muted">Score</span>
          <span className="font-mono text-2xl tabular-nums">{result.score}</span>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-muted">Wave</span>
          <span className="tabular-nums">{result.wave}</span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-muted">Accuracy</span>
          <span className="tabular-nums">
            {acc}% · {result.correct}/{total}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-muted">Best combo</span>
          <span className="tabular-nums">×{result.comboMax}</span>
        </div>
        {result.stars > 0 && (
          <div className="mt-4 flex items-center justify-between">
            <span className="text-muted">Stars</span>
            <Stars n={result.stars} size={20} />
          </div>
        )}
      </Panel>
      <div className="mt-5 grid gap-2">
        {mission && (
          <Button
            onClick={() => {
              if (result.passed) {
                const idx = MISSIONS.findIndex((m) => m.id === mission.id);
                const next = MISSIONS[idx + 1];
                if (next) startMission(next.id);
                else go("campaign");
              } else startMission(mission.id);
            }}
          >
            {result.passed ? "Next mission" : "Retry"}
          </Button>
        )}
        {!mission && <Button onClick={startFree}>Fly again</Button>}
        <Button variant={ButtonVariant.Quiet} onClick={() => go("hub")}>
          Mission Control
        </Button>
      </div>
    </Shell>
  );
}

export function BoardScreen() {
  const go = useApp((s) => s.go);
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    getLeaderboard()
      .then(setRows)
      .catch(() => setErr("Could not load scores."));
  }, []);
  return (
    <Shell>
      <BackRow onBack={() => go("hub")} right={<AuthChip />} />
      <h1 className="mt-3 font-display text-3xl">Leaderboard</h1>
      <p className="mt-1 text-sm text-muted">
        Signed-in flights only. Guests still keep local stars.
      </p>
      <div className="mt-5">
        {err && <p className="text-sm text-danger">{err}</p>}
        {rows === null && !err && <p className="text-sm text-muted">Loading…</p>}
        {rows && rows.length === 0 && (
          <p className="text-sm text-muted">No scores yet. Be the first cadet on the board.</p>
        )}
        {rows && rows.length > 0 && (
          <ol className="space-y-2">
            {rows.map((r, i) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-border bg-surface-2 px-4 py-3"
              >
                <span className="flex items-center gap-3">
                  <span className="w-6 font-mono text-sm text-muted tabular-nums">{i + 1}</span>
                  <span>
                    <span className="block font-extrabold">{r.displayName}</span>
                    <span className="block text-xs text-muted">
                      {r.mode} · rank {r.rankId}
                    </span>
                  </span>
                </span>
                <span className="font-mono tabular-nums">{r.score}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Shell>
  );
}
