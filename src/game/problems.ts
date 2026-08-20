import type { Operation, Problem, RankId } from "./types";
import { cycleBag, pick, randInt, shuffle, uniqueNearby } from "./rng";

const MUL_TABLE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export type MixKind = "add" | "sub" | "mul" | "div" | "order" | "decimal";

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function addSubRange(rank: RankId): [number, number] {
  if (rank === 1) return [0, 10];
  if (rank === 2) return [0, 20];
  if (rank === 3) return [0, 100];
  if (rank === 4) return [0, 200];
  if (rank === 5) return [10, 400];
  return [20, 900];
}

function mulMax(rank: RankId): number {
  if (rank <= 2) return 5;
  if (rank === 3) return 6;
  if (rank === 4) return 12;
  if (rank === 5) return 12;
  return 15;
}

export function mixKinds(rank: RankId, missionId?: string): MixKind[] {
  if (missionId === "f2") return ["order", "order", "add", "sub", "mul", "div", "decimal"];
  if (rank <= 2) return ["add", "sub"];
  if (rank === 3) return ["add", "sub", "mul"];
  if (rank <= 5) return ["add", "sub", "mul", "div"];
  return ["add", "sub", "mul", "div", "order", "decimal"];
}

function makeAdd(rank: RankId): Problem {
  const [lo, hi] = addSubRange(rank);
  let a: number;
  let b: number;
  if (rank <= 2) {
    const sum = randInt(rank === 1 ? 2 : 5, hi);
    a = randInt(0, sum);
    b = sum - a;
    if ((a === 0 || b === 0) && sum >= 2 && Math.random() < 0.75) {
      a = randInt(1, sum - 1);
      b = sum - a;
    }
  } else {
    a = randInt(lo, hi);
    b = randInt(lo, Math.max(lo, hi - a));
  }
  const answer = a + b;
  const carryMiss = (a % 10) + (b % 10) >= 10 ? a + b - 10 : a + (b % 10);
  return {
    prompt: `${a} + ${b}`,
    answer,
    distractors: uniqueNearby(
      answer,
      [carryMiss, a + b + 10, a + 1 + b, Math.abs(a - b)],
      3,
      false,
    ),
    kind: "add",
  };
}

function makeSub(rank: RankId): Problem {
  const [lo, hi] = addSubRange(rank);
  let a = randInt(lo, hi);
  let b = randInt(lo, hi);
  if (rank < 6 && b > a) {
    const t = a;
    a = b;
    b = t;
  }
  const answer = a - b;
  return {
    prompt: `${a} − ${b}`,
    answer,
    distractors: uniqueNearby(
      answer,
      [a + b, Math.abs(b - a), a - (b % 10), answer + 10],
      3,
      rank >= 6,
    ),
    kind: "sub",
  };
}

function makeMul(rank: RankId): Problem {
  if (rank >= 5 && Math.random() < 0.45) {
    const a = randInt(11, rank === 6 ? 32 : 19);
    const b = randInt(2, rank === 6 ? 14 : 9);
    const answer = a * b;
    return {
      prompt: `${a} × ${b}`,
      answer,
      distractors: uniqueNearby(
        answer,
        [a * (b - 1), a * (b + 1), (a - 1) * b, a + b, a * b + a],
        3,
        false,
      ),
      kind: "mul",
    };
  }
  const max = mulMax(rank);
  const a = pick(MUL_TABLE.filter((n) => n <= max && (rank > 3 || n > 0)));
  const b = pick(MUL_TABLE.filter((n) => n <= max && (rank > 2 || n > 0)));
  const answer = a * b;
  return {
    prompt: `${a} × ${b}`,
    answer,
    distractors: uniqueNearby(
      answer,
      [a + b, a * (b + 1), (a + 1) * b, a * Math.max(0, b - 1)],
      3,
      false,
    ),
    kind: "mul",
  };
}

function makeDiv(rank: RankId): Problem {
  const max = mulMax(rank);
  const b = randInt(2, Math.min(12, max));
  const q = randInt(rank >= 5 ? 4 : 1, rank >= 5 ? 18 : Math.min(12, max));
  const a = b * q;
  return {
    prompt: `${a} ÷ ${b}`,
    answer: q,
    distractors: uniqueNearby(q, [a - b, q + 1, q - 1, b, a / Math.max(1, b + 1)], 3, false),
    kind: "div",
  };
}

function makeMissing(rank: RankId): Problem {
  const [lo, hi] = addSubRange(rank);
  const a = randInt(lo, Math.max(lo + 1, hi - 1));
  const b = randInt(lo, Math.max(1, hi - a));
  const sum = a + b;
  if (Math.random() < 0.5) {
    return {
      prompt: `${a} + ? = ${sum}`,
      answer: b,
      distractors: uniqueNearby(b, [sum - a + 1, a, sum, b + 2], 3, false),
      kind: "missing",
    };
  }
  return {
    prompt: `? + ${b} = ${sum}`,
    answer: a,
    distractors: uniqueNearby(a, [sum - b + 1, b, sum, a - 1], 3, false),
    kind: "missing",
  };
}

function makeOrder(): Problem {
  const a = randInt(2, 9);
  const b = randInt(2, 9);
  const c = randInt(2, 8);
  const parens = Math.random() < 0.5;
  if (parens) {
    const answer = (a + b) * c;
    return {
      prompt: `(${a} + ${b}) × ${c}`,
      answer,
      distractors: uniqueNearby(answer, [a + b * c, a * b * c, a + b + c], 3, false),
      kind: "order",
    };
  }
  const answer = a + b * c;
  return {
    prompt: `${a} + ${b} × ${c}`,
    answer,
    distractors: uniqueNearby(answer, [(a + b) * c, a * b * c, a + b + c], 3, false),
    kind: "order",
  };
}

function makeDecimal(): Problem {
  const a = randInt(5, 90) / 10;
  const b = randInt(5, 90) / 10;
  if (Math.random() < 0.5) {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    const answer = Math.round((hi - lo) * 10) / 10;
    return {
      prompt: `${fmt(hi)} − ${fmt(lo)}`,
      answer,
      distractors: uniqueNearby(
        answer,
        [answer + 0.1, answer - 1, hi + lo, Math.round(hi) - Math.round(lo)],
        3,
        false,
      ),
      kind: "sub",
    };
  }
  const answer = Math.round((a + b) * 10) / 10;
  return {
    prompt: `${fmt(a)} + ${fmt(b)}`,
    answer,
    distractors: uniqueNearby(
      answer,
      [answer + 0.1, answer - 1, Math.round(a) + Math.round(b), a + b + 1],
      3,
      false,
    ),
    kind: "add",
  };
}

function makeByKind(rank: RankId, kind: MixKind): Problem {
  if (kind === "order") return makeOrder();
  if (kind === "decimal") return makeDecimal();
  if (kind === "add") {
    if (rank >= 3 && Math.random() < 0.2) return makeMissing(rank);
    return makeAdd(rank);
  }
  if (kind === "sub") return makeSub(rank);
  if (kind === "mul") return makeMul(rank);
  return makeDiv(rank);
}

export class ProblemDealer {
  private bag: MixKind[] = [];
  private last: MixKind | null = null;

  constructor(
    private rank: RankId,
    private op: Operation,
    private missionId?: string,
  ) {}

  next(): Problem {
    if (this.op !== "mixed") return makeByKind(this.rank, this.op);
    return makeByKind(this.rank, this.take());
  }

  private take(): MixKind {
    if (this.bag.length === 0) {
      this.bag = cycleBag(mixKinds(this.rank, this.missionId), this.last, 1);
    }
    let kind = this.bag.shift() ?? "add";
    if (this.last && kind === this.last && this.bag.length) {
      const sw = this.bag.findIndex((v) => v !== this.last);
      if (sw >= 0) {
        const alt = this.bag[sw]!;
        this.bag[sw] = kind;
        kind = alt;
      }
    }
    this.last = kind;
    return kind;
  }
}

export function generateProblem(rank: RankId, op: Operation, missionId?: string): Problem {
  if (op !== "mixed") return makeByKind(rank, op);
  return makeByKind(rank, pick(mixKinds(rank, missionId)));
}

export function choicesFor(problem: Problem): number[] {
  return shuffle([problem.answer, ...problem.distractors]);
}
