// Verdant Hollow — entry point: the loop, the screens, the wiring.
// `?shot=cover|harvest|autumn|winter` stages a deterministic scene for a
// screenshot (one frozen frame, no animation); without it the game opens on
// its title screen and plays with mouse and keyboard.
import { CANVAS_H, CANVAS_W } from './config.js';
import { isMuted, playSound, setMuted } from './audio.js';
import { handleClick, handleKey } from './input.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { newWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const world = newWorld();
const ui = { screen: 'title', time: 'day', frame: 0, hoverPlot: -1, mouse: null };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot mode: stage the scene, freeze the frame, draw once.
  const staged = stageShot(shot, world);
  ui.screen = staged.screen;
  ui.time = staged.time;
  ui.frame = 0;
  drawGame(ctx, world, ui);
  document.title = `Verdant Hollow — ${shot}`;
} else {
  // Play mode: the loop, input, and a status line for screen readers.
  const status = document.getElementById('status');
  const sfx = (name) => playSound(name);

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * CANVAS_W,
      ((event.clientY - rect.top) / rect.height) * CANVAS_H,
    ];
  }

  canvas.addEventListener('click', (event) => {
    const [x, y] = toGameCoords(event);
    handleClick(world, ui, x, y, sfx);
  });
  canvas.addEventListener('mousemove', (event) => {
    const [x, y] = toGameCoords(event);
    ui.mouse = [x, y];
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouse = null;
    ui.hoverPlot = -1;
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      setMuted(!isMuted());
      world.message = isMuted() ? 'Sound off.' : 'Sound on.';
      return;
    }
    handleKey(world, ui, event.key, sfx);
  });

  function frame() {
    ui.frame += 1;
    drawGame(ctx, world, ui);
    if (status) status.textContent = world.message;
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}

// Exposed for the screenshot tooling and for debugging in the console.
window.__verdant = { world, ui };
