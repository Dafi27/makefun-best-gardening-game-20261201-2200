// The game's rules and state, with no drawing and no browser in it: the garden beds, the
// crops and their growth, water, weeds, the seasons and the calendar, the seed and harvest
// inventories, and the gardener with the watering can. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world knowing
// about screens or sound.
import {
  BEDS, PLOTS_PER_BED, PLOT_COUNT, GARDEN, CROPS, DAY_SECONDS, SEASON_DAYS,
  YEAR_DAYS, GOAL_COINS, START_SEEDS, START_COINS, WATER_DRY_PER_DAY,
  WATER_PER_SECOND, WATER_GROW_MIN, WEED_EMPTY, WEED_PLANTED, WEATHERS,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WEED = 8;
export const EVENT_DAY = 16;
export const EVENT_BUY = 32;
export const EVENT_OVER = 64;
export const EVENT_WIN = 128;

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / SEASON_DAYS));
}

export function seasonFactor(crop, day) {
  const season = seasonOf(day);
  if (crop.loves === season) return 1.5;
  if (crop.hates === season) return 0.6;
  return 1;
}

export function plotRect(index) {
  const col = index % PLOTS_PER_BED;
  const row = Math.floor(index / PLOTS_PER_BED);
  const w = GARDEN.w / PLOTS_PER_BED;
  const h = GARDEN.h / BEDS;
  return { x: GARDEN.x + col * w, y: GARDEN.y + row * h, w, h };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: -1, growth: 0, water: 40, weed: false });
  }
  const state = {
    plots,
    day: 1,
    dayTimer: 0,
    weather: WEATHERS[0],
    coins: START_COINS,
    seeds: CROPS.map(() => START_SEEDS),
    harvest: CROPS.map(() => 0),
    harvestedTotal: 0,
    selectedSeed: 0,
    selectedPlot: 7,
    gardener: { x: 0, y: 0, watering: false, anim: 0 },
    particles: [],
    message: '',
    messageTimer: 0,
    over: false,
    won: false,
  };
  const gc = plotCenter(state.selectedPlot);
  state.gardener.x = gc.x;
  state.gardener.y = gc.y - 30;

  function reset() {
    for (const p of plots) {
      p.crop = -1;
      p.growth = 0;
      p.water = 40;
      p.weed = false;
    }
    state.day = 1;
    state.dayTimer = 0;
    state.weather = WEATHERS[0];
    state.coins = START_COINS;
    state.seeds = CROPS.map(() => START_SEEDS);
    state.harvest = CROPS.map(() => 0);
    state.harvestedTotal = 0;
    state.selectedSeed = 0;
    state.selectedPlot = 7;
    state.particles.length = 0;
    state.message = 'Welcome to Mossbell Garden! Plant seeds, water them, harvest by Day 120.';
    state.messageTimer = 6;
    state.over = false;
    state.won = false;
    const c = plotCenter(state.selectedPlot);
    state.gardener.x = c.x;
    state.gardener.y = c.y - 30;
    state.gardener.watering = false;
    state.gardener.anim = 0;
  }

  function say(text, seconds = 3) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function stageOf(plot) {
    if (plot.crop < 0) return -1;
    return Math.min(4, Math.floor(plot.growth * 5));
  }

  function moveSelection(dx, dy) {
    const col = state.selectedPlot % PLOTS_PER_BED;
    const row = Math.floor(state.selectedPlot / PLOTS_PER_BED);
    const nc = Math.min(PLOTS_PER_BED - 1, Math.max(0, col + dx));
    const nr = Math.min(BEDS - 1, Math.max(0, row + dy));
    state.selectedPlot = nr * PLOTS_PER_BED + nc;
  }

  function selectSeed(i) {
    if (i >= 0 && i < CROPS.length) state.selectedSeed = i;
  }

  function plant() {
    const plot = plots[state.selectedPlot];
    if (plot.crop >= 0) {
      say('This bed already has a crop growing.');
      return 0;
    }
    if (plot.weed) {
      say('Pull the weed first (X or click it).');
      return 0;
    }
    if (state.seeds[state.selectedSeed] <= 0) {
      say(`No ${CROPS[state.selectedSeed].name} seeds left — press B to buy one.`);
      return 0;
    }
    state.seeds[state.selectedSeed] -= 1;
    plot.crop = state.selectedSeed;
    plot.growth = 0;
    plot.water = Math.max(plot.water, 30);
    say(`Planted ${CROPS[state.selectedSeed].name}. Keep it watered!`);
    return EVENT_PLANT;
  }

  function harvest() {
    const plot = plots[state.selectedPlot];
    if (plot.crop < 0) {
      say('Nothing to harvest here.');
      return 0;
    }
    if (stageOf(plot) < 4) {
      say(`${CROPS[plot.crop].name} is not ripe yet — keep watering.`);
      return 0;
    }
    const crop = CROPS[plot.crop];
    state.coins += crop.sell;
    state.harvest[plot.crop] += 1;
    state.harvestedTotal += 1;
    plot.crop = -1;
    plot.growth = 0;
    say(`Harvested ${crop.name} +${crop.sell} coins!`);
    return EVENT_HARVEST;
  }

  function pullWeed() {
    const plot = plots[state.selectedPlot];
    if (!plot.weed) {
      say('No weed here.');
      return 0;
    }
    plot.weed = false;
    say('Weed pulled. The bed breathes again.');
    return EVENT_WEED;
  }

  function buySeed() {
    const crop = CROPS[state.selectedSeed];
    if (state.coins < crop.seedCost) {
      say(`Not enough coins for a ${crop.name} seed (${crop.seedCost}).`);
      return 0;
    }
    state.coins -= crop.seedCost;
    state.seeds[state.selectedSeed] += 1;
    say(`Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
    return EVENT_BUY;
  }

  /** Hold-to-water: adds water to the selected plot while held, spawns droplets. */
  function waterHeld(dt) {
    const plot = plots[state.selectedPlot];
    if (plot.crop < 0 && !plot.weed) return 0;
    const before = plot.water;
    plot.water = Math.min(100, plot.water + WATER_PER_SECOND * dt);
    state.gardener.watering = true;
    state.gardener.anim += dt;
    if (state.particles.length < 60 && random() < 0.6) {
      const c = plotCenter(state.selectedPlot);
      state.particles.push({
        x: state.gardener.x + 14 + (random() - 0.5) * 10,
        y: state.gardener.y + 6,
        tx: c.x + (random() - 0.5) * 40,
        ty: c.y + (random() - 0.5) * 14,
        life: 0.35,
      });
    }
    return plot.water > before ? EVENT_WATER : 0;
  }

  function rollWeather() {
    const r = random();
    let acc = 0;
    for (const w of WEATHERS) {
      acc += w.chance;
      if (r <= acc) return w;
    }
    return WEATHERS[0];
  }

  function advanceDay() {
    state.day += 1;
    state.dayTimer = 0;
    state.weather = rollWeather();
    const rainy = state.weather.id === 'rainy';
    for (const plot of plots) {
      if (rainy) plot.water = 100;
      if (plot.crop >= 0) {
        if (plot.water >= WATER_GROW_MIN) {
          const crop = CROPS[plot.crop];
          plot.growth = Math.min(1, plot.growth + (seasonFactor(crop, state.day) / crop.growDays));
        }
        plot.water = Math.max(0, plot.water - WATER_DRY_PER_DAY);
      }
      const chance = plot.crop >= 0 ? WEED_PLANTED : WEED_EMPTY;
      if (!plot.weed && random() < chance) plot.weed = true;
    }
    if (rainy) say('Rain today — every bed is watered for free!');
    else if (state.day % SEASON_DAYS === 1 && state.day > 1) say(`A new season begins. The garden changes with it.`, 4);
    if (state.day > YEAR_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      return EVENT_OVER | (state.won ? EVENT_WIN : 0);
    }
    return EVENT_DAY;
  }

  /**
   * One fixed step. `input` is { dx, dy, plant, harvest, weed, buy, water, seed }
   * where dx/dy move the gardener one plot and the rest are one-shot actions.
   * With `quiet` set, no messages are shown (title-screen backdrop).
   */
  function step(dt, input, quiet) {
    if (state.over) return 0;
    let events = 0;
    if (input) {
      if (input.dx || input.dy) moveSelection(input.dx, input.dy);
      if (typeof input.seed === 'number') selectSeed(input.seed);
      if (input.plant) events |= plant();
      if (input.harvest) events |= harvest();
      if (input.weed) events |= pullWeed();
      if (input.buy) events |= buySeed();
      if (input.water) events |= waterHeld(dt);
    }
    if (!input || !input.water) {
      state.gardener.watering = false;
      state.gardener.anim = 0;
    }
    // Gardener eases toward the selected plot.
    const c = plotCenter(state.selectedPlot);
    const tx = c.x;
    const ty = c.y - 30;
    state.gardener.x += (tx - state.gardener.x) * Math.min(1, dt * 10);
    state.gardener.y += (ty - state.gardener.y) * Math.min(1, dt * 10);
    // Droplets fall.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += (p.tx - p.x) * Math.min(1, dt * 12);
      p.y += (p.ty - p.y) * Math.min(1, dt * 12);
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }
    state.dayTimer += dt;
    if (state.dayTimer >= DAY_SECONDS) {
      events |= advanceDay();
      if (quiet) state.message = '';
    }
    return events;
  }

  reset();
  return {
    state, reset, step, plant, harvest, pullWeed, buySeed, waterHeld,
    moveSelection, selectSeed, stageOf, advanceDay, say,
  };
}
