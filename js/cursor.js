export function createCursorState() {
  return {
    x: 0,
    y: 0,
    radius: 40,
    spawnTint: 0,
    deleteTint: 0,
  };
}

export function updateCursor(cursor, input) {
  cursor.x += (input.mouseX - cursor.x) * 0.3;
  cursor.y += (input.mouseY - cursor.y) * 0.3;
  cursor.radius += (input.targetRadius - cursor.radius) * 0.2;

  if (input.leftDown) {
    cursor.spawnTint += (1 - cursor.spawnTint) * 0.2;
  } else {
    cursor.spawnTint *= 0.85;
  }

  if (input.rightDown) {
    cursor.deleteTint += (1 - cursor.deleteTint) * 0.2;
  } else {
    cursor.deleteTint *= 0.85;
  }
}

export function drawCursor(ctx, cursor, canvas) {
  const { x: cx, y: cy, radius: r } = cursor;
  if (r <= 0) return;

  // Phase 1: Magnification + glass fill (clipped to cursor circle)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const scale = 1.05;
  const sr = r / scale;
  ctx.drawImage(
    canvas,
    cx - sr, cy - sr, sr * 2, sr * 2,
    cx - r, cy - r, r * 2, r * 2
  );

  const glass = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  glass.addColorStop(0, 'rgba(255,255,255,0.13)');
  glass.addColorStop(0.7, 'rgba(255,255,255,0.06)');
  glass.addColorStop(1, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  if (cursor.spawnTint > 0.01) {
    ctx.fillStyle = `rgba(255, 200, 100, ${(cursor.spawnTint * 0.1).toFixed(3)})`;
    ctx.fill();
  }
  if (cursor.deleteTint > 0.01) {
    ctx.fillStyle = `rgba(100, 180, 255, ${(cursor.deleteTint * 0.1).toFixed(3)})`;
    ctx.fill();
  }

  // Inner highlight (top-center light reflection)
  const hly = cy - r * 0.3;
  const hl = ctx.createRadialGradient(cx, hly, 0, cx, hly, r * 0.65);
  hl.addColorStop(0, 'rgba(255,255,255,0.18)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Phase 2: Iridescent border ring
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.1)';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);

  let borderStyle;
  if (typeof ctx.createConicGradient === 'function') {
    const border = ctx.createConicGradient(0, cx, cy);
    border.addColorStop(0, 'rgba(255, 180, 180, 0.3)');
    border.addColorStop(0.18, 'rgba(255, 230, 190, 0.22)');
    border.addColorStop(0.35, 'rgba(220, 255, 210, 0.22)');
    border.addColorStop(0.55, 'rgba(190, 220, 255, 0.25)');
    border.addColorStop(0.75, 'rgba(220, 190, 255, 0.28)');
    border.addColorStop(1, 'rgba(255, 180, 180, 0.3)');
    borderStyle = border;
  } else {
    borderStyle = 'rgba(255, 255, 255, 0.22)';
  }

  ctx.strokeStyle = borderStyle;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.restore();
}
