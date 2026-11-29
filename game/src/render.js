// Drawing: sky, cliffs, river, tower line, hoop, every part, the build
// toolbar and the goals panel — all on one canvas, so a screenshot is
// exactly what a player sees.
import { FIELD, GAP, HOOP, MATERIALS, PALETTE, TOOLBAR_H, TOOLS, TOWER_LINE_Y } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const renderer = { toolRects: [], buttonRects: [] };

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(1120, 110, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((180 + i * 420 + time * 6) % 1400) - 60;
      const cy = 70 + i * 36;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.quadraticCurveTo(320, 520, 640, 630);
    ctx.quadraticCurveTo(980, 540, 1280, 620);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  }

  function drawGround(time) {
    // Cliffs left and right of the river gap.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, GAP.groundY, GAP.left, FIELD.height - GAP.groundY);
    ctx.fillRect(GAP.right, GAP.groundY, FIELD.width - GAP.right, FIELD.height - GAP.groundY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, GAP.groundY, GAP.left, 12);
    ctx.fillRect(GAP.right, GAP.groundY, FIELD.width - GAP.right, 12);
    // River in the gap, with moving wave lines.
    const water = ctx.createLinearGradient(0, GAP.groundY, 0, FIELD.height);
    water.addColorStop(0, PALETTE.water);
    water.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = water;
    ctx.fillRect(GAP.left, GAP.groundY, GAP.right - GAP.left, FIELD.height - GAP.groundY);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const wy = GAP.groundY + 22 + i * 18;
      ctx.beginPath();
      for (let x = GAP.left + 8; x < GAP.right - 8; x += 16) {
        const yy = wy + Math.sin(x / 34 + time * 2 + i * 2) * 3;
        if (x === GAP.left + 8) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Tower goal line with a flag.
    ctx.strokeStyle = PALETTE.towerLine;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.moveTo(60, TOWER_LINE_Y); ctx.lineTo(420, TOWER_LINE_Y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.towerLine;
    ctx.font = 'bold 15px ' + 'system-ui, sans-serif';
    ctx.fillText('TOWER LINE', 66, TOWER_LINE_Y - 10);
    // Hoop ring on the right cliff.
    ctx.strokeStyle = PALETTE.hoop;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(HOOP.x, HOOP.y, HOOP.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.hoop;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('HOOP', HOOP.x - 22, HOOP.y - HOOP.r - 8);
  }

  function drawParts(world) {
    for (const s of world.sticks) {
      if (!s.alive) continue;
      const mat = MATERIALS[s.mat] ?? MATERIALS.wood;
      ctx.strokeStyle = mat.color;
      ctx.lineWidth = mat.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (s.kind === 'rope') {
        const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2 + Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) * 0.08;
        ctx.moveTo(s.a.x, s.a.y);
        ctx.quadraticCurveTo(mx, my, s.b.x, s.b.y);
      } else {
        ctx.moveTo(s.a.x, s.a.y);
        ctx.lineTo(s.b.x, s.b.y);
      }
      ctx.stroke();
      if (s.mat === 'steel') {
        ctx.fillStyle = mat.dark;
        ctx.beginPath(); ctx.arc(s.a.x, s.a.y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s.b.x, s.b.y, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (s.mat === 'wood' && s.kind === 'beam') {
        ctx.strokeStyle = mat.dark;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y);
        ctx.stroke();
      }
    }
    for (const p of world.points) {
      if (p.pinned) continue;
      if (p.kind === 'wheel') {
        ctx.fillStyle = '#2b2f38';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c8d0dc';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 6, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i < 3; i += 1) {
          const a = p.angle + (i * Math.PI * 2) / 3;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(a) * (p.r - 4), p.y + Math.sin(a) * (p.r - 4));
        }
        ctx.stroke();
      } else if (p.kind === 'ball') {
        ctx.fillStyle = '#ff5d5d';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(p.x - 4, p.y - 5, 4, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'balloon') {
        ctx.fillStyle = '#ff6fb5';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath(); ctx.ellipse(p.x - 5, p.y - 7, 5, 8, -0.4, 0, Math.PI * 2); ctx.fill();
      } else if (p.mat === 'crate') {
        ctx.fillStyle = '#c98f4a';
        ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8a5f2c';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = '#3a2c18';
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawToolbar(builder, world) {
    renderer.toolRects = [];
    renderer.buttonRects = [];
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, TOOLBAR_H);
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('TUMBLEWORKS', 14, 35);
    let x = 190;
    for (const tool of TOOLS) {
      const w = 68;
      const active = builder.tool === tool.id;
      ctx.fillStyle = active ? '#ffb347' : '#2e3442';
      roundRect(x, 8, w, 40, 8); ctx.fill();
      if (active) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; roundRect(x, 8, w, 40, 8); ctx.stroke(); }
      ctx.fillStyle = active ? '#20242e' : PALETTE.text;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(tool.label, x + 10, 26);
      ctx.fillStyle = active ? '#20242e' : PALETTE.muted;
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('[' + tool.key + ']', x + 10, 41);
      renderer.toolRects.push({ id: tool.id, x, y: 8, w, h: 40 });
      x += w + 5;
    }
    const buttons = [
      { id: 'play', label: world.paused ? 'Play' : 'Pause' },
      { id: 'quake', label: 'Quake' },
      { id: 'wind', label: world.wind ? 'Wind on' : 'Wind' },
      { id: 'demo', label: 'Demo' },
      { id: 'clear', label: 'Clear' },
    ];
    x = 930;
    for (const b of buttons) {
      const w = b.id === 'play' ? 66 : 58;
      ctx.fillStyle = '#3a4152';
      roundRect(x, 8, w, 40, 8); ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(b.label, x + 7, 33);
      renderer.buttonRects.push({ id: b.id, x, y: 8, w, h: 40 });
      x += w + 5;
    }
  }

  function drawGoals(builder, world) {
    const x = 980, y = 66, w = 286, h = 118;
    ctx.fillStyle = 'rgba(32,36,46,0.88)';
    roundRect(x, y, w, h, 10); ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('GOALS  •  Score ' + builder.score(), x + 12, y + 22);
    ctx.font = '13px system-ui, sans-serif';
    let yy = y + 46;
    for (const g of Object.values(builder.goals)) {
      ctx.fillStyle = g.done ? '#7be495' : PALETTE.muted;
      ctx.fillText((g.done ? '★ ' : '☆ ') + g.label, x + 12, yy);
      yy += 22;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Parts ' + builder.parts + '  •  Broken ' + world.broken, x + 12, yy + 2);
  }

  function drawHint(builder, drag) {
    ctx.fillStyle = 'rgba(32,36,46,0.88)';
    roundRect(14, FIELD.height - 44, 620, 30, 8); ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '13px system-ui, sans-serif';
    const tool = TOOLS.find((t) => t.id === builder.tool);
    ctx.fillText((tool ? tool.hint + '  •  ' : '') + builder.message, 24, FIELD.height - 25);
    if (drag) {
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(drag.x1, drag.y1); ctx.lineTo(drag.x2, drag.y2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(drag.x1, drag.y1, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(drag.x2, drag.y2, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawTitleOverlay() {
    ctx.fillStyle = 'rgba(20,24,34,0.55)';
    ctx.fillRect(0, TOOLBAR_H, FIELD.width, FIELD.height - TOOLBAR_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('TUMBLEWORKS', 330, 300);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Build it. Break it. Launch it over the river.', 360, 340);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('Click anywhere or press Space to start building', 380, 390);
  }

  renderer.draw = function (world, builder, screen, drag, best) {
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    drawSky(world.time);
    drawGround(world.time);
    drawParts(world);
    drawToolbar(builder, world);
    drawGoals(builder, world);
    drawHint(builder, drag);
    if (screen === SCREEN_TITLE) drawTitleOverlay();
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(20,24,34,0.5)';
      ctx.fillRect(0, TOOLBAR_H, FIELD.width, FIELD.height - TOOLBAR_H);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillText('PAUSED', 560, 360);
    }
    ctx.restore();
  };

  return renderer;
}
