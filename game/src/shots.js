// Verdant Hollow — screenshot scenes. Each scene plays the real rules
// forward from a fresh garden for a fixed number of days, with a scripted
// gardener (plant, water, harvest, end day), so every frame is what a real
// game looks like and the same seed always gives the same frame.
import { CROPS } from './config.js';
import { endDay, harvestAt, isReady, newWorld, plantAt, refillCan, waterAt } from './world.js';

// Plant a crop in the given plots (and water them, unless told otherwise).
function plant(world, cropId, indices, water) {
  world.seed = cropId;
  world.tool = 'seeds';
  for (const i of indices) plantAt(world, i);
  if (water !== false) {
    refillCan(world);
    world.tool = 'water';
    for (const i of indices) waterAt(world, i);
  }
  world.tool = 'seeds';
}

// Water every planted plot that is not already wet, refilling the can at
// the pond as often as needed (refills are free, so this always finishes).
function waterAll(world) {
  world.tool = 'water';
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < world.plots.length; i += 1) {
      const plot = world.plots[i];
      if (plot.crop && plot.moisture < 2) {
        if (world.can < 1) refillCan(world);
        if (waterAt(world, i)) changed = true;
      }
    }
  }
  world.tool = 'seeds';
}

// Harvest every ready crop.
function harvestReady(world) {
  world.tool = 'harvest';
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isReady(world.plots[i])) harvestAt(world, i);
  }
  world.tool = 'seeds';
}

function day(world) {
  endDay(world);
}

// Quick early economy: two fast crops fund everything after.
function earlyEconomy(world) {
  plant(world, 'sunpetal', [0, 1, 2, 3, 4, 5]);
  day(world);
  plant(world, 'carrot', [6, 7, 8, 9]);
  waterAll(world);
  day(world);
  harvestReady(world); // sunpetal, spring star: 16c each
  plant(world, 'moonmelon', [10, 11, 12, 13]);
  waterAll(world);
  day(world);
}

// COVER — Day 7, Spring morning: every growth stage on screen at once
// (seed, sprout, growing, mature, ready), watering can in hand.
function stageCover(world) {
  earlyEconomy(world); // now Day 4, coins ~90
  harvestReady(world); // carrot ready
  plant(world, 'pepper', [14, 15]);
  plant(world, 'pumpkin', [18, 19]);
  waterAll(world);
  day(world); // Day 5
  plant(world, 'starberry', [16, 17]);
  plant(world, 'sunpetal', [0, 1, 2, 3, 20, 21]);
  plant(world, 'moonmelon', [8, 9]);
  waterAll(world);
  day(world); // Day 6
  waterAll(world);
  day(world); // Day 7 — pepper hits stage 3, sunpetal turns ready
  // Two dry seed mounds, planted after the last watering so they stay stage 0.
  plant(world, 'carrot', [4, 5], false);
  refillCan(world);
  world.tool = 'water';
  world.message = 'Morning in Verdant Hollow — every bed at a different stage. Water the thirsty ones!';
  return { screen: 'play', time: 'morning' };
}

// HARVEST — Day 10, Summer midday: twelve ready crops, a full basket,
// summer star melons paying double.
function stageHarvest(world) {
  earlyEconomy(world);
  harvestReady(world);
  plant(world, 'pepper', [18, 19, 20, 21]);
  plant(world, 'starberry', [22, 23]);
  waterAll(world);
  day(world); // Day 5
  plant(world, 'sunpetal', [0, 1, 2, 3, 4, 5]);
  waterAll(world);
  day(world); // Day 6
  harvestReady(world); // first moonmelon wave
  waterAll(world);
  day(world); // Day 7
  harvestReady(world); // sunpetal again — beds 0-5 free now
  plant(world, 'moonmelon', [0, 1, 2, 3, 4, 5]);
  plant(world, 'carrot', [12, 13, 14, 15, 16, 17]);
  waterAll(world);
  day(world); // Day 8 — Summer
  plant(world, 'moonmelon', [6, 7, 8, 9, 10, 11]);
  waterAll(world);
  day(world); // Day 9
  harvestIndices(world, [12, 13, 14, 15, 16, 17]); // carrot only: the ripe melons stay for the shot
  plant(world, 'sunpetal', [12, 13, 14, 15, 16, 17]);
  waterAll(world);
  day(world); // Day 10
  world.tool = 'harvest';
  world.message = 'Summer harvest! Twelve beds ready — the basket is full and melons pay double.';
  return { screen: 'play', time: 'day' };
}

// AUTUMN — Day 18, golden dusk: a pumpkin patch at full size, starberries
// ripe, the festival almost here.
function stageAutumn(world) {
  earlyEconomy(world);
  harvestReady(world);
  plant(world, 'pepper', [0, 1, 2, 3, 4, 5]);
  waterAll(world);
  day(world); // Day 5
  plant(world, 'starberry', [6, 7, 8, 9]);
  waterAll(world);
  day(world); // Day 6
  harvestReady(world); // moonmelon wave
  plant(world, 'sunpetal', [10, 11, 12, 13, 14, 15, 16, 17]);
  waterAll(world);
  day(world); // Day 7
  plant(world, 'carrot', [18, 19, 20, 21, 22, 23]);
  waterAll(world);
  day(world); // Day 8 — Summer
  harvestReady(world); // sunpetal
  plant(world, 'moonmelon', [10, 11, 12, 13, 14, 15]);
  waterAll(world);
  day(world); // Day 9
  harvestReady(world); // pepper
  plant(world, 'pumpkin', [16, 17, 18, 19]);
  waterAll(world);
  day(world); // Day 10
  harvestReady(world); // carrot
  plant(world, 'starberry', [20, 21, 22, 23]);
  waterAll(world);
  day(world); // Day 11
  harvestReady(world); // summer melons, double price
  plant(world, 'pumpkin', [10, 11, 12, 13]);
  waterAll(world);
  day(world); // Day 12
  harvestReady(world); // first starberries
  plant(world, 'pumpkin', [0, 1, 2, 3]);
  plant(world, 'sunpetal', [4, 5, 6, 7, 8, 9]);
  waterAll(world);
  day(world); // Day 13
  waterAll(world);
  day(world); // Day 14
  harvestReady(world); // filler sunpetal
  waterAll(world);
  day(world); // Day 15 — Autumn
  waterAll(world);
  day(world); // Day 16
  waterAll(world);
  day(world); // Day 17
  waterAll(world);
  day(world); // Day 18
  refillCan(world);
  world.tool = 'water';
  world.message = 'Autumn dusk — the pumpkins are ready for the Harvest Festival. Three days left!';
  return { screen: 'play', time: 'dusk' };
}

// WINTER — Day 24, snowy morning: starberries (the winter star crop) ripe
// under snow, the calendar showing a full year nearly done.
function stageWinter(world) {
  stageAutumn(world); // replays to Day 18 with a rich garden
  harvestReady(world); // take the autumn pumpkins
  plant(world, 'starberry', [0, 1, 2, 3, 4, 5, 6, 7]);
  waterAll(world);
  day(world); // Day 19
  plant(world, 'starberry', [8, 9, 10, 11]);
  plant(world, 'sunpetal', [12, 13, 14, 15]);
  waterAll(world);
  day(world); // Day 20
  waterAll(world);
  day(world); // Day 21 — end of Autumn
  waterAll(world);
  day(world); // Day 22 — Winter
  waterAll(world);
  day(world); // Day 23
  waterAll(world);
  day(world); // Day 24
  refillCan(world);
  world.tool = 'water';
  world.message = 'Winter morning — starberries glow under the snow, and they pay double all season.';
  return { screen: 'play', time: 'morning' };
}

const STAGES = { cover: stageCover, harvest: stageHarvest, autumn: stageAutumn, winter: stageWinter };

// Set `world` to the named scene and return the screen/time to draw.
// Harvest only the named plots (a scripted gardener picks what is ripe).
function harvestIndices(world, indices) {
  world.tool = 'harvest';
  for (const i of indices) {
    if (isReady(world.plots[i])) harvestAt(world, i);
  }
  world.tool = 'seeds';
}

export function stageShot(name, world) {
  const fresh = newWorld();
  Object.assign(world, fresh);
  const fn = STAGES[name] || stageCover;
  const staged = fn(world);
  // Screenshots never show the win overlay: the goals panel already says WON.
  world.winShown = true;
  return staged;
}

export function shotNames() {
  return Object.keys(STAGES);
}

// Keep the import used (crop blurbs feed the seed rows in future art).
export const SHOT_CROP_NOTES = Object.fromEntries(
  Object.entries(CROPS).map(([id, c]) => [id, c.blurb]),
);
