// Keyboard + mouse input. Arrows/WASD drive, Space nitro, P pause,
// R restart, Enter start, M mute, click the on-screen buttons.
export function createInput() {
  const keys = new Set();
  const state = {
    up: false, down: false, left: false, right: false, nitro: false,
    pressed: new Set(), mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  };
  const codeMap = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'nitro',
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    keys.add(e.code);
    if (codeMap[e.code]) state[codeMap[e.code]] = true;
    state.pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (codeMap[e.code]) state[codeMap[e.code]] = false;
  });
  window.addEventListener('blur', () => { keys.clear(); state.up = state.down = state.left = state.right = state.nitro = false; });
  window.addEventListener('mousemove', (e) => { state.mouse.x = e.clientX; state.mouse.y = e.clientY; });
  window.addEventListener('mousedown', (e) => {
    state.mouse.clicked = true; state.mouse.clickX = e.clientX; state.mouse.clickY = e.clientY;
  });
  return {
    state,
    consume(code) {
      if (state.pressed.has(code)) { state.pressed.delete(code); return true; }
      return false;
    },
    endFrame() { state.pressed.clear(); state.mouse.clicked = false; },
  };
}
