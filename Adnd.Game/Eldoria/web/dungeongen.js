// Level generator for the Dungeon of Mythgar. The level is a grid of square blocks; each block is open floor or solid rock.
// Rooms are rectangles of blocks, corridors are one block wide, and every border between two open blocks is either a
// wall or a "joined" passage (plain opening, door, archway or secret door). No 3D here, so it can be reasoned about
// and reused for the minimap and for deeper levels later.
export const BLOCK = 6;      // world units per block
export const GRID_W = 30;
export const GRID_H = 30;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The border between two neighbouring blocks. 'v' borders run north-south (between x-1 and x), 'h' borders run
// east-west (between z-1 and z).
export function edgeKey(ax, az, bx, bz) {
  return ax !== bx ? `v${Math.max(ax, bx)},${az}` : `h${ax},${Math.max(az, bz)}`;
}
export function parseEdge(key) {
  const [x, z] = key.slice(1).split(',').map(Number);
  return { vertical: key[0] === 'v', x, z };
}
// World position of the middle of an edge.
export function edgeCentre(key) {
  const e = parseEdge(key);
  return e.vertical ? { x: e.x * BLOCK, z: (e.z + 0.5) * BLOCK, vertical: true } : { x: (e.x + 0.5) * BLOCK, z: e.z * BLOCK, vertical: false };
}

const DIRS = [{ dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 }];

export function generateLevel(level, seed = 1) {
  const rnd = mulberry(seed * 7919 + level * 104729 + 17);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const owner = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(-1));   // room id, -2 corridor, -1 rock
  const rooms = [];
  const joined = new Set();
  const doors = new Map();   // edge key -> { kind: 'door' | 'arch' | 'secret' }
  const inGrid = (x, z) => x >= 0 && z >= 0 && x < GRID_W && z < GRID_H;
  const isOpen = (x, z) => inGrid(x, z) && owner[z][x] !== -1;

  function tryRoom(w, h, x, z, allowRoom = null, extra = {}) {
    if (x < 1 || z < 1 || x + w > GRID_W - 1 || z + h > GRID_H - 1) return null;
    for (let j = z - 1; j <= z + h; j++) {
      for (let i = x - 1; i <= x + w; i++) {
        if (!inGrid(i, j) || owner[j][i] === -1) continue;
        if (allowRoom !== null && owner[j][i] === allowRoom) continue;
        return null;
      }
    }
    const room = { id: rooms.length, x, z, w, h, cx: x + w / 2, cz: z + h / 2, lair: false, cleared: false, secret: false, ...extra };
    for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) owner[j][i] = room.id;
    for (let j = z; j < z + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (i + 1 < x + w) joined.add(edgeKey(i, j, i + 1, j));
        if (j + 1 < z + h) joined.add(edgeKey(i, j, i, j + 1));
      }
    }
    rooms.push(room);
    return room;
  }

  function connect(ax, az, bx, bz, fresh) {
    const key = edgeKey(ax, az, bx, bz);
    if (joined.has(key)) return;
    joined.add(key);
    if (owner[az][ax] !== owner[bz][bx] && (owner[az][ax] >= 0 || owner[bz][bx] >= 0))
      doors.set(key, { kind: rnd() < 0.22 ? 'arch' : 'door', fresh });
  }

  function carve(ra, rb, fresh) {
    let x = Math.floor(ra.cx), z = Math.floor(ra.cz);
    const tx = Math.floor(rb.cx), tz = Math.floor(rb.cz);
    const path = [[x, z]];
    const alongX = () => { while (x !== tx) { x += Math.sign(tx - x); path.push([x, z]); } };
    const alongZ = () => { while (z !== tz) { z += Math.sign(tz - z); path.push([x, z]); } };
    if (rnd() < 0.5) { alongX(); alongZ(); } else { alongZ(); alongX(); }
    for (const [px, pz] of path) if (owner[pz][px] === -1) owner[pz][px] = -2;
    for (let i = 1; i < path.length; i++) connect(path[i - 1][0], path[i - 1][1], path[i][0], path[i][1], fresh);
  }

  // Rooms: the first one (the stair room) sits near the bottom of the map.
  tryRoom(ri(3, 4), ri(2, 3), ri(10, 16), GRID_H - 5);
  for (let n = 0; n < 300 && rooms.length < 11; n++) tryRoom(ri(2, 5), ri(2, 4), ri(1, GRID_W - 6), ri(1, GRID_H - 6));

  // Corridors: every room is tied to the nearest room before it, then a few extra loops.
  for (let i = 1; i < rooms.length; i++) {
    let best = 0;
    for (let j = 1; j < i; j++) {
      const d = (a, b) => Math.hypot(a.cx - b.cx, a.cz - b.cz);
      if (d(rooms[i], rooms[j]) < d(rooms[i], rooms[best])) best = j;
    }
    carve(rooms[i], rooms[best], false);
  }
  for (let n = 0; n < 4; n++) {
    const a = rooms[ri(0, rooms.length - 1)], b = rooms[ri(0, rooms.length - 1)];
    if (a !== b) carve(a, b, true);
  }

  // Secret doors: only doors that exist because of a loop, so the level stays connected without them.
  const loopDoors = [...doors.entries()].filter(([, d]) => d.fresh && d.kind === 'door').map(([k]) => k);
  for (let n = 0; n < 2 && loopDoors.length; n++) {
    const key = loopDoors.splice(ri(0, loopDoors.length - 1), 1)[0];
    doors.get(key).kind = 'secret';
  }

  // A small hidden room behind a secret door.
  const base = rooms.slice();
  for (let attempt = 0; attempt < 120; attempt++) {
    const r = base[ri(1, base.length - 1)];
    const d = DIRS[ri(0, 3)];
    const bx = d.dx === 0 ? ri(r.x, r.x + r.w - 1) : (d.dx > 0 ? r.x + r.w - 1 : r.x);
    const bz = d.dz === 0 ? ri(r.z, r.z + r.h - 1) : (d.dz > 0 ? r.z + r.h - 1 : r.z);
    const nx = bx + d.dx, nz = bz + d.dz;
    if (!inGrid(nx, nz) || owner[nz][nx] !== -1) continue;
    const w = ri(1, 2), h = w === 2 ? ri(1, 2) : 2;
    const x0 = d.dx > 0 ? nx : d.dx < 0 ? nx - (w - 1) : nx - ri(0, w - 1);
    const z0 = d.dz > 0 ? nz : d.dz < 0 ? nz - (h - 1) : nz - ri(0, h - 1);
    const room = tryRoom(w, h, x0, z0, r.id, { secret: true, lair: true });
    if (!room) continue;
    const key = edgeKey(bx, bz, nx, nz);
    joined.add(key);
    doors.set(key, { kind: 'secret' });
    break;
  }

  // Level 1 has a lair in 60% of its rooms; the deeper levels (2-16) in 90%.
  const lairChance = level >= 2 ? 0.9 : 0.6;
  for (const r of rooms) if (r.id !== 0 && !r.secret) r.lair = rnd() < lairChance;

  // Stairs sit against a plain wall of a room: up in the first room, down in the room farthest from it.
  function placeStairs(room, kind, avoid = []) {
    let spots = [];
    for (let j = room.z; j < room.z + room.h; j++) {
      for (let i = room.x; i < room.x + room.w; i++) {
        for (const d of DIRS) {
          if (owner[j + d.dz]?.[i + d.dx] === room.id) continue;
          if (joined.has(edgeKey(i, j, i + d.dx, j + d.dz))) continue;
          spots.push({ i, j, d });
        }
      }
    }
    const gap = sp => Math.min(...avoid.map(a => Math.hypot((sp.i + 0.5) * BLOCK - a.x, (sp.j + 0.5) * BLOCK - a.z)));
    if (avoid.length) {
      const best = Math.max(...spots.map(gap));
      spots = spots.filter(sp => gap(sp) >= best - 0.01);
    }
    const s = spots[ri(0, spots.length - 1)];
    const cx = (s.i + 0.5) * BLOCK, cz = (s.j + 0.5) * BLOCK;
    const wx = cx + s.d.dx * BLOCK / 2, wz = cz + s.d.dz * BLOCK / 2;
    return {
      kind, room: room.id, bx: s.i, bz: s.j, dir: s.d,
      x: wx - s.d.dx * 1.8, z: wz - s.d.dz * 1.8,        // centre of the steps
      ax: wx - s.d.dx * 5, az: wz - s.d.dz * 5,           // where the party stands after arriving
      r: 2.1
    };
  }
  const start = rooms[0];
  let far = null;
  for (const r of rooms) {
    if (r.id === 0 || r.secret) continue;
    if (!far || Math.hypot(r.cx - start.cx, r.cz - start.cz) > Math.hypot(far.cx - start.cx, far.cz - start.cz)) far = r;
  }
  const up = placeStairs(start, 'up');
  const down = far ? placeStairs(far, 'down') : null;
  // The elevator is in the first room on level 1 (next to the entrance). Deeper down it goes in whichever room is farthest from both stairs.
  const apartFrom = [up, down].filter(Boolean);
  const gapOf = e => Math.min(...apartFrom.map(a => Math.hypot(e.x - a.x, e.z - a.z)));
  let elevator = placeStairs(start, 'elevator', apartFrom);
  if (level > 1) {
    for (const r of rooms) {
      if (r.secret || r.id === 0) continue;
      const e = placeStairs(r, 'elevator', apartFrom);
      if (gapOf(e) > gapOf(elevator)) elevator = e;
    }
  }

  const isJoined = (ax, az, bx, bz) => joined.has(edgeKey(ax, az, bx, bz));
  return {
    level, seed, owner, rooms, joined, doors, stairs: { up, down, elevator },
    isOpen, isJoined,
    roomAt: (bx, bz) => (inGrid(bx, bz) && owner[bz][bx] >= 0 ? rooms[owner[bz][bx]] : null)
  };
}
