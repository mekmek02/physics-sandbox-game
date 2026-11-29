// Screenshot scenes: each one builds a real preset with the game's own
// builder, then plays the real physics forward a fixed number of steps, so
// the frame is what a short game really looks like and the same seed always
// gives the same frame. No scene is drawn by hand.
import { GAP, STEP } from './config.js';
import { SCREEN_PLAY } from './render.js';

function run(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

// Cover: the full demo yard after 2 seconds — tower standing, bridge with
// a ball rolling, rover with balloon, toolbar and goals all visible.
function stageCover(world, builder) {
  builder.demoAll();
  run(world, 2.0);
  return { screen: SCREEN_PLAY, best: 0 };
}

// Collapse: tower built, then a bomb at its base plus a quake at 1 second;
// the frame catches the tower mid-fall, beams snapping as it leans.
function stageCollapse(world, builder) {
  builder.demoTower();
  builder.demoRover();
  run(world, 1.0);
  world.explode(240, GAP.groundY - 30, 2400);
  world.quake = 1.2;
  for (const p of world.points) {
    if (!p.pinned && p.y < 320) { p.px -= 7; }
  }
  run(world, 1.6);
  return { screen: SCREEN_PLAY, best: 0 };
}

// Flight: rover given a push toward the gap with a balloon tied on for
// lift, caught mid-air over the river with the bridge below.
function stageFlight(world, builder) {
  builder.demoBridge();
  builder.demoRover();
  run(world, 0.6);
  const chassis = world.points.filter((p) => !p.pinned && p.x > 320 && p.x < 450 && p.y < 600);
  if (chassis.length) world.addBalloon(385, 460, chassis[0]);
  // A gentle push only on the rover's own points (wheels and the chassis
  // joints between x 340 and 430): the bridge foot at x 448 must not be
  // shoved. A small push is enough — the solver adds speed to a pushed
  // rolling wheel, so 2 px a step already carries it over the river.
  for (const p of world.points) {
    const isRover = !p.pinned && p.y > 540 && (p.kind === 'wheel' || (p.x >= 340 && p.x <= 430));
    if (isRover) { p.px -= 3; p.py -= 2; }
  }
  run(world, 0.9);
  return { screen: SCREEN_PLAY, best: 0 };
}

// Bridge: the bridge spanning the river with the ball halfway across and
// the planks sagging under it.
function stageBridge(world, builder) {
  builder.demoBridge();
  builder.demoTower();
  run(world, 3.2);
  return { screen: SCREEN_PLAY, best: 0 };
}

export function stageShot(name, world, builder) {
  world.reset();
  builder.parts = 0;
  if (name === 'collapse') return stageCollapse(world, builder);
  if (name === 'flight') return stageFlight(world, builder);
  if (name === 'bridge') return stageBridge(world, builder);
  return stageCover(world, builder);
}
