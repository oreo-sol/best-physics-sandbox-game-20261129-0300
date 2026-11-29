// levels.js — the goals beyond free play: three challenge levels plus sandbox.
// Each level states its goal, its budget, and how to tell when it is won.
import { buildBridge, buildCart, buildTower, makeAnchor, makeBall, makeBomb, makePlank } from './world.js';

export const LEVEL_SANDBOX = 'sandbox';
export const LEVEL_TOWER = 'tower';
export const LEVEL_BRIDGE = 'bridge';
export const LEVEL_RAMP = 'ramp';

/** Every level the game offers, in menu order. */
export function listLevels() {
  return [
    {
      id: LEVEL_SANDBOX,
      name: 'Free Yard',
      short: 'Build anything. No timer, no budget.',
      goal: 'Build anything you like — towers, carts, bridges — then smash it.',
      budget: 999,
      balls: 99,
      par: 0,
    },
    {
      id: LEVEL_TOWER,
      name: 'Knock the Tower',
      short: 'Topple the tower with 3 balls.',
      goal: 'Knock every plank of the tower below the red line — 3 balls only.',
      budget: 3,
      balls: 3,
      par: 3,
    },
    {
      id: LEVEL_BRIDGE,
      name: 'Bridge the Gap',
      short: 'Span the ditch, roll the ball across.',
      goal: 'Build a bridge over the ditch and roll the ball into the green zone.',
      budget: 8,
      balls: 1,
      par: 5,
    },
    {
      id: LEVEL_RAMP,
      name: 'Ramp Launch',
      short: 'Launch the cart into the target ring.',
      goal: 'Build a ramp, roll the cart down it and land it inside the target ring.',
      budget: 6,
      balls: 1,
      par: 4,
    },
  ];
}

/** Look a level up by id. */
export function findLevel(id) {
  return listLevels().find((l) => l.id === id) || listLevels()[0];
}

/** Set the world up for a level: its structures, ditch, target and ball stock. */
export function setupLevel(world, levelId) {
  world.bodies = [];
  world.points = [];
  world.constraints = [];
  world.debris = [];
  world.levelId = levelId;
  world.score = 0;
  world.stars = 0;
  world.won = false;
  world.ballsLeft = findLevel(levelId).balls;
  world.partsUsed = 0;
  world.ditch = null;
  world.target = null;
  world.towerTop = 0;

  if (levelId === LEVEL_TOWER) {
    const tower = buildTower(world, 880, 5);
    world.towerTop = world.groundY - 5 * 46 - 60;
    world.towerBodies = tower;
    world.target = { x: 880, y: world.groundY - 260, r: 130, label: 'KNOCK IT DOWN' };
  }
  if (levelId === LEVEL_BRIDGE) {
    world.ditch = { x0: 560, x1: 760, y: world.groundY };
    makeAnchor(world, 500, 300);
    makeAnchor(world, 820, 300);
    const ball = makeBall(world, 380, 300, 22, 'rubber');
    world.ball = ball;
    world.target = { x: 980, y: world.groundY - 30, r: 64, label: 'ROLL HERE' };
  }
  if (levelId === LEVEL_RAMP) {
    const cart = buildCart(world, 300, world.groundY - 20);
    world.cart = cart;
    makePlank(world, 180, world.groundY - 60, 160, 14, -0.5, 'wood');
    world.target = { x: 1020, y: world.groundY - 40, r: 70, label: 'LAND HERE' };
    const bomb = makeBomb(world, 1120, world.groundY - 20);
    world.bonusBomb = bomb;
  }
  return world;
}

/** Stars for a win: fewer parts and balls left beats the par. */
export function starsFor(levelId, partsUsed, ballsLeft) {
  const level = findLevel(levelId);
  if (levelId === LEVEL_SANDBOX) return 0;
  let stars = 1;
  if (partsUsed <= level.par + 2) stars = 2;
  if (partsUsed <= level.par && ballsLeft > 0) stars = 3;
  return stars;
}

/** Check a level's win condition against the live world. */
export function checkWin(world) {
  if (world.won) return true;
  if (world.levelId === LEVEL_TOWER) {
    const standing = world.towerBodies.filter((b) => {
      const c = b.centre();
      return c.y < world.groundY - 90;
    });
    if (standing.length === 0) {
      world.won = true;
      world.stars = starsFor(world.levelId, world.partsUsed, world.ballsLeft);
      world.score += 500 + world.ballsLeft * 150;
      return true;
    }
    return false;
  }
  if (world.levelId === LEVEL_BRIDGE && world.ball) {
    const c = world.ball.centre();
    const t = world.target;
    if (Math.hypot(c.x - t.x, c.y - t.y) < t.r) {
      world.won = true;
      world.stars = starsFor(world.levelId, world.partsUsed, world.ballsLeft);
      world.score += 600;
      return true;
    }
    return false;
  }
  if (world.levelId === LEVEL_RAMP && world.cart) {
    const deck = world.cart[0];
    const c = deck.centre();
    const t = world.target;
    if (Math.hypot(c.x - t.x, c.y - (t.y - 20)) < t.r && Math.abs(c.y - world.groundY) < 60) {
      world.won = true;
      world.stars = starsFor(world.levelId, world.partsUsed, world.ballsLeft);
      world.score += 700;
      return true;
    }
    return false;
  }
  return false;
}
