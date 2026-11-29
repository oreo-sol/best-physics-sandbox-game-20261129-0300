// main.js — boot and the one loop of Tumbang Works.
// Input is read every frame, the world advances in fixed 1/60 s steps, and
// the renderer paints what is there. Screens: title, play, paused, win.
// ?shot=start|build|collapse|flight stages that scene instead of running the
// loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createPhysicsWorld, pointSpeed, stepWorld } from './physics.js';
import { checkWin, findLevel, listLevels, setupLevel } from './levels.js';
import { createInput, snappedMouse } from './input.js';
import { createRenderer, drawFrame, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createTools, listTools, placeTool, rotateTool, selectTool, undoLast, TOOL_DELETE, TOOL_GRAB } from './tools.js';
import { ensureAudio, playBoom, playCrack, playThud, playWin, toggleMute } from './audio.js';
import { stageShot } from './shots.js';
import { spawnDebris } from './world.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const world = createPhysicsWorld(FIELD.width, FIELD.height);
const tools = createTools();
const toolList = listTools();
let levelIndex = 0;
let level = listLevels()[levelIndex];
let screen = SCREEN_TITLE;
let time = 0;
let last = performance.now();
let acc = 0;

setupLevel(world, level.id);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

let best = readBest();

/** A joint snapped: dust, a crack sound and a shake. */
function onBreak(constraint, strain) {
  const mid = { x: (constraint.a.x + constraint.b.x) / 2, y: (constraint.a.y + constraint.b.y) / 2 };
  spawnDebris(world, mid.x, mid.y, 6, '#8a5426');
  playCrack();
  world.shake = Math.max(world.shake, 4);
}

/** A hard impact: thud, dust, and slow-mo when a big collapse starts. */
function onImpact(a, b, amount) {
  if (amount < 10) return;
  const hard = Math.min(1, amount / 60);
  playThud(hard);
  if (amount > 60 && world.debris.length < 40) {
    world.shake = Math.max(world.shake, 6);
    world.slowmo = 0.35;
    setTimeout(() => { world.slowmo = 1; }, 450);
    spawnDebris(world, a.x, a.y, 6, '#c9a06a');
  }
}

/** One fixed physics step, with bomb fuses ticking down. */
function step(dt) {
  stepWorld(world, dt, onBreak, onImpact);
  for (const body of [...world.bodies]) {
    if (body.kind === 'bomb' && !body.exploded) {
      body.fuse -= dt;
      const speed = pointSpeed(body.points[0]);
      if (body.fuse <= 0 || speed > 900) {
        body.exploded = true;
        const c = body.centre();
        playBoom();
        world.shake = 18;
        spawnDebris(world, c.x, c.y, 30, '#555');
        spawnDebris(world, c.x, c.y, 16, '#ffdd55');
        for (const p of world.points) {
          if (p === body.points[0]) continue;
          const dx = p.x - c.x;
          const dy = p.y - c.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 220) {
            const push = (220 - d) / d * 14;
            p.px -= (dx / d) * push;
            p.py -= (dy / d) * push;
          }
        }
      }
    }
  }
  // Debris fades.
  for (const p of world.debris) p.life = (p.life || 0.9) - dt * 0.8;
  world.debris = world.debris.filter((p) => (p.life || 0) > 0);
  if (checkWin(world)) {
    screen = SCREEN_WIN;
    playWin();
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
  }
}

/** The mouse click: toolbar first, then place / grab / delete in the yard. */
function handleClick(x, y) {
  ensureAudio();
  // Toolbar strip at the bottom.
  if (y > FIELD.height - 64) {
    const bw = 104;
    const gap = 8;
    const total = toolList.length * (bw + gap) - gap;
    let tx = (FIELD.width - total) / 2;
    for (const tool of toolList) {
      if (x >= tx && x <= tx + bw) {
        selectTool(tools, tool.id);
        return;
      }
      tx += bw + gap;
    }
    return;
  }
  if (screen === SCREEN_TITLE) return;
  const snap = { x: Math.round(x / 20) * 20, y: Math.round(y / 20) * 20 };
  if (tools.active === TOOL_GRAB) return;
  placeTool(world, tools, snap.x, snap.y);
}

/** Keyboard and button actions from input.js. */
function onAction(action) {
  ensureAudio();
  if (action === 'confirm') {
    if (screen === SCREEN_TITLE) screen = SCREEN_PLAY;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    else if (screen === SCREEN_WIN) nextLevel();
    return;
  }
  if (action === 'pause') {
    screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    return;
  }
  if (action === 'undo') undoLast(world, tools);
  if (action === 'clear') {
    setupLevel(world, level.id);
    tools.undoStack = [];
  }
  if (action === 'rotate') rotateTool(tools);
  if (action === 'mute') toggleMute();
  if (action === 'level') nextLevel();
  if (action.startsWith('tool')) {
    const idx = Number(action.slice(4)) - 1;
    if (toolList[idx]) selectTool(tools, toolList[idx].id);
  }
}

/** Advance to the next level, wrapping back to the free yard. */
function nextLevel() {
  levelIndex = (levelIndex + 1) % listLevels().length;
  level = listLevels()[levelIndex];
  setupLevel(world, level.id);
  tools.undoStack = [];
  screen = SCREEN_PLAY;
}

const input = createInput(canvas, onAction);
let clicked = false;
canvas.addEventListener('mousedown', () => { clicked = true; });

/** The frame loop: fixed steps, then one paint. */
function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;
  time += dt;
  if (screen === SCREEN_PLAY || screen === SCREEN_WIN) {
    acc += dt;
    while (acc >= STEP) {
      step(STEP);
      acc -= STEP;
    }
  }
  if (clicked) {
    clicked = false;
    handleClick(input.mouseX, input.mouseY);
  }
  // Grab-drag: pull the nearest point toward the mouse.
  if (input.mouseDown && tools.active === TOOL_GRAB && screen === SCREEN_PLAY) {
    let nearest = null;
    let bestD = 40;
    for (const p of world.points) {
      const d = Math.hypot(p.x - input.mouseX, p.y - input.mouseY);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    if (nearest && nearest.invMass > 0) {
      nearest.x += (input.mouseX - nearest.x) * 0.4;
      nearest.y += (input.mouseY - nearest.y) * 0.4;
    }
  }
  drawFrame(renderer, world, tools, toolList, level, screen, time);
  status.textContent = level.name + ', score ' + world.score + ', ' + world.bodies.length + ' bodies';
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage the scene, paint it twice, signal readiness.
  const staged = stageShot(shot, world, { step });
  level = findLevel(staged.levelId);
  screen = staged.screen;
  drawFrame(renderer, world, tools, toolList, level, screen, 1);
  drawFrame(renderer, world, tools, toolList, level, screen, 1);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
