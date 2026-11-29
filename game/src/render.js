// render.js — all drawing in Tumbang Works.
// Canvas only: textured wood, riveted metal, stone, sky, ground, particles,
// the build toolbar and the HUD. Nothing is an image file; every pixel is
// drawn by these functions, so the screenshots are honest renders.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const WOOD = '#b5773a';
const WOOD_DARK = '#8a5426';
const WOOD_LIGHT = '#d9a05e';
const METAL = '#7d8aa0';
const METAL_DARK = '#4a5568';
const STONE = '#9a9a92';
const ROPE_C = '#8a6d3b';

/** Create the renderer for a canvas: sizes it and hands back the draw calls. */
export function createRenderer(canvas) {
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

/** Warm afternoon sky with sun, clouds and far hills. */
export function drawSky(ctx, width, height, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#7ec8e3');
  sky.addColorStop(0.55, '#cfeef7');
  sky.addColorStop(0.75, '#f7e8c8');
  sky.addColorStop(1, '#f2d8a0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  // Sun with a soft halo.
  ctx.save();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1080, 90, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ctx.beginPath();
  ctx.arc(1080, 90, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 12) % (width + 320)) - 160;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 8, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills.
  ctx.fillStyle = '#a8c98a';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(220, 470, 460, 545);
  ctx.quadraticCurveTo(700, 610, 940, 520);
  ctx.quadraticCurveTo(1140, 460, 1280, 540);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
}

/** The yard ground: packed earth, grass strip, grid dots and the ditch. */
export function drawGround(ctx, world) {
  const gy = world.groundY;
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(0, gy, world.width, world.height - gy);
  ctx.fillStyle = '#6a9a4a';
  ctx.fillRect(0, gy, world.width, 14);
  ctx.fillStyle = '#7fb35e';
  ctx.fillRect(0, gy, world.width, 5);
  // Dirt speckle.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 12; x < world.width; x += 46) {
    ctx.fillRect(x, gy + 26 + ((x * 7) % 40), 10, 4);
    ctx.fillRect(x + 20, gy + 52 + ((x * 13) % 30), 7, 3);
  }
  // Build grid dots above the ground.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let x = 20; x < world.width; x += 40) {
    for (let y = 120; y < gy - 10; y += 40) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // The ditch for the bridge level: a pit cut into the ground, water at the bottom.
  if (world.ditch) {
    ctx.fillStyle = '#3a2f22';
    ctx.fillRect(world.ditch.x0, gy - 34, world.ditch.x1 - world.ditch.x0, 34);
    ctx.fillStyle = '#5b7a8a';
    ctx.fillRect(world.ditch.x0, gy - 12, world.ditch.x1 - world.ditch.x0, 12);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE DITCH', (world.ditch.x0 + world.ditch.x1) / 2, gy - 44);
  }
}

/** Wood grain: a beam drawn as a plank with grain lines and end caps. */
export function drawWoodBeam(ctx, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  ctx.rotate(ang);
  ctx.fillStyle = WOOD;
  ctx.fillRect(-len / 2, -7, len, 14);
  ctx.fillStyle = WOOD_LIGHT;
  ctx.fillRect(-len / 2, -7, len, 3);
  ctx.strokeStyle = WOOD_DARK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 6, -2);
  ctx.lineTo(len / 2 - 6, -2);
  ctx.moveTo(-len / 2 + 6, 3);
  ctx.lineTo(len / 2 - 6, 3);
  ctx.stroke();
  ctx.fillStyle = WOOD_DARK;
  ctx.beginPath();
  ctx.arc(-len / 2 + 5, 0, 2.4, 0, Math.PI * 2);
  ctx.arc(len / 2 - 5, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A plank body: four corners filled as a textured quad. */
export function drawPlankBody(ctx, body) {
  const pts = body.points;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = body.material === 'metal' ? METAL : WOOD;
  ctx.fill();
  ctx.strokeStyle = body.material === 'metal' ? METAL_DARK : WOOD_DARK;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (body.material === 'metal') {
    // Rivets at the corners.
    ctx.fillStyle = '#d7dee8';
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Grain line down the middle.
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo((pts[0].x + pts[3].x) / 2, (pts[0].y + pts[3].y) / 2);
    ctx.lineTo((pts[1].x + pts[2].x) / 2, (pts[1].y + pts[2].y) / 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A ball or wheel, drawn with a rim, spokes and a highlight. */
export function drawBallBody(ctx, body) {
  const c = body.centre();
  const r = body.radius || 20;
  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = body.material === 'bomb' ? '#22252a' : body.kind === 'wheel' ? '#3a3f4a' : '#c0392b';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = body.material === 'bomb' ? '#555' : 'rgba(0,0,0,0.35)';
  ctx.stroke();
  if (body.kind === 'wheel') {
    ctx.strokeStyle = '#c8ccd4';
    ctx.lineWidth = 2;
    for (const p of body.points.slice(1)) {
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.fillStyle = '#d7dee8';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.material === 'bomb') {
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - r);
    ctx.quadraticCurveTo(c.x + 8, c.y - r - 12, c.x + 14, c.y - r - 8);
    ctx.stroke();
    ctx.fillStyle = '#ffdd55';
    ctx.beginPath();
    ctx.arc(c.x + 14, c.y - r - 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(c.x - r * 0.35, c.y - r * 0.4, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A rope or spring drawn as a sagging line or a coil. */
export function drawLinkBody(ctx, body) {
  const pts = body.points;
  ctx.save();
  if (body.kind === 'spring') {
    ctx.strokeStyle = METAL_DARK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const a = pts[0];
    const b = pts[1];
    const segs = 8;
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t + (i % 2 === 0 ? 0 : 9) * Math.sin(t * Math.PI);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    ctx.strokeStyle = ROPE_C;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

/** An anchor: a fixed steel pin with a ring. */
export function drawAnchorBody(ctx, body) {
  const p = body.points[0];
  ctx.save();
  ctx.fillStyle = METAL_DARK;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d7dee8';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one body by kind. */
export function drawBody(ctx, body) {
  if (body.dead) return;
  if (body.kind === 'beam') drawWoodBeam(ctx, body.points[0], body.points[1]);
  else if (body.kind === 'plank') drawPlankBody(ctx, body);
  else if (body.kind === 'ball' || body.kind === 'wheel' || body.kind === 'bomb') drawBallBody(ctx, body);
  else if (body.kind === 'spring' || body.kind === 'rope') drawLinkBody(ctx, body);
  else if (body.kind === 'anchor') drawAnchorBody(ctx, body);
}

/** Dust and debris particles. */
export function drawDebris(ctx, world) {
  for (const p of world.debris) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life || 0.5));
    ctx.fillStyle = p.colour || '#c9a06a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The target zone: a dashed ring with its label. */
export function drawTarget(ctx, world) {
  const t = world.target;
  if (!t) return;
  ctx.save();
  ctx.strokeStyle = world.won ? '#2ecc71' : '#e74c3c';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(46, 204, 113, 0.12)';
  ctx.beginPath();
  ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a2d1d';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(t.label, t.x, t.y - t.r - 10);
  ctx.restore();
}

/** The build/spawn toolbar along the bottom of the screen. */
export function drawToolbar(ctx, tools, list, width, height) {
  const barH = 64;
  const y = height - barH;
  ctx.save();
  ctx.fillStyle = 'rgba(30, 26, 20, 0.88)';
  ctx.fillRect(0, y, width, barH);
  ctx.fillStyle = '#f5c542';
  ctx.fillRect(0, y, width, 3);
  const bw = 104;
  const gap = 8;
  const total = list.length * (bw + gap) - gap;
  let x = (width - total) / 2;
  for (const tool of list) {
    const active = tools.active === tool.id;
    ctx.fillStyle = active ? '#f5c542' : 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, y + 10, bw, 44);
    ctx.strokeStyle = active ? '#fff' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = active ? 3 : 1;
    ctx.strokeRect(x, y + 10, bw, 44);
    ctx.fillStyle = tool.colour;
    ctx.beginPath();
    ctx.arc(x + 20, y + 32, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = active ? '#1e1a14' : '#fff';
    ctx.font = (active ? 'bold ' : '') + '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(tool.label, x + 36, y + 30);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? '#5a4a20' : 'rgba(255,255,255,0.6)';
    ctx.fillText('[' + tool.key + ']', x + 36, y + 46);
    x += bw + gap;
  }
  ctx.restore();
}

/** The top HUD: level name, score, balls, parts, stars, hints. */
export function drawHud(ctx, world, level, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(30, 26, 20, 0.85)';
  ctx.fillRect(0, 0, 1280, 52);
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TUMBANG WORKS', 18, 34);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(level.name + '  —  ' + level.goal, 250, 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('SCORE ' + world.score, 1262, 26);
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.fillText('Balls ' + world.ballsLeft + '   Parts ' + world.partsUsed + '   Stars ' + '★'.repeat(world.stars) + '☆'.repeat(Math.max(0, 3 - world.stars)), 1262, 46);
  ctx.restore();
  // Slow-mo flash.
  if (world.slowmo < 1) {
    ctx.save();
    ctx.fillStyle = 'rgba(245, 197, 66, 0.18)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#7a5a00';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLOW-MO — BIG COLLAPSE!', 640, 84);
    ctx.restore();
  }
  void time;
}

/** Title, pause, win and game-over overlays. */
export function drawOverlay(ctx, screen, world, level) {
  ctx.save();
  ctx.textAlign = 'center';
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#f5c542';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('TUMBANG WORKS', 640, 250);
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    ctx.fillText('Build it. Break it. Build it better.', 640, 300);
    ctx.font = '17px sans-serif';
    ctx.fillText('Click a tool below, then click the yard to place parts. Drag bodies to move them.', 640, 340);
    ctx.fillText('1–8 switch tools · R rotate · X delete · Ctrl+Z undo · Space play · P pause', 640, 372);
    ctx.fillStyle = '#f5c542';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press SPACE to start — 4 levels, 3 challenges, 1 free yard', 640, 420);
  } else if (screen === SCREEN_PAUSED) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('PAUSED', 640, 350);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P or Space to keep building', 640, 392);
  } else if (screen === SCREEN_WIN) {
    ctx.fillStyle = 'rgba(20, 60, 20, 0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#f5c542';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('LEVEL CLEAR!', 640, 320);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('★'.repeat(world.stars) + '☆'.repeat(Math.max(0, 3 - world.stars)), 640, 372);
    ctx.font = '18px sans-serif';
    ctx.fillText('Score ' + world.score + ' — press L for the next level', 640, 412);
  }
  ctx.restore();
  void level;
}

/** Paint a whole frame: sky, ground, target, bodies, debris, HUD, toolbar. */
export function drawFrame(renderer, world, tools, toolList, level, screen, time) {
  const { ctx } = renderer;
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world.width, world.height, time);
  drawGround(ctx, world);
  drawTarget(ctx, world);
  for (const body of world.bodies) drawBody(ctx, body);
  drawDebris(ctx, world);
  ctx.restore();
  drawHud(ctx, world, level, time);
  drawToolbar(ctx, tools, toolList, world.width, world.height);
  drawOverlay(ctx, screen, world, level);
}
