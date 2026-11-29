// Tumbleworks boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there.
// ?seed=N fixes the demo pattern. ?shot=cover|collapse|flight|bridge (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './physics.js';
import { createBuilder } from './builder.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261129;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const builder = createBuilder(world);
const renderer = createRenderer(canvas);
const audio = createAudio();
let best = 0;
try { best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { best = 0; }

world.onBreak = () => audio.crack();
world.onImpact = (strength) => audio.thud(strength);

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage can be off */ }
}

function runShot(name) {
  const scene = stageShot(name, world, builder);
  builder.checkGoals();
  let painted = 0;
  function paint() {
    renderer.draw(world, builder, scene.screen, null, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let dragStart = null;
  let grabbed = null;

  function announce(message) { status.textContent = message; }

  function startGame() {
    screen = SCREEN_PLAY;
    builder.demoAll();
    announce('Building. Drag with Beam to build, press D for a demo.');
  }

  const hooks = {
    selectTool(id) {
      builder.tool = id;
      const tool = id.charAt(0).toUpperCase() + id.slice(1);
      builder.message = tool + ' selected.';
      audio.pop();
    },
    pressButton(id) {
      if (id === 'play') { world.paused = !world.paused; screen = world.paused ? SCREEN_PAUSED : SCREEN_PLAY; }
      else if (id === 'quake') { world.quake = 1.0; world.shake = 12; audio.thud(1); builder.message = 'Quake! Hold on to your tower.'; }
      else if (id === 'wind') { world.wind = world.wind ? 0 : 180; builder.message = world.wind ? 'Wind blowing right.' : 'Wind off.'; }
      else if (id === 'demo') { builder.demoAll(); builder.checkGoals(); }
      else if (id === 'clear') { builder.clearAll(); }
    },
    togglePlay() {
      if (screen === SCREEN_TITLE) startGame();
      else { world.paused = !world.paused; screen = world.paused ? SCREEN_PAUSED : SCREEN_PLAY; }
    },
    pressField(x, y) {
      audio.ensure();
      if (screen === SCREEN_TITLE) { startGame(); return; }
      dragStart = { x, y };
      if (builder.tool === 'grab') grabbed = builder.nearestPoint(x, y, 30);
      else if (['crate', 'ball', 'wheel', 'balloon', 'bomb', 'erase'].includes(builder.tool)) {
        builder.spawnAt(builder.tool, x, y);
        audio.pop();
      }
    },
    dragTo(x, y) {
      if (grabbed) { grabbed.x = x; grabbed.y = y; grabbed.px = x; grabbed.py = y; }
    },
    releaseField(x1, y1, x2, y2) {
      grabbed = null;
      if (screen !== SCREEN_PLAY) return;
      if (['beam', 'steel', 'rope'].includes(builder.tool)) {
        const mat = builder.tool === 'steel' ? 'steel' : builder.tool === 'rope' ? 'rope' : 'wood';
        if (builder.buildBeam(x1, y1, x2, y2, mat)) audio.pop();
      }
      dragStart = null;
    },
  };

  const input = createInput(canvas, renderer, hooks);

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_PLAY && !world.paused) {
      while (accumulator >= STEP) {
        world.step(STEP);
        accumulator -= STEP;
      }
      builder.checkGoals();
      const score = builder.score();
      if (score > best) { best = score; saveBest(best); }
    } else {
      accumulator = 0;
    }
    const drag = input.drag && ['beam', 'steel', 'rope'].includes(builder.tool)
      ? { x1: input.drag.x1, y1: input.drag.y1, x2: input.drag.x2, y2: input.drag.y2 }
      : null;
    renderer.draw(world, builder, screen, drag, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { world.paused = true; screen = SCREEN_PAUSED; }
  });

  announce('Tumbleworks. Press Space or click to start building.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
