export function createInputState() {
  return {
    mouseX: 0,
    mouseY: 0,
    leftDown: false,
    rightDown: false,
    targetRadius: 40,
    clearRequested: false,
    pauseToggled: false,
  };
}

export function initInput(canvas, state) {
  let lastPinchDist = 0;

  canvas.addEventListener('mousemove', (e) => {
    state.mouseX = e.clientX;
    state.mouseY = e.clientY;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) state.leftDown = true;
    if (e.button === 2) state.rightDown = true;
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) state.leftDown = false;
    if (e.button === 2) state.rightDown = false;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 30;
    if (e.deltaMode === 2) delta *= 300;
    state.targetRadius = Math.max(10, Math.min(150, state.targetRadius - delta * 0.1));
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C') state.clearRequested = true;
    if (e.key === ' ') {
      e.preventDefault();
      state.pauseToggled = true;
    }
  });

  window.addEventListener('blur', () => {
    state.leftDown = false;
    state.rightDown = false;
  });

  // Touch support
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (e.touches.length === 1) {
      state.leftDown = true;
      state.rightDown = false;
      state.mouseX = e.touches[0].clientX;
      state.mouseY = e.touches[0].clientY;
    } else if (e.touches.length >= 2) {
      state.leftDown = false;
      state.rightDown = true;
      state.mouseX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      state.mouseY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      lastPinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1) {
      state.mouseX = e.touches[0].clientX;
      state.mouseY = e.touches[0].clientY;
    } else if (e.touches.length >= 2) {
      state.mouseX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      state.mouseY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      state.targetRadius = Math.max(10, Math.min(150, state.targetRadius + (dist - lastPinchDist) * 0.3));
      lastPinchDist = dist;
    }
  }, { passive: false });

  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (e.touches.length === 0) {
      state.leftDown = false;
      state.rightDown = false;
    } else if (e.touches.length === 1) {
      state.rightDown = false;
      state.leftDown = true;
      state.mouseX = e.touches[0].clientX;
      state.mouseY = e.touches[0].clientY;
    }
  }, { passive: false });
}
