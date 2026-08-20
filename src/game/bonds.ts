import { pick, randInt, shuffle } from "./rng";
import type { Operation, RankId } from "./types";

export type Bond = { text: string; value: number; ok: boolean };

function maxAdd(rank: RankId): number {
  if (rank === 1) return 10;
  if (rank === 2) return 20;
  if (rank === 3) return 40;
  if (rank === 4) return 80;
  if (rank === 5) return 120;
  return 200;
}

function mulFacts(rank: RankId): number[] {
  if (rank <= 3) return [4, 6, 8, 9, 10, 12];
  if (rank === 4) return [8, 12, 16, 18, 20, 24, 36];
  return [12, 16, 18, 24, 36, 48, 60, 72];
}

export function pickTarget(rank: RankId, op: Operation, wave: number): number {
  if (op === "mul" || op === "div") return pick(mulFacts(rank));
  if (op === "mixed" && rank >= 3 && Math.random() < 0.35) return pick(mulFacts(rank));
  const cap = maxAdd(rank);
  if (rank === 1) {
    const nice = wave <= 2 ? [5, 6, 8, 10] : [5, 6, 7, 8, 9, 10];
    return pick(nice);
  }
  if (rank === 2) return pick(wave <= 2 ? [10, 12, 15, 20] : [8, 10, 12, 14, 15, 16, 18, 20]);
  const lo = Math.min(cap, 10 + wave);
  return randInt(Math.min(lo, cap - 4), cap);
}

function addCorrect(target: number, maxOp: number): Bond[] {
  const out: Bond[] = [];
  for (let a = 0; a <= target; a++) {
    const b = target - a;
    if (b < 0 || a > maxOp || b > maxOp) continue;
    if (a === 0 || b === 0) continue;
    out.push({ text: `${a} + ${b}`, value: target, ok: true });
  }
  return out;
}

function subCorrect(target: number, maxA: number): Bond[] {
  const out: Bond[] = [];
  const start = Math.max(target, Math.min(target + 1, 2));
  for (let a = start; a <= maxA; a++) {
    const b = a - target;
    if (b < 0 || b > maxA) continue;
    if (b === 0) continue;
    out.push({ text: `${a} − ${b}`, value: target, ok: true });
  }
  return out;
}

function mulCorrect(target: number, maxF: number): Bond[] {
  const out: Bond[] = [];
  for (let a = 1; a <= maxF; a++) {
    if (target % a !== 0) continue;
    const b = target / a;
    if (!Number.isInteger(b) || b < 1 || b > maxF) continue;
    out.push({ text: `${a} × ${b}`, value: target, ok: true });
  }
  return out;
}

function divCorrect(target: number, maxB: number): Bond[] {
  const out: Bond[] = [];
  for (let b = 2; b <= maxB; b++) {
    const a = target * b;
    if (a > target * Math.max(12, maxB)) continue;
    out.push({ text: `${a} ÷ ${b}`, value: target, ok: true });
  }
  return out;
}

function allowed(rank: RankId, op: Operation, wave: number): Operation[] {
  if (op === "add") return ["add"];
  if (op === "sub") return ["sub"];
  if (op === "mul") return rank >= 4 && wave >= 4 ? ["mul", "div"] : ["mul"];
  if (op === "div") return ["div"];
  if (rank <= 1) return wave <= 3 ? ["add"] : ["add", "sub"];
  if (rank === 2) return ["add", "sub"];
  if (rank === 3) return wave <= 2 ? ["add", "sub"] : ["add", "sub", "mul"];
  return ["add", "sub", "mul", "div"];
}

function correctPool(target: number, rank: RankId, ops: Operation[]): Bond[] {
  const maxA = maxAdd(rank);
  const maxF = rank <= 3 ? 6 : rank <= 5 ? 12 : 15;
  const out: Bond[] = [];
  const seen = new Set<string>();
  const add = (list: Bond[]) => {
    for (const b of list) {
      if (seen.has(b.text)) continue;
      seen.add(b.text);
      out.push(b);
    }
  };
  for (const op of ops) {
    if (op === "add") add(addCorrect(target, maxA));
    if (op === "sub") add(subCorrect(target, maxA));
    if (op === "mul") add(mulCorrect(target, maxF));
    if (op === "div") add(divCorrect(target, maxF));
  }
  return out;
}

function wrongPool(target: number, rank: RankId, ops: Operation[], banned: Set<string>): Bond[] {
  const maxA = maxAdd(rank);
  const out: Bond[] = [];
  const seen = new Set<string>(banned);
  const push = (text: string, value: number) => {
    if (value === target) return;
    if (seen.has(text)) return;
    if (!Number.isFinite(value)) return;
    if (/\b0\b/.test(text)) return;
    seen.add(text);
    out.push({ text, value, ok: false });
  };
  for (const op of ops) {
    if (op === "add") {
      for (let a = 1; a <= Math.min(target + 3, maxA); a++) {
        for (const d of [1, 2, -1]) {
          const b = target - a + d;
          if (b < 1 || b > maxA) continue;
          push(`${a} + ${b}`, a + b);
        }
      }
    }
    if (op === "sub") {
      for (let a = target + 1; a <= maxA; a++) {
        for (const d of [1, 2, -1]) {
          const b = a - target + d;
          if (b < 1 || b > maxA) continue;
          push(`${a} − ${b}`, a - b);
        }
      }
    }
    if (op === "mul") {
      const maxF = rank <= 3 ? 6 : 12;
      for (let a = 2; a <= maxF; a++) {
        const b = Math.round(target / a);
        for (const d of [-1, 1, 0]) {
          const bb = b + d;
          if (bb < 1 || bb > maxF) continue;
          push(`${a} × ${bb}`, a * bb);
        }
      }
    }
    if (op === "div") {
      for (let b = 2; b <= 12; b++) {
        push(`${target * b + b} ÷ ${b}`, (target * b + b) / b);
        push(`${Math.max(b, target * b - b)} ÷ ${b}`, Math.max(b, target * b - b) / b);
      }
    }
  }
  return out.filter((b) => b.value !== target);
}

export function dealBonds(
  rank: RankId,
  op: Operation,
  wave: number,
  needCorrect: number,
  needWrong: number,
): { target: number; prompt: string; correct: Bond[]; wrong: Bond[] } {
  let target = pickTarget(rank, op, wave);
  let ops = allowed(rank, op, wave);
  let goods = shuffle(correctPool(target, rank, ops));
  if (goods.length < needCorrect) {
    target = rank <= 2 ? 10 : pick(mulFacts(rank).concat([10, 12, 20]));
    ops = allowed(rank, op === "mul" || op === "div" ? op : "mixed", wave);
    goods = shuffle(correctPool(target, rank, ops));
  }
  const used = new Set(goods.map((g) => g.text));
  const bads = shuffle(wrongPool(target, rank, ops, used));
  while (bads.length < needWrong) {
    const n = target + (bads.length % 2 === 0 ? 1 : -1) * (1 + (bads.length % 3));
    const a = Math.max(1, n - 2);
    const b = Math.max(1, n - a);
    const text = `${a} + ${b}`;
    if (!used.has(text) && a + b !== target) {
      used.add(text);
      bads.push({ text, value: a + b, ok: false });
    } else break;
  }
  return {
    target,
    prompt: `Make ${target}`,
    correct: goods.slice(0, Math.max(needCorrect, 1)),
    wrong: bads.slice(0, Math.max(needWrong, 1)),
  };
}
