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

type Pad = {
  x: number;
  w: number;
  vx: number;
  text: string;
  value: number;
  correct: boolean;
  sprite: number;
};

export class OrbitHopper {
  private w = 800;
  private h = 600;
  private x = 400;
  private vx = 0;
  private lane = 0;
  private hopT = 0;
  private fromY = 0;
  private toY = 0;
  private anim = 0;
  private pads: Pad[][] = [];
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
  private hopWas = false;
  private hopBuf = 0;
  private roundDelay = 0;
  private lanes = 4;
  private padW = 100;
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
    this.x = this.w / 2;
    this.stars = Array.from({ length: 50 }, () => ({
      x: Math.random() * 2000,
      y: Math.random() * 2000,
      s: 0.6 + Math.random() * 1.6,
      v: 10 + Math.random() * 28,
    }));
    this.unbind = this.input.attach(this.canvas);
    this.input.setPointerFire(false);
    this.nextWave(true);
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
    this.x = Math.min(this.w - 28, Math.max(28, this.x));
  }

  private laneY(i: number) {
    const bot = this.h - 56;
    const top = 96;
    return bot - (i / this.lanes) * (bot - top);
  }

  private nextWave(first = false) {
    const prevB = this.biome.id;
    const prevW = this.wave;
    this.wave = waveOf(this.solved);
    this.biome = biomeAt(this.wave);
    this.lanes = this.config.rank <= 1 ? 3 : this.config.rank <= 3 ? 4 : 5;
    if (isWarmup(this.wave)) this.lanes = Math.min(this.lanes, 3);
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
    const nPad = this.padCount();
    this.padW = this.w < 430 ? 96 : 110;
    const pack = dealBonds(
      this.config.rank,
      this.config.op,
      this.wave,
      this.lanes,
      this.lanes * (nPad - 1),
    );
    this.problem = {
      prompt: pack.prompt,
      answer: pack.target,
      distractors: pack.wrong.map((w) => w.value),
      kind: "missing",
    };
    this.lane = 0;
    this.hopT = 0;
    this.hopBuf = 0;
    this.x = this.w / 2;
    this.pads = [];
    const goods = pack.correct.slice();
    const bads = pack.wrong.slice();
    const period = this.w + this.padW;
    const spacing = period / nPad;
    let meetX = this.w / 2;
    for (let lane = 1; lane <= this.lanes; lane++) {
      const ok = goods.shift() ?? pack.correct[0]!;
      const extras: typeof bads = [];
      while (extras.length < nPad - 1 && bads.length) extras.push(bads.shift()!);
      const rest = shuffle(extras);
      const dir = lane % 2 === 0 ? 1 : -1;
      const spd = (14 + 40 * speedMul(this.wave)) * dir;
      const arrive = meetX - dir * Math.min(120, this.w * 0.16);
      const row: Pad[] = [];
      for (let i = 0; i < nPad; i++) {
        const b = i === 0 ? ok : (rest[i - 1] ?? extras[0]);
        if (!b) continue;
        let x = arrive + i * spacing;
        x = ((((x + this.padW / 2) % period) + period) % period) - this.padW / 2;
        row.push({
          x,
          w: this.padW,
          vx: spd,
          text: b.text,
          value: b.value,
          correct: b.ok,
          sprite: i % Math.max(1, this.sprites.rocks.length),
        });
      }
      this.pads[lane] = row;
      meetX = arrive;
    }
  }

  private padCount(): number {
    if (this.w < 430) return 3;
    return 4;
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
    this.feedbackT = Math.max(0, this.feedbackT - dt);
    this.bannerT = Math.max(0, this.bannerT - dt);
    if (this.feedbackT === 0) this.feedback = null;
    if (this.bannerT === 0) this.banner = null;
    if (this.roundDelay > 0) {
      this.roundDelay -= dt;
      if (this.roundDelay <= 0) this.nextWave();
      this.emitHud();
      return;
    }

    const steer = this.input.steer();
    if (steer !== 0) this.vx += steer * 1800 * dt;
    else this.vx *= Math.exp(-10 * dt);
    this.vx = Math.max(-420, Math.min(420, this.vx));
    this.x += this.vx * dt;

    const ride = this.lane > 0 && this.hopT <= 0 ? this.closest(this.lane, this.x) : null;
    if (ride) {
      this.x += ride.vx * dt;
      const edge = ride.w / 2 - 10;
      this.x = Math.max(ride.x - edge, Math.min(ride.x + edge, this.x));
    } else {
      this.x = Math.max(24, Math.min(this.w - 24, this.x));
    }

    const period = this.w + this.padW;
    for (let lane = 1; lane <= this.lanes; lane++) {
      for (const p of this.pads[lane] ?? []) {
        p.x += p.vx * dt;
        const onThis = ride === p;
        if (p.x < -p.w * 0.52 || p.x > this.w + p.w * 0.52) {
          if (onThis && this.hopT <= 0) {
            this.fail("Swept into the void.", this.x, this.laneY(lane));
            this.emitHud();
            return;
          }
          if (p.x < 0) p.x += period;
          else p.x -= period;
        }
      }
    }

    if (this.hopT > 0) {
      this.hopT = Math.max(0, this.hopT - dt * 3.6);
    }

    const hop = this.input.hopPressed();
    if (hop && !this.hopWas) this.hopBuf = 0.24;
    this.hopWas = hop;
    if (this.hopBuf > 0 && this.hopT <= 0) {
      this.hopBuf -= dt;
      if (this.tryHop()) this.hopBuf = 0;
    }

    for (const s of this.stars) {
      s.y += s.v * dt;
      if (s.y > this.h) {
        s.y = -4;
        s.x = Math.random() * this.w;
      }
    }
    if (this.config.goal > 0 && this.solved >= this.config.goal) this.finish(true);
    this.emitHud();
  }

  private reach(p: Pad): number {
    return p.w * 0.55 + 52;
  }

  private nearest(lane: number, x: number): Pad | null {
    let best: Pad | null = null;
    let bestD = 9999;
    for (const p of this.pads[lane] ?? []) {
      const d = Math.abs(p.x - x);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private closest(lane: number, x: number): Pad | null {
    const best = this.nearest(lane, x);
    if (!best) return null;
    return Math.abs(best.x - x) < this.reach(best) ? best : null;
  }

  private tryHop(): boolean {
    const next = this.lane + 1;
    if (next > this.lanes) return false;
    const pad = this.closest(next, this.x);
    if (!pad) return false;
    this.fromY = this.drawY();
    this.x = pad.x;
    this.lane = next;
    this.toY = this.laneY(next);
    this.hopT = 1;
    gameAudio.shoot();
    if (!pad.correct) {
      this.fail(`That was ${pad.text}.`, pad.x, this.laneY(next));
      return true;
    }
    if (next === this.lanes) {
      this.combo += 1;
      this.comboMax = Math.max(this.comboMax, this.combo);
      const gained = 140 + this.combo * 24 + this.wave * 8;
      this.score += gained;
      this.correct += 1;
      this.solved += 1;
      this.juice.burst(pad.x, this.laneY(next), this.biome.accent, 16);
      this.juice.float(pad.x, this.laneY(next) - 20, `+${gained}`, true);
      this.feedback = "Hangar locked";
      this.feedbackOk = true;
      this.feedbackT = 0.8;
      gameAudio.correct();
      if (this.combo > 1 && this.combo % 3 === 0) gameAudio.combo(this.combo);
      this.roundDelay = betweenRound(this.wave, true);
    }
    return true;
  }

  private fail(msg: string, x: number, y: number) {
    this.combo = 0;
    this.wrong += 1;
    this.feedback = msg;
    this.feedbackOk = false;
    this.feedbackT = 1.1;
    this.juice.bump(0.45);
    this.juice.float(x, y, "miss", false);
    gameAudio.wrong();
    this.lane = 0;
    this.hopT = 0;
    this.x = this.w / 2;
    if (this.config.lives > 0) {
      this.lives -= 1;
      if (this.lives <= 0) {
        this.finish(false);
        return;
      }
    }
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

  private drawY() {
    if (this.hopT > 0) {
      const t = 1 - this.hopT;
      const lift = Math.sin(t * Math.PI) * 18;
      return this.fromY + (this.toY - this.fromY) * t - lift;
    }
    return this.laneY(this.lane);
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
      ctx.globalAlpha = 0.3 + s.s * 0.2;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(94,231,255,0.12)";
    ctx.fillRect(0, this.laneY(this.lanes) - 22, this.w, 44);
    ctx.font = "800 12px Nunito, sans-serif";
    ctx.fillStyle = this.biome.accent;
    ctx.textAlign = "center";
    ctx.fillText("HANGAR", this.w / 2, this.laneY(this.lanes) - 28);

    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(0, this.laneY(0) - 16, this.w, 32);

    for (let lane = 1; lane <= this.lanes; lane++) {
      for (const p of this.pads[lane] ?? []) {
        const spr = this.sprites.rocks[p.sprite];
        if (spr) ctx.drawImage(spr, p.x - p.w / 2, this.laneY(lane) - 22, p.w, 44);
        else {
          ctx.fillStyle = "#4a3e34";
          ctx.fillRect(p.x - p.w / 2, this.laneY(lane) - 16, p.w, 32);
        }
        if (this.config.hints && p.correct) {
          ctx.strokeStyle = this.biome.accent;
          ctx.globalAlpha = 0.45;
          ctx.strokeRect(p.x - p.w / 2 - 4, this.laneY(lane) - 26, p.w + 8, 52);
          ctx.globalAlpha = 1;
        }
        drawBadge(ctx, p.x, this.laneY(lane), p.text, this.biome.accent);
      }
    }

    const nextLane = this.lane + 1;
    if (nextLane <= this.lanes && this.hopT <= 0 && this.roundDelay <= 0) {
      const mark = this.nearest(nextLane, this.x);
      if (mark) {
        const ready = Math.abs(mark.x - this.x) < this.reach(mark);
        const my = this.laneY(nextLane) + 28;
        ctx.fillStyle = ready ? this.biome.accent : "rgba(238,243,248,0.45)";
        ctx.beginPath();
        ctx.moveTo(mark.x, my - 8);
        ctx.lineTo(mark.x - 7, my + 4);
        ctx.lineTo(mark.x + 7, my + 4);
        ctx.closePath();
        ctx.fill();
      }
    }

    const py = this.drawY();
    const cadet =
      this.sprites.cadet[Math.floor(this.anim * 7.5) % Math.max(1, this.sprites.cadet.length)];
    const ship =
      this.sprites.ship[Math.floor(this.anim * 8) % Math.max(1, this.sprites.ship.length)];
    if (cadet) ctx.drawImage(cadet, this.x - 28, py - 40, 56, 56);
    else if (ship) ctx.drawImage(ship, this.x - 28, py - 36, 56, 60);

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
      getYaw: () => -this.x,
      getX: () => this.x,
      getSpeed: () => Math.abs(this.vx) + 1,
      setKeys: (codes: string[]) => {
        this.input.keys.clear();
        for (const c of codes) this.input.keys.add(c);
      },
      getPrompt: () => this.problem?.prompt ?? "",
      getWave: () => this.wave,
      getPadTexts: () => this.pads.flatMap((lane) => (lane ?? []).map((p) => p.text)),
      getPadOk: () =>
        this.pads.flatMap((lane) => (lane ?? []).filter((p) => p.correct).map((p) => p.text)),
      getPadCount: () => (this.pads[1] ?? []).length,
      getLaneVx: () => (this.pads[1] ?? []).map((p) => Math.round(p.vx)),
    };
  }
}
