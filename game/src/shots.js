// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, steered by a simple scripted gardener (plant the empties, water the
// thirsty, harvest the ripe, pull the weeds, buy more seed), so every frame is what a real
// game looks like and the same seed always gives the same frame.
import { CROPS, PLOT_COUNT } from './config.js';
import { plotCenter } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** One scripted day: tend every bed, then let the day turn. Planting and harvesting are
 *  staggered across plots, so the beds always hold crops at several growth stages. */
function tendDay(world) {
  const state = world.state;
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    state.selectedPlot = i;
    const plot = state.plots[i];
    if (plot.weed) world.pullWeed();
    // Ripe crops linger a day or two before harvest, so ripe beds stay visible.
    if (plot.crop >= 0 && world.stageOf(plot) >= 4 && (state.day + i * 2) % 3 !== 0) world.harvest();
    if (plot.crop < 0 && !plot.weed && (state.day + i) % 3 === 0) {
      // Rotate crops across the beds so every bed shows a different plant.
      const pick = (i * 2 + Math.floor(state.day / 7)) % CROPS.length;
      world.selectSeed(pick);
      if (state.seeds[pick] <= 0) world.buySeed();
      world.plant();
    }
    if (plot.crop >= 0 && plot.water < 90) world.waterHeld(2);
  }
  // Top up seed stocks for tomorrow.
  for (let c = 0; c < CROPS.length; c += 1) {
    if (state.seeds[c] < 2 && state.coins >= CROPS[c].seedCost) {
      world.selectSeed(c);
      world.buySeed();
    }
  }
}

function runDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    tendDay(world);
    world.advanceDay();
    if (world.state.over) break;
  }
}

/** Stage a title-screen garden: beds already full of crops at every growth stage. */
function stageStart(world) {
  const state = world.state;
  world.reset();
  const plan = [
    // bed 0: tomatoes from seed to ripe.
    [0, 0.05], [0, 0.25], [0, 0.45], [0, 0.65], [0, 0.85], [0, 1.0],
    // bed 1: carrots and pumpkins mid-growth.
    [1, 0.35], [1, 0.6], [2, 0.2], [2, 0.5], [1, 0.9], [2, 1.0],
    // bed 2: strawberries and sunflowers.
    [3, 0.15], [3, 0.45], [4, 0.3], [4, 0.7], [3, 1.0], [4, 1.0],
    // bed 3: lettuce, one empty bed with a weed.
    [5, 0.25], [5, 0.55], [5, 0.85], [5, 1.0], [-1, 0], [-1, 0],
  ];
  plan.forEach(([crop, growth], i) => {
    const plot = state.plots[i];
    plot.crop = crop;
    plot.growth = growth;
    plot.water = crop >= 0 ? 65 + ((i * 7) % 35) : 40;
  });
  state.plots[22].weed = true;
  state.plots[23].weed = true;
  state.day = 6;
  state.dayTimer = 3;
  state.coins = 52;
  state.harvest[0] = 2;
  state.harvest[1] = 1;
  state.harvestedTotal = 3;
  state.selectedPlot = 17;
  state.selectedSeed = 0;
  // The gardener stands at the right edge, clear of the title panel, can in hand,
  // mid-water: a few droplets hang in the air.
  const gc = plotCenter(state.selectedPlot);
  const g = state.gardener;
  g.x = gc.x;
  g.y = gc.y - 30;
  g.watering = true;
  for (let i = 0; i < 5; i += 1) {
    state.particles.push({ x: g.x + 10 + i * 6, y: g.y + 14 + i * 5, tx: g.x + 30 + i * 4, ty: g.y + 44, life: 10 });
  }
  return { screen: SCREEN_TITLE, best: 0 };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best harvest to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') return stageStart(world);
  world.reset();
  if (name === 'play') {
    runDays(world, 44);
    world.state.dayTimer = 4;
    world.state.selectedPlot = 10;
    world.state.gardener.watering = true;
    return { screen: SCREEN_PLAY, best: world.state.harvestedTotal };
  }
  runDays(world, 106);
  world.state.dayTimer = 5;
  world.state.selectedPlot = 15;
  world.state.gardener.watering = true;
  return { screen: SCREEN_PLAY, best: world.state.harvestedTotal };
}
