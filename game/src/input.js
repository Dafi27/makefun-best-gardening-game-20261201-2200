// Keyboard and pointer input. Held keys give a steering direction; one-shot presses
// (plant, water is held, harvest, weed, buy, pause, seed choice) are queued as bit
// flags and taken once by the loop, so a press between two frames is never lost and
// never counted twice. Pointer clicks are handed to the caller with field coordinates.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_PLANT = 4;
export const ACTION_HARVEST = 8;
export const ACTION_WEED = 16;
export const ACTION_BUY = 32;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const PLANT = new Set(['KeyE']);
const HARVEST = new Set(['KeyH']);
const WEED = new Set(['KeyX']);
const BUY = new Set(['KeyB']);
const WATER = new Set(['Space']);
const SEED_KEYS = new Map([
  ['Digit1', 0], ['Digit2', 1], ['Digit3', 2],
  ['Digit4', 3], ['Digit5', 4], ['Digit6', 5],
]);

export function createInput(canvas, onPointer) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let water = false;
  let actions = 0;
  let seedPick = -1;
  let stepDx = 0;
  let stepDy = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (WATER.has(event.code)) water = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (PLANT.has(event.code)) { if (!event.repeat) actions |= ACTION_PLANT; }
    else if (HARVEST.has(event.code)) { if (!event.repeat) actions |= ACTION_HARVEST; }
    else if (WEED.has(event.code)) { if (!event.repeat) actions |= ACTION_WEED; }
    else if (BUY.has(event.code)) { if (!event.repeat) actions |= ACTION_BUY; }
    else if (SEED_KEYS.has(event.code)) { if (!event.repeat) seedPick = SEED_KEYS.get(event.code); }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (WATER.has(event.code)) water = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false; right = false; up = false; down = false; water = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (FIELD.width / rect.width);
    const y = (event.clientY - rect.top) * (FIELD.height / rect.height);
    if (onPointer) onPointer(x, y);
  });

  // Grid steps: moving the gardener one plot per key press, not per frame, so the
  // selection stays readable. Held keys repeat through the loop's own timer.
  let repeatTimer = 0;
  return {
    /** One grid step per call when a direction is held (called by the loop at ~8 Hz). */
    stepDirection(dt) {
      repeatTimer -= dt;
      const dx = (right ? 1 : 0) - (left ? 1 : 0);
      const dy = (down ? 1 : 0) - (up ? 1 : 0);
      if ((dx === 0 && dy === 0) || repeatTimer > 0) return { dx: 0, dy: 0 };
      repeatTimer = 0.14;
      return { dx, dy };
    },
    waterHeld() {
      return water;
    },
    /** The one-shot presses since the last call, as ACTION_* flags, plus a seed pick. */
    takeActions() {
      const taken = actions;
      const seed = seedPick;
      actions = 0;
      seedPick = -1;
      return { actions: taken, seed };
    },
  };
}
