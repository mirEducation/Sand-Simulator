export const SAND_COLORS_RGB = [
  [246, 215, 176], // #F6D7B0
  [236, 204, 162], // #ECCCA2
  [231, 196, 150], // #E7C496
  [225, 191, 146], // #E1BF92
];

export const SAND_COLORS_U32 = SAND_COLORS_RGB.map(
  ([r, g, b]) => ((0xFF << 24) | (b << 16) | (g << 8) | r) >>> 0
);

const MAX_VELOCITY = 10;

export function createGrid(width, height) {
  return {
    grid: new Uint8Array(width * height),
    velocity: new Uint8Array(width * height),
    moved: new Uint8Array(width * height),
    prevMoved: new Uint8Array(width * height),
    width,
    height,
    particleCount: 0,
  };
}

export function resizeGrid(old, newW, newH) {
  const s = createGrid(newW, newH);
  const mW = Math.min(old.width, newW);
  const mH = Math.min(old.height, newH);
  let count = 0;
  for (let y = 0; y < mH; y++) {
    const oldRow = y * old.width;
    const newRow = y * newW;
    for (let x = 0; x < mW; x++) {
      const v = old.grid[oldRow + x];
      if (v) {
        s.grid[newRow + x] = v;
        s.velocity[newRow + x] = old.velocity[oldRow + x];
        count++;
      }
    }
  }
  s.particleCount = count;
  return s;
}

export function clearGrid(state) {
  state.grid.fill(0);
  state.velocity.fill(0);
  state.moved.fill(0);
  state.prevMoved.fill(0);
  state.particleCount = 0;
}

export function simulate(state) {
  const { grid, velocity, moved, prevMoved, width, height } = state;
  const impacts = [];

  prevMoved.set(moved);
  moved.fill(0);

  for (let y = height - 2; y >= 0; y--) {
    const ltr = Math.random() > 0.5;
    const sx = ltr ? 0 : width - 1;
    const ex = ltr ? width : -1;
    const step = ltr ? 1 : -1;

    for (let x = sx; x !== ex; x += step) {
      const idx = y * width + x;
      const cell = grid[idx];
      if (cell === 0 || moved[idx]) continue;

      const vel = velocity[idx] || 1;
      let curX = x, curY = y, curIdx = idx;
      let didMove = false;

      for (let s = 0; s < vel; s++) {
        if (curY + 1 >= height) break;

        const nextRow = (curY + 1) * width;
        const belowIdx = nextRow + curX;

        if (grid[belowIdx] === 0) {
          grid[belowIdx] = cell;
          grid[curIdx] = 0;
          curIdx = belowIdx;
          curY++;
          didMove = true;
          continue;
        }

        const leftFirst = Math.random() > 0.5;
        const d1 = leftFirst ? -1 : 1;
        const d2 = leftFirst ? 1 : -1;

        const nx1 = curX + d1;
        if (nx1 >= 0 && nx1 < width && grid[nextRow + nx1] === 0) {
          grid[nextRow + nx1] = cell;
          grid[curIdx] = 0;
          curIdx = nextRow + nx1;
          curX = nx1;
          curY++;
          didMove = true;
          continue;
        }

        const nx2 = curX + d2;
        if (nx2 >= 0 && nx2 < width && grid[nextRow + nx2] === 0) {
          grid[nextRow + nx2] = cell;
          grid[curIdx] = 0;
          curIdx = nextRow + nx2;
          curX = nx2;
          curY++;
          didMove = true;
          continue;
        }

        break;
      }

      if (didMove) {
        moved[curIdx] = 1;
        velocity[curIdx] = Math.min(vel + 1, MAX_VELOCITY);
        if (curIdx !== idx) velocity[idx] = 0;
      } else {
        if (prevMoved[idx]) {
          impacts.push(curX, curY, cell - 1);
        }
        velocity[idx] = 1;
      }
    }
  }

  return impacts;
}

export function spawnSand(state, cx, cy, radius, spawnRate) {
  const { grid, velocity, width, height } = state;
  const r = Math.ceil(radius);
  const r2 = radius * radius;
  const minX = Math.max(0, Math.floor(cx - r));
  const maxX = Math.min(width - 1, Math.ceil(cx + r));
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(height - 1, Math.ceil(cy + r));

  for (let y = minY; y <= maxY; y++) {
    const rowBase = y * width;
    const dy = y - cy;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const idx = rowBase + x;
      if (grid[idx] !== 0) continue;
      const prob = (1 - d2 / r2) * spawnRate;
      if (Math.random() < prob) {
        grid[idx] = ((Math.random() * 4) | 0) + 1;
        velocity[idx] = 1;
        state.particleCount++;
      }
    }
  }
}

export function deleteSand(state, cx, cy, radius) {
  const { grid, velocity, width, height } = state;
  const r = Math.ceil(radius);
  const r2 = radius * radius;
  const minX = Math.max(0, Math.floor(cx - r));
  const maxX = Math.min(width - 1, Math.ceil(cx + r));
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(height - 1, Math.ceil(cy + r));

  for (let y = minY; y <= maxY; y++) {
    const rowBase = y * width;
    const dy = y - cy;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      if (dx * dx + dy * dy > r2) continue;
      const idx = rowBase + x;
      if (grid[idx] !== 0) {
        grid[idx] = 0;
        velocity[idx] = 0;
        state.particleCount--;
      }
    }
  }
}
