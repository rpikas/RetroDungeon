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
  get: k => { try { return localStorage.getItem('eldoria.panel.' + k) === '1'; } catch { return false; } },
  set: (k, v) => { try { localStorage.setItem('eldoria.panel.' + k, v ? '1' : '0'); } catch { /* storage unavailable */ } },
};

const mapEl = () => document.getElementById('minimap') || document.getElementById('dungeonmap');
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
