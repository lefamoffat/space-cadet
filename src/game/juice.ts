export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
};

export type Floater = {
  x: number;
  y: number;
  text: string;
  life: number;
  ok: boolean;
};

export class Juice {
  trauma = 0;
  hitstop = 0;
  particles: Particle[] = [];
  floaters: Floater[] = [];
  reduced = false;
  shakeOn = true;

  bump(amount: number) {
    if (!this.shakeOn || this.reduced) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  freeze(sec: number) {
    if (this.reduced) return;
    this.hitstop = Math.max(this.hitstop, sec);
  }

  burst(x: number, y: number, color: string, n = 14) {
    const count = this.reduced ? 4 : n;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const sp = 80 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.35,
        max: 0.7,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  float(x: number, y: number, text: string, ok: boolean) {
    this.floaters.push({ x, y, text, life: 0.9, ok });
  }

  update(dt: number) {
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return "frozen" as const;
    }
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= 48 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    return "live" as const;
  }

  offset(): { x: number; y: number } {
    if (!this.shakeOn || this.reduced || this.trauma <= 0) return { x: 0, y: 0 };
    const s = this.trauma * this.trauma;
    return {
      x: (Math.random() * 2 - 1) * 12 * s,
      y: (Math.random() * 2 - 1) * 10 * s,
    };
  }
}
