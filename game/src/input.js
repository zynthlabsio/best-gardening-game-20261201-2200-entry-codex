// Verdant Hollow — mouse and keyboard. Clicks are hit-tested in one place
// so the play path and the screenshot autopilot share the same rules.
import { CROP_ORDER, LAYOUT } from './config.js';
import { applyTool, endDay, refillCan } from './world.js';
import { plotAt } from './render.js';

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

// Panel hit zones, mirroring render.js layout (panel x=872 w=384).
function seedRowAt(x, y) {
  const px = LAYOUT.panel.x;
  const py = LAYOUT.panel.y + 144;
  if (x < px || x >= px + LAYOUT.panel.w || y < py + 30 || y >= py + 30 + 6 * 25) return -1;
  return Math.floor((y - (py + 30)) / 25);
}

function toolAt(x, y) {
  const px = LAYOUT.panel.x;
  const py = LAYOUT.panel.y + 424;
  if (y < py + 28 || y >= py + 56) return null;
  const ids = ['seeds', 'water', 'harvest', 'clear'];
  for (let i = 0; i < 4; i += 1) {
    if (x >= px + 10 + i * 88 && x < px + 10 + i * 88 + 80) return ids[i];
  }
  return null;
}

function pondAt(x, y) {
  const dx = x - 806;
  const dy = y - 612;
  return dx * dx / (34 * 34) + dy * dy / (20 * 20) <= 1;
}

function endDayAt(x, y) {
  const p = LAYOUT.panel;
  return inRect(x, y, { x: p.x, y: p.y + 608, w: p.w, h: 40 });
}

// One click. Returns true when the click did something.
export function handleClick(world, ui, x, y, sfx) {
  if (ui.screen === 'title') {
    if (x >= 490 && x <= 790 && y >= 540 && y <= 596) {
      ui.screen = 'play';
      sfx('start');
    }
    return true;
  }
  if (world.won && !world.winShown) {
    world.winShown = true;
    return true;
  }
  const plot = plotAt(x, y);
  if (plot >= 0) {
    const ok = applyTool(world, plot);
    if (ok) sfx(world.tool === 'water' ? 'water' : world.tool === 'harvest' ? 'harvest' : 'plant');
    return true;
  }
  if (pondAt(x, y)) {
    if (refillCan(world)) sfx('water');
    return true;
  }
  const seed = seedRowAt(x, y);
  if (seed >= 0) {
    world.seed = CROP_ORDER[seed];
    world.tool = 'seeds';
    world.message = `Selected ${CROP_ORDER[seed]} seeds — click an empty bed to plant.`;
    sfx('click');
    return true;
  }
  const tool = toolAt(x, y);
  if (tool) {
    world.tool = tool;
    world.message = tool === 'water'
      ? 'Watering can ready — click a planted bed to water it.'
      : tool === 'harvest'
        ? 'Harvest ready — click a sparkling READY crop.'
        : tool === 'clear'
          ? 'Clear tool — click a bed to uproot it (no refund).'
          : 'Seeds ready — pick a crop, then click an empty bed.';
    sfx('click');
    return true;
  }
  if (endDayAt(x, y)) {
    endDay(world);
    sfx('day');
    return true;
  }
  return false;
}

// Keyboard: 1-6 pick a seed, W water, H harvest, X clear, Space/Enter end
// the day. (Tool keys are letters on purpose: digits 1-6 already pick seeds.)
export function handleKey(world, ui, key, sfx) {
  if (ui.screen === 'title' && (key === ' ' || key === 'Enter')) {
    ui.screen = 'play';
    sfx('start');
    return;
  }
  if (key >= '1' && key <= '6') {
    world.seed = CROP_ORDER[Number(key) - 1];
    world.tool = 'seeds';
    sfx('click');
  } else if (key === 'w' || key === 'W') {
    world.tool = 'water';
    world.message = 'Watering can ready — click a planted bed to water it.';
    sfx('click');
  } else if (key === 'h' || key === 'H') {
    world.tool = 'harvest';
    world.message = 'Harvest ready — click a sparkling READY crop.';
    sfx('click');
  } else if (key === 'x' || key === 'X') {
    world.tool = 'clear';
    world.message = 'Clear tool — click a bed to uproot it (no refund).';
    sfx('click');
  } else if (key === ' ' || key === 'Enter') {
    endDay(world);
    sfx('day');
  }
}
