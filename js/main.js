import { createGrid, resizeGrid, clearGrid, simulate, spawnSand, deleteSand } from './simulation.js';
import { createDustSystem, spawnDust, updateDust } from './particles.js';
import { initRenderer, setupBackground, renderFrame, drawFPSGraph, drawInstructions } from './renderer.js';
import { createCursorState, updateCursor, drawCursor } from './cursor.js';
import { createInputState, initInput } from './input.js';

const SPAWN_RATE = 0.05;
const FPS_THROTTLE = 50;
const FPS_STOP = 30;

let canvas, renderer, gridState, dustSystem, cursorState, inputState;
let bgImage = null;
let paused = false;
let lastTime = 0;
let currentFPS = 60;

async function init() {
  canvas = document.getElementById('canvas');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  renderer = initRenderer(canvas);
  gridState = createGrid(canvas.width, canvas.height);
  dustSystem = createDustSystem();
  cursorState = createCursorState();
  inputState = createInputState();

  initInput(canvas, inputState);

  try {
    bgImage = await loadImage('assets/background.png');
  } catch {
    bgImage = null;
  }
  setupBackground(renderer, bgImage);

  window.addEventListener('resize', onResize);

  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function onResize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  gridState = resizeGrid(gridState, canvas.width, canvas.height);
  setupBackground(renderer, bgImage);
}

function loop(time) {
  requestAnimationFrame(loop);

  const dt = time - lastTime;
  lastTime = time;
  currentFPS = dt > 0 ? 1000 / dt : 60;

  renderer.fpsHistory[renderer.fpsIdx] = currentFPS;
  renderer.fpsIdx = (renderer.fpsIdx + 1) % renderer.fpsHistory.length;

  if (inputState.clearRequested) {
    clearGrid(gridState);
    inputState.clearRequested = false;
  }
  if (inputState.pauseToggled) {
    paused = !paused;
    inputState.pauseToggled = false;
  }

  updateCursor(cursorState, inputState);

  if (inputState.leftDown) {
    let rate = SPAWN_RATE;
    if (currentFPS < FPS_THROTTLE) rate *= 0.5;
    if (currentFPS < FPS_STOP) rate = 0;
    if (rate > 0) {
      spawnSand(gridState, cursorState.x, cursorState.y, cursorState.radius, rate);
    }
  }
  if (inputState.rightDown) {
    deleteSand(gridState, cursorState.x, cursorState.y, cursorState.radius);
  }

  if (!paused) {
    const impacts = simulate(gridState);

    for (let i = 0; i < impacts.length; i += 3) {
      spawnDust(dustSystem, impacts[i], impacts[i + 1], impacts[i + 2]);
    }

    updateDust(dustSystem);
  }

  renderFrame(renderer, gridState, dustSystem);
  drawCursor(renderer.ctx, cursorState, canvas);
  drawFPSGraph(renderer.ctx, renderer.fpsHistory, renderer.fpsIdx, currentFPS, canvas.width);
  drawInstructions(renderer.ctx);
}

init();
