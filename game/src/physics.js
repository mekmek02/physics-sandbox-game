// Tumbleworks physics: a small verlet point-and-stick engine written for
// this game. Points carry position and previous position; sticks hold pairs
// of points at a rest length and snap when stretched too far, which is what
// makes towers collapse instead of bending forever.
import { FIELD, GAP, GRAVITY, MATERIALS, STEP } from './config.js';

export function createWorld(random) {
  const world = {
    random,
    points: [],
    sticks: [],
    particles: [],
    time: 0,
    paused: false,
    wind: 0,
    gravityScale: 1,
    quake: 0,
    shake: 0,
    broken: 0,
    spawned: 0,
    onBreak: null,
    onImpact: null,
  };

  world.addPoint = function (x, y, opts = {}) {
    const p = {
      x, y, px: x, py: y, ox: x, oy: y,
      pinned: !!opts.pinned,
      r: opts.r ?? 4,
      kind: opts.kind ?? 'joint',
      mat: opts.mat ?? 'wood',
      balloon: !!opts.balloon,
      angle: 0,
    };
    world.points.push(p);
    return p;
  };

  world.addStick = function (a, b, mat = 'wood', kind = 'beam') {
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    if (rest < 6) return null;
    const s = { a, b, rest, mat, kind, alive: true, strain: 0 };
    world.sticks.push(s);
    return s;
  };

  // A square crate: four corner points, four edges and one diagonal.
  world.addCrate = function (cx, cy, size = 44) {
    const h = size / 2;
    const p1 = world.addPoint(cx - h, cy - h, { r: 5, mat: 'crate' });
    const p2 = world.addPoint(cx + h, cy - h, { r: 5, mat: 'crate' });
    const p3 = world.addPoint(cx + h, cy + h, { r: 5, mat: 'crate' });
    const p4 = world.addPoint(cx - h, cy + h, { r: 5, mat: 'crate' });
    world.addStick(p1, p2, 'crate');
    world.addStick(p2, p3, 'crate');
    world.addStick(p3, p4, 'crate');
    world.addStick(p4, p1, 'crate');
    world.addStick(p1, p3, 'crate');
    world.spawned += 1;
    return [p1, p2, p3, p4];
  };

  // A wheel: one rolling point with a radius, optionally axled to a point.
  world.addWheel = function (x, y, axle = null) {
    const w = world.addPoint(x, y, { r: 19, kind: 'wheel', mat: 'steel' });
    if (axle) world.addStick(axle, w, 'steel');
    world.spawned += 1;
    return w;
  };

  world.addBall = function (x, y, r = 13) {
    const b = world.addPoint(x, y, { r, kind: 'ball', mat: 'wood' });
    b.bouncy = 0.55;
    world.spawned += 1;
    return b;
  };

  world.addBalloon = function (x, y, anchor = null) {
    const b = world.addPoint(x, y, { r: 15, kind: 'balloon', mat: 'wood', balloon: true });
    if (anchor) world.addStick(anchor, b, 'rope', 'rope');
    world.spawned += 1;
    return b;
  };

  world.removeNear = function (x, y, radius = 22) {
    let removed = 0;
    for (const s of world.sticks) {
      if (!s.alive) continue;
      const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < radius) { s.alive = false; removed += 1; }
    }
    for (const p of world.points) {
      if (p.pinned || p.kind === 'joint') continue;
      if (Math.hypot(p.x - x, p.y - y) < radius) { p.dead = true; removed += 1; }
    }
    world.points = world.points.filter((p) => !p.dead);
    world.sticks = world.sticks.filter((s) => s.alive);
    return removed;
  };

  world.explode = function (x, y, power = 2200) {
    for (const p of world.points) {
      if (p.pinned) continue;
      const dx = p.x - x, dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 260) continue;
      const f = (1 - d / 260) * power;
      p.px -= (dx / d) * f * STEP;
      p.py -= (dy / d) * f * STEP - f * STEP * 0.35;
    }
    world.burst(x, y, 26, '#ff9a3d');
    world.shake = 10;
    if (world.onImpact) world.onImpact(1);
  };

  world.burst = function (x, y, n, color) {
    for (let i = 0; i < n; i += 1) {
      const a = world.random.next() * Math.PI * 2;
      const sp = 40 + world.random.next() * 220;
      world.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0.5 + world.random.next() * 0.5, max: 1, color, size: 2 + world.random.next() * 4,
      });
    }
    if (world.particles.length > 400) world.particles.splice(0, world.particles.length - 400);
  };

  function collideGround(p) {
    // Two cliffs with a river gap between them; the river floor is lower.
    const inGap = p.x > GAP.left && p.x < GAP.right;
    const groundY = inGap ? GAP.floorY : GAP.groundY;
    if (p.y + p.r > groundY) {
      // Verlet bounce: velocity is (y - py); reversing it means py = y + vy * bounciness.
      const vy = p.y - p.py;
      if (vy > 260 && world.onImpact) world.onImpact(Math.min(1, vy / 700));
      p.y = groundY - p.r;
      if (p.bouncy) p.py = p.y + vy * p.bouncy;
      else p.py = p.y;
      if (p.kind === 'wheel') p.angle += (p.x - p.px) / p.r;
    }
    if (p.x < p.r) { p.x = p.r; p.px = p.x; }
    if (p.x > FIELD.width - p.r) { p.x = FIELD.width - p.r; p.px = p.x; }
    if (p.y < p.r) { p.y = p.r; p.py = p.y; }
  }

  function solveSticks() {
    for (const s of world.sticks) {
      if (!s.alive) continue;
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - s.rest) / dist;
      s.strain = Math.abs(dist - s.rest) / s.rest;
      const stiff = s.kind === 'rope' ? (diff > 0 ? 1 : 0) : 0.9;
      if (stiff === 0) continue;
      const wa = s.a.pinned ? 0 : 1, wb = s.b.pinned ? 0 : 1;
      const sum = wa + wb;
      if (sum === 0) continue;
      const offx = dx * diff * stiff, offy = dy * diff * stiff;
      s.a.x += (offx * wa) / sum; s.a.y += (offy * wa) / sum;
      s.b.x -= (offx * wb) / sum; s.b.y -= (offy * wb) / sum;
    }
  }

  function breakSticks() {
    for (const s of world.sticks) {
      if (!s.alive) continue;
      // Measure strain fresh from the current geometry: the solver has
      // already pulled the stick back toward its rest length by now, so the
      // strain stored during solving would hide the overload.
      const dist = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
      const strain = Math.abs(dist - s.rest) / s.rest;
      s.strain = strain;
      const limit = MATERIALS[s.mat]?.breakStrain ?? 0.3;
      if (strain > limit) {
        s.alive = false;
        world.broken += 1;
        const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
        world.burst(mx, my, 8, MATERIALS[s.mat]?.color ?? '#b07a3e');
        if (world.onBreak) world.onBreak();
      }
    }
    if (world.sticks.some((s) => !s.alive)) {
      world.sticks = world.sticks.filter((s) => s.alive);
    }
  }

  world.step = function (dt = STEP) {
    world.time += dt;
    if (world.quake > 0) world.quake -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 22);
    const sub = 2;
    const h = dt / sub;
    for (let k = 0; k < sub; k += 1) {
      for (const p of world.points) {
        if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
        const vx = (p.x - p.px) * 0.998, vy = (p.y - p.py) * 0.998;
        p.px = p.x; p.py = p.y;
        let ay = GRAVITY * world.gravityScale;
        if (p.balloon) ay = -320;
        if (p.kind === 'balloon') ay = -320;
        p.x += vx + world.wind * h * h * 60;
        p.y += vy + ay * h * h;
        // River water drags and buoys things that fall in the gap.
        if (p.x > GAP.left && p.x < GAP.right && p.y > GAP.groundY) {
          p.x = p.px + (p.x - p.px) * 0.86;
          p.y = p.py + (p.y - p.py) * 0.86 - 0.35;
        }
        if (world.quake > 0) p.x += (world.random.next() - 0.5) * 3.2;
      }
      // Break overloaded sticks BEFORE the solver pulls them back: after
      // solving, the strain is already hidden and nothing would ever snap.
      breakSticks();
      for (let i = 0; i < 4; i += 1) solveSticks();
      for (const p of world.points) collideGround(p);
      // Points push each other apart so balls and wheels do not sink through.
      for (let i = 0; i < world.points.length; i += 1) {
        const a = world.points[i];
        for (let j = i + 1; j < world.points.length; j += 1) {
          const b = world.points[j];
          const min = a.r + b.r;
          if (min <= 8) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < min * min) {
            const d = Math.sqrt(d2);
            const push = (min - d) / d * 0.5;
            const wa = a.pinned ? 0 : 1, wb = b.pinned ? 0 : 1;
            if (wa + wb === 0) continue;
            a.x -= dx * push * wa; a.y -= dy * push * wa;
            b.x += dx * push * wb; b.y += dy * push * wb;
          }
        }
      }
    }
    breakSticks();
    for (const pt of world.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 500 * dt;
    }
    world.particles = world.particles.filter((pt) => pt.life > 0);
  };

  world.reset = function () {
    world.points = [];
    world.sticks = [];
    world.particles = [];
    world.time = 0;
    world.broken = 0;
    world.spawned = 0;
    world.quake = 0;
    world.wind = 0;
    world.gravityScale = 1;
    // Static ground anchors the cliffs cannot move.
    world.addPoint(0, GAP.groundY, { pinned: true, r: 2 });
    world.addPoint(GAP.left, GAP.groundY, { pinned: true, r: 2 });
    world.addPoint(GAP.right, GAP.groundY, { pinned: true, r: 2 });
    world.addPoint(FIELD.width, GAP.groundY, { pinned: true, r: 2 });
  };

  world.reset();
  return world;
}
