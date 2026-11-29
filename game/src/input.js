// input.js — mouse and keyboard for Tumbang Works.
// The mouse places parts, drags bodies and grabs the world; the keyboard
// switches tools, undoes, clears and pauses. All coordinates are canvas pixels.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_UNDO = 'undo';
export const ACTION_CLEAR = 'clear';
export const ACTION_DELETE = 'delete';
export const ACTION_ROTATE = 'rotate';
export const ACTION_MUTE = 'mute';
export const ACTION_LEVEL = 'level';

/** Track the mouse position, buttons and the keys held down. */
export function createInput(canvas, onAction) {
  const input = {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mouseDownX: 0,
    mouseDownY: 0,
    mouseMoved: false,
    dragBody: null,
    dragPoint: null,
    keys: {},
    onAction: onAction || (() => {}),
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    if (Math.abs(p.x - input.mouseX) > 1 || Math.abs(p.y - input.mouseY) > 1) input.mouseMoved = true;
    input.mouseX = p.x;
    input.mouseY = p.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    input.mouseDown = true;
    input.mouseDownX = p.x;
    input.mouseDownY = p.y;
    input.mouseX = p.x;
    input.mouseY = p.y;
  });

  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    input.dragBody = null;
    input.dragPoint = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys[event.key.toLowerCase()] = true;
    const k = event.key.toLowerCase();
    if (k === ' ' || k === 'enter') input.onAction(ACTION_CONFIRM);
    if (k === 'p' || k === 'escape') input.onAction(ACTION_PAUSE);
    if (k === 'z' && (event.ctrlKey || event.metaKey)) input.onAction(ACTION_UNDO);
    if (k === 'c') input.onAction(ACTION_CLEAR);
    if (k === 'delete' || k === 'backspace') input.onAction(ACTION_DELETE);
    if (k === 'r') input.onAction(ACTION_ROTATE);
    if (k === 'm') input.onAction(ACTION_MUTE);
    if (k === 'l') input.onAction(ACTION_LEVEL);
    if (k >= '1' && k <= '8') input.onAction('tool' + k);
  });

  window.addEventListener('keyup', (event) => {
    input.keys[event.key.toLowerCase()] = false;
  });

  return input;
}

/** True while the named key is held. */
export function keyHeld(input, key) {
  return !!input.keys[key.toLowerCase()];
}

/** The mouse position snapped to the build grid. */
export function snappedMouse(input, grid) {
  return {
    x: Math.round(input.mouseX / grid) * grid,
    y: Math.round(input.mouseY / grid) * grid,
  };
}
