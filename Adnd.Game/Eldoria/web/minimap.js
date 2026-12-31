// Overland minimap: north-up terrain colours around the party, with the city of Mythgar and an arrow for the camera heading.
// A second, larger overview (the world map) can be toggled with M.
import { CITY, PLACES, ROADS, STATIONS, DUNGEON_ENTRANCE, HALAS, halasDist } from './citylayout.js';
import { mountainRise, everfrostSnow } from './landmarks.js';
import { everfrostPaths, everfrostMasks, everfrostLabel } from './everfrost.js';
import { zoneMap } from './zones.js';
import { BLACKBURROW_ENTRANCE } from './blackburrow.js';
import { EASTWATCH, NORTHWATCH } from './castlelayout.js';
import { QEYNOS, QEYNOS_BLACKBURROW, QEYNOS_SPOTS, SUREFALL, NORTH_QEYNOS, KARANA, KARANA_SITES, qeynosLand, qeynosRoadDist, qeynosMountainRise } from './qeynos.js';

const SIZE = 320;          // on-screen pixels
const CELL = 4;            // world units per map cell
const CELLS = 240;         // cached cells per side (larger than the view so walking does not redraw every frame)
const PX = 2;              // screen pixels per cell

const WORLD_SIZE = 720;    // world map canvas pixels
const WORLD_CELL = 8;      // world units per world-map cell
const WORLD_CELLS = 300;   // cells per side, so the map spans 2400 world units (the stations sit at +/-900)

const COLORS = {
  Water: '#2a6f9e', Marsh: '#6e8f7a', Mountains: '#8a8478', Hills: '#8f8a5a', Forest: '#2f5a2a',
  Desert: '#d2bd7a', Scrub: '#8c8a4a', Rough: '#6f7f45', Plain: '#4f7f35'
};
const colorAt = (world, x, z) => {
  const hd = halasDist(x, z);
  if (hd < 0) return '#f2f6fc';
  if (hd < 14) return '#9ec8e6';
  if (world.surfaceAt(x, z) > 1) return '#2a6f9e';
  const ef = everfrostMasks(x, z);
  if (qeynosMountainRise(x, z) > 20) return qeynosMountainRise(x, z) > 60 ? '#f2f4f7' : '#8d8d92';
  if (qeynosLand(x, z) > 0.4) return qeynosRoadDist(x, z) < 3.5 ? '#d8c89a' : '#5f9a45';
  if (ef.region > 0.4 && ef.ridge > 16) return '#a6b6c3';
  if (everfrostSnow(x, z) > 0.5) return '#f2f6fc';
  if (mountainRise(x, z) > 20) return mountainRise(x, z) > 80 ? '#f2f4f7' : '#8d8d92';
  return world.heightAt(x, z) > 62 ? '#f2f4f7' : (COLORS[world.terrainAt(x, z)] ?? '#4f7f35');
};

const MAX_ZOOM = 4;
const clampZoom = z => Math.min(MAX_ZOOM, Math.max(1, z));
const WHEEL_STEP = e => (e.deltaY < 0 ? 1.25 : 0.8);

// Draws the roads; (sx, sz) is the screen position of world (0, 0) and k is screen pixels per world unit.
function drawRoads(g, sx, sz, k) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of ROADS) {
    g.beginPath();
    r.pts.forEach(([x, z], i) => (i ? g.lineTo(sx + x * k, sz + z * k) : g.moveTo(sx + x * k, sz + z * k)));
    g.strokeStyle = '#d8c89a'; g.lineWidth = Math.max(2, r.width * k);
    g.stroke();
  }
  for (const r of everfrostPaths) {
    if (r.pts.length < 2) continue;
    g.beginPath();
    r.pts.forEach(([x, z], i) => (i ? g.lineTo(sx + x * k, sz + z * k) : g.moveTo(sx + x * k, sz + z * k)));
    g.strokeStyle = r.kind === 'river' ? '#7fb7d2' : '#bcc9cf';
    g.lineWidth = Math.max(2, r.width * 2 * k);
    g.stroke();
  }
}

// Draws the walled city (and optionally its enterable places). (sx, sz) is the screen position of world (0, 0)
// and k is screen pixels per world unit.
function drawCity(g, sx, sz, k, labelSize, dots) {
  const w = CITY.wall * k, gate = CITY.gateHalf * k;
  const cx = sx + CITY.x * k, cz = sz + CITY.z * k;
  g.fillStyle = 'rgba(190, 170, 130, 0.55)';
  g.fillRect(cx - w, cz - w, w * 2, w * 2);
  g.strokeStyle = '#3a2a10'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx - gate, cz + w); g.lineTo(cx - w, cz + w); g.lineTo(cx - w, cz - w); g.lineTo(cx + w, cz - w);
  g.lineTo(cx + w, cz + w); g.lineTo(cx + gate, cz + w);
  g.stroke();
  if (dots) {
    for (const p of PLACES) {
      g.beginPath(); g.arc(sx + p.x * k, sz + p.z * k, 3, 0, Math.PI * 2);
      g.fillStyle = p.color; g.fill(); g.strokeStyle = '#201400'; g.lineWidth = 1; g.stroke();
    }
  }
  g.font = `bold ${labelSize}px Georgia, serif`;
  g.textAlign = 'center';
  g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText('Mythgar', cx, cz - w - 4);
  g.fillStyle = '#ffe9a8'; g.fillText('Mythgar', cx, cz - w - 4);
  const hx = sx + HALAS.labelAt[0] * k, hz = sz + HALAS.labelAt[1] * k;
  g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText(HALAS.name, hx, hz);
  g.fillStyle = '#d8ecff'; g.fillText(HALAS.name, hx, hz);
  const ex = sx + everfrostLabel.pos[0] * k, ez = sz + everfrostLabel.pos[1] * k;
  g.strokeText(everfrostLabel.name, ex, ez);
  g.fillText(everfrostLabel.name, ex, ez);
}

// Dragonfly stations: an orange diamond with the station name.
function drawStations(g, sx, sz, k, labelSize) {
  g.font = `bold ${labelSize}px Georgia, serif`;
  g.textAlign = 'center';
  const cx = sx + EASTWATCH.x * k, cz = sz + EASTWATCH.z * k, w = EASTWATCH.wall * k;
  g.fillStyle = 'rgba(190, 170, 130, 0.65)';
  g.fillRect(cx - w, cz - w, 2 * w, 2 * w);
  g.strokeStyle = '#3a2a10'; g.lineWidth = 2; g.strokeRect(cx - w, cz - w, 2 * w, 2 * w);
  g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText(EASTWATCH.name, cx, cz - w - 5);
  g.fillStyle = '#ffe9a8'; g.fillText(EASTWATCH.name, cx, cz - w - 5);
  const nx = sx + NORTHWATCH.x * k, nz = sz + NORTHWATCH.z * k;
  const nw = NORTHWATCH.width * k, nd = NORTHWATCH.depth * k;
  g.fillStyle = 'rgba(190, 170, 130, 0.65)'; g.fillRect(nx - nw / 2, nz - nd / 2, nw, nd);
  g.strokeStyle = '#3a2a10'; g.lineWidth = 2; g.strokeRect(nx - nw / 2, nz - nd / 2, nw, nd);
  g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText(NORTHWATCH.name, nx, nz - nd / 2 - 5);
  g.fillStyle = '#ffe9a8'; g.fillText(NORTHWATCH.name, nx, nz - nd / 2 - 5);
  for (const s of STATIONS) {
    const x = sx + s.x * k, y = sz + s.z * k;
    g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.closePath();
    g.fillStyle = '#ff9a2a'; g.fill(); g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText(s.name, x, y - 10);
    g.fillStyle = '#ffd9a0'; g.fillText(s.name, x, y - 10);
  }
  const d = DUNGEON_ENTRANCE;
  const x = sx + d.x * k, y = sz + d.z * k;
  g.fillStyle = '#c04040'; g.fillRect(x - 5, y - 5, 10, 10);
  g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.strokeRect(x - 5, y - 5, 10, 10);
  g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText('Dungeon', x, y + 18);
  g.fillStyle = '#ffb0b0'; g.fillText('Dungeon', x, y + 18);
  const b = BLACKBURROW_ENTRANCE, bx = sx + b.x * k, bz = sz + b.z * k;
  g.fillStyle = '#c04040'; g.fillRect(bx - 5, bz - 5, 10, 10);
  g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.strokeRect(bx - 5, bz - 5, 10, 10);
  g.lineWidth = 3; g.strokeText('Blackburrow', bx, bz + 18);
  g.fillStyle = '#ffb0b0'; g.fillText('Blackburrow', bx, bz + 18);
  const q = QEYNOS, qx = sx + (q.x0 + q.x1) / 2 * k, qz = sz + (q.z0 + 28) * k;
  g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText('QEYNOS HILLS', qx, qz);
  g.fillStyle = '#d8f0b0'; g.fillText('QEYNOS HILLS', qx, qz);
  const gt = QEYNOS_BLACKBURROW, gx = sx + gt.x * k, gz = sz + gt.z * k;
  g.fillStyle = '#c04040'; g.fillRect(gx - 5, gz - 5, 10, 10);
  g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.strokeRect(gx - 5, gz - 5, 10, 10);
  g.lineWidth = 3; g.strokeText('Blackburrow', gx, gz + 18);
  g.fillStyle = '#ffb0b0'; g.fillText('Blackburrow', gx, gz + 18);
  for (const s of QEYNOS_SPOTS) {
    g.fillStyle = '#f0e6c8'; g.beginPath(); g.arc(sx + s.x * k, sz + s.z * k, 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.stroke();
  }
  for (const [text, lx, lz] of [['WESTERN PLAINS OF KARANA', (KARANA.x0 + KARANA.xSplit) / 2, KARANA.z0 + 28], ['NORTHERN PLAINS OF KARANA', (KARANA.xSplit + KARANA.xEast) / 2, KARANA.z0 + 28], ['EASTERN PLAINS OF KARANA', (KARANA.xEast + KARANA.x1) / 2, KARANA.z0 + 28], ['SOUTHERN PLAINS OF KARANA', (KARANA.x0 + KARANA.xEast) / 2, KARANA.zSouth + 40], ['GORGE OF KING XORBB', (KARANA.xGorge + KARANA.x1) / 2, KARANA.z0 + 60]]) {
    g.lineWidth = 3; g.strokeStyle = '#201400'; g.strokeText(text, sx + lx * k, sz + lz * k);
    g.fillStyle = '#d8f0b0'; g.fillText(text, sx + lx * k, sz + lz * k);
  }
  for (const t of [SUREFALL, NORTH_QEYNOS, ...KARANA_SITES]) {
    const tx = sx + t.x * k, tz = sz + t.z * k;
    g.fillStyle = '#f0e6c8'; g.beginPath(); g.arc(tx, tz, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.stroke();
    g.lineWidth = 3; g.strokeText(t.name, tx, tz - 10);
    g.fillStyle = '#d8f0b0'; g.fillText(t.name, tx, tz - 10);
  }
}

// Zone boundaries as dashed gold lines; zone names are written on the world map only.
function drawZones(g, sx, sz, k, labelSize) {
  const { edges, labels } = zoneMap();
  g.save();
  g.setLineDash([6, 4]); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255, 214, 90, 0.9)';
  g.beginPath();
  for (const [x1, z1, x2, z2] of edges) { g.moveTo(sx + x1 * k, sz + z1 * k); g.lineTo(sx + x2 * k, sz + z2 * k); }
  g.stroke();
  g.restore();
  if (!labelSize) return;
  g.font = `italic bold ${labelSize}px Georgia, serif`; g.textAlign = 'center';
  for (const l of labels) {
    g.lineWidth = 3; g.strokeStyle = 'rgba(20, 14, 0, 0.85)'; g.strokeText(l.name.toUpperCase(), sx + l.x * k, sz + l.z * k);
    g.fillStyle = l.color; g.fillText(l.name.toUpperCase(), sx + l.x * k, sz + l.z * k);
  }
}

function drawArrow(g, x, y, yaw, s) {
  g.save();
  g.translate(x, y);
  g.rotate(-yaw);   // forward is (-sin yaw, -cos yaw) in world x/z, the arrow points up at yaw 0
  g.beginPath();
  g.moveTo(0, -9 * s); g.lineTo(6 * s, 7 * s); g.lineTo(0, 3 * s); g.lineTo(-6 * s, 7 * s); g.closePath();
  g.fillStyle = '#ffe27a'; g.fill();
  g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.stroke();
  g.restore();
}

export function createMinimap(world) {
  const canvas = document.createElement('canvas');
  canvas.id = 'minimap';
  canvas.width = canvas.height = SIZE;
  document.body.appendChild(canvas);
  const g = canvas.getContext('2d');

  const cache = document.createElement('canvas');
  cache.width = cache.height = CELLS;
  const cg = cache.getContext('2d');
  let cx = Infinity, cz = Infinity;

  function rebuild(px, pz) {
    cx = Math.round(px / CELL) * CELL;
    cz = Math.round(pz / CELL) * CELL;
    for (let j = 0; j < CELLS; j++) {
      for (let i = 0; i < CELLS; i++) {
        cg.fillStyle = colorAt(world, cx + (i - CELLS / 2) * CELL, cz + (j - CELLS / 2) * CELL);
        cg.fillRect(i, j, 1, 1);
      }
    }
  }

  // World map: a big overview centred on where the party was when it was built.
  const big = document.createElement('canvas');
  big.id = 'worldmap';
  big.width = big.height = WORLD_SIZE;
  big.style.display = 'none';
  document.body.appendChild(big);
  const bg = big.getContext('2d');
  let worldOpen = false;
  let terrain = null;
  let wzoom = 1, mzoom = 1;

  function buildWorld() {
    terrain = document.createElement('canvas');
    terrain.width = terrain.height = WORLD_CELLS;
    const tg = terrain.getContext('2d');
    for (let j = 0; j < WORLD_CELLS; j++) {
      for (let i = 0; i < WORLD_CELLS; i++) {
        tg.fillStyle = colorAt(world, (i - WORLD_CELLS / 2) * WORLD_CELL, (j - WORLD_CELLS / 2) * WORLD_CELL);
        tg.fillRect(i, j, 1, 1);
      }
    }
  }

  function drawWorld(p, yaw) {
    if (!terrain) buildWorld();
    const span = WORLD_CELLS * WORLD_CELL;
    const k = WORLD_SIZE / span * wzoom;   // screen pixels per world unit
    bg.imageSmoothingEnabled = false;
    bg.clearRect(0, 0, WORLD_SIZE, WORLD_SIZE);
    // Fully zoomed out the whole world is shown; zooming in slides the view toward the party.
    const f = Math.min(1, Math.max(0, (wzoom - 1) / 1.5));
    const sx = WORLD_SIZE / 2 - p.x * f * k, sz = WORLD_SIZE / 2 - p.z * f * k;
    bg.drawImage(terrain, sx - span / 2 * k, sz - span / 2 * k, span * k, span * k);
    drawZones(bg, sx, sz, k, 11);
    drawRoads(bg, sx, sz, k);
    drawCity(bg, sx, sz, k, 16, wzoom >= 3);
    drawStations(bg, sx, sz, k, 14);
    drawArrow(bg, sx + p.x * k, sz + p.z * k, yaw, 1.2);
    bg.textAlign = 'center'; bg.font = 'bold 14px Georgia, serif';
    bg.fillStyle = '#f0e6c8'; bg.fillText('N', WORLD_SIZE / 2, 18);
    bg.textAlign = 'left'; bg.font = '13px Georgia, serif';
    bg.fillText('World map - wheel or +/- to zoom - M or Esc to close', 10, WORLD_SIZE - 10);
  }

  let last = { p: { x: 0, z: 0 }, yaw: 0 };

  function draw(p, yaw) {
    last = { p, yaw };
    if (worldOpen) drawWorld(p, yaw);
    const px = PX * mzoom;   // screen pixels per cell
    if (Math.abs(p.x - cx) > (CELLS / 2 - SIZE / px / 2 - 2) * CELL || Math.abs(p.z - cz) > (CELLS / 2 - SIZE / px / 2 - 2) * CELL) rebuild(p.x, p.z);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, SIZE, SIZE);
    // The cached cell under the party sits at the centre of the canvas.
    const dx = (cx - p.x) / CELL * px, dz = (cz - p.z) / CELL * px;
    g.drawImage(cache, SIZE / 2 + dx - CELLS * px / 2, SIZE / 2 + dz - CELLS * px / 2, CELLS * px, CELLS * px);
    const sx = SIZE / 2 - p.x / CELL * px, sz = SIZE / 2 - p.z / CELL * px;
    drawZones(g, sx, sz, px / CELL, 0);
    drawRoads(g, sx, sz, px / CELL);
    drawCity(g, sx, sz, px / CELL, 12, true);
    drawStations(g, sx, sz, px / CELL, 10);
    drawArrow(g, SIZE / 2, SIZE / 2, yaw, 1);

    g.fillStyle = '#f0e6c8';
    g.font = 'bold 11px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('N', SIZE / 2, 12);
  }

  function zoomWorld(f) { wzoom = clampZoom(wzoom * f); if (worldOpen) drawWorld(last.p, last.yaw); }
  canvas.addEventListener('wheel', e => { e.preventDefault(); mzoom = clampZoom(mzoom * WHEEL_STEP(e)); }, { passive: false });
  big.addEventListener('wheel', e => { e.preventDefault(); zoomWorld(WHEEL_STEP(e)); }, { passive: false });

  function toggleWorld(open = !worldOpen) {
    worldOpen = open;
    big.style.display = open ? 'block' : 'none';
    if (open) drawWorld(last.p, last.yaw);
  }

  return {
    canvas, draw, toggleWorld, zoomWorld,
    zoomMap: f => { mzoom = clampZoom(mzoom * f); },
    get worldOpen() { return worldOpen; },
    setVisible: v => { canvas.style.display = v ? 'block' : 'none'; },
    remove: () => { canvas.remove(); big.remove(); }
  };
}
