// Mossbell Garden — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds in one garden day. */
export const DAY_SECONDS = 8;

/** Days in each season, and the four seasons of the year. */
export const SEASON_DAYS = 30;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8ff', ground: '#8a6b46', grass: '#79b657' },
  { name: 'Summer', color: '#f2b705', sky: '#a5dcff', ground: '#9a7b4f', grass: '#8fbf4d' },
  { name: 'Autumn', color: '#e07b39', sky: '#ffd9a0', ground: '#7d5f3d', grass: '#b09a4e' },
  { name: 'Winter', color: '#7fb3d5', sky: '#dfe9f2', ground: '#6b5a44', grass: '#9aa78f' },
];
export const YEAR_DAYS = 120;

/** Coins the gardener must earn before the year ends to win. */
export const GOAL_COINS = 150;

/** The garden: 4 beds of 6 plots. */
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

/** Garden area on the field (plots live here). */
export const GARDEN = { x: 216, y: 84, w: 828, h: 556 };

/** Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready to harvest. */
export const STAGES = 5;

/** Crops: cost to buy one seed, coins a harvest sells for, days of watered growth
 *  to ripen, the season it loves (grows 1.5x) and the season it dislikes (0.6x). */
export const CROPS = [
  { id: 'tomato', name: 'Tomato', emoji: '🍅', seedCost: 3, sell: 8, growDays: 5, loves: 1, hates: 3, leaf: '#3e8e2f', fruit: '#e23b2e' },
  { id: 'carrot', name: 'Carrot', emoji: '🥕', seedCost: 2, sell: 6, growDays: 4, loves: 0, hates: 1, leaf: '#4da33a', fruit: '#ed7a1e' },
  { id: 'pumpkin', name: 'Pumpkin', emoji: '🎃', seedCost: 4, sell: 12, growDays: 7, loves: 2, hates: 3, leaf: '#2f7d32', fruit: '#f08c1e' },
  { id: 'strawberry', name: 'Strawberry', emoji: '🍓', seedCost: 3, sell: 9, growDays: 5, loves: 0, hates: 2, leaf: '#388e3c', fruit: '#d81b60' },
  { id: 'sunflower', name: 'Sunflower', emoji: '🌻', seedCost: 2, sell: 7, growDays: 6, loves: 1, hates: 3, leaf: '#558b2f', fruit: '#fdd835' },
  { id: 'lettuce', name: 'Lettuce', emoji: '🥬', seedCost: 2, sell: 5, growDays: 3, loves: 0, hates: 1, leaf: '#7cb342', fruit: '#aed581' },
];

export const START_SEEDS = 4;
export const START_COINS = 40;

/** Water: a plot dries this much per day; watering adds this much per second held. */
export const WATER_DRY_PER_DAY = 30;
export const WATER_PER_SECOND = 55;
export const WATER_GROW_MIN = 25;

/** Chance a weed appears on an empty plot each morning, and on a planted one. */
export const WEED_EMPTY = 0.10;
export const WEED_PLANTED = 0.04;

/** Weather rolled each morning: rain waters every plot. */
export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', chance: 0.55 },
  { id: 'cloudy', name: 'Cloudy', chance: 0.25 },
  { id: 'rainy', name: 'Rainy', chance: 0.20 },
];

export const PALETTE = {
  hud: '#2d3a24',
  hudText: '#f5f0dc',
  panel: '#f7f1dd',
  panelEdge: '#c9b98a',
  text: '#2b2b1e',
  muted: '#6d6a55',
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilWet: '#4a2f1c',
  bedEdge: '#8a6b46',
  grass: '#79b657',
  path: '#d9c48f',
  gold: '#f2c94c',
  danger: '#d64541',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'mossbell-garden.best';
