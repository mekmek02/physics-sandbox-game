// Mouse and keyboard input: maps canvas pixels to the 1280x720 field,
// hits the toolbar buttons and tool buttons first, then the playfield.
import { FIELD, TOOLBAR_H, TOOLS } from './config.js';

export function createInput(canvas, renderer, hooks) {
  const input = { drag: null, mouse: { x: 0, y: 0 } };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function hit(rects, x, y) {
    for (const r of rects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
    }
    return null;
  }

  canvas.addEventListener('mousedown', (event) => {
    const p = toField(event);
    input.mouse = p;
    if (p.y < TOOLBAR_H) {
      const tool = hit(renderer.toolRects, p.x, p.y);
      if (tool) { hooks.selectTool(tool); return; }
      const button = hit(renderer.buttonRects, p.x, p.y);
      if (button) { hooks.pressButton(button); return; }
      return;
    }
    hooks.pressField(p.x, p.y);
    input.drag = { x1: p.x, y1: p.y, x2: p.x, y2: p.y, active: true };
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = toField(event);
    input.mouse = p;
    if (input.drag) { input.drag.x2 = p.x; input.drag.y2 = p.y; hooks.dragTo(p.x, p.y); }
  });

  window.addEventListener('mouseup', (event) => {
    if (!input.drag) return;
    const p = toField(event);
    hooks.releaseField(input.drag.x1, input.drag.y1, p.x, p.y);
    input.drag = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) { hooks.selectTool(tool.id); return; }
    if (event.code === 'Space') { event.preventDefault(); hooks.togglePlay(); }
    else if (event.key === 'q' || event.key === 'Q') hooks.pressButton('quake');
    else if (event.key === 'w' || event.key === 'W') hooks.pressButton('wind');
    else if (event.key === 'd' || event.key === 'D') hooks.pressButton('demo');
    else if (event.key === 'c' || event.key === 'C') hooks.pressButton('clear');
  });

  return input;
}
