import {
  BIOMES,
  type Biome,
  betweenRound,
  biomeAt,
  buildResult,
  drawBackdrop,
  drawBadge,
  paceBanner,
  reactionSec,
  rockCount,
  speedMul,
  waveOf,
} from "./arcade";
import { gameAudio } from "./audio";
import { GameInput } from "./input";
import { Juice } from "./juice";
import { ProblemDealer } from "./problems";
import { scatterAlong, shuffle } from "./rng";
import type { SpriteBank } from "./sprites";
import type { HudSnapshot, Problem, RunConfig, RunResult } from "./types";

type Rock = {
  x: number;
  y: number;
  r: number;
  vy: number;
  value: number;
  correct: boolean;
  sprite: number;
  rot: number;
  vr: number;
  pulse: number;
};

type Bolt = { x: number; y: number; vy: number; frame: number };
type Star = { x: number; y: number; s: number; v: number };

export class AsteroidAlley {
  private w = 800;
  private h = 600;
  private shipX = 400;
  private shipY = 520;
  private shipVx = 0;
  private anim = 0;
  private rocks: Rock[] = [];
  private bolts: Bolt[] = [];
  private stars: Star[] = [];
  private fireCd = 0;
  private problem: Problem | null = null;
  private roundDelay = 0;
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
  private result: RunResult | null = null;
  private feedback: string | null = null;
  private feedbackOk = false;
  private feedbackT = 0;
  private juice = new Juice();
  private raf = 0;
  private last = 0;
  private unbind: (() => void) | null = null;
  private dpr = 1;
  private dealer: ProblemDealer;
  private wave = 1;
  private biome: Biome = BIOMES[0]!;
  private banner: string | null = "Wave 1";
  private bannerT = 1.8;

  constructor(
    private canvas: HTMLCanvasElement,
    private sprites: SpriteBank,
    private config: RunConfig,
    private onHud: (h: HudSnapshot) => void,
    private onOver: (r: RunResult) => void,
  ) {
    this.lives = config.lives === 0 ? 99 : config.lives;
    this.dealer = new ProblemDealer(config.rank, config.op, config.missionId);
    this.juice.shakeOn = true;
    this.juice.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  start() {
    this.resize();
    this.shipX = this.w / 2;
    this.seedStars();
    this.unbind = this.input.attach(this.canvas);
    this.nextProblem(true);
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

  readonly input = new GameInput();

  destroy() {
    cancelAnimationFrame(this.raf);
    this.unbind?.();
    if (import.meta.env.DEV || new URLSearchParams(location.search).has("qa")) {
      delete window.__controlsTest;
    }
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
    this.shipY = this.h - 72;
    this.shipX = Math.min(this.w - 40, Math.max(40, this.shipX));
  }

  private seedStars() {
    this.stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * 2000,
      y: Math.random() * 2000,
      s: 0.6 + Math.random() * 1.8,
      v: 12 + Math.random() * 40,
    }));
  }

  private speed(): number {
    return (this.shipY + 52) / reactionSec(this.config.rank, this.wave);
  }

  private announce(text: string | null) {
    if (!text) return;
    this.banner = text;
    this.bannerT = 1.7;
  }

  private nextProblem(first = false) {
    this.rocks = [];
    const prevWave = this.wave;
    const prevBiome = this.biome.id;
    this.wave = waveOf(this.solved);
    this.biome = biomeAt(this.wave);
    this.announce(
      paceBanner(
        this.wave,
        this.biome.name,
        first,
        this.biome.id !== prevBiome,
        this.wave !== prevWave,
      ),
    );
    this.problem = this.dealer.next();
    const n = rockCount(this.config.rank, this.wave, this.biome);
    const extras = shuffle(this.problem.distractors).slice();
    let bump = 1;
    while (extras.length < n - 1) {
      const d = this.problem.answer + bump;
      bump += 1;
      if (d !== this.problem.answer && !extras.includes(d)) extras.push(d);
    }
    extras.length = n - 1;
    const values = shuffle([this.problem.answer, ...extras]);
    const pad = this.w < 430 ? 40 : 52;
    const xs = scatterAlong(n, pad, this.w - pad, 102);
    const sprites = Math.max(1, this.sprites.rocks.length);
    const base = this.speed();
    for (let i = 0; i < n; i++) {
      const v = values[i]!;
      const vy = base * (0.96 + Math.random() * 0.08);
      this.rocks.push({
        x: xs[i]!,
        y: -52 - Math.random() * 36 - (first ? 24 : 0),
        r: 38,
        vy,
        value: v,
        correct: v === this.problem.answer,
        sprite: Math.floor(Math.random() * sprites),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() * 2 - 1) * 0.9,
        pulse: 0,
      });
    }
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
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.feedbackT = Math.max(0, this.feedbackT - dt);
    this.bannerT = Math.max(0, this.bannerT - dt);
    if (this.feedbackT === 0) this.feedback = null;
    if (this.bannerT === 0) this.banner = null;

    if (this.roundDelay > 0) {
      this.roundDelay -= dt;
      if (this.roundDelay <= 0) this.nextProblem();
    }

    const steer = this.input.steer();
    const accel = 2200;
    const maxV = 520;
    if (steer !== 0) this.shipVx += steer * accel * dt;
    else this.shipVx *= Math.exp(-8 * dt);
    this.shipVx = Math.max(-maxV, Math.min(maxV, this.shipVx));
    this.shipX += this.shipVx * dt;

    if (this.input.pointerX != null) {
      const target = this.input.pointerX;
      this.shipX += (target - this.shipX) * (1 - Math.exp(-14 * dt));
    }

    const margin = 36;
    this.shipX = Math.max(margin, Math.min(this.w - margin, this.shipX));

    if (this.input.wantsFire() && this.fireCd <= 0 && this.roundDelay <= 0) {
      this.bolts.push({ x: this.shipX, y: this.shipY - 36, vy: -780, frame: 0 });
      this.fireCd = 0.22;
      gameAudio.shoot();
    }

    for (const b of this.bolts) {
      b.y += b.vy * dt;
      b.frame += dt * 10;
    }
    this.bolts = this.bolts.filter((b) => b.y > -40);

    for (const r of this.rocks) {
      r.y += r.vy * dt;
      r.rot += r.vr * dt;
      r.pulse += dt * 4;
    }

    for (const b of this.bolts) {
      for (const r of this.rocks) {
        const dx = b.x - r.x;
        const dy = b.y - r.y;
        if (dx * dx + dy * dy < (r.r + 10) * (r.r + 10)) {
          b.y = -999;
          this.hitRock(r);
          break;
        }
      }
    }
    this.rocks = this.rocks.filter((r) => r.y < this.h + 80);
    this.bolts = this.bolts.filter((b) => b.y > -40);

    const missed = this.rocks.find((r) => r.correct && r.y - r.r > this.h - 8);
    if (missed && this.roundDelay <= 0) {
      this.fail("The correct answer drifted by.", missed.x, this.h - 40);
      this.rocks = this.rocks.filter((r) => r !== missed);
    }

    for (const s of this.stars) {
      s.y += s.v * dt * speedMul(this.wave);
      if (s.y > this.h) {
        s.y = -4;
        s.x = Math.random() * this.w;
      }
    }

    if (this.config.goal > 0 && this.solved >= this.config.goal) this.finish(true);
    this.emitHud();
  }

  private hitRock(r: Rock) {
    if (this.roundDelay > 0 || this.over) return;
    this.juice.burst(r.x, r.y, r.correct ? this.biome.accent : "#ff6b73", r.correct ? 18 : 10);
    this.juice.bump(r.correct ? 0.35 : 0.55);
    this.juice.freeze(r.correct ? 0.04 : 0.07);
    gameAudio.explode();
    r.y = this.h + 400;
    if (r.correct) {
      this.combo += 1;
      this.comboMax = Math.max(this.comboMax, this.combo);
      const gained = 100 + this.combo * 20 + this.config.rank * 10 + this.wave * 4;
      this.score += gained;
      this.correct += 1;
      this.solved += 1;
      this.juice.float(r.x, r.y, `+${gained}`, true);
      this.feedback = "Correct";
      this.feedbackOk = true;
      this.feedbackT = 0.7;
      gameAudio.correct();
      if (this.combo > 1 && this.combo % 3 === 0) gameAudio.combo(this.combo);
      this.roundDelay = betweenRound(this.wave, true);
      this.rocks = [];
    } else {
      this.fail(`That was ${r.value}. Aim for ${this.problem?.answer}.`, r.x, r.y);
    }
  }

  private fail(msg: string, x: number, y: number) {
    this.combo = 0;
    this.wrong += 1;
    this.feedback = msg;
    this.feedbackOk = false;
    this.feedbackT = 1.2;
    this.juice.float(x, y, "miss", false);
    gameAudio.wrong();
    if (this.config.lives > 0) {
      this.lives -= 1;
      if (this.lives <= 0) {
        this.finish(false);
        return;
      }
    }
    this.roundDelay = betweenRound(this.wave, false);
    this.rocks = [];
    this.bolts = [];
  }

  private finish(passed: boolean) {
    if (this.over) return;
    this.over = true;
    this.result = buildResult(this.config, {
      score: this.score,
      correct: this.correct,
      wrong: this.wrong,
      comboMax: this.comboMax,
      wave: this.wave,
      passedAttempt: passed,
    });
    this.emitHud();
    this.onOver(this.result);
  }

  private emitHud() {
    const remaining =
      this.config.durationSec > 0
        ? Math.max(0, this.config.durationSec - this.elapsed)
        : this.solved;
    this.onHud({
      prompt: this.problem?.prompt ?? "",
      score: this.score,
      lives: this.config.lives === 0 ? 0 : this.lives,
      combo: this.combo,
      remaining,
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
    ctx.fillStyle = this.biome.star;
    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + s.s * 0.2;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;

    for (const r of this.rocks) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.rot);
      const spr = this.sprites.rocks[r.sprite];
      const size = r.r * 2.2;
      if (spr) ctx.drawImage(spr, -size / 2, -size / 2, size, size);
      else {
        ctx.fillStyle = "#6b5a4a";
        ctx.beginPath();
        ctx.arc(0, 0, r.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (this.config.hints && r.correct) {
        ctx.save();
        ctx.strokeStyle = this.biome.accent;
        ctx.globalAlpha = 0.35 + Math.sin(r.pulse) * 0.2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawBadge(ctx, r.x, r.y, String(r.value), this.biome.accent);
    }

    for (const b of this.bolts) {
      const frame = this.sprites.bolt[Math.floor(b.frame) % Math.max(1, this.sprites.bolt.length)];
      if (frame) ctx.drawImage(frame, b.x - 10, b.y - 28, 20, 48);
      else {
        ctx.fillStyle = this.biome.accent;
        ctx.fillRect(b.x - 2, b.y - 16, 4, 22);
      }
    }

    const shipFrame =
      this.sprites.ship[Math.floor(this.anim * 8) % Math.max(1, this.sprites.ship.length)];
    const bob = this.juice.reduced ? 0 : Math.sin(this.anim * 6) * 3;
    if (shipFrame) ctx.drawImage(shipFrame, this.shipX - 36, this.shipY - 42 + bob, 72, 78);
    else {
      ctx.fillStyle = this.biome.accent;
      ctx.beginPath();
      ctx.moveTo(this.shipX, this.shipY - 28);
      ctx.lineTo(this.shipX + 22, this.shipY + 18);
      ctx.lineTo(this.shipX - 22, this.shipY + 18);
      ctx.closePath();
      ctx.fill();
    }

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
      getCorrectX: () => this.rocks.find((r) => r.correct)?.x ?? -1,
      getRockXs: () => this.rocks.map((r) => Math.round(r.x)),
      getRockCount: () => this.rocks.length,
      getKind: () => this.problem?.kind ?? "",
      getPrompt: () => this.problem?.prompt ?? "",
      getWave: () => this.wave,
      advanceWave: () => this.nextProblem(),
    };
  }
}

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getX: () => number;
      getSpeed: () => number;
      setKeys?: (codes: string[]) => void;
      getCorrectX?: () => number;
      getRockXs?: () => number[];
      getRockCount?: () => number;
      getKind?: () => string;
      getPrompt?: () => string;
      getWave?: () => number;
      getPadTexts?: () => string[];
      getPadOk?: () => string[];
      getPadCount?: () => number;
      getLaneVx?: () => number[];
      advanceWave?: () => void;
    };
  }
}
