// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the weather and weed pattern. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, GARDEN, PLOTS_PER_BED, BEDS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_WATER, EVENT_WIN, plotRect } from './world.js';
import { ACTION_BUY, ACTION_CONFIRM, ACTION_HARVEST, ACTION_PAUSE, ACTION_PLANT, ACTION_WEED, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// Tiny WebAudio blips: plant, water, harvest. No audio files, no network.
let audio = null;
function beep(freq, seconds, type = 'sine', gain = 0.06) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(g).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // Audio off: the game plays on silently.
  }
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best harvest then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Which plot, if any, a field point falls in; -1 outside the beds. */
function plotAt(x, y) {
  if (x < GARDEN.x || x >= GARDEN.x + GARDEN.w || y < GARDEN.y || y >= GARDEN.y + GARDEN.h) return -1;
  for (let i = 0; i < PLOTS_PER_BED * BEDS; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/** Which seed row, if any, a field point falls in; -1 outside the pouch. */
function seedAt(x, y) {
  if (x < 12 || x > 204 || y < 84 + 42 - 15) return -1;
  const row = Math.floor((y - (84 + 42 - 15)) / 34);
  return row >= 0 && row < 6 ? row : -1;
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest by Day 120.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.harvestedTotal > best) {
      best = world.state.harvestedTotal;
      saveBest(best);
    }
    announce(world.state.won
      ? `A bountiful year! ${world.state.coins} coins, ${world.state.harvestedTotal} crops harvested.`
      : `The year ends. ${world.state.coins} coins, ${world.state.harvestedTotal} crops harvested.`);
  }

  /** The smart click: plant an empty bed, harvest a ripe crop, pull a weed, water a dry one. */
  function smartAction(plotIndex) {
    const plot = world.state.plots[plotIndex];
    if (plot.weed) return world.pullWeed();
    if (plot.crop >= 0 && world.stageOf(plot) >= 4) return world.harvest();
    if (plot.crop < 0) return world.plant();
    return 0;
  }

  function onPointer(x, y) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const seedRow = seedAt(x, y);
    if (seedRow >= 0) {
      world.selectSeed(seedRow);
      return;
    }
    const plot = plotAt(x, y);
    if (plot >= 0) {
      world.state.selectedPlot = plot;
      const events = smartAction(plot);
      react(events);
    }
  }

  const input = createInput(canvas, onPointer);

  function react(events) {
    if (events & EVENT_PLANT) beep(520, 0.12, 'triangle');
    if (events & EVENT_WATER) beep(880, 0.05, 'sine', 0.02);
    if (events & EVENT_HARVEST) { beep(660, 0.1, 'triangle'); setTimeout(() => beep(880, 0.14, 'triangle'), 90); }
    if (events & EVENT_WIN) beep(1046, 0.3, 'sine', 0.08);
    if (events & EVENT_OVER) endGame();
  }

  function handleActions() {
    const { actions, seed } = input.takeActions();
    if (typeof seed === 'number' && seed >= 0) world.selectSeed(seed);
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    let events = 0;
    if (actions & ACTION_PLANT) events |= world.plant();
    if (actions & ACTION_HARVEST) events |= world.harvest();
    if (actions & ACTION_WEED) events |= world.pullWeed();
    if (actions & ACTION_BUY) events |= world.buySeed();
    react(events);
  }

  function step(dt) {
    if (screen === SCREEN_TITLE) {
      world.step(dt, null, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const dir = input.stepDirection(dt);
    const events = world.step(dt, {
      dx: dir.dx,
      dy: dir.dy,
      water: input.waterHeld(),
    }, false);
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting days pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Mossbell Garden. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
