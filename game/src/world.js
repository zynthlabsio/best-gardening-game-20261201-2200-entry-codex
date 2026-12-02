// Verdant Hollow — garden state and rules. Every action a player (or the
// screenshot autopilot) can take goes through here, so the game the
// screenshots show is the game the rules actually produce.
import {
  BED_COLS, BED_ROWS, CAN_MAX, CROPS, CROP_ORDER, DAYS_PER_SEASON,
  GOALS, PLOT_COUNT, SEASONS, START_COINS, WATER_PER_PLOT, WIN_COINS, WIN_DAY,
} from './config.js';
import { weatherForDay } from './random.js';

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// A plot: empty soil, or a crop growing in it. `stage` 0..4, `progress`
// counts watered nights; `moisture` 0..2 carries between days.
export function emptyPlot() {
  return { crop: null, stage: 0, progress: 0, moisture: 0, justWatered: 0 };
}

export function newWorld() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(emptyPlot());
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    harvestedByCrop: Object.fromEntries(CROP_ORDER.map((c) => [c, 0])),
    plots,
    tool: 'seeds',
    seed: 'sunpetal',
    can: CAN_MAX,
    weather: weatherForDay(1),
    message: 'Welcome to Verdant Hollow! Pick a seed, plant it, water it, harvest it.',
    won: false,
    winShown: false,
    stats: { planted: 0, watered: 0, daysPlayed: 0 },
  };
}

export function cropOf(plot) {
  return plot.crop ? CROPS[plot.crop] : null;
}

export function isReady(plot) {
  return plot.crop !== null && plot.stage >= 4;
}

export function sellPrice(world, cropId) {
  const crop = CROPS[cropId];
  const season = seasonOf(world.day);
  return crop.sell * (season.star === cropId ? 2 : 1);
}

function setMessage(world, text) {
  world.message = text;
}

// Plant the selected seed in an empty plot. Costs coins; fails loudly when
// the player cannot afford it (no silent no-op).
export function plantAt(world, index) {
  const plot = world.plots[index];
  const crop = CROPS[world.seed];
  if (!plot || plot.crop) return false;
  if (world.coins < crop.cost) {
    setMessage(world, `Not enough coins for ${crop.name} seeds (${crop.cost}c). Harvest something first!`);
    return false;
  }
  world.coins -= crop.cost;
  plot.crop = world.seed;
  plot.stage = 0;
  plot.progress = 0;
  plot.moisture = 0;
  world.stats.planted += 1;
  setMessage(world, `Planted ${crop.name} — water it so it grows tonight.`);
  return true;
}

// Water a plot: costs 1 from the can, sets moisture to 2 (two nights of
// growth). A full can is refilled free at the pond.
export function waterAt(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop) return false;
  if (world.can < WATER_PER_PLOT) {
    setMessage(world, 'The can is empty — click the pond to refill it (free).');
    return false;
  }
  world.can -= WATER_PER_PLOT;
  plot.moisture = 2;
  plot.justWatered = 1;
  world.stats.watered += 1;
  setMessage(world, `Watered the ${CROPS[plot.crop].name}. It will grow tonight.`);
  return true;
}

export function refillCan(world) {
  if (world.can >= CAN_MAX) return false;
  world.can = CAN_MAX;
  setMessage(world, 'Can refilled at the pond — full again, free as rain.');
  return true;
}

// Harvest a ready crop: coins at once (double in its star season), counted
// toward the goals and the harvest basket.
export function harvestAt(world, index) {
  const plot = world.plots[index];
  if (!plot || !isReady(plot)) return false;
  const price = sellPrice(world, plot.crop);
  const name = CROPS[plot.crop].name;
  world.coins += price;
  world.earned += price;
  world.harvested += 1;
  world.harvestedByCrop[plot.crop] += 1;
  world.plots[index] = emptyPlot();
  const star = seasonOf(world.day).star === plot.crop ? ' — STAR CROP, double price!' : '';
  setMessage(world, `Harvested ${name} for ${price}c${star}`);
  return true;
}

// Clear a plot (uproot a crop you no longer want). No refund: a real choice.
export function clearAt(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop) return false;
  const name = CROPS[plot.crop].name;
  world.plots[index] = emptyPlot();
  setMessage(world, `Cleared the ${name} bed. The soil rests.`);
  return true;
}

export function applyTool(world, index) {
  if (world.tool === 'seeds') return plantAt(world, index);
  if (world.tool === 'water') return waterAt(world, index);
  if (world.tool === 'harvest') return harvestAt(world, index);
  if (world.tool === 'clear') return clearAt(world, index);
  return false;
}

// End the day: every watered crop grows one stage, moisture falls by one,
// rain waters everything free, the can refills a little overnight, and the
// next day's weather is rolled. Growth you can see between screenshots.
export function endDay(world) {
  const season = seasonOf(world.day);
  const rained = world.weather === 'rain';
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (rained) plot.moisture = 2;
    if (plot.moisture > 0) {
      plot.progress += 1;
      plot.moisture -= 1;
      const crop = CROPS[plot.crop];
      plot.stage = Math.min(4, Math.floor((plot.progress / crop.days) * 4));
    }
    plot.justWatered = 0;
  }
  world.day += 1;
  world.stats.daysPlayed += 1;
  world.weather = weatherForDay(world.day);
  world.can = Math.min(CAN_MAX, world.can + 2);
  const ready = world.plots.filter(isReady).length;
  setMessage(
    world,
    rained
      ? `Rain fell overnight — every bed is watered. Day ${world.day} (${seasonOf(world.day).name}). ${ready} crop${ready === 1 ? '' : 's'} ready!`
      : `Day ${world.day} begins (${seasonOf(world.day).name}). ${ready} crop${ready === 1 ? '' : 's'} ready to harvest.`,
  );
  if (!world.won && world.coins >= WIN_COINS && world.day <= WIN_DAY + DAYS_PER_SEASON) {
    world.won = true;
    setMessage(world, `HARVEST FESTIVAL! ${WIN_COINS} coins before the end of Autumn — you win! Keep gardening if you like.`);
  }
  return world;
}

// Goal progress for the checklist panel: {id, text, done, have, target}.
export function goalStates(world) {
  const have = {
    harvest12: world.harvested,
    earn150: world.earned,
    pumpkin: world.harvestedByCrop.pumpkin,
  };
  return GOALS.map((g) => ({ ...g, have: have[g.id], done: have[g.id] >= g.target }));
}

export function readyCount(world) {
  return world.plots.filter(isReady).length;
}

export function growingCount(world) {
  return world.plots.filter((p) => p.crop && !isReady(p)).length;
}
