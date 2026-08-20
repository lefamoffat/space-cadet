import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { pickLane } = await import(pathToFileURL(join(root, "src/game/laneHit.ts")).href);

test("Warp scores the gate the ship is inside, not the leftmost", () => {
  const left = { x: 100, w: 72, id: "left" };
  const right = { x: 186, w: 72, id: "right" };
  assert.equal(pickLane(176, [left, right])?.id, "right");
  assert.equal(pickLane(110, [left, right])?.id, "left");
});

test("a ship in the gap misses instead of clipping both gates", () => {
  const w = 72;
  const left = { x: 100, w, id: "left" };
  const right = { x: 186, w, id: "right" };
  const gapCenter = (left.x + left.w / 2 + (right.x - right.w / 2)) / 2;
  const hit = pickLane(gapCenter, [left, right]);
  assert.equal(hit, undefined);
});
