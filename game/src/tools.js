// tools.js — the build/spawn toolbar of Tumbang Works.
// Eight tools, grid snap, rotate, delete and undo. The toolbar is drawn by
// render.js; this file owns which tool is active and what a click builds.
import { makeAnchor, makeBall, makeBeam, makeBomb, makePlank, makeRope, makeSpring, makeWheel, removeBody } from './world.js';
import { playClick, playPop } from './audio.js';

export const TOOL_BEAM = 'beam';
export const TOOL_PLANK = 'plank';
export const TOOL_BALL = 'ball';
export const TOOL_WHEEL = 'wheel';
export const TOOL_SPRING = 'spring';
export const TOOL_ROPE = 'rope';
export const TOOL_BOMB = 'bomb';
export const TOOL_ANCHOR = 'anchor';
export const TOOL_GRAB = 'grab';
export const TOOL_DELETE = 'delete';

export const GRID = 20;

/** The toolbar: every tool with its key, label and colour. */
export function listTools() {
  return [
    { id: TOOL_BEAM, key: '1', label: 'Beam', colour: '#b5773a' },
    { id: TOOL_PLANK, key: '2', label: 'Plank', colour: '#c98f4e' },
    { id: TOOL_WHEEL, key: '3', label: 'Wheel', colour: '#3a3f4a' },
    { id: TOOL_BALL, key: '4', label: 'Ball', colour: '#c0392b' },
    { id: TOOL_SPRING, key: '5', label: 'Spring', colour: '#7d8aa0' },
    { id: TOOL_ROPE, key: '6', label: 'Rope', colour: '#8a6d3b' },
    { id: TOOL_BOMB, key: '7', label: 'Bomb', colour: '#222222' },
    { id: TOOL_ANCHOR, key: '8', label: 'Anchor', colour: '#5b7a4a' },
    { id: TOOL_GRAB, key: 'G', label: 'Grab', colour: '#4a6a8a' },
    { id: TOOL_DELETE, key: 'X', label: 'Delete', colour: '#8a2f2f' },
  ];
}

/** Fresh toolbar state: beam selected, angle 0, empty undo stack. */
export function createTools() {
  return {
    active: TOOL_BEAM,
    angle: 0,
    undoStack: [],
    springStart: null,
    ropeStart: null,
  };
}

/** Switch the active tool. */
export function selectTool(tools, id) {
  tools.active = id;
  tools.springStart = null;
  tools.ropeStart = null;
  playClick();
}

/** Rotate the placement angle by 15 degrees. */
export function rotateTool(tools) {
  tools.angle = (tools.angle + Math.PI / 12) % (Math.PI * 2);
  playClick();
}

/** Push a body onto the undo stack so C / Ctrl-Z can take it back. */
export function pushUndo(tools, body) {
  tools.undoStack.push(body);
  if (tools.undoStack.length > 40) tools.undoStack.shift();
}

/** Undo the last placed body. */
export function undoLast(world, tools) {
  const body = tools.undoStack.pop();
  if (!body) return false;
  removeBody(world, body);
  world.partsUsed = Math.max(0, world.partsUsed - 1);
  playClick();
  return true;
}

/** Find the body whose nearest point is within `radius` of (x, y). */
export function bodyAt(world, x, y, radius) {
  let best = null;
  let bestD = radius;
  for (const body of world.bodies) {
    for (const p of body.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = body;
      }
    }
  }
  return best;
}

/** Place the active tool at (x, y). Two-click tools (spring, rope) need two taps. */
export function placeTool(world, tools, x, y) {
  const level = world.levelId;
  const budget = level === 'sandbox' ? 999 : 12;
  if (world.partsUsed >= budget && tools.active !== TOOL_DELETE && tools.active !== TOOL_GRAB) return null;
  let body = null;
  switch (tools.active) {
    case TOOL_BEAM:
      body = makeBeam(world, x, y, 120, tools.angle, 'wood');
      break;
    case TOOL_PLANK:
      body = makePlank(world, x, y, 140, 16, tools.angle, 'wood');
      break;
    case TOOL_WHEEL:
      body = makeWheel(world, x, y, 26);
      break;
    case TOOL_BALL:
      if (world.ballsLeft <= 0) return null;
      world.ballsLeft -= 1;
      body = makeBall(world, x, y, 20, 'rubber');
      break;
    case TOOL_SPRING:
      if (!tools.springStart) {
        tools.springStart = { x, y };
        playClick();
        return 'spring-start';
      }
      body = makeSpring(world, tools.springStart.x, tools.springStart.y, x, y);
      tools.springStart = null;
      break;
    case TOOL_ROPE:
      if (!tools.ropeStart) {
        tools.ropeStart = { x, y };
        playClick();
        return 'rope-start';
      }
      body = makeRope(world, tools.ropeStart.x, tools.ropeStart.y, x, y, 10);
      tools.ropeStart = null;
      break;
    case TOOL_BOMB:
      body = makeBomb(world, x, y);
      break;
    case TOOL_ANCHOR:
      body = makeAnchor(world, x, y);
      break;
    case TOOL_DELETE: {
      const hit = bodyAt(world, x, y, 30);
      if (hit) {
        removeBody(world, hit);
        world.partsUsed = Math.max(0, world.partsUsed - 1);
        playClick();
      }
      return hit;
    }
    case TOOL_GRAB:
      return null;
    default:
      return null;
  }
  if (body) {
    world.partsUsed += 1;
    pushUndo(tools, body);
    playPop();
  }
  return body;
}
