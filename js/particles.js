const MAX_DUST = 500;

export function createDustSystem() {
  return {
    x: new Float32Array(MAX_DUST),
    y: new Float32Array(MAX_DUST),
    vx: new Float32Array(MAX_DUST),
    vy: new Float32Array(MAX_DUST),
    life: new Float32Array(MAX_DUST),
    colorIdx: new Uint8Array(MAX_DUST),
    head: 0,
  };
}

export function spawnDust(sys, px, py, colorIndex) {
  const count = 2 + ((Math.random() * 2) | 0); // 2-3
  for (let i = 0; i < count; i++) {
    const idx = sys.head;
    sys.x[idx] = px;
    sys.y[idx] = py;
    sys.vx[idx] = (Math.random() - 0.5) * 1.5;
    sys.vy[idx] = -(Math.random() * 1.0 + 0.3);
    sys.life[idx] = 10;
    sys.colorIdx[idx] = colorIndex;
    sys.head = (sys.head + 1) % MAX_DUST;
  }
}

export function updateDust(sys) {
  for (let i = 0; i < MAX_DUST; i++) {
    if (sys.life[i] <= 0) continue;
    sys.x[i] += sys.vx[i];
    sys.y[i] += sys.vy[i];
    sys.vy[i] += 0.02;
    sys.life[i]--;
  }
}

export function renderDust(sys, buf32, width, height, sandColorsU32) {
  for (let i = 0; i < MAX_DUST; i++) {
    if (sys.life[i] <= 0) continue;
    const px = Math.round(sys.x[i]);
    const py = Math.round(sys.y[i]);
    if (px < 0 || px >= width || py < 0 || py >= height) continue;

    const alpha = sys.life[i] / 10;
    const sc = sandColorsU32[sys.colorIdx[i]];
    const sr = sc & 0xFF;
    const sg = (sc >> 8) & 0xFF;
    const sb = (sc >> 16) & 0xFF;

    const pidx = py * width + px;
    const bg = buf32[pidx];
    const bgr = bg & 0xFF;
    const bgg = (bg >> 8) & 0xFF;
    const bgb = (bg >> 16) & 0xFF;

    const a = (alpha * 256) | 0;
    const ia = 256 - a;
    buf32[pidx] = (
      ((bgr * ia + sr * a) >> 8) |
      (((bgg * ia + sg * a) >> 8) << 8) |
      (((bgb * ia + sb * a) >> 8) << 16) |
      0xFF000000
    ) >>> 0;
  }
}
