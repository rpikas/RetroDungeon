// The Dungeon of Mythgar in three.js: the entrance outside the city gate and the dungeon levels themselves. The layout comes
// from dungeongen.js; this file turns it into stone, doors, torches and stairs and answers the questions the page
// asks while the party walks around (collision, which room, where are the stairs, search for secret doors).
import { BLOCK, generateLevel, edgeKey, edgeCentre } from './dungeongen.js';

const WALL_H = 3.8;
const THICK = 0.7;
const DOOR_H = 2.9;
const DOOR_W = 4.2;
const R = 1.1;                 // how close the party's leader may get to a wall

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

function canvasTexture(T, w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function speckle(g, w, h, count, rnd, light = 255) {
  for (let i = 0; i < count; i++) {
    const v = Math.floor(rnd() * 255);
    g.fillStyle = `rgba(${v > 128 ? light : 0},${v > 128 ? light : 0},${v > 128 ? light : 0},${0.04 + rnd() * 0.08})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
  }
}

function makeTextures(T) {
  const rnd = mulberry(99);
  const wall = canvasTexture(T, 512, 256, (g, w, h) => {
    g.fillStyle = '#2a2723'; g.fillRect(0, 0, w, h);
    const rows = 4, cols = 8, bh = h / rows, bw = w / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = -1; c < cols; c++) {
        const x = c * bw + (r % 2 ? bw / 2 : 0);
        const v = 88 + Math.floor(rnd() * 40);
        g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
        g.fillStyle = 'rgba(255,255,255,0.07)';
        g.fillRect(x + 3, r * bh + 3, bw - 6, 4);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(x + 3, r * bh + bh - 8, bw - 6, 5);
      }
    }
    speckle(g, w, h, 2600, rnd);
  });
  const floor = canvasTexture(T, 256, 256, (g, w, h) => {
    g.fillStyle = '#1e1c19'; g.fillRect(0, 0, w, h);
    const n = 3, s = w / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const v = 92 + Math.floor(rnd() * 36);
        g.fillStyle = `rgb(${v},${v - 3},${v - 10})`;
        g.fillRect(c * s + 3, r * s + 3, s - 6, s - 6);
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(c * s + 10 + rnd() * 20, r * s + 6); g.lineTo(c * s + 30 + rnd() * 40, r * s + s - 8); g.stroke();
      }
    }
    speckle(g, w, h, 1800, rnd);
  });
  const wood = canvasTexture(T, 128, 256, (g, w, h) => {
    const planks = 4, pw = w / planks;
    for (let i = 0; i < planks; i++) {
      const v = 70 + Math.floor(rnd() * 30);
      g.fillStyle = `rgb(${v + 20},${v},${v - 28})`; g.fillRect(i * pw, 0, pw, h);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(i * pw, 0, 2, h);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = 'rgba(0,0,0,0.1)';
        g.fillRect(i * pw + rnd() * pw, rnd() * h, 1, 10 + rnd() * 30);
      }
    }
  });
  return { wall, floor, wood };
}

function glowTexture(T) {
  return canvasTexture(T, 64, 64, g => {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,200,110,0.9)');
    grad.addColorStop(0.4, 'rgba(255,140,40,0.35)');
    grad.addColorStop(1, 'rgba(255,100,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  });
}

function signTexture(T, text) {
  return canvasTexture(T, 512, 128, (g, w, h) => {
    g.fillStyle = '#3a2412'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#f0d890'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 58;
    do { g.font = `bold ${size}px Georgia, serif`; size -= 2; } while (g.measureText(text).width > 460 && size > 16);
    g.fillText(text, w / 2, h / 2 + 3);
  });
}

// A flaming torch in a bracket; the flame is returned so it can flicker.
function makeTorch(T, mats, glowTex) {
  const g = new T.Group();
  const stick = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 0.7, 6), mats.wood);
  stick.position.y = 0;
  const cup = new T.Mesh(new T.CylinderGeometry(0.14, 0.08, 0.2, 8), mats.iron);
  cup.position.y = 0.4;
  const flame = new T.Mesh(new T.ConeGeometry(0.13, 0.4, 7), new T.MeshBasicMaterial({ color: 0xffa030 }));
  flame.position.y = 0.68;
  const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  glow.scale.set(2.4, 2.4, 1);
  glow.position.y = 0.7;
  g.add(stick, cup, flame, glow);
  g.userData.flame = flame;
  g.userData.glow = glow;
  return g;
}

function makeMaterials(T, tex) {
  return {
    wall: new T.MeshStandardMaterial({ map: tex.wall, roughness: 0.95 }),
    roomFloor: new T.MeshStandardMaterial({ map: tex.floor, color: 0xd8cfbf, roughness: 0.9 }),
    corridorFloor: new T.MeshStandardMaterial({ map: tex.floor, color: 0x9a948a, roughness: 0.95 }),
    wood: new T.MeshStandardMaterial({ map: tex.wood, roughness: 0.85 }),
    iron: new T.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.5, metalness: 0.7 }),
    stone: new T.MeshStandardMaterial({ map: tex.wall, color: 0xb8b0a0, roughness: 0.95 }),
    bone: new T.MeshStandardMaterial({ color: 0xe0d8c0, roughness: 0.8 }),
    gold: new T.MeshStandardMaterial({ color: 0xd8a830, roughness: 0.35, metalness: 0.8 })
  };
}

export function createDungeon(T, scene, levelNo, seed = 1) {
  const L = generateLevel(levelNo, seed);
  const tex = makeTextures(T);
  const mats = makeMaterials(T, tex);
  const glowTex = glowTexture(T);
  const rnd = mulberry(seed * 31 + levelNo * 977);
  const group = new T.Group();
  scene.add(group);

  const found = new Set();               // secret doors discovered
  const explored = new Set();            // blocks drawn on the dungeon map
  const doorObjects = [];
  let battle = false;
  // During a fight the stones above the doors are hidden so they do not block the view of the battle.
  function setBattle(on) {
    battle = on;
    for (const d of doorObjects) d.lintel.visible = !on;
  }
  const secretMeshes = new Map();
  const torches = [];

  const dirs = [{ dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 }];

  // ---- floors ------------------------------------------------------------------------------------------------
  const roomBlocks = [], corridorBlocks = [];
  L.owner.forEach((row, z) => row.forEach((o, x) => { if (o >= 0) roomBlocks.push([x, z]); else if (o === -2) corridorBlocks.push([x, z]); }));
  const floorGeo = new T.PlaneGeometry(BLOCK, BLOCK).rotateX(-Math.PI / 2);
  const m4 = new T.Matrix4();
  for (const [blocks, mat] of [[roomBlocks, mats.roomFloor], [corridorBlocks, mats.corridorFloor]]) {
    if (!blocks.length) continue;
    const mesh = new T.InstancedMesh(floorGeo, mat, blocks.length);
    blocks.forEach(([x, z], i) => { m4.makeTranslation((x + 0.5) * BLOCK, 0, (z + 0.5) * BLOCK); mesh.setMatrixAt(i, m4); });
    mesh.frustumCulled = false;
    group.add(mesh);
  }

  // ---- walls and doors -----------------------------------------------------------------------------------------
  const walls = [];
  const doorEdges = [];
  const seen = new Set();
  L.owner.forEach((row, z) => row.forEach((o, x) => {
    if (o === -1) return;
    for (const d of dirs) {
      const key = edgeKey(x, z, x + d.dx, z + d.dz);
      if (seen.has(key)) continue;
      seen.add(key);
      const door = L.doors.get(key);
      if (door && door.kind === 'secret') walls.push({ key, from: { x, z }, d, secret: true });
      else if (door) doorEdges.push({ key, kind: door.kind });
      else if (!L.joined.has(key)) walls.push({ key, from: { x, z }, d });
    }
  }));

  const boxGeo = new T.BoxGeometry(1, 1, 1);
  const plain = walls.filter(w => !w.secret);
  const wallMesh = new T.InstancedMesh(boxGeo, mats.wall, Math.max(1, plain.length));
  const quat = new T.Quaternion(), pos = new T.Vector3(), scl = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  const wallMatrix = (key, len, height) => {
    const c = edgeCentre(key);
    quat.setFromAxisAngle(up, c.vertical ? Math.PI / 2 : 0);
    pos.set(c.x, height / 2, c.z);
    scl.set(len, height, THICK);
    return m4.compose(pos, quat, scl);
  };
  plain.forEach((w, i) => wallMesh.setMatrixAt(i, wallMatrix(w.key, BLOCK + THICK, WALL_H)));
  wallMesh.count = plain.length;
  wallMesh.frustumCulled = false;
  group.add(wallMesh);

  for (const w of walls.filter(w => w.secret)) {
    const mesh = new T.Mesh(boxGeo, mats.wall);
    mesh.applyMatrix4(wallMatrix(w.key, BLOCK + THICK, WALL_H));
    group.add(mesh);
    secretMeshes.set(w.key, mesh);
  }

  function buildDoor(key, kind) {
    const c = edgeCentre(key);
    const g = new T.Group();
    g.position.set(c.x, 0, c.z);
    g.rotation.y = c.vertical ? Math.PI / 2 : 0;
    const side = (BLOCK - DOOR_W) / 2;
    for (const s of [-1, 1]) {
      const pillar = new T.Mesh(boxGeo, mats.stone);
      pillar.scale.set(side + 0.35, WALL_H, THICK + 0.2);
      pillar.position.set(s * (DOOR_W / 2 + (side + 0.35) / 2), WALL_H / 2, 0);
      g.add(pillar);
    }
    const lintel = new T.Mesh(boxGeo, mats.stone);
    lintel.scale.set(DOOR_W, WALL_H - DOOR_H, THICK + 0.2);
    lintel.position.set(0, DOOR_H + (WALL_H - DOOR_H) / 2, 0);
    g.add(lintel);
    const leaves = [];
    if (kind !== 'arch') {
      for (const s of [-1, 1]) {
        const pivot = new T.Group();
        pivot.position.set(s * DOOR_W / 2, 0, 0);
        const leaf = new T.Mesh(boxGeo, mats.wood);
        leaf.scale.set(DOOR_W / 2 - 0.04, DOOR_H, 0.2);
        leaf.position.set(-s * DOOR_W / 4, DOOR_H / 2, 0);
        pivot.add(leaf);
        for (const y of [0.6, DOOR_H - 0.6]) {
          const band = new T.Mesh(boxGeo, mats.iron);
          band.scale.set(DOOR_W / 2 - 0.1, 0.16, 0.26);
          band.position.set(-s * DOOR_W / 4, y, 0);
          pivot.add(band);
        }
        const ring = new T.Mesh(new T.TorusGeometry(0.12, 0.03, 6, 12), mats.iron);
        ring.position.set(-s * 0.35, 1.4, 0.14);
        pivot.add(ring);
        g.add(pivot);
        leaves.push({ pivot, s });
      }
    }
    group.add(g);
    const obj = { key, kind, x: c.x, z: c.z, leaves, open: 0, lintel };
    lintel.visible = !battle;
    doorObjects.push(obj);
    return obj;
  }
  doorEdges.forEach(e => buildDoor(e.key, e.kind));

  // ---- torches ---------------------------------------------------------------------------------------------------
  plain.forEach((w, i) => {
    if (i % 5 !== 0) return;
    const c = edgeCentre(w.key);
    const t = makeTorch(T, mats, glowTex);
    const off = THICK / 2 + 0.12;
    // The torch hangs on the side of the open block.
    const sx = c.vertical ? (w.from.x * BLOCK < c.x ? -1 : 1) : 0;
    const sz = c.vertical ? 0 : (w.from.z * BLOCK < c.z ? -1 : 1);
    const along = (rnd() - 0.5) * (BLOCK - 1.5);
    t.position.set(c.x + sx * off + (c.vertical ? 0 : along), 2.3, c.z + sz * off + (c.vertical ? along : 0));
    group.add(t);
    torches.push({ t, phase: rnd() * 6.28 });
  });

  // ---- stairs ----------------------------------------------------------------------------------------------------
  function buildStairs(s) {
    const g = new T.Group();
    g.position.set(s.x, 0, s.z);
    g.rotation.y = Math.atan2(-s.dir.dz, s.dir.dx);   // local +x points at the wall
    if (s.kind === 'up') {
      for (let i = 0; i < 5; i++) {
        const step = new T.Mesh(boxGeo, mats.stone);
        const h = (i + 1) * 0.3;
        step.scale.set(0.6, h, 3.4);
        step.position.set(-1.2 + i * 0.6, h / 2, 0);
        g.add(step);
      }
      const light = new T.Mesh(boxGeo, new T.MeshBasicMaterial({ color: 0xfff0c0 }));
      light.scale.set(0.05, 2.2, 3.0);
      light.position.set(1.78, 2.5, 0);
      g.add(light);
      const frame = new T.Mesh(boxGeo, mats.stone);
      frame.scale.set(0.4, 0.4, 3.6);
      frame.position.set(1.7, 3.7, 0);
      g.add(frame);
    } else {
      const pit = new T.Mesh(boxGeo, new T.MeshBasicMaterial({ color: 0x020203 }));
      pit.scale.set(3.2, 0.04, 3.4);
      pit.position.set(0, 0.03, 0);
      g.add(pit);
      for (let i = 0; i < 5; i++) {
        const v = Math.floor(120 - i * 22);
        const step = new T.Mesh(boxGeo, new T.MeshBasicMaterial({ color: (v << 16) | (v << 8) | (v - 8) }));
        step.scale.set(0.5, 0.05, 3.2);
        step.position.set(-1.2 + i * 0.6, 0.06, 0);
        g.add(step);
      }
      for (const z of [-1.8, 1.8]) {
        const rim = new T.Mesh(boxGeo, mats.stone);
        rim.scale.set(3.4, 0.3, 0.3);
        rim.position.set(0, 0.15, z);
        g.add(rim);
      }
    }
    group.add(g);
  }
  buildStairs(L.stairs.up);
  if (L.stairs.down) buildStairs(L.stairs.down);

  // ---- furniture -------------------------------------------------------------------------------------------------
  function roomWallSpots(room) {
    const spots = [];
    for (let j = room.z; j < room.z + room.h; j++) {
      for (let i = room.x; i < room.x + room.w; i++) {
        for (const d of dirs) {
          if (L.owner[j + d.dz]?.[i + d.dx] === room.id || L.joined.has(edgeKey(i, j, i + d.dx, j + d.dz))) continue;
          const cx = (i + 0.5) * BLOCK, cz = (j + 0.5) * BLOCK;
          spots.push({ d, cx, cz });
        }
      }
    }
    return spots;
  }
  const stairsAt = (x, z) => [L.stairs.up, L.stairs.down].some(s => s && Math.hypot(s.x - x, s.z - z) < 3.4);
  function prop(room, kind) {
    const spots = roomWallSpots(room);
    if (!spots.length) return;
    const s = spots[Math.floor(rnd() * spots.length)];
    const along = (rnd() - 0.5) * (BLOCK - 2.4);
    const x = s.cx + s.d.dx * (BLOCK / 2 - 1.2) + (s.d.dx === 0 ? along : 0);
    const z = s.cz + s.d.dz * (BLOCK / 2 - 1.2) + (s.d.dz === 0 ? along : 0);
    if (stairsAt(x, z)) return;
    let m;
    if (kind === 'barrel') {
      m = new T.Mesh(new T.CylinderGeometry(0.4, 0.45, 0.95, 10), mats.wood);
      m.position.set(x, 0.48, z);
      const band = new T.Mesh(new T.TorusGeometry(0.43, 0.03, 5, 12).rotateX(Math.PI / 2), mats.iron);
      band.position.y = 0.2;
      m.add(band);
    } else if (kind === 'crate') {
      m = new T.Mesh(boxGeo, mats.wood);
      const sc = 0.7 + rnd() * 0.4;
      m.scale.set(sc, sc, sc);
      m.position.set(x, sc / 2, z);
      m.rotation.y = rnd() * 3;
    } else if (kind === 'bones') {
      m = new T.Group();
      for (let i = 0; i < 6; i++) {
        const b = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.5 + rnd() * 0.3, 5), mats.bone);
        b.rotation.set(Math.PI / 2, 0, rnd() * 3);
        b.position.set((rnd() - 0.5) * 0.9, 0.05, (rnd() - 0.5) * 0.9);
        m.add(b);
      }
      const skull = new T.Mesh(new T.SphereGeometry(0.17, 8, 6), mats.bone);
      skull.position.set(0.1, 0.17, 0);
      m.add(skull);
      m.position.set(x, 0, z);
    } else {
      m = new T.Mesh(new T.DodecahedronGeometry(0.45, 0), mats.stone);
      m.scale.set(1, 0.6, 1);
      m.position.set(x, 0.25, z);
      m.rotation.y = rnd() * 3;
    }
    group.add(m);
  }
  for (const room of L.rooms) {
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) prop(room, ['barrel', 'crate', 'rubble'][Math.floor(rnd() * 3)]);
    if (room.lair) for (let i = 0; i < 3; i++) prop(room, i === 0 ? 'rubble' : 'bones');
    if (room.secret) {
      const chest = new T.Group();
      const body = new T.Mesh(boxGeo, mats.wood);
      body.scale.set(1.1, 0.6, 0.7);
      body.position.y = 0.3;
      const lid = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1.1, 10, 1, false, 0, Math.PI), mats.wood);
      lid.rotation.set(0, 0, Math.PI / 2);
      lid.position.y = 0.6;
      const lock = new T.Mesh(boxGeo, mats.gold);
      lock.scale.set(0.12, 0.2, 0.05);
      lock.position.set(0, 0.55, 0.36);
      chest.add(body, lid, lock);
      chest.position.set(room.cx * BLOCK, 0, room.cz * BLOCK);
      group.add(chest);
    }
  }

  // ---- the party's own light ---------------------------------------------------------------------------------------
  const light = new T.PointLight(0xffc27a, 34, 48, 1.4);
  light.position.set(0, 4, 0);
  group.add(light);

  // ---- runtime ---------------------------------------------------------------------------------------------------
  const passable = key => L.joined.has(key) && !(L.doors.get(key)?.kind === 'secret' && !found.has(key));
  const open = (bx, bz) => L.isOpen(bx, bz);

  function clear(x, z) {
    const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK);
    if (!open(bx, bz)) return false;
    const lx = x - bx * BLOCK, lz = z - bz * BLOCK;
    if (lx < R && !passable(edgeKey(bx, bz, bx - 1, bz))) return false;
    if (lx > BLOCK - R && !passable(edgeKey(bx, bz, bx + 1, bz))) return false;
    if (lz < R && !passable(edgeKey(bx, bz, bx, bz - 1))) return false;
    if (lz > BLOCK - R && !passable(edgeKey(bx, bz, bx, bz + 1))) return false;
    return true;
  }
  function resolve(nx, nz, ox, oz) {
    if (clear(nx, nz)) return { x: nx, z: nz };
    if (clear(nx, oz)) return { x: nx, z: oz };
    if (clear(ox, nz)) return { x: ox, z: nz };
    return { x: ox, z: oz };
  }

  let time = 0;
  function update(dt, p) {
    time += dt;
    light.position.set(p.x, 4.2, p.z);
    light.intensity = 34 + Math.sin(time * 7) * 1.6 + Math.sin(time * 13.3) * 1;
    for (const d of doorObjects) {
      const near = Math.hypot(p.x - d.x, p.z - d.z) < 5.5;
      d.open += ((near ? 1 : 0) - d.open) * Math.min(1, dt * 5);
      for (const l of d.leaves) l.pivot.rotation.y = l.s * d.open * 1.5;
    }
    torches.forEach(({ t, phase }) => {
      const f = 1 + Math.sin(time * 9 + phase) * 0.18 + Math.sin(time * 17 + phase * 2) * 0.1;
      t.userData.flame.scale.set(1, f, 1);
      t.userData.glow.material.opacity = 0.75 + Math.sin(time * 11 + phase) * 0.2;
    });
  }

  function roomAt(x, z) { return L.roomAt(Math.floor(x / BLOCK), Math.floor(z / BLOCK)); }

  function stairNear(p) {
    for (const s of [L.stairs.up, L.stairs.down]) {
      if (s && Math.hypot(p.x - s.x, p.z - s.z) < s.r) return s;
    }
    return null;
  }

  // Marks what the party can see as explored: its own block, the neighbours joined to it and a whole room once inside.
  function reveal(p) {
    const bx = Math.floor(p.x / BLOCK), bz = Math.floor(p.z / BLOCK);
    if (!open(bx, bz)) return;
    explored.add(`${bx},${bz}`);
    for (const d of dirs) {
      if (open(bx + d.dx, bz + d.dz) && passable(edgeKey(bx, bz, bx + d.dx, bz + d.dz))) explored.add(`${bx + d.dx},${bz + d.dz}`);
    }
    const room = L.roomAt(bx, bz);
    if (room) {
      for (let j = room.z; j < room.z + room.h; j++) for (let i = room.x; i < room.x + room.w; i++) explored.add(`${i},${j}`);
    }
  }

  // Searching for secret doors within reach. Returns the keys of the doors found this time.
  function search(p, chance) {
    const hits = [];
    for (const [key, d] of L.doors) {
      if (d.kind !== 'secret' || found.has(key)) continue;
      const c = edgeCentre(key);
      if (Math.hypot(p.x - c.x, p.z - c.z) > 6.5) continue;
      if (rnd() < chance) hits.push(key);
    }
    for (const key of hits) {
      found.add(key);
      const mesh = secretMeshes.get(key);
      if (mesh) { group.remove(mesh); secretMeshes.delete(key); }
      buildDoor(key, 'door');
      const c = edgeCentre(key);
      for (const [bx, bz] of [[Math.floor((c.x - (c.vertical ? 1 : 0)) / BLOCK), Math.floor((c.z - (c.vertical ? 0 : 1)) / BLOCK)],
        [Math.floor((c.x + (c.vertical ? 1 : 0)) / BLOCK), Math.floor((c.z + (c.vertical ? 0 : 1)) / BLOCK)]]) {
        if (open(bx, bz)) explored.add(`${bx},${bz}`);
      }
    }
    return hits;
  }

  const secretsLeft = () => [...L.doors].filter(([k, d]) => d.kind === 'secret' && !found.has(k)).length;

  // ---- traps -----------------------------------------------------------------------------------------------------
  // Hidden until the party searches (F) or springs them. A spotted trap is stepped around.
  const TRAP_KINDS = ['pit', 'spikes', 'block', 'dart', 'fire', 'gas'];
  const TRAP_COLOR = { pit: 0x050505, spikes: 0x050505, block: 0x6a6560, dart: 0x6a6a72, fire: 0x8a2a14, gas: 0x3a6a2a };
  const traps = [];
  const stairSpots = [L.stairs.up, L.stairs.down].filter(Boolean);
  const trapRnd = mulberry(seed * 7919 + levelNo * 104729);
  L.owner.forEach((row, bz) => row.forEach((o, bx) => {
    if (o === -1 || !open(bx, bz)) return;
    const x = (bx + 0.5) * BLOCK, z = (bz + 0.5) * BLOCK;
    if (stairSpots.some(s => Math.hypot(x - s.x, z - s.z) < BLOCK * 2.5)) return;
    const room = o >= 0 ? L.roomAt(bx, bz) : null;
    if (room?.lair) return;
    if (trapRnd() < (o === -2 ? 0.1 : 0.04)) {
      traps.push({ bx, bz, x, z, kind: TRAP_KINDS[Math.floor(trapRnd() * TRAP_KINDS.length)], state: 'hidden', mesh: null });
    }
  }));
  function showTrapMark(t) {
    if (t.mesh) group.remove(t.mesh);
    const g = new T.Group();
    const isPit = t.kind === 'pit' || t.kind === 'spikes';
    const sprungPit = isPit && t.state === 'sprung';
    const disc = new T.Mesh(new T.CircleGeometry(isPit ? 1.3 : 1.0, 24).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: TRAP_COLOR[t.kind], roughness: 0.9, emissive: t.kind === 'fire' ? 0x3a0a00 : 0x000000 }));
    disc.position.y = 0.02;
    g.add(disc);
    if (isPit) {
      if (t.kind === 'spikes' && sprungPit) {
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4, r = 0.15 + (i % 3) * 0.35;
          const sp = new T.Mesh(new T.ConeGeometry(0.07, 0.7, 6), new T.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.7, roughness: 0.4 }));
          sp.position.set(Math.cos(a) * r, 0.35, Math.sin(a) * r);
          g.add(sp);
        }
      }
      const rim = new T.Mesh(new T.RingGeometry(1.3, 1.5, 24).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: sprungPit ? 0x3a3028 : 0x8a8a8a, roughness: 1 }));
      rim.position.y = 0.025;
      g.add(rim);
    } else if (t.kind === 'block' && t.state === 'sprung') {
      for (let i = 0; i < 5; i++) {
        const s = 0.3 + (i % 3) * 0.2;
        const rock = new T.Mesh(new T.BoxGeometry(s, s * 0.7, s), new T.MeshStandardMaterial({ color: 0x6a6560, roughness: 1 }));
        rock.position.set(Math.cos(i * 1.7) * 0.5, s * 0.35, Math.sin(i * 1.7) * 0.5);
        rock.rotation.y = i;
        g.add(rock);
      }
    } else {
      const plate = new T.Mesh(new T.BoxGeometry(1.3, 0.05, 1.3), new T.MeshStandardMaterial({ color: 0x9a9aa2, roughness: 0.6 }));
      plate.position.y = 0.04;
      g.add(plate);
    }
    g.position.set(t.x, 0, t.z);
    group.add(g);
    t.mesh = g;
  }
  const trapAt = p => traps.find(t => t.state === 'hidden' && Math.hypot(p.x - t.x, p.z - t.z) < 1.4) ?? null;
  const trapNear = p => traps.find(t => t.state === 'found' && Math.hypot(p.x - t.x, p.z - t.z) < 1.6) ?? null;
  function markTrap(t, state) { t.state = state; showTrapMark(t); }
  function searchTraps(p, chance) {
    const hits = [];
    for (const t of traps) {
      if (t.state !== 'hidden' || Math.hypot(p.x - t.x, p.z - t.z) > 6.5) continue;
      if (rnd() < chance) { markTrap(t, 'found'); hits.push(t); }
    }
    return hits;
  }

  function dispose() {
    scene.remove(group);
    group.traverse(o => { if (o.geometry && o.geometry !== boxGeo) o.geometry.dispose?.(); });
  }

  return { group, level: L, explored, found, update, resolve, roomAt, setBattle, stairNear, reveal, search, searchTraps, trapAt, trapNear, markTrap, traps, secretsLeft, dispose };
}

// The stone doorway outside the city gate, with torches and a sign. The opening faces the city (north, -z).
export function createEntrance(T, scene, world, e) {
  const tex = makeTextures(T);
  const mats = makeMaterials(T, tex);
  const glowTex = glowTexture(T);
  const cz = e.z + 5;
  const y = world.heightAt(e.x, cz);
  const g = new T.Group();
  g.position.set(e.x, y, cz);
  const box = (w, h, d, mat, x, yy, z) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, yy, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  // A rocky mound with the doorway cut into its front.
  const rockMat = new T.MeshStandardMaterial({ color: 0x77726a, roughness: 1, flatShading: true });
  const rnd = mulberry(2024);
  for (let i = 0; i < 9; i++) {
    const r = 3 + rnd() * 3.5;
    const rock = new T.Mesh(new T.IcosahedronGeometry(r, 1), rockMat);
    rock.position.set((rnd() - 0.5) * 11, r * 0.5, 2.5 + rnd() * 5);
    rock.scale.y = 0.8;
    rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    rock.castShadow = true;
    g.add(rock);
  }
  box(1.4, 6, 1.6, mats.stone, -2.6, 3, -0.2);
  box(1.4, 6, 1.6, mats.stone, 2.6, 3, -0.2);
  box(7.2, 1.4, 2, mats.stone, 0, 6.6, -0.2);
  box(4.0, 5.9, 0.3, new T.MeshBasicMaterial({ color: 0x000000 }), 0, 2.95, 0.5);
  for (let i = 0; i < 4; i++) box(4.2, 0.22 * (i + 1), 0.8, mats.stone, 0, 0.11 * (i + 1), -1.9 + i * 0.8 + 0.4);
  box(0.25, 3.2, 0.25, mats.wood, -5.5, 1.6, -2.5);
  const sign = new T.Mesh(new T.PlaneGeometry(3.6, 0.9), new T.MeshBasicMaterial({ map: signTexture(T, 'Dungeon of Mythgar') }));
  sign.position.set(-5.5, 3.0, -2.62);
  sign.rotation.y = Math.PI;
  g.add(sign);
  for (const x of [-4.2, 4.2]) {
    const t = makeTorch(T, mats, glowTex);
    t.position.set(x, 2.4, -1.4);
    g.add(t);
    const post = box(0.2, 2.4, 0.2, mats.wood, x, 1.2, -1.4);
    post.castShadow = false;
  }
  scene.add(g);
  return { group: g };
}
