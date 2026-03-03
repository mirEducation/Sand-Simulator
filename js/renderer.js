import { SAND_COLORS_U32, SAND_COLORS_RGB } from './simulation.js';
import { renderDust } from './particles.js';

const CARDINAL_ALPHA = 102; // ~40%
const DIAGONAL_ALPHA = 38;  // ~15%

export function initRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    ctx,
    canvas,
    bgBuf32: null,
    buf32: null,
    frameImgData: null,
    fpsHistory: new Float32Array(120),
    fpsIdx: 0,
  };
}

export function setupBackground(state, bgImage) {
  const { canvas, ctx } = state;
  const w = canvas.width;
  const h = canvas.height;

  const osc = document.createElement('canvas');
  osc.width = w;
  osc.height = h;
  const octx = osc.getContext('2d', { willReadFrequently: true });

  if (bgImage) {
    const imgAspect = bgImage.width / bgImage.height;
    const canvasAspect = w / h;
    let sx, sy, sw, sh;
    if (imgAspect > canvasAspect) {
      sh = bgImage.height;
      sw = sh * canvasAspect;
      sy = 0;
      sx = (bgImage.width - sw) / 2;
    } else {
      sw = bgImage.width;
      sh = sw / canvasAspect;
      sx = 0;
      sy = (bgImage.height - sh) / 2;
    }
    octx.drawImage(bgImage, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    const grad = octx.createRadialGradient(w * 0.3, h * 0.7, 0, w * 0.5, h * 0.5, Math.max(w, h));
    grad.addColorStop(0, '#1a3a4a');
    grad.addColorStop(1, '#0a0a14');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, w, h);
  }

  const bgData = octx.getImageData(0, 0, w, h);
  state.bgBuf32 = new Uint32Array(bgData.data.buffer);
  state.frameImgData = ctx.createImageData(w, h);
  state.buf32 = new Uint32Array(state.frameImgData.data.buffer);
}

function blendPixel(buf32, idx, sr, sg, sb, alpha) {
  const bg = buf32[idx];
  const ia = 256 - alpha;
  const r = ((bg & 0xFF) * ia + sr * alpha) >> 8;
  const g = (((bg >> 8) & 0xFF) * ia + sg * alpha) >> 8;
  const b = (((bg >> 16) & 0xFF) * ia + sb * alpha) >> 8;
  buf32[idx] = (r | (g << 8) | (b << 16) | 0xFF000000) >>> 0;
}

export function renderFrame(rState, gridState, dustSystem) {
  const { ctx, buf32, bgBuf32, frameImgData } = rState;
  const { grid, width: w, height: h } = gridState;

  buf32.set(bgBuf32);

  for (let y = 0; y < h; y++) {
    const rowBase = y * w;
    for (let x = 0; x < w; x++) {
      const idx = rowBase + x;
      const cell = grid[idx];
      if (cell === 0) continue;

      const ci = cell - 1;
      buf32[idx] = SAND_COLORS_U32[ci];

      const sr = SAND_COLORS_RGB[ci][0];
      const sg = SAND_COLORS_RGB[ci][1];
      const sb = SAND_COLORS_RGB[ci][2];

      // Cardinal soft-dot halo (only into empty neighbors)
      if (y > 0 && grid[idx - w] === 0)
        blendPixel(buf32, idx - w, sr, sg, sb, CARDINAL_ALPHA);
      if (y < h - 1 && grid[idx + w] === 0)
        blendPixel(buf32, idx + w, sr, sg, sb, CARDINAL_ALPHA);
      if (x > 0 && grid[idx - 1] === 0)
        blendPixel(buf32, idx - 1, sr, sg, sb, CARDINAL_ALPHA);
      if (x < w - 1 && grid[idx + 1] === 0)
        blendPixel(buf32, idx + 1, sr, sg, sb, CARDINAL_ALPHA);

      // Diagonal soft-dot halo
      if (y > 0 && x > 0 && grid[idx - w - 1] === 0)
        blendPixel(buf32, idx - w - 1, sr, sg, sb, DIAGONAL_ALPHA);
      if (y > 0 && x < w - 1 && grid[idx - w + 1] === 0)
        blendPixel(buf32, idx - w + 1, sr, sg, sb, DIAGONAL_ALPHA);
      if (y < h - 1 && x > 0 && grid[idx + w - 1] === 0)
        blendPixel(buf32, idx + w - 1, sr, sg, sb, DIAGONAL_ALPHA);
      if (y < h - 1 && x < w - 1 && grid[idx + w + 1] === 0)
        blendPixel(buf32, idx + w + 1, sr, sg, sb, DIAGONAL_ALPHA);
    }
  }

  renderDust(dustSystem, buf32, w, h, SAND_COLORS_U32);

  ctx.putImageData(frameImgData, 0, 0);
}

export function drawFPSGraph(ctx, fpsHistory, fpsIdx, fps, canvasW) {
  const gw = 120, gh = 40;
  const gx = canvasW - gw - 10, gy = 10;
  const len = fpsHistory.length;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(gx, gy, gw, gh, 6);
  ctx.fill();

  ctx.beginPath();
  let started = false;
  for (let i = 0; i < len; i++) {
    const fi = (fpsIdx + i) % len;
    const v = Math.min(fpsHistory[fi], 75);
    const px = gx + 4 + ((i / len) * (gw - 8));
    const py = gy + gh - 4 - (v / 75) * (gh - 12);
    if (!started) { ctx.moveTo(px, py); started = true; }
    else ctx.lineTo(px, py);
  }

  const color = fps >= 50 ? 'rgba(100,255,150,0.8)'
    : fps >= 30 ? 'rgba(255,220,80,0.8)'
    : 'rgba(255,80,80,0.8)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '600 11px ui-monospace, "SF Mono", monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(`${Math.round(fps)} FPS`, gx + 6, gy + 4);
}

const INSTRUCTIONS = [
  'Left Click to spawn sand',
  'Right Click to delete sand',
  'Scroll to change size',
  'Press C to clear',
  'Press SPACE to pause',
];

export function drawInstructions(ctx) {
  ctx.font = '12px -apple-system, "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < INSTRUCTIONS.length; i++) {
    ctx.fillText(INSTRUCTIONS[i], 14, 14 + i * 20);
  }
}
