import { layout } from './layout.js';

// Makes the small HUD views collapsible: a "-" button on the view folds it into an icon, and the icon expands it again.
const css = document.createElement('style');
css.textContent = `
  .panel-collapsed { display: none !important; }
  body.map-collapsed #minimap, body.map-collapsed #dungeonmap { display: none !important; }
  body.map-collapsed #help.withMap { right: 56px !important; }
  .pbtn { position: fixed; z-index: 30; box-sizing: border-box; cursor: pointer; padding: 0; color: #f0e6c8;
          background: rgba(40, 28, 10, 0.9); border: 1px solid #8a7340; border-radius: 4px; font: 14px Georgia, serif; display: none; }
  .pbtn:hover { background: #6a4a20; }
  .pbtn.mini { width: 20px; height: 20px; line-height: 16px; }
  .pbtn.icon { width: 36px; height: 36px; font-size: 20px; line-height: 30px; }
`;
document.head.appendChild(css);

const store = {
  get: k => layout.get('eldoria.panel.' + k) === '1',
  set: (k, v) => layout.set('eldoria.panel.' + k, v ? '1' : '0'),
};

const mapEl = () => {
  const maps = [document.getElementById('minimap'), document.getElementById('dungeonmap')].filter(Boolean);
  return maps.find(m => m.style.display !== 'none') ?? maps[0];
};
const mapVisible = () => { const m = mapEl(); return !!m && m.style.display !== 'none'; };

// home(): where the icon sits while collapsed. el(): the view itself. apply(c): collapses or expands it.
const panels = [
  { key: 'hud', icon: '\u{1F465}', title: 'Party and position', el: () => document.getElementById('hud'),
    home: () => ({ left: 12, top: 12 }) },
  { key: 'log', icon: '\u{1F4DC}', title: 'Event log', el: () => document.getElementById('log'),
    home: () => ({ left: 12, bottom: 12 }) },
  { key: 'fxbar', icon: '\u2694', title: 'Battle simulation controls', el: () => document.getElementById('fxbar'),
    home: () => ({ left: window.innerWidth / 2 - 18, top: 12 }) },
  { key: 'help', icon: '\u2753', title: 'Controls help', el: () => document.getElementById('help'),
    home: () => ({ right: mapState() === 'full' ? 352 : mapState() === 'icon' ? 56 : 12, bottom: 12 }) },
  { key: 'map', icon: '\u{1F5FA}', title: 'Map', el: mapEl, home: () => ({ right: 12, bottom: 12 }), isMap: true },
];

function mapState() {
  if (!mapEl() || !mapVisible()) return 'none';
  return document.body.classList.contains('map-collapsed') ? 'icon' : 'full';
}

for (const p of panels) {
  p.collapsed = store.get(p.key);
  p.btn = document.createElement('button');
  p.btn.className = 'pbtn';
  p.btn.addEventListener('click', e => { e.stopPropagation(); p.collapsed = !p.collapsed; store.set(p.key, p.collapsed); update(); });
  p.btn.addEventListener('mousedown', e => e.stopPropagation());
  document.body.appendChild(p.btn);
}

function place(btn, pos) {
  btn.style.left = pos.left !== undefined ? pos.left + 'px' : 'auto';
  btn.style.right = pos.right !== undefined ? pos.right + 'px' : 'auto';
  btn.style.top = pos.top !== undefined ? pos.top + 'px' : 'auto';
  btn.style.bottom = pos.bottom !== undefined ? pos.bottom + 'px' : 'auto';
}

function update() {
  document.body.classList.toggle('map-collapsed', panels.find(p => p.isMap).collapsed);
  for (const p of panels) {
    const el = p.el();
    if (!p.isMap) el?.classList.toggle('panel-collapsed', p.collapsed);
    const present = p.isMap ? mapVisible() : !!el;
    if (!present) { p.btn.style.display = 'none'; continue; }
    p.btn.style.display = 'block';
    if (p.collapsed) {
      p.btn.className = 'pbtn icon';
      p.btn.textContent = p.icon;
      p.btn.title = p.title + ' (click to expand)';
      place(p.btn, p.home());
    } else {
      p.btn.className = 'pbtn mini';
      p.btn.textContent = '\u2212';
      p.btn.title = 'Collapse to an icon';
      const r = el.getBoundingClientRect();
      place(p.btn, { left: r.right - 24, top: r.top + 3 });
    }
  }
}

setInterval(update, 150);
update();

// ---- resizing: a grip on the corner away from the anchored edges of the text areas ------------------------------
const gripCss = document.createElement('style');
gripCss.textContent = `
  .pgrip { position: fixed; z-index: 30; width: 14px; height: 14px; opacity: 0.55; display: none; touch-action: none; }
  .pgrip:hover { opacity: 1; }
  .pgrip.br { cursor: nwse-resize; background: linear-gradient(135deg, transparent 50%, #c9a24a 50%, #c9a24a 60%, transparent 60%, transparent 72%, #c9a24a 72%, #c9a24a 82%, transparent 82%); }
  .pgrip.tr { cursor: nesw-resize; background: linear-gradient(45deg, transparent 18%, #c9a24a 18%, #c9a24a 28%, transparent 28%, transparent 40%, #c9a24a 40%, #c9a24a 50%, transparent 50%); transform: scaleY(-1); }
  .pgrip.tl { cursor: nwse-resize; background: linear-gradient(135deg, #c9a24a 18%, transparent 18%, transparent 28%, #c9a24a 28%, #c9a24a 38%, transparent 38%); }
`;
document.head.appendChild(gripCss);

// corner: where the grip sits; the opposite corner stays put while the area grows.
const resizables = [
  { key: 'hud', corner: 'br', min: [160, 60] },
  { key: 'log', corner: 'tr', min: [160, 50] },
  { key: 'help', corner: 'tl', min: [160, 40] },
  { key: 'map', corner: 'tl', min: [140, 140], square: true, el: mapEl },
];
const sizeKey = k => 'eldoria.size.' + k;
// Positions: any view can be moved with its ✥ handle; the place is remembered and is kept inside the window.
const posKey = k => 'eldoria.pos.' + k;
function setPos(el, left, top) {
  if (!Number.isFinite(left) || !Number.isFinite(top)) return;
  if (el.id === 'fxbar') el.style.transform = 'none';
  const b = el.getBoundingClientRect();
  left = Math.min(Math.max(0, left), Math.max(0, window.innerWidth - b.width));
  top = Math.min(Math.max(0, top), Math.max(0, window.innerHeight - b.height));
  el.style.left = left + 'px'; el.style.top = top + 'px';
  el.style.setProperty('right', 'auto', 'important'); el.style.setProperty('bottom', 'auto', 'important');
}
function savePos(key, left, top) {
  layout.set(posKey(key), JSON.stringify([left, top]));
}
const moveCss = document.createElement('style');
moveCss.textContent = `.pmove { position: fixed; z-index: 30; width: 20px; height: 20px; box-sizing: border-box; padding: 0; cursor: move; color: #f0e6c8;
  background: rgba(40, 28, 10, 0.9); border: 1px solid #8a7340; border-radius: 4px; font: 14px/16px Georgia, serif; display: none; touch-action: none; }
  .pmove:hover { background: #6a4a20; }`;
document.head.appendChild(moveCss);
for (const p of panels) {
  p.mover = document.createElement('button');
  p.mover.className = 'pmove';
  p.mover.textContent = '\u2725';
  p.mover.title = 'Drag to move';
  document.body.appendChild(p.mover);
  p.mover.addEventListener('mousedown', e => e.stopPropagation());
  p.mover.addEventListener('pointerdown', e => {
    const el = p.el();
    if (!el) return;
    e.preventDefault(); e.stopPropagation();
    p.mover.setPointerCapture(e.pointerId);
    const start = el.getBoundingClientRect();
    const x0 = e.clientX, y0 = e.clientY;
    const move = m => setPos(el, start.left + m.clientX - x0, start.top + m.clientY - y0);
    const up = () => {
      p.mover.removeEventListener('pointermove', move);
      p.mover.removeEventListener('pointerup', up);
      const b = el.getBoundingClientRect();
      savePos(p.key, b.left, b.top);
    };
    p.mover.addEventListener('pointermove', move);
    p.mover.addEventListener('pointerup', up);
  });
}
function restorePositions() {
  for (const p of panels) {
    const el = p.el();
    if (!el || p.positioned === el || getComputedStyle(el).display === 'none') continue;
    p.positioned = el;
    try { const s = JSON.parse(layout.get(posKey(p.key)) ?? 'null'); if (s) setPos(el, s[0], s[1]); } catch { /* ignore */ }
  }
}
function placeMovers() {
  for (const p of panels) {
    const el = p.el();
    if (!el || p.collapsed || getComputedStyle(el).display === 'none') { p.mover.style.display = 'none'; continue; }
    const b = el.getBoundingClientRect();
    p.mover.style.display = 'block';
    p.mover.style.left = (b.right - 46) + 'px';
    p.mover.style.top = (b.top + 3) + 'px';
  }
}
for (const r of resizables) {
  r.el ??= () => document.getElementById(r.key);
  const apply = (w, h) => {
    const el = r.el();
    if (!el) return;
    w = Math.min(w, Math.max(r.min[0], window.innerWidth - 24));
    h = Math.min(h, Math.max(r.min[1], window.innerHeight - 24));
    if (r.square) w = h = Math.min(w, h);
    el.style.boxSizing = 'border-box';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.maxHeight = 'none';
    el.style.maxWidth = 'none';
    el.style.overflow = 'auto';
  };
  try { const s = JSON.parse(layout.get(sizeKey(r.key)) ?? 'null'); if (s?.every(Number.isFinite)) r.saved = s; } catch { /* ignore */ }
  r.grip = document.createElement('div');
  r.grip.className = 'pgrip ' + r.corner;
  r.grip.title = 'Drag to resize';
  document.body.appendChild(r.grip);
  r.grip.addEventListener('mousedown', e => e.stopPropagation());
  r.grip.addEventListener('pointerdown', e => {
    const el = r.el();
    if (!el) return;
    e.preventDefault(); e.stopPropagation();
    r.grip.setPointerCapture(e.pointerId);
    const start = el.getBoundingClientRect();
    const x0 = e.clientX, y0 = e.clientY;
    const dirX = r.corner === 'tl' ? -1 : 1, dirY = r.corner === 'br' ? 1 : -1;
    const move = m => {
      let w = Math.min(window.innerWidth - 24, Math.max(r.min[0], start.width + (m.clientX - x0) * dirX));
      let h = Math.min(window.innerHeight - 24, Math.max(r.min[1], start.height + (m.clientY - y0) * dirY));
      if (r.square) { w = h = Math.min(w, h); }
      apply(w, h);
      // keep the corner opposite the grip where it was, whatever edges the area was anchored to
      setPos(el, r.corner === 'tl' ? start.right - w : start.left, r.corner === 'br' ? start.top : start.bottom - h);
    };
    const up = () => {
      r.grip.removeEventListener('pointermove', move);
      r.grip.removeEventListener('pointerup', up);
      const b = el.getBoundingClientRect();
      r.saved = [b.width, b.height];
      layout.set(sizeKey(r.key), JSON.stringify(r.saved));
      savePos(r.key, b.left, b.top);
    };
    r.grip.addEventListener('pointermove', move);
    r.grip.addEventListener('pointerup', up);
  });
  r.restore = () => { const e = r.el(); if (r.saved && e && r.restored !== e) { apply(r.saved[0], r.saved[1]); r.restored = e; } };
}

function placeGrips() {
  for (const r of resizables) r.restore();
  restorePositions();
  placeMovers();
  for (const r of resizables) {
    r.restore();
    const el = r.el();
    const panel = panels.find(p => p.key === r.key);
    if (!el || panel.collapsed || getComputedStyle(el).display === 'none') { r.grip.style.display = 'none'; continue; }
    const b = el.getBoundingClientRect();
    r.grip.style.display = 'block';
    r.grip.style.left = (r.corner === 'tl' ? b.left + 1 : b.right - 15) + 'px';
    r.grip.style.top = (r.corner === 'br' ? b.bottom - 15 : r.corner === 'tr' ? b.top + 26 : b.top + 1) + 'px';
  }
}
setInterval(placeGrips, 150);
placeGrips();
window.addEventListener('resize', () => {
  for (const r of resizables) r.restored = null;
  for (const p of panels) p.positioned = null;
  placeGrips();
});
