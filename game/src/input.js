// Keyboard and mouse input: one shared state the loop reads each step.
// Space shoots, P passes, Shift sprints, Enter starts, R restarts.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    shoot: false, // held
    shootPressed: false, // edge, consumed by the loop
    passPressed: false, // edge, consumed by the loop
    startPressed: false, // edge, consumed by the loop
    restartPressed: false, // edge, consumed by the loop
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Space: 'shoot',
};

export function attachInput(input, target) {
  target.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      if (field === 'shoot' && !input.shoot) input.shootPressed = true;
      input[field] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyP' && !event.repeat) input.passPressed = true;
    if (event.code === 'Enter' && !event.repeat) input.startPressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartPressed = true;
  });
  target.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });
  target.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.sprint = input.shoot = false;
  });
  target.addEventListener('mousemove', (event) => {
    input.mouseX = event.clientX;
    input.mouseY = event.clientY;
  });
  target.addEventListener('mousedown', () => {
    input.mouseDown = true;
  });
  target.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
}

/** Movement axis from the held keys, normalised. */
export function moveAxis(input) {
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(x, y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

export function consumeEdges(input) {
  input.shootPressed = false;
  input.passPressed = false;
  input.startPressed = false;
  input.restartPressed = false;
}
