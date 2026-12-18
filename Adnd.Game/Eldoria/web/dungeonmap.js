// The dungeon map: only blocks the party has seen are drawn. A small map follows the party; a big one (M) shows the whole level.
import { BLOCK, GRID_W, GRID_H, edgeKey } from './dungeongen.js';

const SMALL = 320;
const BIG = 720;
const MAX_ZOOM = 3;

export function createDungeonMap(dungeon, title) {
  const L = dungeon.level;
  const mk = (id, size) => {
    const c = document.createElement('canvas');
    c.id = id;
    c.width = c.height = size;
    document.body.appendChild(c);
    return c;
  };
  const small = mk('dungeonmap', SMALL);
  const big = mk('dungeonbig', BIG);
  big.style.display = 'none';
  const gs = small.getContext('2d'), gb = big.getContext('2d');
  let zoom = 1;
  let bigOpen = false;
  let last = { p: { x: 0, z: 0 }, yaw: 0 };

  const passable = key => L.joined.has(key) && !(L.doors.get(key)?.kind === 'secret' && !dungeon.found.has(key));
  const DIRS = [{ dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 }];

  const allCells = () => L.owner.flatMap((row, bz) => row.flatMap((o, bx) => o === -1 ? [] : [`${bx},${bz}`]));

  function render(g, size, s, cx, cz, p, yaw, caption, all = false) {
    // Blackburrow's big map shows the whole level, not only what the party has seen.
    const seen = all ? allCells() : dungeon.explored;
    g.clearRect(0, 0, size, size);
    g.fillStyle = 'rgba(10, 8, 6, 0.55)';
    g.fillRect(0, 0, size, size);
    const sx = bx => size / 2 + (bx * BLOCK - cx) / BLOCK * s;
    const sz = bz => size / 2 + (bz * BLOCK - cz) / BLOCK * s;

    for (const k of seen) {
      const [bx, bz] = k.split(',').map(Number);
      g.fillStyle = L.owner[bz][bx] >= 0 ? '#5d5040' : '#3f382d';
      g.fillRect(sx(bx), sz(bz), s + 0.5, s + 0.5);
    }
    g.lineCap = 'round';
    for (const k of seen) {
      const [bx, bz] = k.split(',').map(Number);
      for (const d of DIRS) {
        const key = edgeKey(bx, bz, bx + d.dx, bz + d.dz);
        // Endpoints of this side of the block.
        const x0 = d.dx === 1 ? bx + 1 : bx, z0 = d.dz === 1 ? bz + 1 : bz;
        const x1 = d.dz !== 0 ? x0 + 1 : x0, z1 = d.dx !== 0 ? z0 + 1 : z0;
        const door = L.doors.get(key);
        let color = null, width = 2;
        if (!passable(key)) color = '#d2c29a';
        else if (door?.kind === 'door') { color = '#e0a040'; width = 4; }
        else if (door?.kind === 'arch') { color = '#8fb8d0'; width = 3; }
        else if (door?.kind === 'secret') { color = '#c080e0'; width = 4; }
        if (!color) continue;
        g.strokeStyle = color; g.lineWidth = width;
        g.beginPath(); g.moveTo(sx(x0), sz(z0)); g.lineTo(sx(x1), sz(z1)); g.stroke();
      }
    }
    for (const st of L.portals ?? [L.stairs.up, L.stairs.down, L.stairs.elevator]) {
      if (!st || (!all && !dungeon.explored.has(`${st.bx},${st.bz}`))) continue;
      const x = size / 2 + (st.x - cx) / BLOCK * s, y = size / 2 + (st.z - cz) / BLOCK * s;
      const r = Math.max(5, s * 0.22);
      if (st.kind === 'portal') {
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = st.toId === null ? '#a07060' : '#80e090'; g.fill();
        g.strokeStyle = '#101010'; g.lineWidth = 1; g.stroke();
        if (all && st.label) {
          g.font = 'bold 12px Georgia, serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#101010';
          g.strokeText(st.label, x, y - r - 4); g.fillStyle = '#f0e6c8'; g.fillText(st.label, x, y - r - 4);
        }
        continue;
      }
      if (st.kind === 'elevator') {
        g.fillStyle = '#e0c060'; g.fillRect(x - r, y - r, r * 2, r * 2);
        g.strokeStyle = '#101010'; g.lineWidth = 1; g.strokeRect(x - r, y - r, r * 2, r * 2);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y); g.moveTo(x - r * 0.6, y); g.lineTo(x + r * 0.6, y); g.stroke();
        continue;
      }
      g.beginPath();
      if (st.kind === 'up') { g.moveTo(x, y - r); g.lineTo(x + r, y + r); g.lineTo(x - r, y + r); } else { g.moveTo(x, y + r); g.lineTo(x + r, y - r); g.lineTo(x - r, y - r); }
      g.closePath();
      g.fillStyle = st.kind === 'up' ? '#80e090' : '#e07070'; g.fill();
      g.strokeStyle = '#101010'; g.lineWidth = 1; g.stroke();
    }
    // The party.
    const px = size / 2 + (p.x - cx) / BLOCK * s, pz = size / 2 + (p.z - cz) / BLOCK * s;
    g.save();
    g.translate(px, pz);
    g.rotate(-yaw);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath();
    g.fillStyle = '#ffe27a'; g.fill(); g.strokeStyle = '#201400'; g.lineWidth = 1.5; g.stroke();
    g.restore();
    g.fillStyle = '#f0e6c8'; g.textAlign = 'left'; g.font = 'bold 12px Georgia, serif';
    g.fillText(caption, 8, 16);
  }

  function draw(p, yaw) {
    last = { p, yaw };
    if (bigOpen) {
      const s = BIG / (Math.max(GRID_W, GRID_H) + 1);
      render(gb, BIG, s, GRID_W * BLOCK / 2, GRID_H * BLOCK / 2, p, yaw, `${title} - M or Esc to close`, L.name === 'Blackburrow');
    }
    render(gs, SMALL, 28 * zoom, p.x, p.z, p, yaw, title);
  }
  const toggleBig = (open = !bigOpen) => { bigOpen = open; big.style.display = open ? 'block' : 'none'; if (open) draw(last.p, last.yaw); };
  small.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(MAX_ZOOM, Math.max(0.6, zoom * (e.deltaY < 0 ? 1.25 : 0.8))); }, { passive: false });

  return {
    draw, toggleBig,
    zoom: f => { zoom = Math.min(MAX_ZOOM, Math.max(0.6, zoom * f)); },
    get bigOpen() { return bigOpen; },
    setVisible: v => { small.style.display = v ? 'block' : 'none'; if (!v) big.style.display = 'none'; },
    remove: () => { small.remove(); big.remove(); }
  };
}
