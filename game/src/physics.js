// physics.js — the small 2D physics engine of Tumbang Works.
// Verlet point masses joined by distance constraints (springs that can snap),
// with circle collision, ground and wall collision, and breakable joints.
// No library: every number here is ours, tuned for heavy, readable motion.
export const GRAVITY = 1500;
export const ITERATIONS = 6;

/** A single simulated point: position, previous position, radius, mass. */
export function createPoint(x, y, radius, mass, fixed) {
  return {
    x, y, px: x, py: y, radius,
    mass: mass || 1,
    invMass: fixed ? 0 : 1 / (mass || 1),
    fixed: !!fixed,
    kind: 'point',
  };
}

/** A distance constraint between two points. `breakAt` is the stretch ratio that snaps it. */
export function createConstraint(a, b, stiffness, breakAt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    a, b,
    rest: Math.hypot(dx, dy),
    stiffness: stiffness === undefined ? 1 : stiffness,
    breakAt: breakAt || 0,
    broken: false,
    strain: 0,
  };
}

/** A spring constraint: soft, stretchy, snaps when pulled too far. */
export function createSpring(a, b, stiffness, breakAt) {
  const c = createConstraint(a, b, stiffness === undefined ? 0.12 : stiffness, breakAt || 2.2);
  c.spring = true;
  return c;
}

/** The world: points, constraints, gravity, bounds, and the step loop. */
export function createPhysicsWorld(width, height) {
  return {
    width, height,
    gravity: GRAVITY,
    points: [],
    constraints: [],
    balls: [],
    bodies: [],
    debris: [],
    groundY: height - 96,
    shake: 0,
    slowmo: 1,
  };
}

/** Add a point to the world and return it. */
export function addPoint(world, point) {
  world.points.push(point);
  return point;
}

/** Add a constraint to the world and return it. */
export function addConstraint(world, constraint) {
  world.constraints.push(constraint);
  return constraint;
}

/** Integrate one point forward by Verlet, with gravity and air drag. */
export function integratePoint(p, dt, gravity) {
  if (p.invMass === 0) return;
  const vx = (p.x - p.px) * 0.995;
  const vy = (p.y - p.py) * 0.995;
  p.px = p.x;
  p.py = p.y;
  p.x += vx;
  p.y += vy + gravity * dt * dt;
}

/** Solve one distance constraint; returns the current strain ratio. */
export function solveConstraint(c) {
  if (c.broken) return 0;
  const dx = c.b.x - c.a.x;
  const dy = c.b.y - c.a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const strain = Math.abs(dist - c.rest) / c.rest;
  c.strain = strain;
  if (c.breakAt > 0 && strain > c.breakAt) {
    c.broken = true;
    return strain;
  }
  const diff = (dist - c.rest) / dist;
  const w = c.a.invMass + c.b.invMass;
  if (w === 0) return strain;
  const k = c.stiffness * (c.spring ? 0.5 : 1);
  const ox = dx * diff * k;
  const oy = dy * diff * k;
  c.a.x += ox * (c.a.invMass / w);
  c.a.y += oy * (c.a.invMass / w);
  c.b.x -= ox * (c.b.invMass / w);
  c.b.y -= oy * (c.b.invMass / w);
  return strain;
}

/** Push two overlapping circles apart, weighted by inverse mass. */
export function collideCircles(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = a.radius + b.radius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min || d2 === 0) return 0;
  const dist = Math.sqrt(d2);
  const overlap = (min - dist) / dist;
  const w = a.invMass + b.invMass;
  if (w === 0) return 0;
  const push = overlap * 0.8;
  a.x -= dx * push * (a.invMass / w);
  a.y -= dy * push * (a.invMass / w);
  b.x += dx * push * (b.invMass / w);
  b.y += dy * push * (b.invMass / w);
  return min - dist;
}

/** Keep a point inside the world: floor, walls, ceiling. Returns impact speed. */
export function collideBounds(p, world) {
  let impact = 0;
  const r = p.radius;
  if (p.y > world.groundY - r) {
    impact = Math.max(impact, p.y - p.py);
    p.y = world.groundY - r;
  }
  if (p.y < r) p.y = r;
  if (p.x < r) p.x = r;
  if (p.x > world.width - r) p.x = world.width - r;
  return impact;
}

/** One fixed step: integrate, relax constraints, collide, bound. */
export function stepWorld(world, dt, onBreak, onImpact) {
  const scaled = dt * world.slowmo;
  for (const p of world.points) integratePoint(p, scaled, world.gravity);
  for (let i = 0; i < ITERATIONS; i += 1) {
    for (const c of world.constraints) {
      const wasBroken = c.broken;
      const strain = solveConstraint(c);
      if (c.broken && !wasBroken && onBreak) onBreak(c, strain);
    }
    for (let a = 0; a < world.points.length; a += 1) {
      for (let b = a + 1; b < world.points.length; b += 1) {
        const overlap = collideCircles(world.points[a], world.points[b]);
        if (overlap > 6 && onImpact) onImpact(world.points[a], world.points[b], overlap);
      }
    }
    for (const p of world.points) {
      const hit = collideBounds(p, world);
      if (hit > 14 && onImpact) onImpact(p, null, hit);
    }
  }
  world.constraints = world.constraints.filter((c) => !c.broken || c.keepBroken);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
}

/** Velocity of a point over the last step, for impact sounds and particles. */
export function pointSpeed(p) {
  return Math.hypot(p.x - p.px, p.y - p.py);
}

/** Centre of a list of points. */
export function pointsCentre(points) {
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  return { x: x / Math.max(1, points.length), y: y / Math.max(1, points.length) };
}
