export class GameInput {
  readonly keys = new Set<string>();
  pointerX: number | null = null;
  firing = false;
  pointerAim = true;
  private leftHeld = false;
  private rightHeld = false;
  private fireHeld = false;
  private hopHeld = false;
  private pointing = false;

  attach(el: HTMLElement) {
    const down = (e: KeyboardEvent) => {
      this.keys.add(e.code);
      if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };
    const blur = () => {
      this.keys.clear();
      this.pointerX = null;
      this.firing = false;
      this.leftHeld = false;
      this.rightHeld = false;
      this.fireHeld = false;
      this.hopHeld = false;
      this.pointing = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    const move = (e: PointerEvent) => {
      if (!this.pointerAim || !this.pointing) return;
      const r = el.getBoundingClientRect();
      this.pointerX = e.clientX - r.left;
    };
    const pdown = (e: PointerEvent) => {
      if (!this.pointerAim) return;
      this.pointing = true;
      el.setPointerCapture(e.pointerId);
      move(e);
      this.firing = true;
    };
    const pup = () => {
      this.pointing = false;
      this.firing = false;
      this.pointerX = null;
    };
    el.addEventListener("pointerdown", pdown);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", pup);
    el.addEventListener("pointercancel", pup);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pdown);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", pup);
      el.removeEventListener("pointercancel", pup);
    };
  }

  setPointerAim(on: boolean) {
    this.pointerAim = on;
    if (!on) {
      this.pointerX = null;
      this.firing = false;
      this.pointing = false;
    }
  }

  setPad(side: "left" | "right" | "fire" | "hop", held: boolean) {
    if (side === "left") this.leftHeld = held;
    else if (side === "right") this.rightHeld = held;
    else if (side === "hop") this.hopHeld = held;
    else this.fireHeld = held;
  }

  steer(): number {
    let s = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft") || this.leftHeld) s -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight") || this.rightHeld) s += 1;
    return s;
  }

  wantsFire(): boolean {
    return (
      this.firing ||
      this.fireHeld ||
      this.keys.has("Space") ||
      this.keys.has("KeyW") ||
      this.keys.has("ArrowUp")
    );
  }

  hopPressed(): boolean {
    return (
      this.hopHeld || this.keys.has("Space") || this.keys.has("KeyW") || this.keys.has("ArrowUp")
    );
  }
}
