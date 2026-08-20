export type Lane = { x: number; w: number };

export function pickLane<T extends Lane>(shipX: number, lanes: T[]): T | undefined {
  let best: T | undefined;
  let bestD = Infinity;
  for (const g of lanes) {
    const d = Math.abs(g.x - shipX);
    if (d <= g.w / 2 && d < bestD) {
      bestD = d;
      best = g;
    }
  }
  return best;
}
