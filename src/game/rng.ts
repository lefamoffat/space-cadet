export function randInt(min: number, max: number, rng = Math.random): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(list: T[], rng = Math.random): T {
  return list[Math.floor(rng() * list.length)]!;
}

export function shuffle<T>(list: T[], rng = Math.random): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

/** Shuffled copies of `items` with no immediate repeat when possible. */
export function cycleBag<T>(items: T[], last: T | null, copies = 2, rng = Math.random): T[] {
  const raw: T[] = [];
  for (let c = 0; c < copies; c++) raw.push(...items);
  const bag = shuffle(raw, rng);
  for (let i = 1; i < bag.length; i++) {
    if (bag[i] === bag[i - 1]) {
      const sw = bag.findIndex((v, j) => j > i && v !== bag[i]);
      if (sw > i) {
        const tmp = bag[i]!;
        bag[i] = bag[sw]!;
        bag[sw] = tmp;
      }
    }
  }
  if (last != null && bag[0] === last && bag.length > 1) {
    const sw = bag.findIndex((v) => v !== last);
    if (sw > 0) {
      const tmp = bag[0]!;
      bag[0] = bag[sw]!;
      bag[sw] = tmp;
    }
  }
  return bag;
}

/** Random positions on [lo, hi] with a minimum gap so sprites don't stack. */
export function scatterAlong(
  count: number,
  lo: number,
  hi: number,
  minGap: number,
  rng = Math.random,
): number[] {
  const span = Math.max(1, hi - lo);
  const gap = Math.min(minGap, (span / Math.max(1, count)) * 0.7);
  const xs: number[] = [];
  for (let i = 0; i < count; i++) {
    let placed = false;
    for (let t = 0; t < 80; t++) {
      const x = lo + rng() * span;
      if (xs.every((o) => Math.abs(o - x) >= gap)) {
        xs.push(x);
        placed = true;
        break;
      }
    }
    if (!placed) {
      const pts = [lo, ...xs.slice().sort((a, b) => a - b), hi];
      let bestX = lo + span / 2;
      let best = -1;
      for (let g = 0; g < pts.length - 1; g++) {
        const a = pts[g]!;
        const b = pts[g + 1]!;
        if (b - a > best) {
          best = b - a;
          bestX = (a + b) / 2;
        }
      }
      xs.push(bestX);
    }
  }
  return xs;
}

export function uniqueNearby(
  answer: number,
  extras: number[],
  count: number,
  allowNegative: boolean,
): number[] {
  const seen = new Set<number>([answer]);
  const out: number[] = [];
  const pool = extras.slice();
  for (let d = 1; d <= 12 && pool.length < count + 8; d++) {
    pool.push(answer + d, answer - d);
  }
  for (const n of pool) {
    if (!Number.isFinite(n)) continue;
    const v = Math.round(n * 10) / 10;
    if (v === answer) continue;
    if (!allowNegative && v < 0) continue;
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(v);
    if (out.length >= count) break;
  }
  return out.slice(0, count);
}
