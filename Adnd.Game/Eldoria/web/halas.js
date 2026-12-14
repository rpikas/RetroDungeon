// Halas, the snowy northern settlement beyond the city's north wall, laid out after the dwarven town of Halas in
// Everquest: islands of snow joined by causeways round a frozen lake, with a pit arena, guild halls, round huts and a
// plaza where the road arrives. The ground itself (snow, ice) is shaped in world.js from citylayout.js.
import { makeKit } from './gear.js';
import { signTexture } from './city.js';
import { halasPt, halasDist, HALAS, HALAS_PLAZA } from './citylayout.js';

const G = HALAS.snowH;
const S = 0.45;                                   // world units per map pixel
const FACE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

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

export function createHalas(T, scene, world, city) {
  const kit = makeKit(T);
  const { mat, wood, steel, add } = kit;
  const group = new T.Group();
  city.group.add(group);
  const rnd = mulberry(9157);
  const obstacles = [];

  const box = (parent, w, h, d, material, x = 0, y = 0, z = 0) => add(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  const plain = (color, o = {}) => mat(null, color, o);
  const snow = () => mat('skin', 0xf4f8ff, { repeat: 2, roughness: 0.9, bump: 0.25 });
  const roofing = () => mat('tiles', 0xc4d0e4, { repeat: 4, roughness: 0.85, bump: 0.8 });
  const logs = (tint = 0x6a4a30) => wood(tint);
  const stone = (tint = 0x9aa2ac, repeat = 3) => mat('stone', tint, { repeat, roughness: 0.95, bump: 0.8 });
  const timber = () => wood(0x3a2616);
  const glow = (color = 0xffb050, k = 0.9) => plain(color, { emissive: color, emissiveIntensity: k, roughness: 0.4 });

  const roofShape = new T.Shape();
  roofShape.moveTo(-0.5, 0); roofShape.lineTo(0.5, 0); roofShape.lineTo(0, 1); roofShape.closePath();
  const roofGeo = new T.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  const gable = (parent, w, d, rh, material, y, over = 0.9) => {
    const r = new T.Mesh(roofGeo, material);
    r.castShadow = true;
    r.position.set(0, y, 0);
    if (d >= w) r.scale.set(w + over * 2, rh, d + over);
    else { r.rotation.y = Math.PI / 2; r.scale.set(d + over * 2, rh, w + over); }
    parent.add(r);
    return r;
  };

  const sign = (parent, text, w, h, x, y, z, yaw, bg = '#241c2c', fg = '#e8e0c8') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: signTexture(T, text, bg, fg), roughness: 0.7, side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    parent.add(m);
    const frame = box(parent, w + 0.3, h + 0.3, 0.1, timber(), x, y, z);
    frame.rotation.y = yaw;
    frame.translateZ(-0.08);
  };

  const torch = (parent, x, z, y0 = 0) => {
    add(parent, new T.CylinderGeometry(0.07, 0.09, 2.6, 8), timber(), x, y0 + 1.3, z);
    add(parent, new T.SphereGeometry(0.26, 10, 8), glow(0xff8a30, 1.4), x, y0 + 2.8, z);
  };

  const drift = (parent, x, z, r) => {
    const m = add(parent, new T.SphereGeometry(r, 12, 8), snow(), x, 0, z);
    m.scale.set(1.4, 0.35, 1);
    m.castShadow = false;
  };

  // A longhouse of logs on a stone plinth under a snow-laden gable roof, its door and sign on the `face` side.
  const hall = ({ px, py, w, d, h = 5, rh = 3.4, face, label, wall = 0x6a4a30, bg, fg }) => {
    const [x, z] = halasPt(px, py);
    const [fx, fz] = FACE[face];
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    city.addRect(x, z, w, d);
    obstacles.push({ x, z, r: Math.hypot(w, d) / 2 + 2 });
    box(g, w + 0.4, 0.6, d + 0.4, stone(0x8a929c), 0, 0.3, 0);
    box(g, w, h, d, logs(wall), 0, 0.6 + h / 2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.5, h + 0.3, 0.5, timber(), sx * w / 2, 0.6 + h / 2, sz * d / 2);
    box(g, w + 0.3, 0.3, d + 0.3, timber(), 0, 0.6 + h, 0);
    gable(g, w, d, rh, roofing(), 0.6 + h);
    // crossed gable beams at both ridge ends
    const along = d >= w ? [0, 1] : [1, 0];
    const half = (d >= w ? d : w) / 2 + 0.9;
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const b = box(g, 0.14, 2.2, 0.14, timber(), along[0] * s * half, 0.6 + h + rh + 0.3, along[1] * s * half);
      b.rotation[d >= w ? 'x' : 'z'] = k * 0.5;
    }
    // door and windows on the face
    const onX = fx !== 0;
    const fcx = fx * (w / 2 + 0.08), fcz = fz * (d / 2 + 0.08);
    box(g, onX ? 0.2 : 1.9, 2.6, onX ? 1.9 : 0.2, logs(0x2e1a0c), fcx, 0.6 + 1.3, fcz);
    box(g, onX ? 0.3 : 2.3, 0.3, onX ? 2.3 : 0.3, timber(), fcx, 0.6 + 2.75, fcz);
    for (const s of [-1, 1]) box(g, onX ? 0.3 : 0.3, 2.9, onX ? 0.3 : 0.3, timber(), fcx + (onX ? 0 : s * 1.1), 0.6 + 1.45, fcz + (onX ? s * 1.1 : 0));
    const span = (onX ? d : w) * 0.34;
    for (const s of [-1, 1]) {
      const win = new T.Mesh(new T.PlaneGeometry(onX ? 1.0 : 1.1, 1.0), glow(0xffb050, 0.55));
      win.position.set(fcx * 1.003 + (onX ? 0 : s * span), 0.6 + h * 0.55, fcz * 1.003 + (onX ? s * span : 0));
      win.rotation.y = Math.atan2(fx, fz);
      g.add(win);
    }
    const sw = Math.min(5.4, Math.max(3.6, (onX ? d : w) * 0.8));
    sign(g, label, sw, 1.1, fx * (w / 2 + 0.35), 0.6 + h * 0.86, fz * (d / 2 + 0.35), Math.atan2(fx, fz), bg, fg);
    // chimney
    box(g, 1.1, 2.6, 1.1, stone(0x8a929c, 1), (onX ? 0 : w * 0.28), 0.6 + h + rh * 0.6, (onX ? d * 0.28 : 0));
    drift(g, -fx * (w / 2 + 0.5) + fz * (w / 3), -fz * (d / 2 + 0.5) + fx * (d / 3), 1.6);
    drift(g, fx * (w / 2 + 1.2) - fz * (w / 3), fz * (d / 2 + 1.2) - fx * (d / 3), 1.1);
    torch(g, fx * (w / 2 + 1.0) + fz * (onX ? 0 : 1.9), fz * (d / 2 + 1.0) + fx * (onX ? 1.9 : 0));
    return g;
  };

  // A round hide-and-log hut with a conical snow roof.
  const hut = (px, py, rp, label, hideTint = 0x8a6a4a) => {
    const [x, z] = halasPt(px, py);
    const r = rp * S;
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    city.addBlocker(x, z, r + 0.3);
    obstacles.push({ x, z, r: r + 2 });
    add(g, new T.CylinderGeometry(r + 0.2, r + 0.3, 0.5, 20), stone(0x8a929c), 0, 0.25, 0);
    add(g, new T.CylinderGeometry(r, r, 3, 20), mat('leather', hideTint, { roughness: 0.9 }), 0, 2, 0);
    add(g, new T.ConeGeometry(r + 0.8, 2.8, 20), roofing(), 0, 4.9, 0);
    add(g, new T.CylinderGeometry(0.1, 0.1, 1.4, 6), timber(), 0, 6.6, 0);
    add(g, new T.TorusGeometry(r + 0.05, 0.12, 6, 20), timber(), 0, 3.4, 0).rotation.x = Math.PI / 2;
    box(g, 1.4, 2.2, 0.2, logs(0x2e1a0c), 0, 1.6, r + 0.05);
    sign(g, label, 3.6, 0.8, 0, 3.0, r + 0.5, 0);
    drift(g, 0, r + 1.2, 1.2);
    return g;
  };

  // ---- 1: the Pit of Doom, a sunken stone arena on the north-eastern island ---------------------------------
  {
    const [x, z] = halasPt(467, 100);
    const R = 13;
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    obstacles.push({ x, z, r: R + 5 });
    const gapC = -Math.PI / 4, gapHalf = 0.32;
    const wallMat = stone(0x7a828c, 6).clone(); wallMat.side = T.DoubleSide;
    add(g, new T.CylinderGeometry(R, R, 4, 40, 1, true, gapC + gapHalf, Math.PI * 2 - gapHalf * 2), wallMat, 0, 2, 0);
    add(g, new T.CylinderGeometry(R, R, 0.3, 40, 1, true, gapC + gapHalf, Math.PI * 2 - gapHalf * 2), stone(0x5a626c), 0, 4.1, 0);
    add(g, new T.CylinderGeometry(R - 0.6, R - 0.6, 0.4, 40), plain(0xc9b27a, { roughness: 1 }), 0, 0.2, 0);
    for (let i = 1; i <= 3; i++) add(g, new T.TorusGeometry(R - 0.8 - i * 0.55, 0.28, 6, 40), stone(0x6a727c), 0, 0.5 + i * 0.28, 0).rotation.x = Math.PI / 2;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 18) {
      if (Math.abs(((a - (gapC + Math.PI * 2)) + Math.PI * 4) % (Math.PI * 2)) < gapHalf + 0.12) continue;
      city.addBlocker(x + Math.sin(a) * R, z + Math.cos(a) * R, 1.5);
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
      if (Math.abs(a - ((gapC + Math.PI * 2) % (Math.PI * 2))) < 0.5) continue;
      torch(g, Math.sin(a) * (R + 0.3), Math.cos(a) * (R + 0.3), 3.4);
    }
    // entrance arch with the sign, toward the causeway
    const ax = Math.sin(gapC) * R, az = Math.cos(gapC) * R;
    for (const s of [-1, 1]) box(g, 0.8, 5, 0.8, stone(0x6a727c), ax + Math.cos(gapC) * s * 2.4, 2.5, az - Math.sin(gapC) * s * 2.4);
    const arch = box(g, 6.4, 0.9, 0.9, timber(), ax, 5.2, az);
    arch.rotation.y = gapC;
    sign(g, 'PIT OF DOOM', 5.4, 1.1, Math.sin(gapC) * (R + 0.7), 6.3, Math.cos(gapC) * (R + 0.7), gapC, '#3a1212', '#f0d890');
    // a pair of crossed-weapon racks in the middle
    for (const s of [-1, 1]) add(g, new T.CylinderGeometry(0.1, 0.1, 2.4, 6), timber(), s * 3, 1.4, 0);
  }

  // ---- 3: Shaman guild, a cross-shaped hide hall with totems ----------------------------------------------
  {
    const [x, z] = halasPt(45, 207);
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    city.addRect(x, z, 15, 6.4); city.addRect(x, z, 6.4, 11);
    obstacles.push({ x, z, r: 11 });
    const hide = mat('leather', 0x7a5a3a, { roughness: 0.9 });
    for (const [w, d] of [[15, 6.4], [6.4, 11]]) {
      box(g, w + 0.3, 0.5, d + 0.3, stone(0x8a929c), 0, 0.25, 0);
      box(g, w, 3.6, d, hide, 0, 2.3, 0);
      gable(g, w, d, 2.4, roofing(), 4.1, 0.7);
    }
    box(g, 1.6, 2.4, 0.2, logs(0x2e1a0c), 0, 1.7, 5.6);
    sign(g, 'SHAMAN GUILD', 5.2, 1.0, 0, 4.2, 5.9, 0, '#1c2a3a', '#a8e0ff');
    for (const s of [-1, 1]) {
      add(g, new T.CylinderGeometry(0.22, 0.28, 5.5, 8), logs(0x4a3020), s * 9.2, 2.75, 1.5);
      add(g, new T.SphereGeometry(0.42, 10, 8), plain(0xb02a2a), s * 9.2, 4.4, 1.9).scale.set(1, 0.8, 0.6);
      add(g, new T.SphereGeometry(0.42, 10, 8), plain(0xe8e8f0), s * 9.2, 3.4, 1.9).scale.set(1, 0.8, 0.6);
      add(g, new T.OctahedronGeometry(0.4), glow(0x80d0ff, 1.2), s * 9.2, 5.9, 1.5);
    }
    drift(g, 7.5, 3.5, 1.5);
  }

  // ---- 6: Rogue's Guild, a round tower with a curved ramp ---------------------------------------------------
  {
    const [x, z] = halasPt(190, 215);
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    city.addBlocker(x, z, 7.5);
    obstacles.push({ x, z, r: 14 });
    add(g, new T.CylinderGeometry(7.2, 7.5, 0.6, 24), stone(0x7a828c), 0, 0.3, 0);
    add(g, new T.CylinderGeometry(6.6, 6.8, 9, 24), stone(0x4a505a, 4), 0, 5, 0);
    add(g, new T.ConeGeometry(7.6, 3.6, 24), roofing(), 0, 11.3, 0);
    for (const a of [0.3, 1.9, 3.6, 5.1]) {
      const win = new T.Mesh(new T.PlaneGeometry(0.8, 1.4), glow(0xffb050, 0.5));
      win.position.set(Math.sin(a) * 6.85, 6.5, Math.cos(a) * 6.85);
      win.rotation.y = a;
      g.add(win);
    }
    // ramp: slabs rising along an arc around the tower
    for (let i = 0; i < 14; i++) {
      const a = 3.8 + i * 0.12, r = 9.2, hh = 0.25 + i * 0.22;
      const s = box(g, 2.4, hh, 1.5, stone(0x8a929c), Math.sin(a) * r, hh / 2, Math.cos(a) * r);
      s.rotation.y = a;
      city.addBlocker(x + Math.sin(a) * r, z + Math.cos(a) * r, 1.3);
    }
    box(g, 1.5, 2.2, 0.2, logs(0x2e1a0c), 0, 1.7, 6.75);
    sign(g, "ROGUE'S GUILD", 5.0, 1.0, 0, 4.2, 7.3, 0, '#14141a', '#d0d0e0');
  }

  // ---- 11: McPherson's Bloody Blades, an octagonal smithy hall with a forge outside ---------------------------
  {
    const [x, z] = halasPt(405, 262);
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    city.addBlocker(x, z, 14.5);
    obstacles.push({ x, z, r: 20 });
    add(g, new T.CylinderGeometry(15.2, 15.6, 0.6, 8), stone(0x7a828c), 0, 0.3, 0);
    add(g, new T.CylinderGeometry(14.6, 14.6, 6, 8), logs(0x5a3a26), 0, 3.6, 0);
    add(g, new T.CylinderGeometry(14.8, 14.8, 0.4, 8), timber(), 0, 6.8, 0);
    add(g, new T.ConeGeometry(17, 6, 8), roofing(), 0, 9.7, 0);
    add(g, new T.CylinderGeometry(0.5, 0.6, 3.4, 8), stone(0x8a929c, 1), 0, 12, 0);
    box(g, 2.4, 3, 0.3, logs(0x2e1a0c), 0, 2.1, 13.5);
    sign(g, "McPHERSON'S BLOODY BLADES", 7.4, 1.3, 0, 5.2, 14.1, 0, '#2a0e0e', '#f0d8c0');
    for (let a = 0; a < 4; a++) {
      const win = new T.Mesh(new T.PlaneGeometry(1.2, 1.3), glow(0xff8a30, 0.7));
      win.position.set(Math.sin(a * 1.57 + 0.8) * 13.5, 4.2, Math.cos(a * 1.57 + 0.8) * 13.5);
      win.rotation.y = a * 1.57 + 0.8 + Math.PI / 8 * 0;
      g.add(win);
    }
    // outdoor forge: stone hearth with glowing coals, anvil and a rack of blades
    const fx = 19, fz = 4;
    city.addBlocker(x + fx, z + fz, 2.2);
    box(g, 3.6, 1.4, 3, stone(0x6a727c), fx, 0.7, fz);
    box(g, 2.8, 0.2, 2.2, glow(0xff5a10, 1.6), fx, 1.45, fz);
    box(g, 1.2, 3.6, 1.2, stone(0x6a727c), fx, 1.8, fz - 1.4);
    box(g, 1.2, 0.8, 0.7, steel(0x555a62), fx - 3, 0.4, fz + 1.2);
    for (let i = 0; i < 4; i++) box(g, 0.1, 2, 0.04, steel(), fx + 3 + i * 0.35, 1.2, fz - 2.6).rotation.z = 0.15;
    drift(g, -17, 8, 2);
  }

  // ---- 15: the south plaza where the road arrives ------------------------------------------------------------
  {
    const [x, z] = HALAS_PLAZA;
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    const pave = add(g, new T.CylinderGeometry(10, 10, 0.16, 32), stone(0x9aa2ac, 3), 0, 0.08, 0);
    pave.castShadow = false; pave.receiveShadow = true;
    for (const s of [-1, 1]) torch(g, s * 7, 7);
    // signpost toward Everfrost Peaks (the road out of the plaza)
    const [sx, sz] = halasPt(262, 392);
    const post = new T.Group();
    post.position.set(sx - x + 4.5, 0, sz - z + 1);
    g.add(post);
    add(post, new T.CylinderGeometry(0.12, 0.14, 3.2, 8), timber(), 0, 1.6, 0);
    sign(post, 'TO EVERFROST PEAKS', 4.8, 0.9, 0, 3.2, 0.2, 0, '#1c2a3a', '#e8f2ff');
    obstacles.push({ x, z, r: 14 });
  }

  // ---- a stone well with ice-blue water ---------------------------------------------------------------------
  {
    const [x, z] = halasPt(355, 270);
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    city.addBlocker(x, z, 1.7);
    obstacles.push({ x, z, r: 4 });
    const ring = add(g, new T.CylinderGeometry(1.6, 1.7, 1.0, 16), stone(0x8a929c, 2), 0, 0.5, 0);
    ring.receiveShadow = true;
    add(g, new T.CylinderGeometry(1.25, 1.25, 0.05, 16), plain(0x6ac0f0, { emissive: 0x2a7ab0, emissiveIntensity: 0.6, roughness: 0.1 }), 0, 0.98, 0);
    for (const s of [-1, 1]) box(g, 0.18, 2.2, 0.18, timber(), s * 1.5, 1.6, 0);
    box(g, 3.4, 0.2, 0.2, timber(), 0, 2.7, 0);
  }

  // ---- 2: a market stall for bags and boxes ----------------------------------------------------------------
  {
    const [x, z] = halasPt(205, 172);
    const g = new T.Group();
    g.position.set(x, G, z);
    group.add(g);
    city.addBlocker(x, z, 2.2);
    obstacles.push({ x, z, r: 6 });
    box(g, 4, 1.0, 2.4, logs(), 0, 0.5, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new T.CylinderGeometry(0.08, 0.08, 3.4, 6), timber(), sx * 2, 1.7, sz * 1.4);
    const canopy = box(g, 4.8, 0.12, 3.4, mat('cloth', 0x9a2a2a, { double: true, repeat: 2 }), 0, 3.5, 0);
    canopy.rotation.x = 0.12;
    box(g, 0.9, 0.7, 0.7, logs(0x8a6a40), -1.1, 1.35, 0);
    box(g, 0.7, 0.5, 0.6, logs(0x6a4a30), 0.4, 1.25, 0.1);
    sign(g, 'BAGS & BOXES', 3.4, 0.7, 0, 2.7, 1.5, 0);
  }

  // ---- the halls ------------------------------------------------------------------------------------------
  hall({ px: 140, py: 245, w: 13.5, d: 18, face: 's', label: "DOK'S CIGARS", wall: 0x7a5a38 });
  hall({ px: 80, py: 278, w: 18, d: 20, face: 'e', label: 'THE GOLDEN TORC', wall: 0x6a4a30, bg: '#3a2a08', fg: '#ffd860' });
  hall({ px: 190, py: 268, w: 36, d: 18, face: 's', label: 'BANK OF HALAS', wall: 0x5a4a3a, bg: '#1c2a1c', fg: '#e8d890' });
  hall({ px: 343, py: 215, w: 10, d: 17, face: 'w', label: "MAC'S KILTS", wall: 0x7a4a38 });
  hall({ px: 395, py: 200, w: 20, d: 16, face: 's', label: "McDANIELS' SMOKES & SPIRITS", wall: 0x6a4a30 });
  hall({ px: 327, py: 250, w: 7, d: 22, face: 'e', label: 'THE FROST LARDER', wall: 0x5a4a3a });
  hall({ px: 357, py: 312, w: 25, d: 13, face: 'n', label: "McQUAID'S BAR & STOUT", wall: 0x4a3626, bg: '#2a1a08', fg: '#f0d890' });
  hall({ px: 222, py: 355, w: 16, d: 13, face: 'e', label: 'THE BOUND MERMAID', wall: 0x3e5668, bg: '#10243a', fg: '#a8e0ff' });

  // ---- 13: Yee Magik, a round hut --------------------------------------------------------------------------
  hut(420, 298, 14, 'YEE MAGIK', 0x6a4a8a);

  // ---- 16: Beastlord huts on the north-western island ------------------------------------------------------
  hut(112, 98, 16, 'BEASTLORD', 0x8a6a4a);
  hut(160, 82, 13, 'HUT', 0x7a5a3a);
  hut(125, 130, 13, 'HUT', 0x7a5a3a);
  hut(168, 112, 9, 'HUT', 0x8a6a4a);
  hut(88, 128, 10, 'HUT', 0x7a5a3a);

  // ---- snow-laden firs on the land, kept clear of the buildings and the plaza ---------------------------------
  {
    const spots = [];
    for (let i = 0; i < 2600 && spots.length < 90; i++) {
      const [x, z] = halasPt(10 + rnd() * 530, 40 + rnd() * 340);
      if (halasDist(x, z) > -3.5) continue;
      if (obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 2)) continue;
      if (spots.some(s => Math.hypot(x - s[0], z - s[1]) < 5)) continue;
      spots.push([x, z, 0.8 + rnd() * 0.9]);
    }
    const levels = [[1.9, 2.8, 2.4], [1.5, 2.4, 4.0], [1.0, 2.0, 5.4]];
    const m4 = new T.Matrix4();
    const mk = (geo, material) => { const m = new T.InstancedMesh(geo, material, spots.length); m.castShadow = true; group.add(m); return m; };
    const trunk = mk(new T.CylinderGeometry(0.25, 0.32, 1.6, 8).translate(0, 0.8, 0), logs(0x3a2616));
    spots.forEach(([x, z, s], i) => { m4.makeScale(s, s, s).setPosition(x, G, z); trunk.setMatrixAt(i, m4); });
    const green = plain(0x2a5a3a, { roughness: 0.9 });
    for (const [r, h, y] of levels) {
      const g1 = mk(new T.ConeGeometry(r, h, 10).translate(0, y, 0), green);
      const g2 = mk(new T.ConeGeometry(r * 0.82, h * 0.85, 10).translate(0, y + h * 0.18, 0), snow());
      spots.forEach(([x, z, s], i) => { m4.makeScale(s, s, s).setPosition(x, G, z); g1.setMatrixAt(i, m4); g2.setMatrixAt(i, m4); });
    }
    spots.forEach(([x, z, s]) => city.addBlocker(x, z, 0.5 * s));
  }

  // ---- Halas name board by the road --------------------------------------------------------------------------
  {
    const [x, z] = HALAS_PLAZA;
    const board = new T.Group();
    board.position.set(x - 6, G, z + 17);
    group.add(board);
    for (const s of [-1, 1]) add(board, new T.CylinderGeometry(0.15, 0.18, 4, 8), timber(), s * 2.6, 2, 0);
    sign(board, 'HALAS', 5.6, 1.6, 0, 3.2, 0.1, 0, '#1c2a3a', '#e8f2ff');
  }

  group.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return { group };
}
