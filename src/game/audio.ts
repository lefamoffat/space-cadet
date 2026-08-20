type Bus = { master: GainNode; music: GainNode; sfx: GainNode };

class GameAudio {
  private ctx: AudioContext | null = null;
  private bus: Bus | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  muted = false;
  musicGain = 0.38;
  sfxGain = 0.55;

  unlock() {
    const ctx = this.ensure();
    const kick = () => {
      if (!this.muted) this.startMusic();
    };
    if (ctx.state === "suspended") void ctx.resume().then(kick);
    else kick();
  }

  playing() {
    return this.musicTimer != null && this.ctx?.state === "running";
  }

  private ensure(): AudioContext {
    if (this.ctx) return this.ctx;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx({ latencyHint: "interactive" });
    const master = ctx.createGain();
    const music = ctx.createGain();
    const sfx = ctx.createGain();
    music.connect(master);
    sfx.connect(master);
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.bus = { master, music, sfx };
    this.applyGains();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") this.unlock();
    });
    return ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGains();
    if (muted) this.stopMusic();
    else if (this.ctx?.state === "running") this.startMusic();
  }

  setVolumes(music: number, sfx: number) {
    this.musicGain = music;
    this.sfxGain = sfx;
    this.applyGains();
  }

  private applyGains() {
    if (!this.bus || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.bus.master.gain.setTargetAtTime(this.muted ? 0 : 1, t, 0.03);
    this.bus.music.gain.setTargetAtTime(this.musicGain, t, 0.03);
    this.bus.sfx.gain.setTargetAtTime(this.sfxGain, t, 0.03);
  }

  private beep(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain = 0.12,
    dest: "sfx" | "music" = "sfx",
  ) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!this.bus) return;
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(dest === "music" ? this.bus.music : this.bus.sfx);
    osc.start(now);
    osc.stop(now + dur + 0.03);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }

  shoot() {
    this.beep(880 + Math.random() * 40, 0.07, "square", 0.08);
  }

  correct() {
    this.beep(523, 0.08, "triangle", 0.14);
    window.setTimeout(() => this.beep(784, 0.12, "triangle", 0.14), 70);
  }

  wrong() {
    this.beep(180, 0.18, "sawtooth", 0.1);
  }

  explode() {
    this.beep(140 + Math.random() * 40, 0.16, "sawtooth", 0.12);
  }

  combo(n: number) {
    this.beep(440 + Math.min(n, 8) * 60, 0.1, "square", 0.09);
  }

  startMusic() {
    if (this.muted) return;
    this.ensure();
    if (this.musicTimer != null) return;
    const lead = [196, 247, 294, 392, 330, 294, 247, 220];
    const bass = [98, 98, 110, 82];
    const tick = () => {
      if (this.muted) return;
      const i = this.step % lead.length;
      this.beep(lead[i]!, 0.26, "triangle", 0.16, "music");
      if (i % 2 === 0) this.beep(bass[(i / 2) % bass.length]!, 0.4, "square", 0.07, "music");
      this.step += 1;
      this.musicTimer = window.setTimeout(tick, 320);
    };
    tick();
  }

  stopMusic() {
    if (this.musicTimer != null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const gameAudio = new GameAudio();
