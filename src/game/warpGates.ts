import {
  BIOMES,
  type Biome,
  betweenRound,
  biomeAt,
  buildResult,
  drawBackdrop,
  drawBadge,
  isWarmup,
  paceBanner,
  reactionSec,
  roundRect,
  speedMul,
  waveOf,
} from "./arcade";
import { gameAudio } from "./audio";
import { dealBonds } from "./bonds";
import { GameInput } from "./input";
import { Juice } from "./juice";
import { shuffle } from "./rng";
import type { SpriteBank } from "./sprites";
import type { HudSnapshot, Problem, RunConfig, RunResult } from "./types";

type Gate = { x: number; w: number; value: number; correct: boolean; text: string };

type Row = { y: number; vy: number; gates: Gate[]; resolved: boolean };

export class WarpGates {
  private w = 800;
  private h = 600;
  private shipX = 400;
  private shipY = 520;
  private shipVx = 0;
  private anim = 0;
  private scroll = 0;
  private row: Row | null = null;
  private problem: Problem | null = null;
  private score = 0;
  private lives = 3;
  private combo = 0;
  private comboMax = 0;
  private correct = 0;
  private wrong = 0;
  private solved = 0;
  private elapsed = 0;
  private paused = false;
  private over = false;
  private feedback: string | null = null;
  private feedbackOk = false;
  private feedbackT = 0;
  private juice = new Juice();
  private raf = 0;
  private last = 0;
  private unbind: (() => void) | null = null;
  private dpr = 1;
  private wave = 1;
  private biome: Biome = BIOMES[0]!;
  private banner: string | null = "Wave 1";
  private bannerT = 1.8;
  private roundDelay = 0;
  private stars: { x: number; y: number; s: number; v: number }[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private sprites: SpriteBank,
    private config: RunConfig,
    private onHud: (h: HudSnapshot) => void,
    private onOver: (r: RunResult) => void,
  ) {
    this.lives = config.lives === 0 ? 99 : config.lives;
    this.juice.shakeOn = true;
    this.juice.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  readonly input = new GameInput();

  start() {
    this.resize();
    this.shipX = this.w / 2;
    this.stars = Array.from({ length: 60 }, () => ({
      x: Math.random() * 2000,
      y: Math.random() * 2000,
      s: 0.5 + Math.random() * 1.8,
      v: 40 + Math.random() * 80,
    }));
    this.unbind = this.input.attach(this.canvas);
    this.nextRow(true);
    this.emitHud();
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.tick(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    this.installProbe();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.unbind?.();
    if (import.meta.env.DEV || new URLSearchParams(location.search).has("qa"))
      delete window.__controlsTest;
  }

  setPaused(p: boolean) {
    this.paused = p;
    this.emitHud();
  }

  setJuice(opts: { shake: boolean; reduced?: boolean }) {
    this.juice.shakeOn = opts.shake;
    if (opts.reduced != null) this.juice.reduced = opts.reduced;
  }

  resize() {
    const parent = this.canvas.parentElement;
    const cssW = parent?.clientWidth ?? 800;
    const cssH = parent?.clientHeight ?? 600;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.floor(cssW * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(cssH * this.dpr));
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.w = cssW;
    this.h = cssH;
    this.shipY = this.h - 70;
    this.shipX = Math.min(this.w - 36, Math.max(36, this.shipX));
  }

  private gateN(): number {
    if (isWarmup(this.wave) || this.config.rank <= 1) return 2;
    if (this.config.rank <= 3) return 3;
    return 4;
  }

  private nextRow(first = false) {
    const prevB = this.biome.id;
    const prevW = this.wave;
    this.wave = waveOf(this.solved);
    this.biome = biomeAt(this.wave);
    const text = paceBanner(
      this.wave,
      this.biome.name,
      first,
      this.biome.id !== prevB,
      this.wave !== prevW,
    );
    if (text) {
      this.banner = text;
      this.bannerT = 1.7;
    }
    const n = this.gateN();
    const pack = dealBonds(this.config.rank, this.config.op, this.wave, 1, n - 1);
    this.problem = {
      prompt: pack.prompt,
      answer: pack.target,
      distractors: pack.wrong.map((w) => w.value),
      kind: "missing",
    };
    const pickedBonds = shuffle([
      ...pack.correct.slice(0, 1),
      ...pack.wrong.slice(0, Math.max(0, n - 1)),
    ]);
    const margin = this.w < 430 ? 16 : 28;
    const span = this.w - margin * 2;
    const gap = n <= 2 ? 26 : 14;
    const gw = Math.max(72, (span - gap * (n - 1)) / n);
    const gates: Gate[] = pickedBonds.map((b, i) => ({
      x: margin + i * (gw + gap) + gw / 2,
      w: gw,
      value: b.value,
      correct: b.ok,
      text: b.text,
    }));
    const t = reactionSec(this.config.rank, this.wave);
    const dist = this.shipY + 90;
    this.row = { y: -90, vy: dist / t, gates, resolved: false };
  }

  private tick(dt: number) {
    if (this.paused || this.over) return;
    if (this.config.durationSec > 0) {
      this.elapsed += dt;
      if (this.elapsed >= this.config.durationSec) {
        this.finish(true);
        return;
      }
    }
    const phase = this.juice.update(dt);
    if (phase === "frozen") {
      this.emitHud();
      return;
    }
    this.anim += dt;
    this.scroll += dt * 80 * speedMul(this.wave);
    this.feedbackT = Math.max(0, this.feedbackT - dt);
    this.bannerT = Math.max(0, this.bannerT - dt);
    if (this.feedbackT === 0) this.feedback = null;
    if (this.bannerT === 0) this.banner = null;

    if (this.roundDelay > 0) {
      this.roundDelay -= dt;
      if (this.roundDelay <= 0) this.nextRow();
    }

    const steer = this.input.steer();
    if (steer !== 0) this.shipVx += steer * 2100 * dt;
    else this.shipVx *= Math.exp(-8 * dt);
    this.shipVx = Math.max(-500, Math.min(500, this.shipVx));
    this.shipX += this.shipVx * dt;
    if (this.input.pointerX != null) {
      this.shipX += (this.input.pointerX - this.shipX) * (1 - Math.exp(-12 * dt));
    }
    this.shipX = Math.max(32, Math.min(this.w - 32, this.shipX));

    if (this.row && !this.row.resolved) {
      this.row.y += this.row.vy * dt;
      if (this.row.y > this.shipY - 18) this.resolve();
    }

    for (const s of this.stars) {
      s.y += s.v * dt * speedMul(this.wave);
      if (s.y > this.h) {
        s.y = -6;
        s.x = Math.random() * this.w;
      }
    }
    if (this.config.goal > 0 && this.solved >= this.config.goal) this.finish(true);
    this.emitHud();
  }

  private resolve() {
    if (!this.row || this.row.resolved) return;
    this.row.resolved = true;
    const hit = this.row.gates.find((g) => Math.abs(g.x - this.shipX) <= g.w / 2 + 10);
    if (hit?.correct) {
      this.combo += 1;
      this.comboMax = Math.max(this.comboMax, this.combo);
      const gained = 110 + this.combo * 22 + this.wave * 6;
      this.score += gained;
      this.correct += 1;
      this.solved += 1;
      this.juice.burst(hit.x, this.row.y, this.biome.accent, 16);
      this.juice.float(hit.x, this.row.y, `+${gained}`, true);
      this.feedback = "Warp locked";
      this.feedbackOk = true;
      this.feedbackT = 0.7;
      gameAudio.correct();
      if (this.combo > 1 && this.combo % 3 === 0) gameAudio.combo(this.combo);
    } else {
      this.combo = 0;
      this.wrong += 1;
      this.feedback = hit ? `That was ${hit.text}.` : "Missed the gate.";
      this.feedbackOk = false;
      this.feedbackT = 1.1;
      this.juice.bump(0.5);
      this.juice.float(this.shipX, this.shipY - 20, "miss", false);
      gameAudio.wrong();
      if (this.config.lives > 0) {
        this.lives -= 1;
        if (this.lives <= 0) {
          this.finish(false);
          return;
        }
      }
    }
    this.roundDelay = betweenRound(this.wave, Boolean(hit?.correct));
    this.row = null;
  }

  private finish(passed: boolean) {
    if (this.over) return;
    this.over = true;
    this.onOver(
      buildResult(this.config, {
        score: this.score,
        correct: this.correct,
        wrong: this.wrong,
        comboMax: this.comboMax,
        wave: this.wave,
        passedAttempt: passed,
      }),
    );
  }

  private emitHud() {
    this.onHud({
      prompt: this.problem?.prompt ?? "",
      score: this.score,
      lives: this.config.lives === 0 ? 0 : this.lives,
      combo: this.combo,
      remaining:
        this.config.durationSec > 0
          ? Math.max(0, this.config.durationSec - this.elapsed)
          : this.solved,
      goal: this.config.goal,
      paused: this.paused,
      over: this.over,
      feedback: this.feedback,
      feedbackOk: this.feedbackOk,
      wave: this.wave,
      biome: this.biome.name,
      banner: this.banner,
      game: this.config.game,
    });
  }

  private draw() {
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const { x: ox, y: oy } = this.juice.offset();
    ctx.clearRect(0, 0, this.w, this.h);
    drawBackdrop(ctx, this.w, this.h, this.sprites, this.biome);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.strokeStyle = this.biome.accent;
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const y = ((this.scroll + i * 70) % (this.h + 70)) - 20;
      const t = y / this.h;
      const inset = 20 + t * 70;
      ctx.beginPath();
      ctx.moveTo(inset, y);
      ctx.lineTo(this.w - inset, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.biome.star;
    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + s.s * 0.2;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;

    if (this.row) {
      for (const g of this.row.gates) {
        const h = 70;
        const inside = Math.abs(g.x - this.shipX) <= g.w / 2 + 10;
        ctx.fillStyle =
          g.correct && this.config.hints
            ? "rgba(94,231,255,0.22)"
            : inside
              ? "rgba(94,231,255,0.16)"
              : "rgba(7,18,31,0.72)";
        ctx.strokeStyle = inside ? "#eef3f8" : this.biome.accent;
        ctx.lineWidth = inside ? 3 : 2;
        roundRect(ctx, g.x - g.w / 2, this.row.y - h / 2, g.w, h, 14);
        ctx.fill();
        ctx.stroke();
        drawBadge(ctx, g.x, this.row.y, g.text, this.biome.accent);
      }
    }

    const shipFrame =
      this.sprites.ship[Math.floor(this.anim * 8) % Math.max(1, this.sprites.ship.length)];
    const bob = this.juice.reduced ? 0 : Math.sin(this.anim * 7) * 3;
    if (shipFrame) ctx.drawImage(shipFrame, this.shipX - 34, this.shipY - 40 + bob, 68, 74);

    for (const p of this.juice.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.font = "800 18px Nunito, sans-serif";
    ctx.textAlign = "center";
    for (const f of this.juice.floaters) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.ok ? "#5ee0a8" : "#ff6b73";
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  private installProbe() {
    if (!(import.meta.env.DEV || new URLSearchParams(location.search).has("qa"))) return;
    window.__controlsTest = {
      getYaw: () => -this.shipX,
      getX: () => this.shipX,
      getSpeed: () => Math.abs(this.shipVx) + 1,
      setKeys: (codes: string[]) => {
        this.input.keys.clear();
        for (const c of codes) this.input.keys.add(c);
      },
      getPrompt: () => this.problem?.prompt ?? "",
      getWave: () => this.wave,
      getPadTexts: () => this.row?.gates.map((g) => g.text) ?? [],
      getPadOk: () => this.row?.gates.filter((g) => g.correct).map((g) => g.text) ?? [],
    };
  }
}
