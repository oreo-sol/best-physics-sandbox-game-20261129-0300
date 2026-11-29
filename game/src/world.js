// world.js — bodies, structures and the yard of Tumbang Works.
// A body is a small group of points + constraints with a material and a shape,
// so beams bend, wheels roll, ropes sag and towers really fall apart.
import { addConstraint, addPoint, createConstraint, createPoint, createSpring, pointsCentre } from './physics.js';

export const MAT_WOOD = 'wood';
export const MAT_METAL = 'metal';
export const MAT_STONE = 'stone';
export const MAT_ROPE = 'rope';
export const MAT_RUBBER = 'rubber';
export const MAT_BOMB = 'bomb';

let bodyId = 0;

/** Make a body record from points, constraints, material and draw shape. */
export function createBody(kind, material, points, constraints, extra) {
  const body = {
    id: bodyId += 1,
    kind, material, points, constraints,
    dead: false,
    ...(extra || {}),
  };
  body.centre = () => pointsCentre(points);
  return body;
}

/** Register a body's points and constraints with the physics world. */
export function registerBody(world, body) {
  for (const p of body.points) addPoint(world, p);
  for (const c of body.constraints) addConstraint(world, c);
  world.bodies.push(body);
  return body;
}

/** A rigid bar of two points: the beam every structure is built from. */
export function makeBeam(world, x, y, length, angle, material) {
  const dx = Math.cos(angle) * length / 2;
  const dy = Math.sin(angle) * length / 2;
  const a = createPoint(x - dx, y - dy, 7, 2, false);
  const b = createPoint(x + dx, y + dy, 7, 2, false);
  const body = createBody('beam', material || MAT_WOOD, [a, b],
    [createConstraint(a, b, 1, 0.35)], { length, angle });
  return registerBody(world, body);
}

/** A plank: a stiff rectangle of four points with cross-bracing. */
export function makePlank(world, x, y, length, thick, angle, material) {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const hx = ca * length / 2;
  const hy = sa * length / 2;
  const px = -sa * thick / 2;
  const py = ca * thick / 2;
  const pts = [
    createPoint(x - hx - px, y - hy - py, 6, 1.5, false),
    createPoint(x + hx - px, y + hy - py, 6, 1.5, false),
    createPoint(x + hx + px, y + hy + py, 6, 1.5, false),
    createPoint(x - hx + px, y - hy + py, 6, 1.5, false),
  ];
  const cons = [];
  for (let i = 0; i < 4; i += 1) cons.push(createConstraint(pts[i], pts[(i + 1) % 4], 1, 0.4));
  cons.push(createConstraint(pts[0], pts[2], 1, 0.4));
  cons.push(createConstraint(pts[1], pts[3], 1, 0.4));
  return registerBody(world, createBody('plank', material || MAT_WOOD, pts, cons, { length, thick, angle }));
}

/** A heavy ball: one point with a big radius. */
export function makeBall(world, x, y, radius, material) {
  const p = createPoint(x, y, radius, radius / 6, false);
  const body = createBody('ball', material || MAT_RUBBER, [p], [], { radius });
  body.radius = radius;
  return registerBody(world, body);
}

/** A wheel: hub + rim points on spokes, so it rolls and wobbles. */
export function makeWheel(world, x, y, radius) {
  const hub = createPoint(x, y, 6, 2, false);
  const rim = [];
  const N = 8;
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * Math.PI * 2;
    rim.push(createPoint(x + Math.cos(a) * radius, y + Math.sin(a) * radius, 5, 0.8, false));
  }
  const cons = [];
  for (let i = 0; i < N; i += 1) {
    cons.push(createConstraint(hub, rim[i], 1, 0.6));
    cons.push(createConstraint(rim[i], rim[(i + 1) % N], 1, 0.4));
  }
  const pts = [hub, ...rim];
  const body = createBody('wheel', MAT_RUBBER, pts, cons, { radius });
  return registerBody(world, body);
}

/** A spring between two anchor points the player drops. */
export function makeSpring(world, ax, ay, bx, by) {
  const a = createPoint(ax, ay, 5, 1, false);
  const b = createPoint(bx, by, 5, 1, false);
  const c = createSpring(a, b, 0.15, 1.8);
  return registerBody(world, createBody('spring', MAT_METAL, [a, b], [c], {}));
}

/** A rope: a sagging chain of small points. */
export function makeRope(world, ax, ay, bx, by, segments) {
  const n = segments || 8;
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const sag = Math.sin(t * Math.PI) * 26;
    pts.push(createPoint(ax + (bx - ax) * t, ay + (by - ay) * t + sag, 4, 0.4, false));
  }
  const cons = [];
  for (let i = 0; i < n; i += 1) cons.push(createConstraint(pts[i], pts[i + 1], 1, 0.6));
  return registerBody(world, createBody('rope', MAT_ROPE, pts, cons, {}));
}

/** A bomb: a heavy ball with a fuse; explodes on a hard hit or after its timer. */
export function makeBomb(world, x, y) {
  const p = createPoint(x, y, 16, 4, false);
  const body = createBody('bomb', MAT_BOMB, [p], [], { radius: 16, fuse: 2.4, exploded: false });
  body.radius = 16;
  return registerBody(world, body);
}

/** An anchor: a fixed point everything else can hang from. */
export function makeAnchor(world, x, y) {
  const p = createPoint(x, y, 8, 1, true);
  return registerBody(world, createBody('anchor', MAT_METAL, [p], [], {}));
}

/** Join two bodies at their nearest points with a stiff joint. */
export function joinBodies(world, bodyA, bodyB, stiffness) {
  let best = null;
  let bestD = Infinity;
  for (const a of bodyA.points) {
    for (const b of bodyB.points) {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bestD) {
        bestD = d;
        best = [a, b];
      }
    }
  }
  if (!best || bestD > 60) return null;
  const c = createConstraint(best[0], best[1], stiffness || 1, 0.8);
  c.joint = true;
  addConstraint(world, c);
  bodyA.constraints.push(c);
  bodyB.constraints.push(c);
  return c;
}

/** Remove a body from the world (its points and constraints go with it). */
export function removeBody(world, body) {
  body.dead = true;
  const keep = (p) => !body.points.includes(p);
  const keepC = (c) => !body.constraints.includes(c);
  world.points = world.points.filter(keep);
  world.constraints = world.constraints.filter(keepC);
  world.bodies = world.bodies.filter((b) => b !== body);
}

/** Build a stacked tower of planks and beams at (x, groundY). */
export function buildTower(world, x, floors) {
  const made = [];
  const W = 150;
  const H = 46;
  for (let f = 0; f < floors; f += 1) {
    const y = world.groundY - 14 - f * H - H / 2;
    const left = makePlank(world, x - W / 2 + 12, y, 14, H, 0, MAT_WOOD);
    const right = makePlank(world, x + W / 2 - 12, y, 14, H, 0, MAT_WOOD);
    const top = makePlank(world, x, y - H / 2 - 7, W + 20, 14, 0, MAT_WOOD);
    made.push(left, right, top);
  }
  const roof = makeBeam(world, x, world.groundY - floors * H - 40, 90, 0.5, MAT_METAL);
  made.push(roof);
  return made;
}

/** Build a bridge of planks across a gap, from (x0, y) to (x1, y). */
export function buildBridge(world, x0, x1, y) {
  const made = [];
  const span = x1 - x0;
  const n = Math.max(3, Math.round(span / 64));
  let prev = null;
  for (let i = 0; i < n; i += 1) {
    const cx = x0 + (span * (i + 0.5)) / n;
    const plank = makePlank(world, cx, y, span / n + 10, 12, 0, MAT_WOOD);
    made.push(plank);
    if (prev) joinBodies(world, prev, plank, 1);
    prev = plank;
  }
  return made;
}

/** Build a little cart: a plank deck on two wheels. */
export function buildCart(world, x, y) {
  const deck = makePlank(world, x, y - 26, 120, 12, 0, MAT_METAL);
  const w1 = makeWheel(world, x - 38, y, 20);
  const w2 = makeWheel(world, x + 38, y, 20);
  joinBodies(world, deck, w1, 0.9);
  joinBodies(world, deck, w2, 0.9);
  return [deck, w1, w2];
}

/** A burst of dust/debris particles at (x, y). */
export function spawnDebris(world, x, y, count, colour) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 260;
    const p = createPoint(x, y, 2 + Math.random() * 3, 0.2, false);
    p.px = p.x - Math.cos(a) * sp / 60;
    p.py = p.y - Math.sin(a) * sp / 60;
    p.debris = true;
    p.colour = colour || '#c9a06a';
    p.life = 0.9;
    addPoint(world, p);
    world.debris.push(p);
  }
}
