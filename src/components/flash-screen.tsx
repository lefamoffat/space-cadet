import { useEffect, useMemo, useRef, useState } from "react";
import { Button, ButtonSize, ButtonVariant } from "@/components/ui/button";
import { gameAudio } from "@/game/audio";
import { starsFromRun } from "@/game/curriculum";
import { choicesFor, ProblemDealer } from "@/game/problems";
import type { Problem, RunResult } from "@/game/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/app";

export function FlashScreen() {
  const run = useApp((s) => s.run);
  const finish = useApp((s) => s.finish);
  const go = useApp((s) => s.go);

  const [problem, setProblem] = useState<Problem | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const [locked, setLocked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [combo, setCombo] = useState(0);
  const [comboMax, setComboMax] = useState(0);
  const [left, setLeft] = useState(60);
  const ended = useRef(false);

  const dealer = useMemo(
    () => (run ? new ProblemDealer(run.rank, run.op, run.missionId) : null),
    [run],
  );

  const deal = useMemo(() => {
    return () => {
      if (!run || !dealer) return;
      const p = dealer.next();
      setProblem(p);
      setPicks(choicesFor(p));
      setLocked(null);
    };
  }, [run, dealer]);

  useEffect(() => {
    deal();
  }, [deal]);

  useEffect(() => {
    if (!run) return;
    const id = window.setInterval(() => {
      setLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [run]);

  useEffect(() => {
    if (left > 0 || !run || ended.current) return;
    ended.current = true;
    const passed = correct > 0;
    const result: RunResult = {
      score,
      correct,
      wrong,
      comboMax,
      stars: starsFromRun(correct, wrong, comboMax, passed),
      passed,
      wave: Math.max(1, Math.floor(correct / 4) + 1),
      game: run.game,
      config: run,
    };
    finish(result);
  }, [left, run, score, correct, wrong, comboMax, finish]);

  if (!run) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg">
        <Button onClick={() => go("hub")}>Hub</Button>
      </div>
    );
  }

  function pick(n: number) {
    if (!problem || locked != null || left <= 0) return;
    setLocked(n);
    const ok = n === problem.answer;
    if (ok) {
      gameAudio.correct();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setComboMax((m) => Math.max(m, nextCombo));
      setCorrect((c) => c + 1);
      setScore((s) => s + 80 + nextCombo * 15);
    } else {
      gameAudio.wrong();
      setCombo(0);
      setWrong((w) => w + 1);
    }
    window.setTimeout(deal, ok ? 380 : 900);
  }

  return (
    <div className="relative min-h-dvh bg-bg text-fg">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30"
        style={{ backgroundImage: "url(/art/nebula.jpg)" }}
      />
      <div className="relative mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-5">
        <div className="flex items-center justify-between gap-3">
          <Button
            variant={ButtonVariant.Ghost}
            size={ButtonSize.Sm}
            className="border-0 px-2 text-muted"
            onClick={() => go("hub")}
          >
            Abort
          </Button>
          <div className="flex gap-3 font-mono text-sm tabular-nums">
            <span>{score}</span>
            <span className="text-accent">{left}s</span>
            {combo > 1 && <span>×{combo}</span>}
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-8">
          <p className="font-display text-5xl tabular-nums sm:text-6xl">{problem?.prompt ?? "…"}</p>
          {locked != null && problem && locked !== problem.answer && (
            <p className="text-sm text-danger">Answer is {problem.answer}</p>
          )}
          <div className="grid w-full grid-cols-2 gap-3">
            {picks.map((n) => {
              const state =
                locked == null
                  ? ""
                  : n === problem?.answer
                    ? "border-ok bg-ok/15"
                    : n === locked
                      ? "border-danger bg-danger/15"
                      : "opacity-40";
              return (
                <Button
                  key={`${problem?.prompt}-${n}`}
                  variant={ButtonVariant.Quiet}
                  onClick={() => pick(n)}
                  className={cn(
                    "min-h-16 rounded-[var(--radius-lg)] font-mono text-2xl font-normal tracking-normal tabular-nums",
                    state,
                  )}
                >
                  {n}
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
