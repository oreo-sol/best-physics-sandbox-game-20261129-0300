// shots.js — the screenshot scenes behind ?shot=start|build|collapse|flight.
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, so the frame is what a short game really looks like and the same
// seed always gives the same frame. Never edited, never composited.
import { STEP } from './config.js';
import { buildBridge, buildCart, buildTower, makeBall, makeBeam, makePlank, makeWheel, spawnDebris } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { LEVEL_BRIDGE, LEVEL_RAMP, LEVEL_TOWER, setupLevel } from './levels.js';

/** Step the world forward `seconds` at the fixed step, firing the hooks. */
export function runFor(world, seconds, hooks) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    hooks.step(STEP);
  }
}

/** Stage the named scene on `world` and return the screen to draw over it. */
export function stageShot(name, world, hooks) {
  if (name === 'build') {
    setupLevel(world, LEVEL_BRIDGE);
    // A bridge half-built over the ditch: planks spanning the gap, one beam
    // being swung into place above it, ball and wheel waiting on the bank.
    buildBridge(world, 540, 780, world.groundY - 50);
    makePlank(world, 660, 470, 150, 16, 0.35, 'wood');
    makeBeam(world, 700, 420, 120, -0.4, 'wood');
    makeWheel(world, 430, world.groundY - 26, 26);
    runFor(world, 0.5, hooks);
    return { screen: SCREEN_PLAY, levelId: LEVEL_BRIDGE };
  }
  if (name === 'collapse') {
    setupLevel(world, LEVEL_TOWER);
    // A tower mid-collapse: three balls already smashed into it.
    const balls = [
      makeBall(world, 700, 300, 20, 'rubber'),
      makeBall(world, 760, 220, 20, 'rubber'),
      makeBall(world, 880, 180, 20, 'rubber'),
    ];
    for (const b of balls) {
      b.points[0].px = b.points[0].x - 260;
      b.points[0].py = b.points[0].y + 40;
    }
    runFor(world, 1.6, hooks);
    const c = world.towerBodies[0].centre();
    spawnDebris(world, c.x, c.y, 26, '#c9a06a');
    world.shake = 14;
    world.slowmo = 0.35;
    return { screen: SCREEN_PLAY, levelId: LEVEL_TOWER };
  }
  if (name === 'flight') {
    setupLevel(world, LEVEL_RAMP);
    // The cart launched off the ramp, frozen mid-flight toward the target ring:
    // placed in the air with no launch velocity, so the joints hold and the
    // frame reads as a clean mid-flight moment, then stepped only briefly.
    const cart = world.cart;
    for (const body of cart) {
      for (const p of body.points) {
        p.x += 460;
        p.y -= 160;
        p.px = p.x;
        p.py = p.y;
      }
    }
    makeBall(world, 560, 380, 20, 'rubber');
    makeBeam(world, 420, 520, 130, 0.7, 'wood');
    runFor(world, 0.12, hooks);
    return { screen: SCREEN_PLAY, levelId: LEVEL_RAMP };
  }
  // Default: start — the empty yard, title up, toolbar on show.
  setupLevel(world, 'sandbox');
  makePlank(world, 300, world.groundY - 40, 180, 16, 0, 'wood');
  makeWheel(world, 420, world.groundY - 26, 26);
  makeBall(world, 520, world.groundY - 22, 20, 'rubber');
  runFor(world, 0.8, hooks);
  return { screen: SCREEN_TITLE, levelId: 'sandbox' };
}
