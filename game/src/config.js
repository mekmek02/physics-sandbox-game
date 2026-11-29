// Tumbleworks — tuning numbers and colours in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const GRAVITY = 980;
// The river gap in the ground: left cliff ends here, right cliff starts here.
export const GAP = { left: 460, right: 820, groundY: 640, floorY: 702 };
// The tower goal line and the hoop the ball must reach.
export const TOWER_LINE_Y = 200;
export const HOOP = { x: 1185, y: 470, r: 44 };
export const TOOLBAR_H = 56;
export const MATERIALS = {
  wood: { color: '#b07a3e', dark: '#7d5426', width: 10, breakStrain: 0.34, name: 'Wood beam' },
  steel: { color: '#9aa7b5', dark: '#5d6b7a', width: 8, breakStrain: 0.16, name: 'Steel beam' },
  rope: { color: '#e8d8a8', dark: '#b39b62', width: 3, breakStrain: 0.55, name: 'Rope' },
  crate: { color: '#c98f4a', dark: '#8a5f2c', width: 8, breakStrain: 0.30, name: 'Crate' },
};
export const PALETTE = {
  skyTop: '#7ec8f2', skyBottom: '#dff3ff', sun: '#ffd94d',
  hillFar: '#8fc98a', hillNear: '#5da85f', ground: '#7a5230', grass: '#58a34c',
  water: '#3d9bd6', waterDeep: '#2a6ea8', panel: '#20242e', panelEdge: '#3a4152',
  text: '#f2f5f8', muted: '#aab4c2', accent: '#ffb347', danger: '#e5534b',
  towerLine: '#e5534b', hoop: '#ff5d8f',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'tumbleworks.best';
export const TOOLS = [
  { id: 'beam', key: '1', label: 'Beam', hint: 'Drag to build a wood beam' },
  { id: 'steel', key: '2', label: 'Steel', hint: 'Drag to build a strong steel beam' },
  { id: 'rope', key: '3', label: 'Rope', hint: 'Drag to hang a rope (pulls only)' },
  { id: 'crate', key: '4', label: 'Crate', hint: 'Click to drop a wooden crate' },
  { id: 'wheel', key: '5', label: 'Wheel', hint: 'Click near a beam to add a wheel' },
  { id: 'balloon', key: '6', label: 'Balloon', hint: 'Click near a beam to add lift' },
  { id: 'ball', key: '7', label: 'Ball', hint: 'Click to spawn a bouncy ball' },
  { id: 'grab', key: '8', label: 'Grab', hint: 'Drag parts around' },
  { id: 'bomb', key: '9', label: 'Bomb', hint: 'Click to blast parts apart' },
  { id: 'erase', key: '0', label: 'Erase', hint: 'Click a part to remove it' },
];
