// Qeynos Hills: a long, green stretch of rolling hills south of Everfrost and Blackburrow. A road runs down the middle with a
// lake in the west; the gate in the east leads back into Blackburrow. Pure functions (terrain) plus the builder of the markers.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
import { createQeynosFolk } from './qeynosfolk.js';
const segDist = (x, z, x0, z0, x1, z1) => {
  const vx = x1 - x0, vz = z1 - z0;
  const t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - x0 - vx * t, z - z0 - vz * t);
};

export const QEYNOS = { x0: -690, x1: -460, z0: 235, z1: 645, name: 'Qeynos Hills' };
export const QEYNOS_LAKE = { x: -654, z: 338, rx: 22, rz: 52, floor: 6.3 };
// Surefall Glade lies west of the hills (a spur off the road); North Qeynos is the walled town at the south end of the road,
// with open plains around it down to LAND_Z1.
export const SUREFALL = { x: -790, z: 470, r: 60, name: 'Surefall Glade' };
export const NORTH_QEYNOS = { x: -575, z: 800, half: 38, name: 'North Qeynos' };
const LAND_Z1 = 1000;
// Western Plains of Karana lie east of Qeynos Hills (beyond the mountain chain); the Northern Plains lie east of the western plains,
// and the Eastern Plains (xEast and beyond) lie east of the northern plains, ending at Highpass Hold.
// The Southern Plains (z >= zSouth) lie south of them; the Gorge of King Xorbb is a canyon north of Highpass Hold (x >= xGorge, z < zGorge),
// and the outskirts of Highpass Hold (holdOuter) are their own hunting ground.
export const KARANA = { x0: -360, x1: 780, z0: 240, z1: 960, xSplit: -60, xEast: 240, zSouth: 690, xGorge: 560, zGorge: 395, holdOuter: 95 };
// Small safe settlements in Karana (no monsters, only NPCs); r is the radius of the safe area.
export const KARANA_SITES = [
  { id: 'Karana Farmstead', name: 'Karana Farmstead', x: -225, z: 375, r: 32 },
  { id: 'Karana Hermitage', name: 'Brothers\' Hermitage', x: -140, z: 545, r: 24 },
  { id: 'Karana Outpost', name: 'Karana Watch', x: 90, z: 418, r: 32 },
  { id: 'Highpass Hold', name: 'Highpass Hold', x: 690, z: 460, r: 40 }
];
export const QEYNOS_ROAD = [[-575, 235], [-575, 300], [-590, 345], [-570, 400], [-578, 470], [-575, 560], [-575, 645], [-575, 800], [-575, 880]];
// The pass: a road east from the main road, cut through the mountain chain, across the plains of Karana to Highpass Hold.
export const KARANA_PASS = [[-575, 520], [-450, 520], [-360, 470], [-300, 400], [-235, 340], [-220, 440], [-140, 490], [-40, 470], [90, 440], [230, 440],
  [340, 455], [450, 440], [570, 470], [690, 460]];
export const QEYNOS_SPURS = [[[-575, 383], [-452, 383]], [[-578, 470], [SUREFALL.x, SUREFALL.z]], KARANA_PASS, [[-140, 490], [-140, 545]]]; // east to Blackburrow, west to Surefall Glade, east through the pass to Karana, south to the hermitage
export const QEYNOS_BLACKBURROW = { id: 'qeynos-gate', x: -452, z: 383, r: 5, name: 'Blackburrow' };
export const QEYNOS_BOOK = { x: -556, z: 392 }; // travel book on a pillar, back to the City of Mythgar
export const QEYNOS_SPOTS = [
  { n: 1, label: "The Millers' Fire", x: -598, z: 278, kind: 'fire' },
  { n: 2, label: 'The Haunted Ruins', x: -535, z: 297, kind: 'ruins' },
  { n: 3, label: 'Barbarian Fishermen', x: -634, z: 338, kind: 'hut' },
  { n: 4, label: 'Smithing hut', x: -610, z: 515, kind: 'hut' },
  { n: 5, label: 'Guard Tower', x: -538, z: 540, kind: 'tower' }
];

const lakeNorm = (x, z) => Math.hypot((x - QEYNOS_LAKE.x) / QEYNOS_LAKE.rx, (z - QEYNOS_LAKE.z) / QEYNOS_LAKE.rz);
export const qeynosRoadDist = (x, z) => {
  let d = Infinity;
  for (const path of [QEYNOS_ROAD, ...QEYNOS_SPURS]) for (let i = 1; i < path.length; i++) d = Math.min(d, segDist(x, z, ...path[i - 1], ...path[i]));
  return d;
};

export function qeynosRegion(x, z) {
  const edge = Math.min(x - QEYNOS.x0, QEYNOS.x1 - x, z - QEYNOS.z0, QEYNOS.z1 - z);
  return smooth(0, 35, edge);
}
export const inQeynosLake = (x, z) => lakeNorm(x, z) < 1;
export const inQeynosLakeArea = (x, z) => lakeNorm(x, z) < 1.4;
export const inQeynosRoad = (x, z) => qeynosRegion(x, z) > 0.5 && qeynosRoadDist(x, z) < 6;
export const inQeynosClearing = (x, z) => qeynosLand(x, z) > 0 && (lakeNorm(x, z) < 1.6 || qeynosRoadDist(x, z) < 6
  || Math.hypot(x - SUREFALL.x, z - SUREFALL.z) < SUREFALL.r || Math.max(Math.abs(x - NORTH_QEYNOS.x), Math.abs(z - NORTH_QEYNOS.z)) < NORTH_QEYNOS.half + 10
  || KARANA_SITES.some(s => Math.hypot(x - s.x, z - s.z) < s.r + 8)
  || QEYNOS_SPOTS.some(s => Math.hypot(x - s.x, z - s.z) < 12) || Math.hypot(x - QEYNOS_BOOK.x, z - QEYNOS_BOOK.z) < 16
  || Math.hypot(x - QEYNOS_BLACKBURROW.x, z - QEYNOS_BLACKBURROW.z) < 14);

// Land under the hills and under the mountain chain, so there is no water between the hills and the mountain foot.
export function qeynosLand(x, z) {
  const edge = Math.min(x - QEYNOS.x0, QEYNOS.x1 + 130 - x, z - (QEYNOS.z0 - 130), LAND_Z1 - z);
  const glade = smooth(0, 35, 125 - Math.hypot(x - SUREFALL.x, z - SUREFALL.z));
  const karana = smooth(0, 35, Math.min(x - KARANA.x0, KARANA.x1 - x, z - (KARANA.z0 - 40), KARANA.z1 - z));
  return Math.max(smooth(0, 35, edge), glade, karana);
}

// Which monster zone the party stands in. The glade and the town hold only NPCs, so they have their own (monster-free) zones.
export function qeynosZone(x, z) {
  if (qeynosLand(x, z) <= 0.5) return '';
  if (Math.hypot(x - SUREFALL.x, z - SUREFALL.z) < SUREFALL.r) return 'Surefall Glade';
  if (Math.max(Math.abs(x - NORTH_QEYNOS.x), Math.abs(z - NORTH_QEYNOS.z)) < NORTH_QEYNOS.half) return 'North Qeynos Town';
  const site = KARANA_SITES.find(s => Math.hypot(x - s.x, z - s.z) < s.r);
  if (site) return site.id;
  if (x >= KARANA.x0 && x <= KARANA.x1 && z >= KARANA.z0 && z <= KARANA.z1) {
    const hold = KARANA_SITES[3];
    if (x >= KARANA.xGorge && z < KARANA.zGorge) return 'Gorge of King Xorbb';
    if (Math.hypot(x - hold.x, z - hold.z) < KARANA.holdOuter) return 'Highpass Hold Outskirts';
    if (z >= KARANA.zSouth) return 'Southern Karana';
    return x < KARANA.xSplit ? 'Western Karana' : x < KARANA.xEast ? 'Northern Karana' : 'Eastern Karana';
  }
  return z > QEYNOS.z1 ? 'North Qeynos' : 'Qeynos Hills';
}

// A chain of huge mountains runs along the north and east sides of the hills (the sides toward Everfrost and Blackburrow).
export function qeynosMountainRise(x, z) {
  const dn = Math.max(0, QEYNOS.z0 - z), de = Math.max(0, x - QEYNOS.x1);
  if (!dn && !de) return 0;
  const d = Math.hypot(dn, de);
  const body = smooth(0, 28, d) * (1 - smooth(70, 130, d));
  if (!body) return 0;
  const peaks = 0.7 + 0.3 * Math.sin(x * 0.045 + z * 0.03) * Math.cos(z * 0.05 - x * 0.02);
  const ends = smooth(QEYNOS.x0 - 70, QEYNOS.x0 + 10, x) * (1 - smooth(QEYNOS.z1 - 20, QEYNOS.z1 + 50, z));
  // The cave mouth is cut into the mountain's foot at ground level; the rock rises behind it.
  const g = QEYNOS_BLACKBURROW;
  let pass = Infinity;
  for (let i = 1; i < KARANA_PASS.length; i++) pass = Math.min(pass, segDist(x, z, ...KARANA_PASS[i - 1], ...KARANA_PASS[i]));
  const cut = (1 - (1 - smooth(5, 16, Math.hypot(x - g.x, z - g.z))) * (1 - smooth(g.x + 2, g.x + 14, x))) * smooth(6, 24, pass);
  return 95 * body * peaks * ends * cut;
}

export const qeynosMountainBlocked = (x, z) => qeynosMountainRise(x, z) > 12;

export function qeynosHeight(h, x, z) {
  const rise = qeynosMountainRise(x, z);
  const region = qeynosLand(x, z);
  if (!region) return h + rise;
  const rolling = 10 + 2.2 * Math.sin(x * 0.03 + 1.3) * Math.cos(z * 0.025) + 1.2 * Math.sin(z * 0.06);
  let target = rolling;
  const road = 1 - smooth(2.5, 6, qeynosRoadDist(x, z));
  target += (10 - target) * road;
  const d = lakeNorm(x, z);
  if (d < 1.3) target += (QEYNOS_LAKE.floor + 3 * smooth(0.5, 1, d) - target) * (1 - smooth(0.95, 1.25, d));
  const gate = Math.hypot(x - QEYNOS_BLACKBURROW.x, z - QEYNOS_BLACKBURROW.z);
  if (gate < 16) target += (10 - target) * (1 - smooth(6, 16, gate));
  const gd = Math.hypot(x - SUREFALL.x, z - SUREFALL.z);
  if (gd < 80) target += (10 - target) * (1 - smooth(45, 80, gd));
  const td = Math.max(Math.abs(x - NORTH_QEYNOS.x), Math.abs(z - NORTH_QEYNOS.z));
  if (td < 70) target += (10 - target) * (1 - smooth(NORTH_QEYNOS.half + 8, 70, td));
  for (const s of KARANA_SITES) {
    const sd = Math.hypot(x - s.x, z - s.z);
    if (sd < s.r + 30) target += (10 - target) * (1 - smooth(s.r, s.r + 30, sd));
  }
  return h + (target - h) * region + rise;
}

export function createQeynos(T, scene, world, { books = true } = {}) {
  const group = new T.Group();
  const stone = new T.MeshStandardMaterial({ color: 0x77766f, roughness: 1, flatShading: true });
  const wood = new T.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 1, flatShading: true });
  const thatch = new T.MeshStandardMaterial({ color: 0xa98f4a, roughness: 1, flatShading: true });
  const box = (m, w, h, d, x, y, z) => { const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); return mesh; };
  const label = (text, y, w = 9) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#2f3a24'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#f1e8c0'; g.textAlign = 'center'; g.font = 'bold 44px Georgia';
    const fit = Math.min(1, 480 / g.measureText(text).width);
    g.font = `bold ${Math.floor(44 * fit)}px Georgia`; g.fillText(text, 256, 64);
    const s = new T.Mesh(new T.PlaneGeometry(w, w * 96 / 512), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), side: T.DoubleSide }));
    s.position.y = y; return s;
  };
  // Writes the name on the building's wall (front and back); a plaque gets a stone backing instead and only a front.
  const mount = (g, text, w, y, z, plaque = 0) => {
    const front = label(text, y, w); front.position.z = z; g.add(front);
    if (plaque) { const b = box(stone, w + 0.3, w * 96 / 512 + 0.3, 0.2, 0, y, z - 0.12); g.add(b); return; }
    const back = label(text, y, w); back.position.z = -z; back.rotation.y = Math.PI; g.add(back);
  };
  const place = (x, z, build) => {
    const g = new T.Group();
    g.position.set(x, world.heightAt(x, z), z);
    build(g);
    group.add(g);
    return g;
  };
  const blockers = [];
  for (const s of QEYNOS_SPOTS) {
    place(s.x, s.z, g => {
      if (s.kind === 'fire') {
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(box(stone, 0.7, 0.5, 0.7, Math.cos(a) * 1.3, 0.25, Math.sin(a) * 1.3)); }
        g.add(box(wood, 1.6, 0.3, 0.3, 0, 0.4, 0));
        const flame = new T.Mesh(new T.ConeGeometry(0.7, 1.8, 6), new T.MeshBasicMaterial({ color: 0xff9a2a }));
        flame.position.y = 1.1; g.add(flame);
        const light = new T.PointLight(0xff9a40, 40, 22); light.position.y = 2; g.add(light);
      } else if (s.kind === 'ruins') {
        for (const [x, z, h] of [[-3, 0, 4], [-1, 2, 2.4], [2, -1, 5], [3, 2, 1.6], [0, -3, 3]]) g.add(box(stone, 1.1, h, 1.1, x, h / 2, z));
        g.add(box(stone, 5, 0.8, 1, -0.5, 4.4, -0.2));
        mount(g, s.label, 5.2, 0.8, 3.7, 1);
      } else if (s.kind === 'hut') {
        g.add(box(wood, 5, 3, 4, 0, 1.5, 0));
        const roof = new T.Mesh(new T.ConeGeometry(4.2, 2.2, 4), thatch); roof.position.y = 4.1; roof.rotation.y = Math.PI / 4; g.add(roof);
        mount(g, s.label, 4.4, 2.2, 2.02);
      } else {
        g.add(box(stone, 4, 9, 4, 0, 4.5, 0));
        g.add(box(stone, 5.2, 1.2, 5.2, 0, 9.6, 0));
        for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) g.add(box(stone, 0.9, 1, 0.9, x, 10.7, z));
        mount(g, s.label, 3.6, 6, 2.02);
      }
      if (s.kind === 'fire') mount(g, s.label, 3.6, 0.8, 2.1, 1);
    });
    blockers.push({ x: s.x, z: s.z, r: s.kind === 'fire' ? 1.8 : s.kind === 'ruins' ? 3 : s.kind === 'hut' ? 3.4 : 3.2 });
  }
  const signs = [
    [-575, 639, 'To North Qeynos'],     [QEYNOS_BLACKBURROW.x - 3, QEYNOS_BLACKBURROW.z - 7, 'To Blackburrow']
  ];
  for (const [x, z, text] of signs) {
    place(x, z, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); const s = label(text, 3.4, 6); g.add(s); });
  }
  const travelBook = (bx, bz, flag, text) => place(bx, bz, g => {
    g.add(box(stone, 1.6, 0.24, 1.5, 0, 0.12, 0)); g.add(box(stone, 0.95, 1.9, 0.9, 0, 1.18, 0)); g.add(box(stone, 1.6, 0.22, 1.4, 0, 2.24, 0));
    const book = new T.Group();
    book.position.y = 2.42;
    book.userData[flag] = true;
    book.add(box(new T.MeshStandardMaterial({ color: 0x502218 }), 1.5, 0.22, 1.08, 0, 0, 0));
    book.add(box(new T.MeshStandardMaterial({ color: 0xe4d3a9 }), 1.38, 0.12, 1.02, 0, 0, 0));
    book.add(box(new T.MeshStandardMaterial({ color: 0x632d21 }), 1.54, 0.06, 1.12, 0, 0.14, 0));
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const x = c.getContext('2d'); x.fillStyle = '#632d21'; x.fillRect(0, 0, 512, 384);
    x.strokeStyle = '#d9bc72'; x.lineWidth = 9; x.strokeRect(16, 16, 480, 352);
    x.fillStyle = '#f3dc98'; x.textAlign = 'center'; x.font = 'bold 68px Georgia, serif'; x.fillText(text, 256, 215);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const cover = new T.Mesh(new T.PlaneGeometry(1.45, 1.05), new T.MeshBasicMaterial({ map: tex }));
    cover.rotation.x = -Math.PI / 2; cover.position.y = 0.18; book.add(cover);
    g.add(book);
    blockers.push({ x: bx, z: bz, r: 0.85 });
  });
  if (books) {
    travelBook(QEYNOS_BOOK.x, QEYNOS_BOOK.z, 'mythgarBook', 'Mythgar');
    travelBook(NORTH_QEYNOS.x + 8, NORTH_QEYNOS.z + 8, 'mythgarBook', 'Mythgar');
    travelBook(KARANA_SITES[0].x - 6, KARANA_SITES[0].z + 32, 'mythgarBook', 'Mythgar');
  }
  place(QEYNOS_BLACKBURROW.x, QEYNOS_BLACKBURROW.z, g => {
    const rock = new T.MeshStandardMaterial({ color: 0x4a4a46, roughness: 1, flatShading: true });
    g.rotation.y = -Math.PI / 2;   // the mouth faces west, out of the mountain's foot toward the hills
    g.add(box(rock, 2, 6, 2, -4, 3, 0)); g.add(box(rock, 2, 6, 2, 4, 3, 0)); g.add(box(rock, 10, 2, 2, 0, 7, 0));
    g.add(box(rock, 16, 16, 6, 0, 8, -4));
    const hole = new T.Mesh(new T.PlaneGeometry(6, 5), new T.MeshBasicMaterial({ color: 0x080809, side: T.DoubleSide }));
    hole.position.set(0, 2.5, -0.9); g.add(hole);
  });
  // ---- Surefall Glade: a ring of standing stones around a shrine, with a few huts ----------------------------------------
  const house = (x, z, w, d, text, mat = wood) => {
    place(x, z, g => {
      g.add(box(mat, w, 3.2, d, 0, 1.6, 0));
      const roof = new T.Mesh(new T.ConeGeometry(Math.max(w, d) * 0.78, 2.4, 4), thatch); roof.position.y = 4.4; roof.rotation.y = Math.PI / 4; g.add(roof);
      g.add(box(new T.MeshStandardMaterial({ color: 0x2a1c10 }), 1.2, 2.2, 0.1, 0, 1.1, d / 2 + 0.03));
      mount(g, text, Math.min(w - 0.6, 5.2), 2.7, d / 2 + 0.04, 1);
    });
    blockers.push({ x, z, r: Math.max(w, d) / 2 + 0.4 });
  };
  const SG = SUREFALL;
  place(SG.x, SG.z, g => {
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, h = 3.2 + (i % 3) * 0.8;
      const st = box(stone, 1, h, 0.8, Math.cos(a) * 9, h / 2, Math.sin(a) * 9); st.rotation.y = -a; g.add(st);
      blockers.push({ x: SG.x + Math.cos(a) * 9, z: SG.z + Math.sin(a) * 9, r: 0.8 });
    }
    g.add(box(stone, 2.2, 0.5, 2.2, 0, 0.25, 0)); g.add(box(stone, 1, 3, 1, 0, 2, 0));
    const orb = new T.Mesh(new T.SphereGeometry(0.55, 12, 10), new T.MeshBasicMaterial({ color: 0x7affb0 })); orb.position.y = 4; g.add(orb);
    const glow = new T.PointLight(0x7affb0, 30, 24); glow.position.y = 4.4; g.add(glow);
    mount(g, 'Shrine of Tunare', 3.4, 1.0, 1.15, 1);
  });
  blockers.push({ x: SG.x, z: SG.z, r: 1.4 });
  const mossy = new T.MeshStandardMaterial({ color: 0x5a6a3a, roughness: 1, flatShading: true });
  house(SG.x - 24, SG.z - 20, 7, 5, 'Druid Circle', mossy);
  house(SG.x + 24, SG.z - 20, 7, 5, "Rangers' Lodge", mossy);
  house(SG.x - 26, SG.z + 18, 6, 5, 'Herbalist');
  house(SG.x + 26, SG.z + 18, 6, 5, 'Glade Provisions');
  place(-592, 478, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('To Surefall Glade', 3.4, 6)); });
  place(SG.x + 44, SG.z + 5, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Surefall Glade', 3.4, 6)); g.rotation.y = Math.PI / 2; });

  // ---- North Qeynos: a walled town on the road, with the gates north and south ---------------------------------------------
  const NQ = NORTH_QEYNOS, wallMat = new T.MeshStandardMaterial({ color: 0x8a8576, roughness: 1, flatShading: true });
  place(NQ.x, NQ.z, g => {
    const h = NQ.half, gap = 6;
    const wall = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const m = box(wallMat, Math.abs(x1 - x0) || 1.6, 3.4, Math.abs(z1 - z0) || 1.6, (x0 + x1) / 2, 1.7, (z0 + z1) / 2); g.add(m);
      for (let s = 0; s <= len; s += 4) {
        const k = s / len;
        blockers.push({ x: NQ.x + x0 + (x1 - x0) * k, z: NQ.z + z0 + (z1 - z0) * k, r: 2.2 });
      }
    };
    wall(-h, -h, -gap, -h); wall(gap, -h, h, -h); wall(-h, h, -gap, h); wall(gap, h, h, h);
    wall(-h, -h, -h, h); wall(h, -h, h, h);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(wallMat, 4, 7, 4, sx * h, 3.5, sz * h));
    for (const sz of [-1, 1]) { g.add(box(wood, 0.8, 6, 0.8, -gap, 3, sz * h)); g.add(box(wood, 0.8, 6, 0.8, gap, 3, sz * h)); g.add(box(wood, gap * 2 + 0.8, 0.8, 0.8, 0, 6, sz * h)); }
    g.add(box(stone, 4, 0.6, 4, 0, 0.3, 0)); g.add(box(stone, 1.2, 2.4, 1.2, 0, 1.8, 0));
    const water = new T.Mesh(new T.CylinderGeometry(1.8, 1.8, 0.3, 14), new T.MeshBasicMaterial({ color: 0x3f86b8 })); water.position.y = 0.7; g.add(water);
    const t = label('North Qeynos', 7.6, 8); t.position.z = -h; g.add(t);
    const t2 = label('North Qeynos', 7.6, 8); t2.position.z = h; t2.rotation.y = Math.PI; g.add(t2);
  });
  blockers.push({ x: NQ.x, z: NQ.z, r: 2.4 });
  house(NQ.x - 22, NQ.z - 20, 11, 8, 'Guard Hall', stone);
  house(NQ.x + 22, NQ.z - 20, 11, 8, 'Temple of Life', stone);
  house(NQ.x - 22, NQ.z + 18, 11, 8, 'The Lion Inn');
  house(NQ.x + 22, NQ.z + 18, 11, 8, 'General Store');
  house(NQ.x - 28, NQ.z, 8, 7, 'Smithy');
  house(NQ.x + 28, NQ.z, 8, 7, 'Healer');
  place(-575, 665, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('North Qeynos ahead', 3.4, 6)); });
  place(-560, 505, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('East: Plains of Karana', 3.4, 6)); });

  // ---- Western and Northern Plains of Karana: a farmstead, a monks' hermitage and a watch post, all monster-free ---------------
  const [FARM, HERM, WATCH, HOLD] = KARANA_SITES;
  house(FARM.x - 12, FARM.z - 8, 8, 6, 'Dellin Farm');
  house(FARM.x + 12, FARM.z - 8, 8, 6, 'Rinlin Farm');
  house(FARM.x - 12, FARM.z + 12, 8, 6, 'Billkin Farm');
  place(FARM.x + 12, FARM.z + 12, g => {
    for (let i = 0; i < 3; i++) { const h = box(thatch, 3.2, 2.4, 2.4, (i - 1) * 3.6, 1.2, 0); g.add(h); blockers.push({ x: FARM.x + 12 + (i - 1) * 3.6, z: FARM.z + 12, r: 1.9 }); }
    mount(g, 'Haystacks', 3.6, 3.2, 1.3, 1);
  });
  place(FARM.x, FARM.z + 40, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Karana Farmstead', 3.4, 6)); });
  house(HERM.x - 8, HERM.z, 8, 6, 'Brothers\' Hermitage', stone);
  house(HERM.x + 8, HERM.z, 7, 6, 'Chapel of Karana', stone);
  place(HERM.x, HERM.z, g => { g.add(box(stone, 1.2, 0.5, 1.2, 0, 0.25, 0)); g.add(box(stone, 0.5, 2.4, 0.5, 0, 1.4, 0)); });
  blockers.push({ x: HERM.x, z: HERM.z, r: 0.9 });
  house(WATCH.x - 11, WATCH.z - 2, 9, 7, 'Karana Watch', stone);
  house(WATCH.x + 12, WATCH.z - 2, 8, 6, 'Barracks', stone);
  place(WATCH.x, WATCH.z + 12, g => {
    g.add(box(stone, 3.6, 8, 3.6, 0, 4, 0));
    g.add(box(stone, 4.6, 1, 4.6, 0, 8.5, 0));
    mount(g, 'Watch Tower', 3.2, 5, 1.82);
  });
  blockers.push({ x: WATCH.x, z: WATCH.z + 12, r: 3 });
  place(220, 428, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('To Eastern Karana', 3.4, 6)); });
  place(-345, 700, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Southern Plains of Karana', 3.4, 6)); });
  place(HOLD.x + 40, KARANA.zGorge + 8, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Gorge of King Xorbb: goblins and minotaurs', 3.4, 6)); });
  place(-55, 458, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Northern Plains of Karana', 3.4, 6)); });
  place(190, 428, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Eastern Plains of Karana', 3.4, 6)); });
  place(HOLD.x - 48, HOLD.z + 14, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Highpass Hold', 3.4, 6)); });
  place(HOLD.x + 20, HOLD.z - 80, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Gorge of King Xorbb', 3.4, 6)); });
  // Highpass Hold: a walled stronghold at the east end of the plains, monster-free.
  house(HOLD.x - 14, HOLD.z - 12, 10, 7, 'Highpass Keep', stone);
  house(HOLD.x + 14, HOLD.z - 12, 9, 7, 'Barracks', stone);
  house(HOLD.x - 14, HOLD.z + 14, 9, 7, 'Hold Inn');
  house(HOLD.x + 14, HOLD.z + 14, 9, 7, 'Clothier');
  place(HOLD.x, HOLD.z, g => { g.add(box(stone, 3.6, 0.5, 3.6, 0, 0.25, 0)); g.add(box(stone, 0.5, 2.6, 0.5, 0, 1.5, 0)); });
  blockers.push({ x: HOLD.x, z: HOLD.z, r: 1.2 });
  place(WATCH.x - 40, WATCH.z + 12, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Karana Watch', 3.4, 6)); });
  place(HERM.x + 4, HERM.z - 52, g => { g.add(box(wood, 0.3, 3, 0.3, 0, 1.5, 0)); g.add(label('Brothers\' Hermitage', 3.4, 6)); });

  const armed = (name, cls, x, z, heading, title, lines, body = 'Chain Mail') =>
    ({ name, cls, x, z, heading, title, lines, equipment: { body, head: 'Plate Helm', mainHand: 'Spear', shield: true } });
  const person = (name, cls, x, z, title, lines, o = {}) => ({ name, cls, x, z, title, lines, ...o });
  const folkList = [
    person('Arch Druid Tarlen', 'Druid', SG.x - 3, SG.z + 4, 'Keeper of the Shrine', ['Tunare watches over this glade. Here no blade is drawn and no beast hunts.', 'The wild is not your enemy, traveller; it only asks for respect.', 'The hills to the east grow restless. Go armed, and go warily.'], { heading: 2.5 }),
    person('Druid Marlowen', 'Druid', SG.x - 22, SG.z - 14, 'Druid of the Circle', ['I can teach you the names of the herbs, if you have the patience to learn them.', 'The Circle keeps the seasons turning. Somebody has to.'], { heading: 0 }),
    person('Druid Elowyn', 'Druid', SG.x + 6, SG.z - 8, 'Druid', ['Peace to you. The glade is safe, no monster dares cross the stones.', 'Listen: the trees are singing tonight.'], { roam: 8, race: 'Elf', gender: 'Female' }),
    person('Ranger Falwin', 'Ranger', SG.x + 22, SG.z - 14, 'Glade Ranger', ['I patrol the hills between here and Blackburrow. The gnolls grow bolder every season.', 'Stay on the road and you will not need me.'], { heading: 0, equipment: { body: 'Leather Armor', mainHand: 'Long Bow' } }),
    person('Ranger Sylva', 'Ranger', SG.x + 14, SG.z + 12, 'Glade Ranger', ['The wolves keep to the grass at dusk. Do not turn your back on them.', 'There is good hunting north of here, if you can stomach the cold.'], { roam: 10, race: 'HalfElf', gender: 'Female' }),
    person('Herbalist Brin', 'Cleric', SG.x - 26, SG.z + 24, 'Herbalist', ['Moss for wounds, bark for fever. I charge little, since the glade provides.', 'Never pick the blue flowers by the lake.'], { heading: 0, gender: 'Female' }),
    person('Merchant Dell', 'Thief', SG.x + 26, SG.z + 24, 'Provisioner', ['Rope, rations, torches. Everything a wanderer needs.', 'Prices are fair here. Ask anyone.'], { heading: 0, race: 'Halfling' }),
    person('Glade Wanderer', 'Bard', SG.x - 8, SG.z + 22, 'Traveller', ['I came for the peace and stayed for the songs.', 'Surefall is the only place on the hills where I sleep soundly.'], { roam: 12, gender: 'Female' }),

    armed('Gate Guard Rennick', 'Fighter', NQ.x - 4.8, NQ.z - NQ.half - 4, Math.PI, 'North Qeynos Guard', ['Halt. State your business in North Qeynos.', 'Keep your weapons sheathed inside the walls.', 'Rats and beetles roam the plains, and worse come from the hills at night.']),
    armed('Gate Guard Voss', 'Fighter', NQ.x + 4.8, NQ.z - NQ.half - 4, Math.PI, 'North Qeynos Guard', ['The road north leads to the hills. Gnolls live in the caves beyond them.', 'Welcome to North Qeynos.']),
    armed('Gate Guard Tomas', 'Fighter', NQ.x - 4.8, NQ.z + NQ.half + 4, 0, 'North Qeynos Guard', ['The plains south of town are mostly harmless, mostly.', 'Move along, friend, or come in.']),
    armed('Gate Guard Hale', 'Fighter', NQ.x + 4.8, NQ.z + NQ.half + 4, 0, 'North Qeynos Guard', ['Safe travels. Stay on the road.', 'We keep the beasts out of the walls. Outside, you are on your own.']),
    armed('Captain Aldric', 'Paladin', NQ.x - 22, NQ.z - 12, 0, 'Captain of the Guard', ['I keep North Qeynos safe. The monsters outside are weak, but they are many.', 'Prove yourself on the plains and the Guard will remember you.'], 'Plate Mail'),
    person('High Priestess Maren', 'Cleric', NQ.x + 22, NQ.z - 12, 'Priestess of Life', ['The Temple of Life mends all who ask, within reason.', 'Light be with you, traveller.'], { heading: 0, gender: 'Female' }),
    person('Innkeeper Bram', 'Fighter', NQ.x - 22, NQ.z + 24, 'Innkeeper', ['A bed, a bowl of stew and a mug of ale. What more could you want?', 'The Lion Inn has never turned away a paying guest.'], { heading: 0 }),
    person('Merchant Orla', 'Thief', NQ.x + 22, NQ.z + 24, 'Shopkeeper', ['Looking for supplies? You have come to the right place.', 'Business is slow, the road is full of rats.'], { heading: 0, gender: 'Female' }),
    person('Smith Durgan', 'Monk', NQ.x - 28, NQ.z + 6, 'Blacksmith', ['A sharp blade is a living thing. Bring it to me.', 'Iron, coal and patience: that is all it takes.'], { heading: 0, race: 'Dwarf', equipment: { body: 'Tunic' } }),
    person('Healer Iseult', 'Cleric', NQ.x + 28, NQ.z + 6, 'Healer', ['Hold still, this will only sting a little.', 'Rest, and drink plenty of water.'], { heading: 0, gender: 'Female' }),
    person('Townsman Wick', 'Fighter', NQ.x + 4, NQ.z + 4, 'Townsman', ['The fountain never runs dry, whatever the season.', 'My father drank here, and his father too.'], { roam: 14 }),
    person('Townswoman Lenna', 'Bard', NQ.x - 6, NQ.z - 6, 'Townswoman', ['Have you heard the Hills Ballad? It is about a gnoll who learned to sing.', 'Come by the inn tonight.'], { roam: 14, gender: 'Female' }),
    person('Child Pip', 'Thief', NQ.x + 2, NQ.z - 8, 'Child', ['Are you a real adventurer? Have you killed a gnoll?', 'I am going to be a guard one day!'], { roam: 12, race: 'Halfling' }),

    person('Farmer Kobot Dellin', 'Fighter', FARM.x - 12, FARM.z + 1, 'Farmer', ['The plains are fertile, but the lions and wolves take my sheep.', 'If you are hunting, mind the bandits to the south.'], { heading: 0, roam: 8 }),
    person('Farmer Kyle Rinlin', 'Fighter', FARM.x + 12, FARM.z + 1, 'Farmer', ['Good soil, good sun. What more does a farmer need?', 'Scarecrows are supposed to stay put. Some of them do not.'], { heading: 0, roam: 8 }),
    person('Farmer Lander Billkin', 'Fighter', FARM.x - 8, FARM.z + 22, 'Farmer', ['Harvest is near. I could use a strong back, if you are looking for work.'], { roam: 10 }),
    person('Farmer Habastash Gikin', 'Fighter', FARM.x + 6, FARM.z + 6, 'Farmer', ['I sell eggs and grain. Nothing fancy.', 'My boy wants to be an adventurer. I tell him to stay with the crops.'], { roam: 10 }),
    person('Junth McMannus', 'Fighter', FARM.x + 22, FARM.z - 2, 'Old Farmhand', ['I have worked these fields for forty years and seen things you would not believe.', 'A hill giant walks the plains at times. Keep clear.'], { roam: 6 }),
    armed('Guard Pryde', 'Fighter', FARM.x - 2, FARM.z - 22, Math.PI, 'Karana Guard', ['I watch the farmstead against bandits and beasts.', 'Stay on the road after dark.']),
    person('Konia Swiftfoot', 'Ranger', FARM.x + 24, FARM.z + 16, 'Wandering Ranger', ['I know these plains better than anyone. The ogres in the south want no company.', 'Follow the river and you will find the old ruined camps. Do not.'], { heading: 0, race: 'HalfElf', gender: 'Female', equipment: { body: 'Leather Armor', mainHand: 'Long Bow' } }),

    person('Brother Estle', 'Cleric', HERM.x - 8, HERM.z + 6, 'Brother of Karana', ['Peace to you, traveller. Karana, lord of the plains, watches over all.', 'We tend the sick and bury the dead the plains leave behind.'], { heading: 0 }),
    person('Brother Chintle', 'Cleric', HERM.x + 8, HERM.z + 6, 'Brother of Karana', ['The skies are Karana\'s. Look up and give thanks.', 'We could use a hand clearing the undead from the road.'], { heading: 0 }),
    person('Brother Trintle', 'Cleric', HERM.x + 2, HERM.z + 8, 'Brother of Karana', ['Silence is the best prayer.', 'Rest a while. The hermitage is safe.'], { roam: 8 }),
    person('Anderia', 'Cleric', HERM.x - 4, HERM.z - 8, 'Acolyte', ['I am still learning the prayers. Brother Estle is very patient.', 'The chapel bell rings at dawn.'], { roam: 6, gender: 'Female' }),

    armed('Guard Bartley', 'Fighter', WATCH.x - 11, WATCH.z + 6, 0, 'Karana Guard', ['Karana Watch holds the north plains. Griffons nest in the hills beyond.', 'Beetles and lions are a pest. Ghouls are a plague.']),
    armed('Guard Fredrick', 'Fighter', WATCH.x + 12, WATCH.z + 6, 0, 'Karana Guard', ['Keep to the road and you will be fine.', 'Raiders hit a merchant last week. We found the cart, not the merchant.']),
    armed('Guard Oystind', 'Fighter', WATCH.x - 4, WATCH.z - 16, Math.PI, 'Karana Guard', ['Halt. Friend or foe?', 'No fighting within the watch.']),
    armed('Guard Stanard', 'Fighter', WATCH.x + 4, WATCH.z - 16, Math.PI, 'Karana Guard', ['The captain wants all travellers accounted for.', 'We are short on men. Join us, if you like.']),
    armed('Guard Shilster', 'Fighter', WATCH.x, WATCH.z + 20, 0, 'Karana Guard', ['I am the newest guard here, so I get the tower.', 'From up there you can see the whole plain.']),
    person('Cordelia Minster', 'Cleric', WATCH.x - 18, WATCH.z + 4, 'Camp Healer', ['I mend the guards and anyone else who bleeds in my sight.', 'Drink water, rest, and avoid ghouls.'], { roam: 8, gender: 'Female' }),
    person('Bunu Stoutheart', 'Fighter', WATCH.x + 20, WATCH.z + 6, 'Veteran', ['I have fought griffons, ghouls and worse. I am still here, am I not?', 'A good fighter knows when to run.'], { roam: 8, race: 'Dwarf' }),
    person('Brother Nallin', 'Cleric', WATCH.x - 2, WATCH.z + 2, 'Wandering Brother', ['The road is long, but Karana walks with those who walk with courage.', 'Say a prayer before you cross the plains.'], { roam: 10 }),
    armed('Guard Juno', 'Fighter', HOLD.x - 14, HOLD.z - 2, 0, 'Highpass Guard', ['Highpass Hold keeps the road from the gorge. Nothing passes without our say.', 'Gnolls, hounds, spiders... the gorge breeds them all.']),
    armed('Guard Calin', 'Fighter', HOLD.x + 14, HOLD.z - 2, 0, 'Highpass Guard', ['Mind the Mucktail gnolls to the north. They hit hard.', 'Lions rule the open plain. Do not turn your back on them.']),
    armed('Guard Diana', 'Fighter', HOLD.x - 6, HOLD.z + 32, Math.PI, 'Highpass Guard', ['Halt! State your business at the hold.', 'Keep your blade sheathed inside the walls.']),
    armed('Guard Gonlo', 'Fighter', HOLD.x + 6, HOLD.z + 32, Math.PI, 'Highpass Guard', ['The captain is short of men. Are you hiring on?', 'If you see a griffon, leave it be. They are old and angry.'], 'Plate Mail'),
    person('Milea Clothspinner', 'Merchant', HOLD.x + 14, HOLD.z + 8, 'Clothier', ['Fine cloth and sturdy leathers, straight from Highpass.', 'The gnolls burned my last shipment. Tragic.'], { heading: 0, gender: 'Female' }),
    person('Tallus Holton', 'Fighter', HOLD.x - 14, HOLD.z + 8, 'Innkeeper', ['A warm bed and a hot meal. The best this side of Qeynos.', 'Travelers talk of a king in the gorge to the east. I stay far from it.'], { heading: 0 }),
    person('Squire Wimbley', 'Fighter', HOLD.x + 2, HOLD.z - 22, 'Squire', ['One day I shall be a knight of Highpass.', 'Sir Morgan says I should polish more and talk less.'], { roam: 10 }),
    person('Shalena Roan', 'Ranger', HOLD.x - 24, HOLD.z + 2, 'Scout', ['I scout the plains for the hold. The lions are restless.', 'Stay near the road and you will see home again.'], { roam: 12, gender: 'Female' })
  ];
  const folk = createQeynosFolk(T, world, folkList);
  group.add(folk.group);
  folk.blockers.forEach(b => blockers.push(b));
  scene.add(group);
  return { group, blockers, folk };
}
