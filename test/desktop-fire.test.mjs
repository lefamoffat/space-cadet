import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { GameInput } = await import(pathToFileURL(join(root, "src/game/input.ts")).href);

function attachMock(input) {
  const listeners = new Map();
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    setPointerCapture() {},
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
  };
  const winListeners = new Map();
  const windowMock = {
    addEventListener(type, fn) {
      winListeners.set(type, fn);
    },
    removeEventListener() {},
  };
  const prev = globalThis.window;
  globalThis.window = windowMock;
  try {
    const detach = input.attach(el);
    return {
      dispatch(type, event) {
        listeners.get(type)?.(event);
      },
      key(type, event) {
        winListeners.get(type)?.(event);
      },
      detach() {
        detach();
        globalThis.window = prev;
      },
    };
  } catch (err) {
    globalThis.window = prev;
    throw err;
  }
}

test("desktop canvas click fires without moving the ship to the cursor", () => {
  const input = new GameInput();
  input.setPointerFire(true);
  const canvas = attachMock(input);
  try {
    canvas.dispatch("pointerdown", { clientX: 720, pointerId: 1 });
    assert.equal(input.wantsFire(), true);
    assert.equal(input.steer(), 0);
  } finally {
    canvas.detach();
  }
});

test("a pointermove with the click still does not aim the ship", () => {
  const input = new GameInput();
  input.setPointerFire(true);
  const canvas = attachMock(input);
  try {
    canvas.dispatch("pointerdown", { clientX: 720, pointerId: 1 });
    canvas.dispatch("pointermove", { clientX: 722, pointerId: 1 });
    assert.equal(input.wantsFire(), true);
    assert.equal(input.steer(), 0);
  } finally {
    canvas.detach();
  }
});

test("losing pointer capture ends fire so the ship does not keep shooting", () => {
  const input = new GameInput();
  input.setPointerFire(true);
  const canvas = attachMock(input);
  try {
    canvas.dispatch("pointerdown", { clientX: 400, pointerId: 1 });
    assert.equal(input.wantsFire(), true);
    canvas.dispatch("lostpointercapture", { pointerId: 1 });
    assert.equal(input.wantsFire(), false);
  } finally {
    canvas.detach();
  }
});

test("Space on a focused HUD button does not fire or hop", () => {
  const input = new GameInput();
  const canvas = attachMock(input);
  try {
    const button = { tagName: "BUTTON" };
    canvas.key("keydown", { code: "Space", target: button, preventDefault() {} });
    assert.equal(input.wantsFire(), false);
    assert.equal(input.hopPressed(), false);
  } finally {
    canvas.detach();
  }
});

test("Space on the playfield still fires", () => {
  const input = new GameInput();
  const canvas = attachMock(input);
  try {
    canvas.key("keydown", {
      code: "Space",
      target: { tagName: "CANVAS" },
      preventDefault() {},
    });
    assert.equal(input.wantsFire(), true);
  } finally {
    canvas.detach();
  }
});
