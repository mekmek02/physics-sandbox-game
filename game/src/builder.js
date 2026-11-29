// Building: tools, demo presets and the three goals. A goal is checked
// from the live world every frame, so a bridge that sags and snaps really
// does lose its star, and a tower rebuilt taller really does earn it back.
import { FIELD, GAP, HOOP, TOWER_LINE_Y } from './config.js';

export function createBuilder(world) {
  const builder = {
    tool: 'beam',
    parts: 0,
    goals: {
      tower: { done: false, label: 'Tower: reach the red line' },
      bridge: { done: false, label: 'Bridge: span the river' },
      hoop: { done: false, label: 'Hoop: land a ball in the ring' },
    },
    message: 'Drag with Beam to build. Press D for a demo build.',
  };

  builder.nearestPoint = function (x, y, maxDist = 20) {
    let best = null, bestD = maxDist;
    for (const p of world.points) {
      if (p.pinned) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  };

  builder.snap = function (x, y) {
    const near = builder.nearestPoint(x, y, 20);
    if (near) return { x: near.x, y: near.y, point: near };
    return { x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10, point: null };
  };

  // Build one beam between two snapped ends; reuses an existing joint when
  // the drag starts or ends on one, so structures actually connect.
  builder.buildBeam = function (x1, y1, x2, y2, mat) {
    const a = builder.snap(x1, y1);
    const b = builder.snap(x2, y2);
    if (Math.hypot(b.x - a.x, b.y - a.y) < 24) return null;
    const pa = a.point ?? world.addPoint(a.x, a.y, { mat });
    const pb = b.point ?? world.addPoint(b.x, b.y, { mat });
    const stick = world.addStick(pa, pb, mat, mat === 'rope' ? 'rope' : 'beam');
    if (stick) builder.parts += 1;
    return stick;
  };

  builder.spawnAt = function (tool, x, y) {
    if (tool === 'crate') { world.addCrate(x, y); builder.parts += 1; return true; }
    if (tool === 'ball') { world.addBall(x, y); builder.parts += 1; return true; }
    if (tool === 'wheel') {
      const near = builder.nearestPoint(x, y, 60);
      world.addWheel(x, y, near);
      builder.parts += 1;
      return true;
    }
    if (tool === 'balloon') {
      const near = builder.nearestPoint(x, y, 80);
      world.addBalloon(x, y - 46, near);
      builder.parts += 1;
      return true;
    }
    if (tool === 'bomb') { world.explode(x, y); return true; }
    if (tool === 'erase') return world.removeNear(x, y) > 0;
    return false;
  };

  // A braced truss tower on the left cliff: two pinned feet, verticals,
  // horizontals and alternating diagonals up to the red line, with a flag
  // on top. A real connected structure, so it stands — until a quake
  // overloads its beams and it comes down in pieces.
  builder.demoTower = function () {
    const x0 = 196, x1 = 284, stepY = 42, levels = 10;
    const left = [], right = [];
    const footL = world.addPoint(x0, GAP.groundY, { pinned: true, r: 3 });
    const footR = world.addPoint(x1, GAP.groundY, { pinned: true, r: 3 });
    left.push(footL); right.push(footR);
    for (let level = 1; level <= levels; level += 1) {
      const y = GAP.groundY - level * stepY;
      const l = world.addPoint(x0, y, {});
      const r = world.addPoint(x1, y, {});
      left.push(l); right.push(r);
      world.addStick(left[level - 1], l, 'wood');
      world.addStick(right[level - 1], r, 'wood');
      world.addStick(l, r, 'wood');
      if (level % 2 === 0) world.addStick(left[level - 1], r, 'wood');
      else world.addStick(right[level - 1], l, 'wood');
    }
    const top = world.addPoint((x0 + x1) / 2, GAP.groundY - levels * stepY - 44, {});
    world.addStick(left[levels], top, 'steel');
    world.addStick(right[levels], top, 'steel');
    // A pink balloon tied to the flag, so the tower reads at a glance.
    world.addBalloon((x0 + x1) / 2 + 52, GAP.groundY - levels * stepY - 90, top);
    builder.parts += 12;
    builder.message = 'Demo tower built — shake it with Q and watch it fall.';
  };

  // Planks across the river, roped to two posts, with a ball rolling over.
  builder.demoBridge = function () {
    const y = GAP.groundY - 58;
    const postL = world.addPoint(GAP.left - 12, GAP.groundY - 130, {});
    const postR = world.addPoint(GAP.right + 12, GAP.groundY - 130, {});
    const footL = world.addPoint(GAP.left - 12, GAP.groundY, { pinned: false });
    const footR = world.addPoint(GAP.right + 12, GAP.groundY, { pinned: false });
    world.addStick(footL, postL, 'steel');
    world.addStick(footR, postR, 'steel');
    let prev = null;
    for (let x = GAP.left - 10; x <= GAP.right + 10; x += 42) {
      const p = world.addPoint(x, y, {});
      if (prev) world.addStick(prev, p, 'wood');
      prev = p;
    }
    const mid = world.points[Math.floor(world.points.length / 2)];
    world.addStick(postL, mid, 'rope', 'rope');
    world.addStick(postR, mid, 'rope', 'rope');
    const ball = world.addBall(GAP.left + 10, y - 50);
    ball.px -= 2; // rolling right, across the bridge
    builder.parts += 12;
    builder.message = 'Demo bridge built — a ball is rolling across the river.';
  };

  // A little rover: a beam chassis on two wheels, standing on the ground.
  // (The flight scene adds a balloon to it; on its own it stays put.)
  builder.demoRover = function () {
    const y = GAP.groundY - 20;
    const a = world.addPoint(340, y - 26, {});
    const b = world.addPoint(430, y - 26, {});
    const c = world.addPoint(385, y - 52, {});
    world.addStick(a, b, 'steel');
    world.addStick(a, c, 'wood');
    world.addStick(b, c, 'wood');
    const wheelL = world.addWheel(350, GAP.groundY - 19, a);
    const wheelR = world.addWheel(420, GAP.groundY - 19, b);
    // Cross-brace each wheel to the far chassis point: without this the
    // axle is a single swinging link and the chassis folds flat.
    world.addStick(wheelL, c, 'steel');
    world.addStick(wheelR, c, 'steel');
    world.addBall(320, GAP.groundY - 120);
    builder.parts += 8;
    builder.message = 'Demo rover built — grab it, drag it, launch it over the river.';
  };

  builder.demoAll = function () {
    world.reset();
    builder.parts = 0;
    builder.demoTower();
    builder.demoBridge();
    builder.demoRover();
    builder.message = 'Full demo yard: tower, bridge and rover. Build on it or break it.';
  };

  builder.checkGoals = function () {
    // Tower: any free (non-pinned) point above the red line, still attached.
    let top = Infinity;
    for (const p of world.points) {
      if (!p.pinned && p.y < top) top = p.y;
    }
    builder.goals.tower.done = top < TOWER_LINE_Y;
    // Bridge: a live stick crossing the middle of the gap near deck height.
    let span = false;
    for (const s of world.sticks) {
      if (!s.alive) continue;
      const crosses = (s.a.x < 640 && s.b.x > 640) || (s.b.x < 640 && s.a.x > 640);
      const deck = Math.abs((s.a.y + s.b.y) / 2 - (GAP.groundY - 58)) < 60;
      if (crosses && deck) span = true;
    }
    builder.goals.bridge.done = span;
    // Hoop: a ball inside the ring.
    let inHoop = false;
    for (const p of world.points) {
      if (p.kind === 'ball' && Math.hypot(p.x - HOOP.x, p.y - HOOP.y) < HOOP.r) inHoop = true;
    }
    builder.goals.hoop.done = inHoop;
    return builder.goals;
  };

  builder.score = function () {
    const done = Object.values(builder.goals).filter((g) => g.done).length;
    return done * 100 + builder.parts * 2 - world.broken * 3;
  };

  builder.clearAll = function () {
    world.reset();
    builder.parts = 0;
    for (const g of Object.values(builder.goals)) g.done = false;
    builder.message = 'Yard cleared. Build something new.';
  };

  return builder;
}
