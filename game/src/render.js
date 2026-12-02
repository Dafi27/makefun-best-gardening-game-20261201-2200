// Everything the player sees: the sky and season colours, the HUD, the seed and harvest
// inventories, the season calendar, the four garden beds with their crops at every growth
// stage, the gardener with the watering can, and the title, pause and end screens.
// The game is drawn on a fixed 1280x720 logical field and scaled to the window.
import { FIELD, GARDEN, CROPS, SEASONS, SEASON_DAYS, YEAR_DAYS, GOAL_COINS, WATER_GROW_MIN, PALETTE, FONT, BEDS, PLOTS_PER_BED } from './config.js';
import { seasonOf, plotRect, plotCenter } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const SEED_PANEL = { x: 12, y: 84, w: 192, rowH: 34 };
const CAL_PANEL = { x: 1058, y: 84, w: 210 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, crop, stage, cx, cy, s) {
  // s scales the plant: plot is about 138x139, plant spans ~0.7 of it.
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    ctx.fillStyle = '#3d2b18';
    for (const [dx, dy] of [[-14, 6], [0, -2], [14, 6], [-6, 12], [8, 12]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  // Stem.
  const height = [0, 16, 30, 44, 48][stage] * s;
  ctx.strokeStyle = '#2f7d32';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 8 * s);
  ctx.lineTo(0, 8 * s - height);
  ctx.stroke();
  // Leaves grow with the stage.
  ctx.fillStyle = leaf;
  const leaves = stage + 1;
  for (let i = 0; i < leaves; i += 1) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.55;
    const lx = Math.cos(a) * 16 * s * (0.7 + stage * 0.15);
    const ly = 8 * s - height * 0.55 + Math.sin(a) * 10 * s;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 11 * s, 6 * s, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stage 3 reads differently from a sprout: unripe fruit dots, or a leafy head for lettuce.
  if (stage === 3 && crop.id !== 'sunflower' && crop.id !== 'pumpkin' && crop.id !== 'carrot') {
    if (crop.id === 'lettuce') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(0, -2 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(-8 * s, -8 * s, 7 * s, 0, Math.PI * 2);
      ctx.arc(8 * s, -8 * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = fruit;
      ctx.globalAlpha = 0.55;
      for (const [dx, dy] of [[-11, -16], [10, -24], [0, -32]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  if (crop.id === 'sunflower' && stage >= 3) {
    // A tall sunflower head.
    ctx.fillStyle = '#6d4c1f';
    ctx.beginPath();
    ctx.arc(0, 8 * s - height - 8 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fruit;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 15 * s, 8 * s - height - 8 * s + Math.sin(a) * 15 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'carrot' && stage >= 2) {
    // Orange shoulders poking out of the soil.
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.ellipse(-8 * s, 12 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(9 * s, 12 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin' && stage >= 3) {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.arc(0, 10 * s, (stage === 4 ? 17 : 12) * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b25a10';
    ctx.lineWidth = 2 * s;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(dx * s, -2 * s);
      ctx.quadraticCurveTo(dx * s, 10 * s, dx * s, 22 * s);
      ctx.stroke();
    }
  } else if (stage === 4) {
    // Ripe fruit on the plant.
    ctx.fillStyle = fruit;
    const spots = crop.id === 'lettuce' ? [] : [[-13, -18], [12, -26], [0, -34], [-6, -8], [14, -10]];
    for (const [dx, dy] of spots) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 6.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'lettuce') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(0, -6 * s, 14 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sparkle: ready to harvest.
    ctx.fillStyle = '#fff7ae';
    ctx.font = `${Math.round(15 * s)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', 24 * s, -34 * s);
  }
  ctx.restore();
}

function drawGardener(ctx, g, watering) {
  ctx.save();
  ctx.translate(g.x, g.y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green overalls.
  ctx.fillStyle = '#4a7c3a';
  roundRect(ctx, -11, 2, 22, 30, 7);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -8, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.ellipse(0, -14, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(0, -16, 9, Math.PI, 0);
  ctx.fill();
  // The watering can, in hand, tipped forward while watering.
  ctx.save();
  ctx.translate(16, 12);
  ctx.rotate(watering ? -0.5 : -0.15);
  ctx.fillStyle = '#7fb3d5';
  roundRect(ctx, -8, -8, 20, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#5d8fb0';
  ctx.fillRect(8, -5, 12, 4);
  ctx.fillStyle = '#9ecbe8';
  ctx.beginPath();
  ctx.arc(20, -3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d8fb0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4, -1, 7, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawHud(state, screen) {
    const season = SEASONS[seasonOf(state.day)];
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('🌱 Mossbell Garden', 16, 32);
    ctx.font = `16px ${FONT}`;
    const weatherIcon = state.weather.id === 'rainy' ? '🌧️' : state.weather.id === 'cloudy' ? '☁️' : '☀️';
    ctx.fillText(`Day ${Math.min(state.day, YEAR_DAYS)}/${YEAR_DAYS} · ${season.name} ${weatherIcon} ${state.weather.name}`, 300, 32);
    ctx.textAlign = 'right';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`🪙 ${state.coins} coins`, FIELD.width - 140, 32);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `14px ${FONT}`;
    const goalText = state.coins >= GOAL_COINS ? 'Goal reached!' : `Goal: ${GOAL_COINS} coins`;
    ctx.fillText(goalText, FIELD.width - 16, 32);
    // Goal progress bar.
    const bw = 150;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, FIELD.width - 140 - bw - 160, 22, bw, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    const frac = Math.min(1, state.coins / GOAL_COINS);
    if (frac > 0) {
      roundRect(ctx, FIELD.width - 140 - bw - 160, 22, bw * frac, 20, 10);
      ctx.fill();
    }
    // Day progress within the day.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(300, 50, 220, 5);
    ctx.fillStyle = '#9fd67a';
    ctx.fillRect(300, 50, 220 * (state.dayTimer / 8), 5);
    void screen;
  }

  function drawSeedPanel(state) {
    const p = SEED_PANEL;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.w, 336, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('🎒 Seed pouch  (1–6)', p.x + 10, p.y + 18);
    CROPS.forEach((crop, i) => {
      const y = p.y + 42 + i * p.rowH;
      if (i === state.selectedSeed) {
        ctx.fillStyle = '#ffe9a8';
        roundRect(ctx, p.x + 6, y - 15, p.w - 12, 30, 7);
        ctx.fill();
      }
      ctx.font = `17px ${FONT}`;
      ctx.fillText(crop.emoji, p.x + 12, y);
      ctx.font = `14px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(crop.name, p.x + 38, y - 4);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      const fav = SEASONS[crop.loves].name;
      ctx.fillText(`♥ ${fav} · ${crop.seedCost}c`, p.x + 38, y + 10);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`×${state.seeds[i]}`, p.x + p.w - 12, y);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('B: buy 1 seed', p.x + 10, p.y + 42 + 6 * p.rowH + 8);
    ctx.fillText('E: plant · Space: water', p.x + 10, p.y + 42 + 6 * p.rowH + 26);
    ctx.fillText('H: harvest · X: pull weed', p.x + 10, p.y + 42 + 6 * p.rowH + 44);

    // Harvest basket.
    const hy = p.y + 352;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, hy, p.w, 168, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('🧺 Harvest basket', p.x + 10, hy + 18);
    CROPS.forEach((crop, i) => {
      const y = hy + 42 + i * 17;
      ctx.font = `14px ${FONT}`;
      ctx.fillText(crop.emoji, p.x + 12, y);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(`${crop.name}`, p.x + 38, y);
      ctx.textAlign = 'right';
      ctx.fillText(`×${state.harvest[i]}  ·  ${crop.sell}c`, p.x + p.w - 12, y);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`Total harvested: ${state.harvestedTotal}`, p.x + 10, hy + 42 + 6 * 17 + 12);
  }

  function drawCalendar(state) {
    const p = CAL_PANEL;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.w, 336, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('📅 Season calendar', p.x + 10, p.y + 18);
    const cell = 6;
    const gap = 1;
    const x0 = p.x + 62;    SEASONS.forEach((season, s) => {
      const y = p.y + 48 + s * 56;
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(season.name, p.x + 10, y + 8);
      for (let d = 0; d < SEASON_DAYS; d += 1) {
        const dayNo = s * SEASON_DAYS + d + 1;
        const cx = x0 + d * (cell + gap);
        if (dayNo < state.day) ctx.fillStyle = season.color;
        else if (dayNo === state.day) ctx.fillStyle = '#ffd94d';
        else ctx.fillStyle = '#e6dfc8';
        ctx.fillRect(cx, y, cell, 16);
        if (dayNo === state.day) {
          ctx.strokeStyle = '#8a6d00';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx - 1, y - 1, cell + 2, 18);
        }
      }
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Each row is one season, 30 days.', p.x + 10, p.y + 48 + 4 * 56 + 6);
    ctx.fillText('Crops grow fastest in the season', p.x + 10, p.y + 48 + 4 * 56 + 24);
    ctx.fillText('they love (♥ in the seed pouch).', p.x + 10, p.y + 48 + 4 * 56 + 42);

    // Weather + goal box.
    const wy = p.y + 352;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, wy, p.w, 150, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('🌦️ Today', p.x + 10, wy + 18);
    ctx.font = `14px ${FONT}`;
    ctx.fillText(`${state.weather.id === 'rainy' ? '🌧️' : state.weather.id === 'cloudy' ? '☁️' : '☀️'} ${state.weather.name}`, p.x + 10, wy + 46);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(state.weather.id === 'rainy' ? 'Rain waters every bed free.' : 'Water dry beds or crops stall.', p.x + 10, wy + 66);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`Goal: ${GOAL_COINS} coins by Day ${YEAR_DAYS}`, p.x + 10, wy + 96);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = state.coins >= GOAL_COINS ? '#2e7d32' : PALETTE.muted;
    ctx.fillText(state.coins >= GOAL_COINS ? '✓ Goal reached — keep growing!' : `${GOAL_COINS - state.coins} coins to go`, p.x + 10, wy + 118);
  }

  function drawGarden(state) {
    const season = SEASONS[seasonOf(state.day)];
    // Grass background, tinted by the season.
    ctx.fillStyle = season.grass;
    ctx.fillRect(GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16);
    // Path between beds.
    ctx.fillStyle = PALETTE.path;
    ctx.fillRect(GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, 10);
    for (let bed = 0; bed < BEDS; bed += 1) {
      const bedY = GARDEN.y + (bed * GARDEN.h) / BEDS;
      const bedH = GARDEN.h / BEDS;
      // Bed frame.
      ctx.fillStyle = PALETTE.bedEdge;
      roundRect(ctx, GARDEN.x - 4, bedY - 4, GARDEN.w + 8, bedH + 8, 8);
      ctx.fill();
      for (let col = 0; col < PLOTS_PER_BED; col += 1) {
        const index = bed * PLOTS_PER_BED + col;
        const plot = state.plots[index];
        const r = plotRect(index);
        const inset = 5;
        ctx.fillStyle = plot.water >= 60 ? PALETTE.soilWet : plot.water >= WATER_GROW_MIN ? PALETTE.soil : '#7d5a38';
        roundRect(ctx, r.x + inset, r.y + inset, r.w - inset * 2, r.h - inset * 2, 8);
        ctx.fill();
        // Furrows.
        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.lineWidth = 2;
        for (let f = 1; f <= 3; f += 1) {
          const fy = r.y + (r.h * f) / 4;
          ctx.beginPath();
          ctx.moveTo(r.x + inset + 6, fy);
          ctx.lineTo(r.x + r.w - inset - 6, fy);
          ctx.stroke();
        }
        const c = plotCenter(index);
        if (plot.crop >= 0) {
          const stage = Math.min(4, Math.floor(plot.growth * 5));
          drawCrop(ctx, CROPS[plot.crop], stage, c.x, c.y + 10, 1);
        }
        if (plot.weed) {
          ctx.fillStyle = '#558b2f';
          ctx.font = '26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🌿', c.x - 26, c.y - 8);
          ctx.fillText('🌿', c.x + 26, c.y + 2);
          ctx.fillStyle = '#2e4a1e';
          ctx.font = `bold 11px ${FONT}`;
          ctx.fillText('WEED!', c.x, c.y + 34);
        }
        // Water bar under the plot.
        const barW = r.w - 24;
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(c.x - barW / 2, r.y + r.h - 16, barW, 6);
        ctx.fillStyle = plot.water >= WATER_GROW_MIN ? '#4fc3f7' : '#e07b39';
        ctx.fillRect(c.x - barW / 2, r.y + r.h - 16, barW * (plot.water / 100), 6);
        if (plot.crop >= 0 && plot.water < WATER_GROW_MIN) {
          ctx.fillStyle = '#fff';
          ctx.font = `bold 11px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('💧 dry', c.x, r.y + r.h - 24);
        }
        // Selection highlight.
        if (index === state.selectedPlot) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 4;
          roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
          ctx.stroke();
        }
      }
    }
    // Watering droplets.
    ctx.fillStyle = '#7ec8f7';
    for (const p of state.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // The gardener, standing by the selected plot with the can in hand.
    drawGardener(ctx, state.gardener, state.gardener.watering);
  }

  function drawBottomBar(state) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, FIELD.height - 56, FIELD.width, 56);
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `14px ${FONT}`;
    const msg = state.message || 'Arrows/WASD move · 1–6 seeds · E plant · Space water · H harvest · X weed · B buy · P pause';
    ctx.fillText(msg, 16, FIELD.height - 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`Score ${state.coins + state.harvestedTotal * 5}`, FIELD.width - 16, FIELD.height - 28);
  }

  function overlay(title, lines, footnote) {
    ctx.fillStyle = 'rgba(20, 30, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#f7f1dd';
    roundRect(ctx, 330, 140, 620, 420, 16);
    ctx.fill();
    ctx.strokeStyle = '#c9b98a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#2b2b1e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 38px ${FONT}`;
    ctx.fillText(title, FIELD.width / 2, 195);
    ctx.font = `17px ${FONT}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, FIELD.width / 2, 252 + i * 30);
    });
    ctx.fillStyle = '#6d6a55';
    ctx.font = `15px ${FONT}`;
    ctx.fillText(footnote, FIELD.width / 2, 520);
  }

  function draw(state, screen, best) {
    const season = SEASONS[seasonOf(state.day)];
    // Sky.
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1180, 40, 26, 0, Math.PI * 2);
    ctx.fill();
    drawHud(state, screen);
    drawGarden(state);
    drawSeedPanel(state);
    drawCalendar(state);
    drawBottomBar(state);
    if (screen === SCREEN_TITLE) {
      overlay('🌱 Mossbell Garden', [
        'A year in the soil: plant, water and harvest',
        'through Spring, Summer, Autumn and Winter.',
        '',
        'Earn 150 coins before Day 120 to win.',
        'Crops grow only while their bed is watered,',
        'and each crop loves one season best.',
        '',
        'Arrows / WASD move · 1–6 pick a seed · E plant',
        'Hold Space to water · H harvest · X pull weeds · B buy seeds',
      ], 'Press Enter or click to start');
    } else if (screen === SCREEN_PAUSED) {
      overlay('Paused', ['The garden waits for you.', '', `Day ${state.day} · ${state.coins} coins · ${state.harvestedTotal} harvested`], 'Press P or Enter to keep gardening');
    } else if (screen === SCREEN_OVER) {
      const won = state.won;
      overlay(won ? '🎉 A Bountiful Year!' : '🍂 The Year Ends', [
        won ? `You earned ${state.coins} coins — past the goal of ${GOAL_COINS}!` : `You earned ${state.coins} coins — the goal was ${GOAL_COINS}.`,
        `Harvested ${state.harvestedTotal} crops over ${YEAR_DAYS} days.`,
        `Best harvest yet: ${Math.max(best, state.harvestedTotal)} crops.`,
        '',
        won ? 'Mossbell Garden blooms because of you.' : 'The soil remembers. Try again next spring!',
      ], 'Press Enter to play again');
    }
  }

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  return { draw, resize };
}
