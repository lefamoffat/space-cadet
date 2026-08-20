function isHudControl(target: EventTarget | null): boolean {
  if (target == null || typeof target !== "object") return false;
  const tag = "tagName" in target ? String((target as { tagName?: string }).tagName) : "";
  return (
    tag === "BUTTON" || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "A"
  );
}

export class GameInput {
  readonly keys = new Set<string>();
  firing = false;
  pointerFire = true;
  private leftHeld = false;
  private rightHeld = false;
  private fireHeld = false;
  private hopHeld = false;

  attach(el: HTMLElement) {
    const down = (e: KeyboardEvent) => {
      if (isHudControl(e.target)) return;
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
      this.firing = false;
      this.leftHeld = false;
      this.rightHeld = false;
      this.fireHeld = false;
      this.hopHeld = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    const pdown = (e: PointerEvent) => {
      if (!this.pointerFire) return;
      el.setPointerCapture(e.pointerId);
      this.firing = true;
    };
    const pup = () => {
      this.firing = false;
    };
    el.addEventListener("pointerdown", pdown);
    el.addEventListener("pointerup", pup);
    el.addEventListener("pointercancel", pup);
    el.addEventListener("lostpointercapture", pup);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pdown);
      el.removeEventListener("pointerup", pup);
      el.removeEventListener("pointercancel", pup);
      el.removeEventListener("lostpointercapture", pup);
    };
  }

  setPointerFire(on: boolean) {
    this.pointerFire = on;
    if (!on) this.firing = false;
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
