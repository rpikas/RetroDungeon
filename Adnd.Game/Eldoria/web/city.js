// The walled city of Mythgar, its roads, and the Training Grounds outside the gate. Everything stands on the
// levelled ground defined in citylayout.js. The party starts on the road outside the south gate.
import { makeKit, buildWeapon, buildShield } from './gear.js';
import { CITY, CITY_START, PLACES, ROADS, halasDist } from './citylayout.js';
import { inLakeArea, mountainRise } from './landmarks.js';

const H = CITY.height;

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

export function signTexture(T, text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
  let size = 58;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  do { g.font = `bold ${size}px Georgia, serif`; size -= 2; } while (g.measureText(text).width > 460 && size > 16);
  g.fillText(text, 256, 68);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCity(T, scene, world, { books = true } = {}) {
  const kit = makeKit(T);
  const { mat, wood, leather, steel, gold, add } = kit;
  const group = new T.Group();
  scene.add(group);
  const rnd = mulberry(4242);

  const rects = [];
  const circles = [];
  const rect = (cx, cz, w, d) => {
    const r = { minx: cx - w / 2, maxx: cx + w / 2, minz: cz - d / 2, maxz: cz + d / 2 };
    rects.push(r);
    return r;
  };
  const circle = (x, z, r) => circles.push({ x, z, r });
  const box = (parent, w, h, d, material, x = 0, y = 0, z = 0) => add(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  const stoneM = (tint = 0xb8b0a0, repeat = 3) => mat('stone', tint, { repeat, roughness: 0.95, bump: 0.8 });
  const plaster = (tint, repeat = 2) => mat('skin', tint, { repeat, roughness: 0.95, bump: 0.2 });
  const tileM = (tint, repeat = 4) => mat('tiles', tint, { repeat, roughness: 0.85, bump: 0.8 });
  const timber = () => wood(0x4a3220);
  const plain = (color, o = {}) => mat(null, color, o);

  // ---- gable roofs: a triangular prism whose ridge follows the longer side -----------------------------
  const roofShape = new T.Shape();
  roofShape.moveTo(-0.5, 0); roofShape.lineTo(0.5, 0); roofShape.lineTo(0, 1); roofShape.closePath();
  const roofGeo = new T.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  const gable = (parent, w, d, rh, material, x, y, z, over = 0.8) => {
    const r = new T.Mesh(roofGeo, material);
    r.castShadow = true;
    r.position.set(x, y, z);
    if (d >= w) r.scale.set(w + over * 2, rh, d + over);
    else { r.rotation.y = Math.PI / 2; r.scale.set(d + over * 2, rh, w + over); }
    parent.add(r);
    return r;
  };

  // ---- flat ground: streets, plaza ----------------------------------------------------------------------
  const roadMat = mat('stone', 0xa89c80, { repeat: 1, roughness: 1, bump: 0.5 });
  const slab = (cx, cz, w, d, lift = 0.05, material = roadMat) => {
    const m = box(group, w, 0.1 + lift, d, material, cx, H + (0.1 + lift) / 2, cz);
    m.castShadow = false; m.receiveShadow = true;
  };
  slab(0, 0, 10, 122, 0);            // main street, gate to temple
  slab(0, 0, 122, 8, 0.02);          // cross street
  slab(-8.5, 38, 9, 4, 0.01);        // to the Inn
  slab(9, 38, 10, 4, 0.01);          // to Boltac's
  const plaza = add(group, new T.CylinderGeometry(13, 13, 0.2, 40), mat('stone', 0xb4a88c, { repeat: 3, roughness: 1 }), 0, H + 0.1, 0);
  plaza.castShadow = false; plaza.receiveShadow = true;
  const streets = [[-5, 5, -61, 61], [-61, 61, -4, 4], [-13, -4, 36, 40], [4, 14, 36, 40]];

  // Fountain at the heart of the plaza.
  {
    const f = new T.Group();
    f.position.set(0, H, 0);
    group.add(f);
    add(f, new T.CylinderGeometry(2.4, 2.6, 0.8, 24), stoneM(0xc4bcae, 2), 0, 0.4, 0);
    add(f, new T.CylinderGeometry(2.0, 2.0, 0.2, 24), plain(0x3a7aa8, { roughness: 0.1, metalness: 0.2 }), 0, 0.78, 0);
    add(f, new T.CylinderGeometry(0.3, 0.4, 2.4, 12), stoneM(0xc4bcae, 1), 0, 1.6, 0);
    add(f, new T.CylinderGeometry(1.0, 0.3, 0.3, 16), stoneM(0xc4bcae, 1), 0, 2.7, 0);
    add(f, new T.SphereGeometry(0.28, 12, 10), gold(), 0, 3.1, 0);
    circle(0, 0, 2.6);
  }

  // ---- walls, towers, gate ------------------------------------------------------------------------------
  const wallH = 10, wallT = 4, wc = CITY.wall - wallT / 2;
  const merlons = [];
  // The walkway on top of each wall: a stone lid on the inner three units of the wall; the battlements stand on the
  // outer unit. Guards patrol along `walkway` entries (a line from [x0, z0] to [x1, z1] at height WALK_Y).
  const WALK_Y = H + wallH + 0.25;
  const walkway = [];
  const stairReserved = [];
  // (ox, oz) is the outward direction; [a0, a1] is the stretch (along the wall) that gets a walkable lid.
  const wall = (cx, cz, w, d, ox, oz, a0, a1) => {
    const m = box(group, w, wallH, d, stoneM(0xb4ac9c, Math.max(w, d) / 10), cx, H + wallH / 2, cz);
    m.receiveShadow = true;
    rect(cx, cz, w, d);
    const along = w >= d;
    const lidX = along ? (a0 + a1) / 2 : cx - ox * 0.5, lidZ = along ? cz - oz * 0.5 : (a0 + a1) / 2;
    const lid = box(group, along ? a1 - a0 : 3, 0.25, along ? 3 : a1 - a0, stoneM(0xc4bcac, 4), lidX, H + wallH + 0.125, lidZ);
    lid.receiveShadow = true;
    walkway.push(along ? { x0: a0, z0: lidZ, x1: a1, z1: lidZ } : { x0: lidX, z0: a0, x1: lidX, z1: a1 });
    if (along) for (let x = cx - w / 2 + 1.5; x < cx + w / 2; x += 3.2) merlons.push([x, cz + oz * (d / 2 - 0.5), 1.7, 1]);
    else for (let z = cz - d / 2 + 1.5; z < cz + d / 2; z += 3.2) merlons.push([cx + ox * (w / 2 - 0.5), z, 1, 1.7]);
  };
  const gateL = -CITY.gateHalf, gateR = CITY.gateHalf, edge = CITY.wall + 2;
  wall(0, -wc, edge * 2, wallT, 0, -1, -52, 52);
  wall(-wc, 0, wallT, edge * 2, -1, 0, -52, 52);
  wall(wc, 0, wallT, edge * 2, 1, 0, -52, 52);
  wall((-edge + gateL) / 2, wc, gateL + edge, wallT, 0, 1, -52, -19);
  wall((edge + gateR) / 2, wc, edge - gateR, wallT, 0, 1, 19, 52);
  {
    const ms = new T.InstancedMesh(new T.BoxGeometry(1, 1.4, 1), stoneM(0xa8a090, 1), merlons.length);
    const o = new T.Object3D();
    merlons.forEach(([x, z, w, d], i) => { o.position.set(x, H + wallH + 0.7, z); o.scale.set(w, 1, d); o.updateMatrix(); ms.setMatrixAt(i, o.matrix); });
    ms.castShadow = true;
    group.add(ms);
  }

  // Stairs up to the walkway, on the inside of each wall. (ix, iz) is where the stairs start on the inner face of the
  // wall (ground level), (dx, dz) the direction they climb along the wall, (nx, nz) points into the city.
  const STEPS = 20, RUN = 0.9, RISE = (wallH + 0.25) / STEPS, STAIR_W = 2.6;
  const stairs = (ix, iz, dx, dz, nx, nz) => {
    const stone = stoneM(0xb0a898, 2);
    for (let i = 0; i < STEPS; i++) {
      const h = (i + 1) * RISE, t = (i + 0.5) * RUN + 0.2;
      const s = box(group, dx !== 0 ? RUN : STAIR_W, h, dz !== 0 ? RUN : STAIR_W, stone, ix + dx * t + nx * STAIR_W / 2, H + h / 2, iz + dz * t + nz * STAIR_W / 2);
      s.receiveShadow = true;
    }
    const len = STEPS * RUN + 0.4;
    const cx = ix + dx * len / 2 + nx * STAIR_W / 2, cz = iz + dz * len / 2 + nz * STAIR_W / 2;
    const w = dx !== 0 ? len : STAIR_W, d = dz !== 0 ? len : STAIR_W;
    rect(cx, cz, w, d);
    stairReserved.push([cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2]);
  };
  stairs(-42, -56, 1, 0, 0, 1);
  stairs(56, -42, 0, 1, -1, 0);
  stairs(-56, 42, 0, -1, 1, 0);
  stairs(-50, 56, 1, 0, 0, -1);

  const banner = (parent, x, y, z, color, yaw = 0) => {
    add(parent, new T.CylinderGeometry(0.06, 0.06, 4, 6), wood(0x3a2616), x, y + 2, z);
    const f = new T.Mesh(new T.PlaneGeometry(1.8, 2.6), mat('cloth', color, { double: true, repeat: 2 }));
    f.position.set(x + 0.95 * Math.cos(yaw), y + 2.4, z - 0.95 * Math.sin(yaw));
    f.rotation.y = yaw;
    f.castShadow = true;
    parent.add(f);
  };
  const tower = (x, z, r, h, flag = 0xa02828) => {
    const g = new T.Group();
    g.position.set(x, H, z);
    group.add(g);
    add(g, new T.CylinderGeometry(r, r * 1.1, h, 28), stoneM(0xaaa292, 4), 0, h / 2, 0);
    add(g, new T.CylinderGeometry(r * 1.18, r * 1.1, 1.0, 28), stoneM(0x9a9486, 4), 0, h + 0.5, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      add(g, new T.BoxGeometry(1.2, 1.3, 1.0), stoneM(0xa8a090, 1), Math.cos(a) * r * 1.15, h + 1.6, Math.sin(a) * r * 1.15).rotation.y = -a;
    }
    add(g, new T.ConeGeometry(r * 1.05, r * 1.7, 28), tileM(0xa03a2a), 0, h + 1.2 + r * 0.85, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      add(g, new T.BoxGeometry(0.3, 1.5, 0.3), plain(0x15110c), Math.cos(a) * (r + 0.05), h * 0.62, Math.sin(a) * (r + 0.05)).rotation.y = -a;
    }
    banner(g, 0, h + 1.2 + r * 1.7 - 0.5, 0, flag);
    circle(x, z, r + 0.3);
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower(sx * wc, sz * wc, 6.5, 17);
  tower(-12.5, wc, 5.5, 15, 0x2848a0);
  tower(12.5, wc, 5.5, 15, 0x2848a0);
  box(group, gateR - gateL + 0.6, 3.2, wallT, stoneM(0xb4ac9c, 2), 0, H + 9.4, wc);                 // arch over the gate
  box(group, gateR - gateL - 0.4, 0.5, wallT + 0.2, timber(), 0, H + 7.6, wc);                       // gate beam
  for (const s of [-1, 1]) box(group, 0.4, 7.6, 3.6, wood(0x5a3a1e), s * (gateR - 0.3), H + 3.8, wc - 2.6);   // gate leaves, swung open

  // The travel books stand just outside the west side of the south gate: Blackburrow and Qeynos Hills.
  for (const { x, z, flag, lines } of books ? [
    { x: -16, z: 70, flag: 'blackburrowBook', lines: ['Black', 'burrow'] },
    { x: -16, z: 76, flag: 'qeynosBook', lines: ['Qeynos', 'Hills'] },
    { x: -16, z: 82, flag: 'northQeynosBook', lines: ['North', 'Qeynos'] },
    { x: -16, z: 88, flag: 'karanaBook', lines: ['Karana', 'Plains'] }
  ] : []) {
    const stand = new T.Group();
    stand.position.set(x, H, z);
    group.add(stand);
    box(stand, 1.6, 0.24, 1.5, stoneM(0x8c8271, 1), 0, 0.12, 0);
    box(stand, 0.95, 1.9, 0.9, stoneM(0xaba08b, 1), 0, 1.18, 0);
    box(stand, 1.6, 0.22, 1.4, stoneM(0x8c8271, 1), 0, 2.24, 0);
    circle(x, z, 0.85);

    const book = new T.Group();
    book.position.set(0, 2.42, 0);
    book.userData[flag] = true;
    stand.add(book);
    box(book, 1.5, 0.22, 1.08, leather(0x502218), 0, 0, 0);
    box(book, 1.38, 0.12, 1.02, plain(0xe4d3a9), 0, 0, 0);
    box(book, 1.54, 0.06, 1.12, leather(0x632d21), 0, 0.14, 0);
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 384;
    const g = cv.getContext('2d');
    g.fillStyle = '#632d21'; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = '#d9bc72'; g.lineWidth = 9; g.strokeRect(16, 16, 480, 352);
    g.fillStyle = '#f3dc98'; g.textAlign = 'center'; g.font = 'bold 68px Georgia, serif';
    g.fillText(lines[0], 256, 170); g.fillText(lines[1], 256, 252);
    const texture = new T.CanvasTexture(cv);
    texture.colorSpace = T.SRGBColorSpace;
    const cover = new T.Mesh(new T.PlaneGeometry(1.45, 1.05), new T.MeshBasicMaterial({ map: texture }));
    cover.rotation.x = -Math.PI / 2; cover.position.y = 0.18;
    book.add(cover);
  }

  // ---- houses: instanced so a whole town stays cheap ----------------------------------------------------
  const reserved = [
    [-12, 12, -39, -21],   // temple
    [22, 38, -7, 7],       // tavern
    [-31, -13, 31, 45],    // inn
    [14, 30, 31, 45],      // shop
    ...streets,
    ...stairReserved
  ];
  const free = (x0, x1, z0, z1, pad = 1.5) => !reserved.some(([a, b, c, d]) => x0 - pad < b && x1 + pad > a && z0 - pad < d && z1 + pad > c);
  const houses = [];
  for (let gx = -4; gx <= 4; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      const w = 6.5 + rnd() * 2.5, d = 6 + rnd() * 2, h = 4 + rnd() * 2.2;
      const x = gx * 12 + (rnd() - 0.5) * 1.5, z = gz * 12 + (rnd() - 0.5) * 1.5;
      const skip = rnd() < 0.08;
      if (skip || Math.hypot(x, z) < 20) continue;
      if (!free(x - w / 2, x + w / 2, z - d / 2, z + d / 2)) continue;
      const dx = Math.abs(x) - 5, dz = Math.abs(z) - 4;
      const f = dx < dz ? [-Math.sign(x), 0] : [0, -Math.sign(z)];
      houses.push({ x, z, w, d, h, fx: f[0], fz: f[1] });
      rect(x, z, w, d);
    }
  }
  {
    const n = houses.length;
    const mk = (geo, material, count) => {
      const m = new T.InstancedMesh(geo, material, count);
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      return m;
    };
    const unit = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const walls = mk(unit, plaster(0xffffff), n);
    const roofs = mk(roofGeo, tileM(0xffffff), n);
    const chimneys = mk(unit, stoneM(0xffffff, 1), n);
    const doors = mk(unit, wood(0x4a2c14), n);
    const windows = mk(unit, plain(0x1a1c24, { emissive: 0xffb050, emissiveIntensity: 0.35, roughness: 0.3 }), n * 2);
    const beams = mk(unit, timber(), n * 2 + n * 4);
    const wallColors = [0xe8dcc0, 0xd8c8a0, 0xe0d0b0, 0xc9b894, 0xe6e0d0, 0xd2b48c];
    const roofColors = [0xa8402c, 0x8a3a28, 0x6a4a3a, 0x4a5a6a, 0x7a3a2a, 0x9a5a30];
    const o = new T.Object3D();
    const set = (inst, i, x, y, z, sx, sy, sz, yaw = 0) => {
      o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, yaw, 0); o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    };
    let bi = 0, wi = 0;
    houses.forEach((hs, i) => {
      const { x, z, w, d, h, fx, fz } = hs;
      set(walls, i, x, H, z, w, h, d);
      walls.setColorAt(i, new T.Color(wallColors[Math.floor(rnd() * wallColors.length)]));
      const rh = Math.min(w, d) * (0.62 + rnd() * 0.15);
      const over = 0.7;
      if (d >= w) set(roofs, i, x, H + h, z, w + over * 2, rh, d + over);
      else set(roofs, i, x, H + h, z, d + over * 2, rh, w + over, Math.PI / 2);
      roofs.setColorAt(i, new T.Color(roofColors[Math.floor(rnd() * roofColors.length)]));
      const cs = rnd() < 0.5 ? 1 : -1;
      set(chimneys, i, x + cs * (w / 2 - 1.1), H + h + rh * 0.35, z + (d >= w ? 0 : cs * 0), 0.9, rh * 0.8 + 1.4, 0.9);
      chimneys.setColorAt(i, new T.Color(0xb8b0a0));
      const tx = -fz, tz = fx;                                                      // along the face
      const fcx = x + fx * (w / 2 + 0.06), fcz = z + fz * (d / 2 + 0.06);
      const faceX = fx !== 0;
      set(doors, i, fcx, H, fcz, faceX ? 0.15 : 1.3, 2.3, faceX ? 1.3 : 0.15);
      for (const s of [-1, 1]) {
        const wx = fcx + tx * s * (faceX ? d : w) * 0.3, wz = fcz + tz * s * (faceX ? d : w) * 0.3;
        set(windows, wi++, wx, H + h * 0.52, wz, faceX ? 0.12 : 1.0, 1.1, faceX ? 1.0 : 0.12);
      }
      // half-timbering: rails at the middle and eaves, posts at the corners
      set(beams, bi++, x, H + h - 0.2, z, w + 0.2, 0.3, d + 0.2);
      set(beams, bi++, x, H + h * 0.5, z, w + 0.2, 0.2, d + 0.2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) set(beams, bi++, x + sx * w / 2, H, z + sz * d / 2, 0.35, h, 0.35);
    });
    for (const m of [walls, roofs, chimneys, doors, windows, beams]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // ---- signs and shared bits ----------------------------------------------------------------------------
  const sign = (parent, text, bg, fg, w, h, x, y, z, yaw) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: signTexture(T, text, bg, fg), roughness: 0.7, side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    m.castShadow = true;
    parent.add(m);
    const frame = box(parent, w + 0.3, h + 0.3, 0.1, timber(), x, y, z);
    frame.rotation.y = yaw;
    frame.translateZ(-0.08);
    return m;
  };
  const barrel = (parent, x, z) => {
    add(parent, new T.CylinderGeometry(0.55, 0.5, 1.1, 14), wood(0x6a4526), x, 0.55, z);
    for (const y of [0.25, 0.85]) add(parent, new T.TorusGeometry(0.54, 0.04, 6, 16), steel(0x555555), x, y, z).rotation.x = Math.PI / 2;
  };
  const lamp = (parent, x, z, color) => {
    add(parent, new T.CylinderGeometry(0.07, 0.09, 3, 8), timber(), x, 1.5, z);
    add(parent, new T.SphereGeometry(0.28, 12, 10), plain(color, { emissive: color, emissiveIntensity: 1.2, roughness: 0.3 }), x, 3.2, z);
  };
  const doorway = (parent, w, h, yaw, x, z) => {
    const d = new T.Group();
    d.position.set(x, 0, z);
    d.rotation.y = yaw;
    parent.add(d);
    box(d, w + 0.5, 0.35, 0.5, timber(), 0, h + 0.17, 0.1);
    for (const s of [-1, 1]) box(d, 0.3, h, 0.5, timber(), s * (w / 2 + 0.15), h / 2, 0.1);
    box(d, w, h, 0.2, wood(0x4a2c14), 0, h / 2, 0.02);
    box(d, 0.07, h, 0.24, timber(), 0, h / 2, 0.03);
    for (const s of [-1, 1]) add(d, new T.SphereGeometry(0.07, 8, 6), gold(), s * 0.25, h * 0.45, 0.18);
    return d;
  };

  // Common shell of the four named buildings: returns a group at ground level plus face helpers.
  const building = (id, cx, cz, w, d, h, f, wallMat, roofMat, rh) => {
    const g = new T.Group();
    g.userData.placeId = id;
    g.position.set(cx, H, cz);
    group.add(g);
    rect(cx, cz, w, d);
    box(g, w, h, d, wallMat, 0, h / 2, 0);
    box(g, w + 0.3, 0.9, d + 0.3, stoneM(0x8a8274, 3), 0, 0.45, 0);       // plinth
    box(g, w + 0.25, 0.35, d + 0.25, timber(), 0, h - 0.15, 0);
    box(g, w + 0.25, 0.25, d + 0.25, timber(), 0, h * 0.5, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.45, h, 0.45, timber(), sx * w / 2, h / 2, sz * d / 2);
    gable(g, w, d, rh, roofMat, 0, h, 0, 1.0);
    const yaw = Math.atan2(f[0], f[1]);
    const face = (along, y, out) => new T.Vector3(f[0] * (w / 2 + out) + -f[1] * along, y, f[1] * (d / 2 + out) + f[0] * along);
    return { g, yaw, face, w, d, h };
  };
  const windowsOn = (b, f, count, y, ww, wh) => {
    const span = (f[0] !== 0 ? b.d : b.w) * 0.78;
    for (let i = 0; i < count; i++) {
      const along = count === 1 ? 0 : -span / 2 + (span * i) / (count - 1);
      const p = b.face(along, y, 0.06);
      const m = new T.Mesh(new T.PlaneGeometry(ww, wh), plain(0x1a1c24, { emissive: 0xffb050, emissiveIntensity: 0.5, roughness: 0.3 }));
      m.position.copy(p);
      m.rotation.y = b.yaw;
      b.g.add(m);
      const fr = box(b.g, ww + 0.25, wh + 0.25, 0.08, timber(), p.x, p.y, p.z);
      fr.rotation.y = b.yaw;
      fr.translateZ(-0.03);
    }
  };
  const chimney = (g, x, y, z, h) => {
    box(g, 1.2, h, 1.2, stoneM(0xb0a898, 1), x, y + h / 2, z);
    box(g, 1.5, 0.25, 1.5, stoneM(0x9a9486, 1), x, y + h, z);
  };

  // Temple of Chant: stone church, tall glazed windows, spire, gilded cross.
  {
    const f = [0, 1];
    const b = building('Temple', 0, -30, 24, 18, 12, f, stoneM(0xd8d2c4, 4), tileM(0x4a5868), 8);
    const { g } = b;
    for (const s of [-1, 1]) {
      box(g, 2.2, 13, 2.2, stoneM(0xc8c2b4, 2), s * 12.4, 6.5, 9.4);                                        // front buttresses
      box(g, 5, 22, 5, stoneM(0xd0cabc, 3), s * 9, 11, -9.4);                                               // rear towers
      add(g, new T.ConeGeometry(3.7, 7, 4), tileM(0x4a5868), s * 9, 25.5, -9.4).rotation.y = Math.PI / 4;
      add(g, new T.SphereGeometry(0.3, 8, 6), gold(), s * 9, 29.3, -9.4);
    }
    const glass = (x, y, w, h, c1, c2) => {
      const cv = document.createElement('canvas');
      cv.width = 64; cv.height = 128;
      const c = cv.getContext('2d');
      const gr = c.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      c.fillStyle = gr; c.fillRect(0, 0, 64, 128);
      c.strokeStyle = '#2a2018'; c.lineWidth = 3;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, 128); c.stroke(); }
      for (let j = 1; j < 6; j++) { c.beginPath(); c.moveTo(0, j * 21); c.lineTo(64, j * 21); c.stroke(); }
      const tex = new T.CanvasTexture(cv);
      tex.colorSpace = T.SRGBColorSpace;
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 }));
      m.position.set(x, y, 9.08);
      g.add(m);
      const arch = add(g, new T.CylinderGeometry(w / 2 + 0.2, w / 2 + 0.2, 0.2, 14, 1, false, 0, Math.PI), stoneM(0xb8b2a4, 1), x, y + h / 2, 9.1);
      arch.rotation.x = Math.PI / 2; arch.rotation.z = Math.PI / 2;
    };
    for (const s of [-1, 1]) { glass(s * 6.5, 6.5, 2, 5, '#c04040', '#4060c0'); glass(s * 3.4, 6.5, 2, 5, '#40a060', '#e0c040'); }
    glass(0, 9.3, 2.4, 3.2, '#e0c040', '#c04060');
    doorway(g, 3.4, 5, 0, 0, 9.05).scale.set(1, 1, 1);
    for (let i = 0; i < 3; i++) box(g, 7 - i * 0.5, 0.25, 1.2, stoneM(0xc8c2b4, 1), 0, 0.12 + (2 - i) * 0.25 * 0 + i * 0.0 + 0.1 * (2 - i), 9.6 + (2 - i) * 0.0 + i * 0.0 + (2 - i) * 0.5);
    add(g, new T.BoxGeometry(0.4, 3, 0.4), gold(), 0, 12 + 8 + 1.2, 0);                                      // roof cross
    add(g, new T.BoxGeometry(1.7, 0.4, 0.4), gold(), 0, 12 + 8 + 2.0, 0);
    sign(g, 'TEMPLE OF CHANT', '#2a2a44', '#f0e0a0', 6.5, 1.5, 0, 7.8 + 3.2 + 0.2, 9.6, 0);
    for (const s of [-1, 1]) lamp(g, s * 3.6, 10.4, 0xf4f4ff);
  }

  // Gilgamesh's Tavern: timber and thatch, a tankard for a sign, barrels and benches.
  {
    const f = [-1, 0];
    const b = building('Tavern', 30, 0, 16, 14, 6.5, f, plaster(0xd9c7a0), plain(0x8a6a3a, { roughness: 1 }), 6);
    const { g } = b;
    doorway(g, 2.4, 3.4, b.yaw, -8.05, 0);
    windowsOn(b, f, 2, 3.4, 1.6, 1.5);
    chimney(g, 4, 6.5 + 2.5, 3, 4);
    sign(g, "GILGAMESH'S TAVERN", '#3a1f10', '#f0c060', 6, 1.4, -9.2, 5.2, 3.6, -Math.PI / 2);
    const mug = new T.Group();
    mug.position.set(-9.6, 4.4, -3.2);
    g.add(mug);
    add(mug, new T.CylinderGeometry(0.55, 0.5, 1.2, 14), wood(0x8a5a2a), 0, 0, 0);
    add(mug, new T.CylinderGeometry(0.56, 0.56, 0.28, 14), plain(0xf4eed8, { roughness: 0.9 }), 0, 0.7, 0);
    add(mug, new T.TorusGeometry(0.35, 0.09, 8, 14, Math.PI), wood(0x8a5a2a), 0.6, 0, 0).rotation.z = -Math.PI / 2;
    barrel(g, -9.5, -5); barrel(g, -9.5, -6.3); barrel(g, -9.5, 5.4);
    box(g, 2.8, 0.12, 0.8, wood(0x6a4526), -10.2, 0.8, -2.5);                                                 // bench
    box(g, 1.4, 0.9, 1.4, wood(0x6a4526), -11.2, 0.45, 3);                                                    // table
    lamp(g, -9.3, 2, 0xffc060); lamp(g, -9.3, -2, 0xffc060);
  }

  // Adventurer's Inn: two storeys of plaster and timber, red tiles, lanterns.
  {
    const f = [1, 0];
    const b = building('AdventuresInn', -22, 38, 18, 14, 8, f, plaster(0xe6dcc2), tileM(0x8a3a28), 7);
    const { g } = b;
    doorway(g, 2.6, 3.6, b.yaw, 9.05, 0);
    windowsOn(b, f, 3, 2.3, 1.5, 1.6);
    windowsOn(b, f, 3, 5.6, 1.5, 1.6);
    box(g, 0.4, 0.3, 6, timber(), 9.4, 4.0, 0);                                                              // jetty beam
    chimney(g, -4, 8 + 3.4, 3, 4);
    chimney(g, 5, 8 + 3.4, -3, 3.6);
    sign(g, "ADVENTURER'S INN", '#1e3a5a', '#f4e8c0', 5.8, 1.4, 11.1, 6.4, 3.6, Math.PI / 2);
    box(g, 2.5, 0.15, 0.15, timber(), 10.2, 7.1, 3.6);
    barrel(g, 9.8, -5); barrel(g, 9.8, 5);
    box(g, 1.2, 0.8, 1.2, wood(0x6a4526), 10, 0.4, 6.2);
    lamp(g, 9.4, -2.6, 0xffd070); lamp(g, 9.4, 2.6, 0xffd070);
  }

  // Boltac's Trading Post: stone lower storey, striped awning, weapons on show.
  {
    const f = [-1, 0];
    const b = building('Shop', 22, 38, 16, 14, 6.5, f, stoneM(0xcfc6b2, 3), tileM(0x4a4a58), 5.5);
    const { g } = b;
    doorway(g, 2.4, 3.4, b.yaw, -8.05, 0);
    windowsOn(b, f, 2, 3.2, 1.7, 1.5);
    chimney(g, 3, 6.5 + 2.4, -3, 3.5);
    const stripes = document.createElement('canvas');
    stripes.width = 128; stripes.height = 64;
    const sc = stripes.getContext('2d');
    for (let i = 0; i < 8; i++) { sc.fillStyle = i % 2 ? '#f4eed8' : '#a82a2a'; sc.fillRect(i * 16, 0, 16, 64); }
    const st = new T.CanvasTexture(stripes);
    st.colorSpace = T.SRGBColorSpace;
    const awning = new T.Mesh(new T.PlaneGeometry(9, 3.2), new T.MeshStandardMaterial({ map: st, roughness: 0.9, side: T.DoubleSide }));
    awning.position.set(-9.6, 4.2, 0);
    awning.rotation.set(0, Math.PI / 2 + Math.PI, 0);
    awning.rotateX(-0.55);
    awning.castShadow = true;
    g.add(awning);
    for (const s of [-1, 1]) add(g, new T.CylinderGeometry(0.08, 0.08, 3.6, 6), timber(), -10.9, 1.8, s * 4.3);
    sign(g, "BOLTAC'S TRADING POST", '#4a2a10', '#f4d868', 6.2, 1.4, -8.4, 6.0, 0, -Math.PI / 2);
    const racks = [['sword', 4.2, 0.6], ['axe', 5.4, -0.15], ['spear', -4.4, 0], ['mace', -5.6, 0.1]];
    for (const [kind, z, tilt] of racks) {
      const wp = buildWeapon(T, kit, kind);
      wp.scale.setScalar(1.5);
      wp.position.set(-8.35, 1.4, z);
      wp.rotation.z = tilt;
      g.add(wp);
    }
    const sh = buildShield(T, kit, '#7a2a2a', false);
    sh.scale.setScalar(2.2);
    sh.position.set(-8.4, 3.6, 5.4);
    g.add(sh);
    box(g, 1.2, 1.0, 1.2, wood(0x7a5a30), -9.6, 0.5, -5.8);
    box(g, 1.0, 0.8, 1.0, wood(0x6a4a28), -9.4, 1.4, -5.8);
    box(g, 1.3, 0.9, 1.1, wood(0x7a5a30), -9.7, 0.45, 6.4);
    lamp(g, -9.4, -2.6, 0xffe080); lamp(g, -9.4, 2.6, 0xffe080);
  }

  // ---- Training Grounds outside the walls ---------------------------------------------------------------
  {
    const tx = 96, tz = 75, tw = 36, td = 24;
    const g = new T.Group();
    g.userData.placeId = 'TrainingGrounds';
    g.position.set(tx, H, tz);
    group.add(g);
    const ground = box(g, tw, 0.1, td, mat('skin', 0xc9b27a, { repeat: 4, roughness: 1 }), 0, 0.05, 0);
    ground.castShadow = false;
    const postM = timber();
    const fence = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const n = Math.max(1, Math.round(len / 3));
      for (let i = 0; i <= n; i++) {
        const x = x1 + ((x2 - x1) * i) / n, z = z1 + ((z2 - z1) * i) / n;
        box(g, 0.28, 2.0, 0.28, postM, x, 1.0, z);
      }
      for (const y of [0.9, 1.6]) {
        const rail = box(g, Math.abs(x2 - x1) || 0.14, 0.14, Math.abs(z2 - z1) || 0.14, postM, (x1 + x2) / 2, y, (z1 + z2) / 2);
        rail.castShadow = true;
      }
      rect(tx + (x1 + x2) / 2, tz + (z1 + z2) / 2, Math.abs(x2 - x1) + 0.5, Math.abs(z2 - z1) + 0.5);
    };
    const hw = tw / 2, hd = td / 2;
    fence(-hw, -hd, hw, -hd);
    fence(-hw, hd, hw, hd);
    fence(hw, -hd, hw, hd);
    fence(-hw, -hd, -hw, -3);
    fence(-hw, 3, -hw, hd);
    // gate arch with the sign
    for (const s of [-1, 1]) box(g, 0.6, 5.2, 0.6, timber(), -hw, 2.6, s * 3.2);
    box(g, 0.5, 0.6, 7.6, timber(), -hw, 5.2, 0);
    sign(g, 'TRAINING GROUNDS', '#3a1a1a', '#f0d890', 5.6, 1.2, -hw - 0.12, 4.2, 0, -Math.PI / 2);
    for (const s of [-1, 1]) banner(g, -hw - 0.2, 5.3, s * 3.2, s > 0 ? 0xa02828 : 0x2848a0, -Math.PI / 2);
    // practice dummies and an archery butt
    const dummy = (x, z, yaw) => {
      const d = new T.Group();
      d.position.set(x, 0, z);
      d.rotation.y = yaw;
      g.add(d);
      add(d, new T.CylinderGeometry(0.1, 0.12, 2.0, 8), timber(), 0, 1.0, 0);
      add(d, new T.CylinderGeometry(0.3, 0.34, 0.9, 12), leather(0x9a7a4a), 0, 1.3, 0);
      add(d, new T.BoxGeometry(1.3, 0.14, 0.14), timber(), 0, 1.5, 0);
      add(d, new T.SphereGeometry(0.22, 12, 10), leather(0xb89a66), 0, 2.0, 0);
      add(d, new T.BoxGeometry(0.5, 0.5, 0.2), steel(), 0.32, 1.2, 0.2).rotation.z = 0.5;
      circle(tx + x, tz + z, 0.7);
    };
    dummy(-6, -7, 0.4); dummy(-1, -7.5, 0); dummy(4, -7, -0.4); dummy(-4, 7, Math.PI); dummy(2, 7.5, Math.PI);
    {
      const t = new T.Group();
      t.position.set(15, 0, 4);
      t.rotation.y = -Math.PI / 2;
      g.add(t);
      const cols = [0xf4eed8, 0x20202a, 0x2a6ab0, 0xc03030, 0xe8c040];
      cols.forEach((c, i) => {
        const r = 1.5 - i * 0.28;
        const disc = add(t, new T.CylinderGeometry(r, r, 0.3 + i * 0.03, 28), plain(c, { roughness: 0.9 }), 0, 1.8, 0);
        disc.rotation.x = Math.PI / 2;
      });
      for (const s of [-1, 1]) add(t, new T.CylinderGeometry(0.09, 0.09, 3.6, 6), timber(), s * 1.2, 1.4, -0.5).rotation.z = s * 0.1;
      circle(tx + 15, tz + 4, 1.8);
    }
    // barracks hut and weapon rack
    {
      const hut = new T.Group();
      hut.position.set(11, 0, -6);
      g.add(hut);
      box(hut, 8, 4, 6, plaster(0xd8c8a0), 0, 2, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(hut, 0.4, 4, 0.4, timber(), sx * 4, 2, sz * 3);
      box(hut, 8.2, 0.3, 6.2, timber(), 0, 3.9, 0);
      gable(hut, 8, 6, 3.4, tileM(0x7a3a2a), 0, 4, 0, 0.8);
      doorway(hut, 1.6, 2.8, -Math.PI / 2, -4.05, 0);
      rect(tx + 11, tz - 6, 8, 6);
      const rack = new T.Group();
      rack.position.set(-12, 0, 8);
      g.add(rack);
      box(rack, 4.4, 0.2, 0.5, timber(), 0, 1.0, 0);
      box(rack, 4.4, 0.2, 0.5, timber(), 0, 2.0, 0);
      for (const s of [-1, 1]) box(rack, 0.3, 2.4, 0.5, timber(), s * 2.1, 1.2, 0);
      ['sword', 'axe', 'mace', 'spear'].forEach((k, i) => {
        const w = buildWeapon(T, kit, k);
        w.position.set(-1.5 + i * 1, 1.0, 0.35);
        w.rotation.z = 0.15 * (i - 1.5);
        w.scale.setScalar(1.2);
        rack.add(w);
      });
      rect(tx - 12, tz + 8, 4.6, 1.0);
    }
    lamp(g, -hw - 1.2, 4.2, 0xf08060); lamp(g, -hw - 1.2, -4.2, 0xf08060);
  }

  // ---- roads leading out of the gate and to the Training Grounds -----------------------------------------
  const ribbon = (pts, width) => {
    const pos = [], uv = [], idx = [];
    let run = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const l = Math.hypot(tx, tz) || 1;
      tx /= l; tz /= l;
      if (i > 0) run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      for (const s of [-1, 1]) {
        const x = p[0] + -tz * s * width / 2, z = p[1] + tx * s * width / 2;
        pos.push(x, world.heightAt(x, z) + 0.12, z);
        uv.push(s < 0 ? 0 : 1, run / 8);
      }
      if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, mat('stone', 0xa89870, { repeat: 1, roughness: 1, bump: 0.4, double: true }));
    m.receiveShadow = true;
    m.material.polygonOffset = true;
    m.material.polygonOffsetFactor = -2;
    group.add(m);
  };
  for (const r of ROADS) ribbon(r.pts, r.width);

  // Door posts for the places that can be entered, in the same colours as the minimap dots.
  const places = PLACES.map(p => ({ ...p, r: 3.8 }));

  group.traverse(o => { if (o.isMesh) o.receiveShadow = true; });

  function resolve(x, z, pad = 0.7) {
    for (let it = 0; it < 3; it++) {
      for (const c of rects) {
        if (c.enabled === false) continue;
        const x0 = c.minx - pad, x1 = c.maxx + pad, z0 = c.minz - pad, z1 = c.maxz + pad;
        if (x <= x0 || x >= x1 || z <= z0 || z >= z1) continue;
        const l = x - x0, r = x1 - x, t = z - z0, b = z1 - z, m = Math.min(l, r, t, b);
        if (m === l) x = x0; else if (m === r) x = x1; else if (m === t) z = z0; else z = z1;
      }
      for (const c of circles) {
        const dx = x - c.x, dz = z - c.z, dist = Math.hypot(dx, dz), lim = c.r + pad;
        if (dist >= lim) continue;
        if (dist < 0.001) { x = c.x + lim; continue; }
        x = c.x + (dx / dist) * lim;
        z = c.z + (dz / dist) * lim;
      }
    }
    return { x, z };
  }

  const isSafe = (x, z) => Math.hypot(x - CITY.x, z - CITY.z) < CITY.safe || halasDist(x, z) < 20 || inLakeArea(x, z) || mountainRise(x, z) > 12;

  return { group, resolve, isSafe, places, start: CITY_START, walkway, walkY: WALK_Y, addBlocker: circle, addRect: rect, helpers: { box, wood, timber, add } };
}
