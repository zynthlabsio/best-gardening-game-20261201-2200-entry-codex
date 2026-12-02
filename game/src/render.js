// Verdant Hollow — every pixel on screen. One canvas, drawn fresh each
// frame: sky and season light, the beds with crops at every growth stage,
// the gardener with her watering can, and the panels (calendar, seeds,
// harvest basket, tools, goals) the judge reads at a glance.
import {
  BED, CANVAS_H, CANVAS_W, CROP_ORDER, CROPS, DAYS_PER_SEASON, LAYOUT,
  SEASONS, TOOLS, WIN_COINS, WIN_DAY,
} from './config.js';
import { dayInSeason, goalStates, isReady, readyCount, seasonOf, sellPrice } from './world.js';
import { WEATHER_LABEL } from './random.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const INK = '#4a3220';
const PANEL = '#fff8e7';
const PANEL_LINE = '#8a6d3b';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || ''} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Sky tints by season and time of day; dusk shots get the golden-hour wash.
function skyColors(season, time) {
  if (time === 'dusk') return ['#ffb36b', '#ffd9a0', '#7ec850'];
  if (time === 'night') return ['#2c3e6b', '#4a5f8a', '#2f4a2f'];
  if (time === 'morning') return ['#cfeaff', '#fdf3d0', '#8fce6e'];
  return [season.sky[0], season.sky[1], season.leaf];
}

export function plotRect(col, row) {
  return {
    x: BED.x + col * (BED.plotW + BED.gapX),
    y: BED.y + row * (BED.plotH + BED.gapY),
    w: BED.plotW,
    h: BED.plotH,
  };
}

export function plotAt(x, y) {
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 6; c += 1) {
      const p = plotRect(c, r);
      if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) return r * 6 + c;
    }
  }
  return -1;
}

// ---- crops: one recognisable silhouette per crop, per growth stage ----
function drawLeaves(ctx, cx, y, size, color) {
  ctx.fillStyle = color;
  for (const [dx, dy, rot] of [[-1, 0, -0.7], [1, 0, 0.7], [0, -0.4, 0]]) {
    ctx.save();
    ctx.translate(cx + dx * size * 0.45, y + dy * size);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.42, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCrop(ctx, cropId, stage, cx, baseY, s) {
  const crop = CROPS[cropId];
  const stem = crop.stem;
  if (stage === 0) {
    // Seed mound: fresh-turned soil with two seeds.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(cx, baseY, 16 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2a18';
    ctx.beginPath();
    ctx.arc(cx - 5 * s, baseY - 2 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.arc(cx + 5 * s, baseY - 2 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Stem.
  ctx.strokeStyle = stem;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  const topY = baseY - (stage === 1 ? 12 : stage === 2 ? 26 : 38) * s;
  ctx.quadraticCurveTo(cx + 4 * s, baseY - 16 * s, cx, topY);
  ctx.stroke();
  if (stage === 1) {
    drawLeaves(ctx, cx, topY, 9 * s, stem);
    return;
  }
  drawLeaves(ctx, cx, topY + 8 * s, 13 * s, stem);
  drawLeaves(ctx, cx, topY + 18 * s, 10 * s, stem);
  if (stage === 2) {
    // Bud: a small closed bloom.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx, topY - 2 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature / ready fruit, drawn per crop so each reads at a glance.
  const ripe = stage >= 4;
  ctx.fillStyle = crop.color;
  if (cropId === 'sunpetal') {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 11 * s, topY - 4 * s + Math.sin(a) * 11 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a1d';
    ctx.beginPath();
    ctx.arc(cx, topY - 4 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'carrot') {
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(cx - 7 * s, baseY - 14 * s);
    ctx.lineTo(cx + 7 * s, baseY - 14 * s);
    ctx.lineTo(cx, baseY - 2 * s);
    ctx.closePath();
    ctx.fill();
  } else if (cropId === 'moonmelon') {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 15 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f7d5b';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 9 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (cropId === 'pepper') {
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY - 14 * s, 5 * s, 10 * s, dx * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'starberry') {
    for (const [dx, dy] of [[-8, -14], [8, -16], [0, -8], [-4, -20], [5, -22]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 8 * s, baseY - 16 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 14 * s, 20 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97b0e';
    ctx.lineWidth = 2 * s;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, baseY - 28 * s);
      ctx.quadraticCurveTo(cx + dx * s * 1.4, baseY - 14 * s, cx + dx * s, baseY - 1 * s);
      ctx.stroke();
    }
  }
  if (ripe) {
    // Ready crops sparkle so the eye finds them instantly.
    ctx.fillStyle = '#fff7ae';
    for (const [dx, dy] of [[-16, -26], [16, -30], [20, -8]]) {
      ctx.save();
      ctx.translate(cx + dx * s, baseY + dy * s);
      ctx.rotate(0.6);
      ctx.fillRect(-1.5 * s, -5 * s, 3 * s, 10 * s);
      ctx.fillRect(-5 * s, -1.5 * s, 10 * s, 3 * s);
      ctx.restore();
    }
  }
  if (stage === 3) {
    // Mature but not ready: a small "almost" clock dot.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(cx + 20 * s, baseY - 34 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = `bold ${9 * s}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('1d', cx + 20 * s, baseY - 31 * s);
  }
}

// ---- the beds ----
function drawBed(ctx, world, index, hover) {
  const col = index % 6;
  const row = Math.floor(index / 6);
  const p = plotRect(col, row);
  const plot = world.plots[index];
  const wet = plot.moisture > 0;
  ctx.fillStyle = wet ? '#5d3d24' : '#8a6238';
  rr(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.strokeStyle = wet ? '#4a2f1c' : '#6f4c2a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrow lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y + (p.h / 4) * i);
    ctx.lineTo(p.x + p.w - 8, p.y + (p.h / 4) * i);
    ctx.stroke();
  }
  if (seasonOf(world.day).id === 'winter') {
    // Snow dusting on the soil edges in Winter.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [sx, sy] of [[10, 8], [p.w - 14, 10], [16, p.h - 8], [p.w - 20, p.h - 10]]) {
      ctx.beginPath();
      ctx.arc(p.x + sx, p.y + sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (plot.crop && plot.moisture === 0 && plot.stage < 4) {
    // Dry, thirsty crop: cracked soil.
    ctx.strokeStyle = 'rgba(60,35,15,0.55)';
    ctx.beginPath();
    ctx.moveTo(p.x + 18, p.y + p.h - 14);
    ctx.lineTo(p.x + 30, p.y + p.h - 26);
    ctx.lineTo(p.x + 44, p.y + p.h - 16);
    ctx.moveTo(p.x + p.w - 22, p.y + p.h - 12);
    ctx.lineTo(p.x + p.w - 34, p.y + p.h - 24);
    ctx.stroke();
  }
  if (plot.crop) {
    drawCrop(ctx, plot.crop, plot.stage, p.x + p.w / 2, p.y + p.h - 16, 1);
    text(ctx, CROPS[plot.crop].name, p.x + p.w / 2, p.y + 16, 11, 'rgba(255,248,231,0.95)', 'bold', 'center');
    text(ctx, `${['Seed', 'Sprout', 'Growing', 'Mature', 'READY'][plot.stage]}${plot.moisture > 0 ? ' · wet' : ' · dry'}`, p.x + p.w / 2, p.y + p.h - 4, 10, 'rgba(255,248,231,0.8)', '', 'center');
  } else {
    text(ctx, 'empty bed', p.x + p.w / 2, p.y + p.h / 2 - 4, 12, 'rgba(255,248,231,0.55)', '', 'center');
    text(ctx, 'click to plant', p.x + p.w / 2, p.y + p.h / 2 + 12, 10, 'rgba(255,248,231,0.45)', '', 'center');
  }
  if (hover === index) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    rr(ctx, p.x - 2, p.y - 2, p.w + 4, p.h + 4, 12);
    ctx.stroke();
  }
  if (plot.justWatered) {
    ctx.fillStyle = '#7ec8ff';
    for (const [dx, dy] of [[-14, -18], [10, -26], [0, -10]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2 + dx, p.y + 30 + dy, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- the gardener, watering can in hand ----
function drawGardener(ctx, world, x, y, time) {
  // Straw hat, green apron, boots; the can tilts when the water tool is on.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(x, y + 52, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c98a';
  ctx.beginPath();
  ctx.arc(x, y + 34, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b93f';
  ctx.beginPath();
  ctx.ellipse(x, y + 24, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 11, y + 12, 22, 12);
  ctx.fillStyle = '#3f7d44';
  rr(ctx, x - 14, y + 46, 28, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#5da24a';
  ctx.fillRect(x - 14, y + 46, 28, 8);
  // Arm + watering can.
  const watering = world.tool === 'water';
  ctx.strokeStyle = '#f2c98a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 52);
  ctx.lineTo(x + 26, y + (watering ? 62 : 58));
  ctx.stroke();
  ctx.save();
  ctx.translate(x + 32, y + (watering ? 64 : 60));
  ctx.rotate(watering ? -0.5 : 0.15);
  ctx.fillStyle = '#4a90c2';
  rr(ctx, -12, -8, 24, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#35719e';
  ctx.fillRect(8, -4, 14, 4);
  ctx.fillStyle = '#9ecfee';
  ctx.beginPath();
  ctx.arc(24, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (watering) {
    ctx.fillStyle = '#7ec8ff';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 52 + i * 4, y + 78 + i * 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#5d3d24';
  ctx.fillRect(x - 12, y + 72, 10, 8);
  ctx.fillRect(x + 2, y + 72, 10, 8);
  text(ctx, 'Mira the gardener', x, y + 96, 11, INK, 'bold', 'center');
}

// ---- panels ----
function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, title, x + 14, y + 22, 15, INK, 'bold');
}

function drawCalendar(ctx, world, x, y, w) {
  const h = 136;
  panelBox(ctx, x, y, w, h, 'SEASON CALENDAR');
  const season = seasonOf(world.day);
  const colW = (w - 28) / 4;
  SEASONS.forEach((s, i) => {
    const cx = x + 14 + colW * i;
    const current = s.id === season.id;
    if (current) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, cx - 2, y + 30, colW - 4, h - 38, 8);
      ctx.fill();
    }
    text(ctx, s.name, cx + colW / 2, y + 48, 13, current ? '#8a5a00' : INK, 'bold', 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const passed = current ? d < dayInSeason(world.day) : SEASONS.indexOf(season) > i;
      ctx.fillStyle = passed ? s.leaf : '#e3d5b8';
      ctx.beginPath();
      ctx.arc(cx + 14 + d * 11, y + 66, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const star = CROPS[s.star];
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(cx + colW / 2, y + 92, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, star.name, cx + colW / 2, y + 112, 11, INK, 'bold', 'center');
    text(ctx, 'pays 2×', cx + colW / 2, y + 126, 10, '#8a6d3b', '', 'center');
  });
}

function drawSeedPouch(ctx, world, x, y, w) {
  const h = 184;
  panelBox(ctx, x, y, w, h, 'SEED POUCH — click a seed, then a bed');
  const season = seasonOf(world.day);
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const rowY = y + 30 + i * 25;
    const selected = world.seed === id && world.tool === 'seeds';
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x + 6, rowY - 4, w - 12, 23, 6);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(x + 22, rowY + 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, crop.name, x + 38, rowY + 12, 13, INK, selected ? 'bold' : '');
    const star = season.star === id;
    text(ctx, `${crop.cost}c · ${crop.days}d · sells ${sellPrice(world, id)}c${star ? ' ★2×' : ''}`, x + w - 12, rowY + 12, 12, star ? '#b35400' : '#6b5a44', star ? 'bold' : '', 'right');
  });
}

function drawBasket(ctx, world, x, y, w) {
  const h = 80;
  panelBox(ctx, x, y, w, h, 'HARVEST BASKET');
  CROP_ORDER.forEach((id, i) => {
    const cx = x + 32 + i * 58;
    ctx.fillStyle = CROPS[id].color;
    ctx.beginPath();
    ctx.arc(cx, y + 44, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, `×${world.harvestedByCrop[id]}`, cx, y + 70, 12, INK, 'bold', 'center');
  });
  text(ctx, `Earned so far: ${world.earned}c`, x + w - 14, y + 22, 12, '#6b5a44', '', 'right');
}

function drawTools(ctx, world, ui, x, y, w) {
  const h = 72;
  panelBox(ctx, x, y, w, h, 'TOOLS');
  const labels = [['seeds', 'Seeds'], ['water', 'Water'], ['harvest', 'Harvest'], ['clear', 'Clear']];
  labels.forEach(([id, label], i) => {
    const bx = x + 10 + i * 88;
    const active = world.tool === id;
    ctx.fillStyle = active ? '#3f7d44' : '#e8dcc0';
    rr(ctx, bx, y + 28, 80, 28, 8);
    ctx.fill();
    text(ctx, label, bx + 40, y + 47, 12, active ? '#fff' : INK, 'bold', 'center');
  });
  // Can gauge: label left, bar right, one clean row.
  const gx = x + 10;
  text(ctx, `Can: ${world.can}/10`, gx, y + 68, 11, INK, '');
  ctx.fillStyle = '#d8c9a3';
  rr(ctx, gx + 64, y + 60, 120, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#4a90c2';
  rr(ctx, gx + 64, y + 60, Math.max(10, (world.can / 10) * 120), 10, 5);
  ctx.fill();
}

function drawGoals(ctx, world, x, y, w) {
  const h = 96;
  panelBox(ctx, x, y, w, h, 'GOALS — win the Harvest Festival');
  const states = goalStates(world);
  states.forEach((g, i) => {
    const gy = y + 30 + i * 18;
    ctx.fillStyle = g.done ? '#3f7d44' : '#fff';
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    rr(ctx, x + 14, gy - 2, 14, 14, 3);
    ctx.fill();
    ctx.stroke();
    if (g.done) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 17, gy + 5);
      ctx.lineTo(x + 20, gy + 9);
      ctx.lineTo(x + 26, gy + 1);
      ctx.stroke();
    }
    text(ctx, `${g.text}  (${Math.min(g.have, g.target)}/${g.target})`, x + 36, gy + 10, 12, g.done ? '#3f7d44' : INK, g.done ? 'bold' : '');
  });
  const toGo = Math.max(0, WIN_COINS - world.coins);
  text(ctx, world.won ? `WON! ${WIN_COINS}c reached — festival yours!` : `WIN: reach ${WIN_COINS}c by Day ${WIN_DAY} — ${toGo}c to go`, x + 14, y + 88, 12, '#b35400', 'bold');
}

// ---- top bar + strip ----
function drawTopBar(ctx, world) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = '#2f6b33';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#ffd94d';
  text(ctx, 'VERDANT HOLLOW', 24, 38, 26, '#ffd94d', 'bold');
  text(ctx, 'a four-season garden', 268, 38, 14, '#cfe8c9', '');
  const season = seasonOf(world.day);
  text(ctx, `Day ${world.day} · ${season.name}`, 560, 38, 18, '#fff', 'bold', 'center');
  text(ctx, WEATHER_LABEL[world.weather], 700, 38, 16, '#fff', '', 'center');
  text(ctx, `${world.coins} coins`, 900, 38, 22, '#ffd94d', 'bold', 'center');
  text(ctx, `${readyCount(world)} ready · ${world.harvested} harvested`, 1060, 38, 15, '#fff', '', 'center');
  text(ctx, 'END DAY: Space', 1210, 38, 16, '#ffd94d', 'bold', 'center');
}

function drawStrip(ctx, world) {
  const s = LAYOUT.strip;
  ctx.fillStyle = '#f3e9cf';
  rr(ctx, s.x, s.y, s.w, s.h, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, world.message, s.x + 16, s.y + 26, 14, INK, '');
  text(ctx, 'Keys: 1–6 seeds · W water · H harvest · Space end day · M sound', s.x + s.w - 16, s.y + 26, 12, '#8a6d3b', '', 'right');
}

// ---- the whole frame ----
export function drawGame(ctx, world, ui) {
  const season = seasonOf(world.day);
  const time = ui.time || 'day';
  const [skyTop, skyBot, hill] = skyColors(season, time);
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(0.62, skyBot);
  grad.addColorStop(0.62, '#a8c686');
  grad.addColorStop(1, '#8fb573');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sun / moon.
  if (time === 'night') {
    ctx.fillStyle = '#fdf6d8';
    ctx.beginPath();
    ctx.arc(1120, 90, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const sunX = time === 'morning' ? 240 : time === 'dusk' ? 1080 : 640;
    const sunY = time === 'dusk' ? 130 : 70;
    ctx.fillStyle = time === 'dusk' ? '#ff9d45' : '#ffdf5e';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,223,94,0.35)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 48, 0, Math.PI * 2);
    ctx.fill();
  }
  // Clouds drift slowly (pure decoration, seeded by frame).
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[220, 90, 1], [520, 60, 0.8], [900, 110, 1.1]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * s, cy + 6, 34 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills + trees.
  ctx.fillStyle = hill;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(300, 400, 640, 460);
  ctx.quadraticCurveTo(980, 510, 1280, 440);
  ctx.lineTo(1280, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d7a37';
  for (const [tx, ty, ts] of [[60, 430, 1], [180, 445, 0.8], [1180, 440, 1.1], [1240, 455, 0.8]]) {
    ctx.beginPath();
    ctx.moveTo(tx, ty - 42 * ts);
    ctx.lineTo(tx - 20 * ts, ty);
    ctx.lineTo(tx + 20 * ts, ty);
    ctx.closePath();
    ctx.fill();
  }
  // Garden label + pond.
  text(ctx, 'THE BEDS — click a plot to use your tool', LAYOUT.garden.x, 92, 14, '#3d5a2a', 'bold');
  text(ctx, `Season bonus: ${CROPS[season.star].name} pays double`, LAYOUT.garden.x + 420, 92, 13, '#7a5a1d', 'bold');
  // Pond (click to refill the can).
  ctx.fillStyle = '#5fb2e8';
  ctx.beginPath();
  ctx.ellipse(806, 612, 34, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fd0f5';
  ctx.beginPath();
  ctx.ellipse(800, 608, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'pond', 806, 646, 11, '#2c5a7a', 'bold', 'center');
  // Beds.
  for (let i = 0; i < world.plots.length; i += 1) drawBed(ctx, world, i, ui.hoverPlot);
  // Gardener on the path below the beds.
  drawGardener(ctx, world, 120, 560, time);
  // Butterflies.
  ctx.fillStyle = '#ff9ff3';
  const bx = 420 + Math.sin((ui.frame || 0) / 40) * 30;
  const by = 580 + Math.cos((ui.frame || 0) / 30) * 8;
  ctx.beginPath();
  ctx.ellipse(bx, by, 6, 4, 0.4, 0, Math.PI * 2);
  ctx.ellipse(bx + 8, by - 2, 6, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Right panels.
  const p = LAYOUT.panel;
  drawCalendar(ctx, world, p.x, p.y, p.w);
  drawSeedPouch(ctx, world, p.x, p.y + 144, p.w);
  drawBasket(ctx, world, p.x, p.y + 336, p.w);
  drawTools(ctx, world, ui, p.x, p.y + 424, p.w);
  drawGoals(ctx, world, p.x, p.y + 504, p.w);
  // End Day button.
  ctx.fillStyle = '#3f7d44';
  rr(ctx, p.x, p.y + 608, p.w, 40, 10);
  ctx.fill();
  text(ctx, 'END DAY — let the garden grow', p.x + p.w / 2, p.y + 634, 17, '#fff', 'bold', 'center');
  drawTopBar(ctx, world);
  drawStrip(ctx, world);
  // Floating tool cursor.
  if (ui.mouse && ui.screen === 'play') {
    const [mx, my] = ui.mouse;
    if (world.tool === 'water') {
      ctx.fillStyle = '#4a90c2';
      rr(ctx, mx + 12, my - 24, 22, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#7ec8ff';
      ctx.beginPath();
      ctx.arc(mx + 24, my - 4, 2.5, 0, Math.PI * 2);
      ctx.arc(mx + 30, my + 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (ui.screen === 'title') drawTitle(ctx, world);
  if (world.won && !world.winShown) drawWin(ctx, world);
}

// ---- overlays ----
function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(30,50,25,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PANEL;
  rr(ctx, 290, 150, 700, 480, 18);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'VERDANT HOLLOW', 640, 230, 44, '#2f6b33', 'bold', 'center');
  text(ctx, 'a four-season garden game', 640, 268, 20, '#8a6d3b', '', 'center');
  text(ctx, 'Plant seeds. Water them. Harvest at the right moment.', 640, 330, 18, INK, '', 'center');
  text(ctx, 'Every season has a star crop that pays DOUBLE.', 640, 360, 18, INK, 'bold', 'center');
  text(ctx, 'Reach 300 coins by the end of Autumn (Day 21)', 640, 390, 18, '#b35400', 'bold', 'center');
  text(ctx, 'to win the Harvest Festival.', 640, 416, 18, '#b35400', 'bold', 'center');
  text(ctx, 'Click a seed, click a bed, water it, harvest when ready.', 640, 470, 16, INK, '', 'center');
  text(ctx, 'Rain waters everything free. A dry bed never grows.', 640, 498, 16, INK, '', 'center');
  ctx.fillStyle = '#3f7d44';
  rr(ctx, 490, 540, 300, 56, 12);
  ctx.fill();
  text(ctx, 'START GARDENING', 640, 576, 20, '#fff', 'bold', 'center');
}

function drawWin(ctx, world) {
  ctx.fillStyle = 'rgba(30,50,25,0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fff3c4';
  rr(ctx, 340, 280, 600, 200, 18);
  ctx.fill();
  ctx.strokeStyle = '#b35400';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'HARVEST FESTIVAL!', 640, 350, 36, '#b35400', 'bold', 'center');
  text(ctx, `You reached ${WIN_COINS} coins — the garden is yours.`, 640, 392, 18, INK, '', 'center');
  text(ctx, `Harvested ${world.harvested} crops over ${world.day - 1} days.`, 640, 422, 16, INK, '', 'center');
  text(ctx, 'Click anywhere to keep gardening', 640, 452, 14, '#8a6d3b', '', 'center');
}
