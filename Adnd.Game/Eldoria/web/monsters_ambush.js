// Eldoria models: fungi, ambushers, elementals and spirits. Each builder gets the creature context from creatures.js (see beasts.js) and returns a group
// that faces +z and stands on y = 0. classify(n) gets the lower-case monster name and returns a spec or null.
import { smooth, spike, tapered, profiledTube } from './beasts.js';

export const builders = {};

const NAMES = {
  'brown mold': { kind: 'x_brownmold', color: 0xb99a58, size: 1.1, tex: 'skin' },
  'gas spore': { kind: 'x_gasspore', color: 0x8a8f6a, size: 1, tex: 'skin', hover: 1.0 },
  'shambling mound': { kind: 'x_shambler', color: 0x3c4a26, size: 1.3, tex: 'skin' },
  'mimic': { kind: 'x_mimic', color: 0x6b4423, size: 1.05, tex: 'skin' },
  'roper': { kind: 'x_roper', color: 0x8d8a6a, size: 1.25, tex: 'skin' },
  'lurker above': { kind: 'x_lurker', color: 0x3a3a40, size: 1.4, tex: 'skin', hover: 0.9 },
  'trapper': { kind: 'x_trapper', color: 0x8b8982, size: 1.5, tex: 'skin' },
  'slithering tracker': { kind: 'x_tracker', color: 0x2c2430, size: 1.1, tex: 'skin' },
  'intellect devourer': { kind: 'x_devourer', color: 0xd8c8b4, size: 0.85, tex: 'skin' },
  'aerial servant': { kind: 'x_servant', color: 0xcfe0f0, size: 1.3, tex: 'skin', hover: 1.2 },
  'elemental, air': { kind: 'x_airelemental', color: 0x4a4e58, size: 1.5, tex: 'skin', hover: 0.2 },
  'wind walker': { kind: 'x_windwalker', color: 0xdbe8f4, size: 1.15, tex: 'skin', hover: 1.3 },
  'groaning spirit': { kind: 'x_banshee', color: 0xd5dde8, size: 1.1, tex: 'skin', hover: 0.9 },
};
export function classify(n) {
  const s = NAMES[n.trim()];
  return s ? { ...s } : null;
}

const hue = (T, hex, f) => new T.Color(hex).multiplyScalar(f).getHex();
const ghostMat = (T, color, opacity, emissive = color, ei = 0.5) => new T.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, transparent: true, opacity, roughness: 0.9, depthWrite: false, side: T.DoubleSide });

// An eyeball: white sclera, coloured iris and dark pupil, looking along +z.
function eyeball(T, r, iris) {
  const g = new T.Group();
  g.add(smooth(T, r, r, r, new T.MeshStandardMaterial({ color: 0xf2eed8, roughness: 0.3 })));
  g.add(smooth(T, r * 0.55, r * 0.55, r * 0.3, new T.MeshStandardMaterial({ color: iris, roughness: 0.3 }), new T.Vector3(0, 0, r * 0.82)));
  g.add(smooth(T, r * 0.27, r * 0.27, r * 0.2, new T.MeshStandardMaterial({ color: 0x050505, roughness: 0.2 }), new T.Vector3(0, 0, r * 0.98)));
  return g;
}

// Tilted rings stacked into a cone: whirlwinds, vortex tails and swirling cloud bodies.
function vortex(T, { bottom, top, height, rings, color, opacity, y0 = 0, thick = 0.07, emissive = color, ei = 0.3 }) {
  const g = new T.Group(), parts = [];
  for (let i = 0; i < rings; i++) {
    const f = i / (rings - 1);
    const r = bottom + (top - bottom) * f;
    const m = new T.Mesh(new T.TorusGeometry(r, thick * (0.7 + 0.6 * ((i * 7) % 5) / 4) * (0.6 + f * 0.8), 8, 28), ghostMat(T, color, opacity * (1 - f * 0.25), emissive, ei));
    m.rotation.x = Math.PI / 2;
    const holder = new T.Group();
    holder.position.y = y0 + height * f;
    holder.rotation.set(Math.sin(i * 1.7) * 0.18, i * 0.9, Math.cos(i * 1.3) * 0.18);
    holder.add(m);
    g.add(holder);
    parts.push({ holder, speed: 1.2 + (1 - f) * 1.8, phase: i });
  }
  g.userData.spin = t => parts.forEach(p => { p.holder.rotation.y = p.phase * 0.9 + t * p.speed; });
  return g;
}

builders.x_brownmold = ({ THREE: T, spec, mat, rnd }) => {
  const g = new T.Group();
  const base = mat(spec.color), dark = mat(hue(T, spec.color, 0.72)), light = mat(hue(T, spec.color, 1.15));
  g.add(smooth(T, 1.25, 0.07, 1.05, dark, new T.Vector3(0, 0.03, 0)));
  const knobs = [];
  for (let i = 0; i < 230; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    const x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 0.95;
    const h = 0.16 * (1 - d * d * 0.75) + 0.02;
    const r = 0.055 + rnd() * 0.05;
    const k = smooth(T, r, r * (0.8 + h * 2), r, rnd() > 0.5 ? base : light, new T.Vector3(x, h * 0.7 + 0.04, z));
    g.add(k);
    knobs.push([k, r * (0.8 + h * 2)]);
  }
  g.userData.tick = t => knobs.forEach(([k, ry], i) => { k.scale.y = ry * (1 + Math.sin(t * 1.5 + i) * 0.12); });
  return g;
};

builders.x_gasspore = ({ THREE: T, spec, mat, V }) => {
  const g = new T.Group();
  const body = mat(spec.color, 'skin'), pat = mat(hue(T, spec.color, 0.62)), eyeMat = new T.MeshStandardMaterial({ color: 0xe8d9c0, roughness: 0.3 });
  const orb = new T.Group();
  orb.position.y = 0.5;
  orb.add(smooth(T, 0.5, 0.48, 0.5, body));
  // Net-like warty pattern: bumps spread evenly over the sphere.
  for (let i = 0; i < 90; i++) {
    const u = Math.acos(1 - 2 * (i + 0.5) / 90), v = Math.PI * (1 + Math.sqrt(5)) * i;
    const p = new T.Vector3(Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v));
    if (p.z > 0.55 && Math.abs(p.y) < 0.5) continue;
    orb.add(smooth(T, 0.075, 0.075, 0.04, pat, p.clone().multiplyScalar(0.5), { x: -Math.asin(p.y), y: Math.atan2(p.x, p.z) }));
  }
  orb.add(smooth(T, 0.22, 0.22, 0.12, eyeMat, V(0, 0.02, 0.46)));
  orb.add(smooth(T, 0.13, 0.13, 0.08, new T.MeshStandardMaterial({ color: 0xb8301c, roughness: 0.3 }), V(0, 0.02, 0.54)));
  orb.add(smooth(T, 0.065, 0.065, 0.05, new T.MeshStandardMaterial({ color: 0x050505 }), V(0, 0.02, 0.6)));
  // Rhizome stalks tipped with small false eyes, like a beholder's.
  const stalks = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const pts = [V(c * 0.25, 0.38, s * 0.25), V(c * 0.45, 0.62, s * 0.45), V(c * 0.7, 0.78 + (i % 2) * 0.1, s * 0.7)];
    const st = new T.Group();
    st.add(tapered(T, pts, [0.05, 0.035, 0.03], body, 8));
    st.add(smooth(T, 0.055, 0.055, 0.055, eyeMat, pts[2]));
    st.add(smooth(T, 0.03, 0.03, 0.03, new T.MeshStandardMaterial({ color: 0x111111 }), pts[2].clone().add(V(c * 0.04, 0.02, s * 0.04 + 0.02))));
    orb.add(st);
    stalks.push(st);
  }
  g.add(orb);
  g.userData.tick = t => {
    orb.position.y = 0.5 + Math.sin(t * 1.3) * 0.04;
    stalks.forEach((st, i) => { st.rotation.z = Math.sin(t * 1.6 + i) * 0.08; st.rotation.x = Math.cos(t * 1.4 + i) * 0.08; });
  };
  return g;
};

builders.x_shambler = ({ THREE: T, spec, mat, flat, V, rnd }) => {
  const g = new T.Group();
  const veg = mat(spec.color), dark = mat(hue(T, spec.color, 0.55)), pale = mat(hue(T, spec.color, 1.35));
  const sheath = new T.Group();
  // Tapering heap of rotting vegetation: narrow summit, wide skirt.
  const prof = [[0.7, 0], [0.62, 0.25], [0.5, 0.7], [0.42, 1.2], [0.4, 1.6], [0.38, 1.85], [0.25, 2.02], [0.1, 2.12], [0.001, 2.16]].map(([r, y]) => new T.Vector2(r, y));
  const lathe = new T.Mesh(new T.LatheGeometry(prof, 18), veg);
  lathe.scale.set(1, 1, 0.9);
  sheath.add(lathe);
  const strands = [];
  for (let i = 0; i < 170; i++) {
    const a = rnd() * Math.PI * 2, y = 0.3 + rnd() * 1.7;
    const f = prof.reduce((best, p) => Math.abs(p.y - y) < Math.abs(best.y - y) ? p : best).x;
    const r = f * 1.03 + 0.04, len = 0.35 + rnd() * 0.7;
    const base = V(Math.cos(a) * r, y, Math.sin(a) * r * 0.9);
    const tip = base.clone().add(V(Math.cos(a) * 0.08, -len, Math.sin(a) * 0.08));
    const s = spike(T, tip, base, 0.028 + rnd() * 0.025, rnd() > 0.4 ? veg : (rnd() > 0.5 ? dark : pale));
    sheath.add(s);
    strands.push([s, i]);
  }
  g.add(sheath);
  // Hooded head with a dark hollow face.
  g.add(smooth(T, 0.2, 0.26, 0.2, veg, V(0, 2.1, 0.02)));
  g.add(smooth(T, 0.14, 0.2, 0.08, flat(0x0c0a08), V(0, 2.05, 0.15)));
  for (const s of [-1, 1]) g.add(smooth(T, 0.03, 0.02, 0.02, flat(0xe6e0a0, { emissive: 0x8a8040 }), V(s * 0.06, 2.1, 0.215)));
  // Long drooping arms ending in ragged clumps.
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.add(tapered(T, [V(s * 0.38, 1.8, 0), V(s * 0.65, 1.35, 0.1), V(s * 0.78, 0.8, 0.2), V(s * 0.8, 0.45, 0.3)], [0.2, 0.17, 0.14, 0.12], veg, 9));
    arm.add(smooth(T, 0.17, 0.15, 0.17, dark, V(s * 0.8, 0.4, 0.3)));
    for (let k = 0; k < 5; k++) arm.add(spike(T, V(s * (0.74 + k * 0.03), 0.1 + k * 0.01, 0.3 + (k - 2) * 0.04), V(s * 0.8, 0.4, 0.3), 0.045, pale));
    g.add(arm);
    arms.push([arm, s]);
  }
  g.userData.tick = t => {
    arms.forEach(([a, s]) => { a.rotation.z = s * (0.03 + Math.sin(t * 1.2 + s) * 0.04); });
    strands.forEach(([st, i]) => { st.rotation.z = Math.sin(t * 1.5 + i) * 0.05; });
    sheath.scale.y = 1 + Math.sin(t * 1.1) * 0.01;
  };
  return g;
};

builders.x_mimic = ({ THREE: T, spec, mat, flat, V }) => {
  const g = new T.Group();
  const wood = mat(spec.color), plank = mat(hue(T, spec.color, 0.8)), iron = flat(0x2c2a28, { metalness: 0.5, roughness: 0.5 });
  const inside = flat(0x6e1620, { roughness: 0.4 }), tooth = flat(0xe9e0c4), flesh = flat(0xb04858, { roughness: 0.35 });
  const box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
  // Chest body, open at the top.
  g.add(box(1.5, 0.7, 0.9, wood, 0, 0.45, 0));
  g.add(box(1.4, 0.05, 0.8, inside, 0, 0.82, 0));
  for (const x of [-0.7, 0, 0.7]) g.add(box(0.08, 0.72, 0.93, iron, x, 0.45, 0));
  for (const x of [-0.75, 0.75]) for (const z of [-0.4, 0.4]) g.add(smooth(T, 0.1, 0.1, 0.1, plank, V(x, 0.1, z)));
  for (let i = 0; i < 11; i++) for (const y of [0.25, 0.65]) g.add(smooth(T, 0.032, 0.032, 0.02, iron, V(-0.66 + i * 0.132, y, 0.47)));
  // Lid hinged at the back, propped open with a gaping mouth.
  const lid = new T.Group();
  lid.position.set(0, 0.8, -0.45);
  lid.rotation.x = -0.75;
  lid.add(box(1.56, 0.1, 0.96, wood, 0, 0.05, 0.47));
  lid.add(box(1.5, 0.03, 0.9, inside, 0, -0.02, 0.47));
  for (const x of [-0.7, 0, 0.7]) lid.add(box(0.08, 0.12, 0.98, iron, x, 0.06, 0.47));
  const dome = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 1.56, 16, 1, false, 0, Math.PI), wood);
  dome.rotation.set(0, 0, Math.PI / 2);
  dome.rotation.order = 'ZXY';
  dome.rotation.y = Math.PI / 2;
  dome.scale.set(1, 1, 0.3);
  dome.position.set(0, 0.1, 0.47);
  lid.add(box(0.12, 0.14, 0.1, iron, 0, 0, 0.95));
  g.add(lid);
  // Teeth along both lips.
  for (let i = 0; i < 9; i++) {
    const x = -0.64 + i * 0.16;
    g.add(spike(T, V(x, 0.78, 0.44), V(x, 0.58, 0.42), 0.04, tooth));
    lid.add(spike(T, V(x, -0.02, 0.9), V(x, -0.2, 0.88), 0.04, tooth));
  }
  // Tongue lolling out and two wavy pseudopods.
  const tongue = tapered(T, [V(0, 0.8, 0.2), V(0, 0.75, 0.6), V(0.05, 0.42, 0.95), V(0, 0.2, 1.15)], [0.12, 0.13, 0.11, 0.07], flesh, 10);
  g.add(tongue);
  const pods = [];
  for (const s of [-1, 1]) {
    const pod = new T.Group();
    pod.add(tapered(T, [V(s * 0.72, 0.4, 0.1), V(s * 1.0, 0.7, 0.2), V(s * 0.85, 1.15, 0.1), V(s * 1.05, 1.55, 0), V(s * 0.9, 1.85, -0.1)], [0.2, 0.17, 0.15, 0.12, 0.02], plank, 10));
    pod.add(spike(T, V(s * 0.5, 0.3, 0.55), V(s * 0.45, 0.1, 0.95), 0.03, flesh));
    g.add(pod);
    pods.push([pod, s]);
  }
  for (const s of [-1, 1]) {
    const e = eyeball(T, 0.06, 0xd0b020);
    e.position.set(s * 0.3, 0.9, 0.4);
    g.add(e);
  }
  g.userData.tick = t => {
    lid.rotation.x = -0.75 - Math.sin(t * 2.2) * 0.07;
    tongue.rotation.x = Math.sin(t * 3) * 0.08;
    pods.forEach(([p, s]) => { p.rotation.z = s * Math.sin(t * 1.8 + s) * 0.07; });
  };
  return g;
};

builders.x_roper = ({ THREE: T, spec, mat, flat, V, rnd }) => {
  const g = new T.Group();
  const skin = mat(spec.color), dark = mat(hue(T, spec.color, 0.6)), tooth = flat(0xe4dcc0), mouth = flat(0x4a1018, { roughness: 0.4 });
  // Cigar-shaped stalagmite.
  const prof = [[0.62, 0], [0.55, 0.3], [0.5, 0.8], [0.42, 1.3], [0.32, 1.8], [0.2, 2.15], [0.001, 2.4]].map(([r, y]) => new T.Vector2(r, y));
  g.add(new T.Mesh(new T.LatheGeometry(prof, 20), skin));
  for (let i = 0; i < 30; i++) {
    const a = rnd() * Math.PI * 2, y = 0.15 + rnd() * 2, r = 0.6 - y * 0.17;
    g.add(smooth(T, 0.09 + rnd() * 0.06, 0.07, 0.07, rnd() > 0.5 ? dark : skin, V(Math.cos(a) * r, y, Math.sin(a) * r), { y: -a }));
  }
  // Single central eye above a toothy maw.
  g.add(smooth(T, 0.17, 0.2, 0.1, flat(0x2a2a1c), V(0, 1.88, 0.27)));
  const eye = eyeball(T, 0.13, 0xd8b020);
  eye.position.set(0, 1.88, 0.3);
  g.add(eye);
  g.add(smooth(T, 0.27, 0.3, 0.14, mouth, V(0, 1.42, 0.35)));
  for (let i = 0; i < 8; i++) {
    const x = -0.2 + i * 0.057;
    g.add(spike(T, V(x, 1.69 - Math.abs(x) * 0.3, 0.43), V(x, 1.53, 0.43), 0.026, tooth));
    g.add(spike(T, V(x, 1.15 + Math.abs(x) * 0.3, 0.43), V(x, 1.3, 0.43), 0.026, tooth));
  }
  // Six sticky strands, reaching out and curling.
  const strands = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a), y = 1.7 + (i % 2) * 0.25;
    const pts = [V(c * 0.3, y, s * 0.3), V(c * 0.65, y + 0.45, s * 0.65), V(c * 1.1, y + 0.3 - (i % 3) * 0.4, s * 1.1), V(c * 1.45 + s * 0.2, 0.9 - (i % 3) * 0.3, s * 1.45 - c * 0.2)];
    const t = tapered(T, pts, [0.075, 0.06, 0.045, 0.02], skin, 7);
    g.add(t);
    strands.push([t, i]);
  }
  g.userData.tick = t => {
    strands.forEach(([s, i]) => { s.rotation.y = Math.sin(t * 1.4 + i * 1.3) * 0.12; s.rotation.z = Math.sin(t * 1.9 + i) * 0.04; });
    eye.rotation.y = Math.sin(t * 0.9) * 0.2;
  };
  return g;
};

builders.x_lurker = ({ THREE: T, spec, mat, V }) => {
  const g = new T.Group();
  const back = mat(spec.color);
  // Wide manta-like sheet: dark back, pale net-patterned underside.
  const sheet = new T.PlaneGeometry(2.4, 1.8, 40, 30);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 1.2, y = p.getY(i) / 0.9;
    const d = Math.min(1, Math.hypot(x, y));
    // Arched like a tent over the victim: high in the middle, edges drooping, front lip curling up.
    p.setZ(i, (1 - x * x) * 0.55 * (1 - y * y * 0.5) + (y < -0.5 ? (-y - 0.5) * 0.5 : 0) - 0.05 + (d > 0.85 ? Math.sin(Math.atan2(y, x) * 9) * 0.03 : 0));
  }
  sheet.computeVertexNormals();
  const shape = new T.Group();
  const upper = new T.Mesh(sheet, back);
  upper.rotation.x = -Math.PI / 2;
  upper.position.y = 0.01;
  shape.add(upper);
  const grid = document.createElement('canvas');
  grid.width = grid.height = 128;
  const c = grid.getContext('2d');
  c.fillStyle = '#d6d2c6'; c.fillRect(0, 0, 128, 128);
  c.strokeStyle = '#5a5850'; c.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); }
  const tex = new T.CanvasTexture(grid);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(5, 4);
  const lower = new T.Mesh(sheet, new T.MeshStandardMaterial({ map: tex, roughness: 0.8, side: T.BackSide }));
  lower.rotation.x = -Math.PI / 2;
  shape.add(lower);
  // Thick ridge along the front and two bulging eyes.
  shape.add(smooth(T, 1.05, 0.3, 0.7, back, V(0, 0.28, -0.05)));
  for (const s of [-1, 1]) {
    const e = eyeball(T, 0.11, 0xd6a820);
    e.position.set(s * 0.32, 0.5, 0.7);
    shape.add(e);
  }
  shape.add(spike(T, V(0, 0.05, -0.8), V(0, 0.1, -1.5), 0.12, back));
  shape.position.y = 0.25;
  shape.rotation.x = 0.12;
  g.add(shape);
  g.userData.tick = t => {
    shape.rotation.z = Math.sin(t * 1.3) * 0.05;
    shape.rotation.x = 0.12 + Math.sin(t * 1.9) * 0.03;
  };
  return g;
};

builders.x_trapper = ({ THREE: T, spec, mat, flat, V, rnd }) => {
  const g = new T.Group();
  const stone = mat(spec.color), dark = mat(hue(T, spec.color, 0.6)), wood = mat(0x6b4423), iron = flat(0x2c2a28, { metalness: 0.5 });
  // Floor-shaped dish of cobblestones that curls up at the edge.
  g.add(smooth(T, 1.7, 0.06, 1.5, dark, V(0, 0.03, 0)));
  const stones = [];
  for (let row = -6; row <= 6; row++) for (let col = -7; col <= 7; col++) {
    const x = (col + (row & 1) * 0.5) * 0.24, z = row * 0.2;
    const d = Math.hypot(x / 1.6, z / 1.35);
    if (d > 1) continue;
    const s = smooth(T, 0.12 + rnd() * 0.02, 0.04 + d * d * 0.06, 0.095, rnd() > 0.5 ? stone : mat(hue(T, spec.color, 0.85 + rnd() * 0.3)), V(x, 0.05 + d * d * d * d * 0.55, z), { y: rnd() * 0.4, x: -z * d * 0.3, z: x * d * 0.3 });
    g.add(s);
    stones.push(s);
  }
  // Chest-like lure at the centre.
  const chest = new T.Group();
  const cb = new T.Mesh(new T.BoxGeometry(0.6, 0.28, 0.4), wood);
  cb.position.y = 0.2;
  const lid = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.62, 12, 1, false, 0, Math.PI), wood);
  lid.rotation.set(0, 0, Math.PI / 2);
  lid.rotation.order = 'ZXY';
  lid.rotation.y = Math.PI / 2;
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.34;
  chest.add(cb);
  for (const x of [-0.2, 0.2]) {
    const band = new T.Mesh(new T.BoxGeometry(0.05, 0.3, 0.42), iron);
    band.position.set(x, 0.2, 0);
    chest.add(band);
  }
  chest.position.set(0, 0.1, 0.1);
  chest.scale.setScalar(1.3);
  g.add(chest);
  for (const s of [-1, 1]) {
    const e = eyeball(T, 0.06, 0xc8b030);
    e.position.set(s * 0.8, 0.18, 0.75);
    g.add(e);
  }
  g.userData.tick = t => { g.scale.y = 1 + Math.sin(t * 1.2) * 0.04; };
  return g;
};

builders.x_tracker = ({ THREE: T, spec, flat, V, rnd }) => {
  const g = new T.Group();
  const jelly = new T.MeshStandardMaterial({ color: spec.color, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.93, emissive: 0x180c20, emissiveIntensity: 0.6 });
  const lump = new T.MeshStandardMaterial({ color: hue(T, spec.color, 1.5), roughness: 0.3 });
  const pale = new T.MeshStandardMaterial({ color: 0x9a8ea8, roughness: 0.35 });
  // Body lies on the floor and rears up into an S bend.
  const pts = [V(-0.2, 0.12, -1.3), V(0.35, 0.2, -0.9), V(0.5, 0.35, -0.3), V(-0.1, 0.45, 0.1), V(-0.55, 0.9, 0.15), V(-0.45, 1.35, 0.35), V(0.05, 1.65, 0.45), V(0.25, 1.95, 0.55), V(0.2, 2.2, 0.75)];
  const curve = new T.CatmullRomCurve3(pts);
  const body = new T.Group();
  const radius = u => (0.3 + Math.sin(u * 30) * 0.04) * (u < 0.12 ? 0.6 + u * 3.3 : 1) * (1 - u * 0.45);
  body.add(profiledTube(T, curve, 120, 16, jelly, radius));
  for (let i = 0; i < 110; i++) {
    const u = 0.03 + rnd() * 0.85, c = curve.getPointAt(u), r = radius(u) * 1.0;
    const a = rnd() * Math.PI * 2, s = 0.1 + rnd() * 0.05;
    body.add(smooth(T, s, s, s, lump, c.clone().add(V(Math.cos(a) * r, Math.sin(a) * r * 0.9, (rnd() - 0.5) * 0.1))));
  }
  // Head: lean, snake-like skull with a gaping fanged mouth.
  const head = new T.Group();
  head.position.copy(pts[pts.length - 1]).add(V(0, 0.06, 0));
  head.rotation.x = 0.9;
  head.add(smooth(T, 0.3, 0.34, 0.36, jelly, V(0, 0.1, 0.05)));
  head.add(smooth(T, 0.22, 0.2, 0.3, pale, V(0, -0.12, 0.3)));
  head.add(smooth(T, 0.15, 0.09, 0.2, flat(0x3a0e18), V(0, -0.2, 0.46)));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.065, 0.055, 0.05, flat(0xe8d8a0, { emissive: 0x806820 }), V(s * 0.19, 0.15, 0.36)));
    head.add(smooth(T, 0.1, 0.05, 0.07, jelly, V(s * 0.19, 0.22, 0.34)));
    for (const k of [-1, 0, 1]) head.add(spike(T, V(s * 0.09, -0.15, 0.44 + k * 0.07), V(s * 0.09, -0.4, 0.44 + k * 0.07), 0.025, flat(0xe9e0c4)));
  }
  body.add(head);
  // Dripping strands hanging from the bend.
  for (let i = 0; i < 16; i++) {
    const u = 0.4 + rnd() * 0.4, c = curve.getPointAt(u), len = 0.4 + rnd() * 0.6;
    body.add(spike(T, V(c.x + (rnd() - 0.5) * 0.15, Math.max(0.05, c.y - 0.15 - len), c.z + 0.1), V(c.x, c.y - 0.15, c.z + 0.1), 0.02, pale));
  }
  g.add(body);
  g.userData.tick = t => {
    head.rotation.y = Math.sin(t * 1.3) * 0.3;
    head.rotation.x = 0.9 + Math.sin(t * 1.9) * 0.08;
    body.rotation.y = Math.sin(t * 0.7) * 0.06;
  };
  return g;
};

builders.x_devourer = ({ THREE: T, spec, mat, flat, V, rnd }) => {
  const g = new T.Group();
  const bone = mat(spec.color), shade = mat(hue(T, spec.color, 0.7)), claw = flat(0xcfc3a8, { roughness: 0.5 });
  const brainMat = flat(0xe2d3c8, { roughness: 0.6 }), fold = flat(0xa48d82, { roughness: 0.7 });
  const brain = new T.Group();
  brain.position.y = 0.85;
  brain.add(smooth(T, 0.65, 0.5, 0.6, brainMat));
  // Convolutions: ridges all over the brain.
  for (let i = 0; i < 420; i++) {
    const u = Math.acos(1 - 2 * rnd() * 0.97), v = rnd() * Math.PI * 2;
    const p = V(Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v));
    const ridge = smooth(T, 0.11, 0.045, 0.045, rnd() > 0.45 ? brainMat : fold, V(p.x * 0.65, p.y * 0.5, p.z * 0.6));
    ridge.lookAt(ridge.position.clone().multiplyScalar(2));
    ridge.rotateZ(rnd() * 3);
    brain.add(ridge);
  }
  const glow = new T.Mesh(new T.SphereGeometry(0.95, 20, 14), new T.MeshBasicMaterial({ color: 0xf6e4c0, transparent: true, opacity: 0.12, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  brain.add(glow);
  g.add(brain);
  // Four bony clawed legs holding the brain up.
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const leg = new T.Group();
    const hip = V(sx * 0.42, 0.65, sz * 0.32), knee = V(sx * 0.75, 0.55, sz * 0.5), foot = V(sx * 0.82, 0.05, sz * 0.7);
    leg.add(tapered(T, [hip, knee, foot], [0.13, 0.1, 0.07], bone, 8));
    leg.add(smooth(T, 0.11, 0.11, 0.11, shade, knee));
    for (const k of [-1, 0, 1]) leg.add(spike(T, V(foot.x, foot.y + 0.03, foot.z), V(foot.x + sx * (0.06 + 0.02 * k * k), 0.01, foot.z + sz * 0.2 + k * 0.1), 0.028, claw));
    g.add(leg);
    legs.push(leg);
  }
  g.userData.tick = t => {
    brain.position.y = 0.85 + Math.sin(t * 2.2) * 0.015;
    glow.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
    legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.6 + i * 1.5) * 0.03; });
  };
  return g;
};

// Translucent humanoid built of cloud: shared by the aerial servant and wind walker.
function cloudFigure(T, V, spec, { legs, eyeHex, bulk }) {
  const g = new T.Group();
  const body = ghostMat(T, spec.color, 0.5, 0x8aa8d0, 0.35), core = ghostMat(T, 0xffffff, 0.35, 0xdfeaff, 0.5);
  const puff = (rx, ry, rz, x, y, z, m = body) => g.add(smooth(T, rx, ry, rz, m, V(x, y, z)));
  puff(0.42 * bulk, 0.5 * bulk, 0.3 * bulk, 0, 1.45, 0);
  puff(0.3 * bulk, 0.35 * bulk, 0.22 * bulk, 0, 1.45, 0.06, core);
  puff(0.22, 0.26, 0.22, 0, 2.05, 0.04);
  let tail = null;
  if (legs) {
    for (const s of [-1, 1]) { puff(0.2, 0.55, 0.2, s * 0.2, 0.62, 0); puff(0.17, 0.2, 0.3, s * 0.2, 0.1, 0.1); }
  } else {
    tail = vortex(T, { bottom: 0.05, top: 0.42, height: 0.95, rings: 9, color: spec.color, opacity: 0.35, y0: 0.35, thick: 0.05, emissive: 0x8aa8d0 });
    g.add(tail);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    [[0.5, 1.75, 0.05, 0.17], [0.72, 1.55, 0.2, 0.15], [0.88, 1.35, 0.38, 0.14], [0.95, 1.2, 0.5, 0.16]].forEach(([x, y, z, r]) => arm.add(smooth(T, r * bulk, r * bulk, r * bulk, body, V(s * x * bulk, y, z))));
    for (let k = 0; k < 3; k++) arm.add(tapered(T, [V(s * 0.9 * bulk, 1.2, 0.45), V(s * (1.0 + k * 0.05) * bulk, 1.1 - k * 0.04, 0.6), V(s * (1.1 + k * 0.08) * bulk, 1.0 - k * 0.08, 0.8)], [0.07, 0.05, 0.01], body, 6));
    g.add(arm);
    arms.push([arm, s]);
  }
  for (const s of [-1, 1]) g.add(smooth(T, 0.055, 0.03, 0.03, new T.MeshBasicMaterial({ color: eyeHex }), V(s * 0.09, 2.08, 0.25)));
  g.userData.tick = t => {
    arms.forEach(([a, s]) => { a.rotation.z = s * Math.sin(t * 1.4 + s) * 0.08; a.rotation.x = Math.sin(t * 1.1) * 0.05; });
    tail?.userData.spin(t);
  };
  return g;
}

builders.x_servant = ({ THREE: T, spec, V }) => {
  const g = cloudFigure(T, V, spec, { legs: true, eyeHex: 0xbfe8ff, bulk: 1.1 });
  // Swirling gusts around its feet.
  const gust = vortex(T, { bottom: 0.3, top: 0.75, height: 0.5, rings: 4, color: spec.color, opacity: 0.2, y0: 0.05, thick: 0.03, emissive: 0x8aa8d0 });
  g.add(gust);
  const base = g.userData.tick;
  g.userData.tick = t => { base(t); gust.userData.spin(t); };
  return g;
};

builders.x_windwalker = ({ THREE: T, spec, V }) => {
  const g = cloudFigure(T, V, spec, { legs: false, eyeHex: 0x7fd0ff, bulk: 0.9 });
  // Long cloak of streaming wind trailing behind.
  const wisp = ghostMat(T, 0xbcd4ec, 0.3, 0x8aa8d0, 0.3);
  const trails = [];
  for (let i = 0; i < 4; i++) {
    const a = (i - 1.5) * 0.35;
    const t = tapered(T, [V(Math.sin(a) * 0.2, 1.7, -0.15), V(Math.sin(a) * 0.5, 1.3, -0.6), V(Math.sin(a) * 0.9, 0.9, -1.1), V(Math.sin(a) * 1.3, 0.6, -1.6)], [0.14, 0.12, 0.08, 0.01], wisp, 8);
    g.add(t);
    trails.push([t, i]);
  }
  const base = g.userData.tick;
  g.userData.tick = t => { base(t); trails.forEach(([tr, i]) => { tr.rotation.y = Math.sin(t * 1.6 + i) * 0.1; }); };
  return g;
};

builders.x_airelemental = ({ THREE: T, spec, rnd }) => {
  const g = new T.Group();
  // Truncated inverted cone of dark, swirling cloud, with a lighter inner funnel.
  const dark = vortex(T, { bottom: 0.1, top: 1.1, height: 2.6, rings: 26, color: spec.color, opacity: 0.55, y0: 0.1, thick: 0.13, emissive: 0x1a1c24, ei: 0.25 });
  const light = vortex(T, { bottom: 0.05, top: 0.8, height: 2.5, rings: 16, color: 0x9aa0ac, opacity: 0.3, y0: 0.15, thick: 0.1, emissive: 0x6a7080, ei: 0.4 });
  const core = new T.Mesh(new T.CylinderGeometry(0.95, 0.06, 2.6, 24, 1, true), ghostMat(T, 0x2c2e36, 0.55, 0x101218, 0.2));
  core.position.y = 1.4;
  g.add(core, dark, light);
  const debris = [];
  for (let i = 0; i < 14; i++) {
    const m = new T.Mesh(new T.BoxGeometry(0.07, 0.04, 0.05), new T.MeshStandardMaterial({ color: 0xcfd2d8, roughness: 0.8 }));
    g.add(m);
    debris.push({ m, h: rnd(), ph: rnd() * 6.28, sp: 1.5 + rnd() * 2 });
  }
  g.userData.tick = t => {
    dark.userData.spin(t);
    light.userData.spin(-t * 0.8);
    core.rotation.y = t * 1.5;
    debris.forEach(d => {
      const f = (d.h + t * 0.15) % 1, r = 0.3 + f * 1.1;
      const a = d.ph + t * d.sp;
      d.m.position.set(Math.cos(a) * r, 0.15 + f * 2.6, Math.sin(a) * r);
      d.m.rotation.set(t * 3 + d.ph, t * 2, 0);
    });
  };
  return g;
};

builders.x_banshee = ({ THREE: T, spec, V, rnd }) => {
  const g = new T.Group();
  const shroud = ghostMat(T, spec.color, 0.55, 0x9ab0d0, 0.3), face = new T.MeshStandardMaterial({ color: 0xe8e4e0, emissive: 0x8090a8, emissiveIntensity: 0.35, roughness: 0.6, transparent: true, opacity: 0.92 });
  const hair = ghostMat(T, 0xe6ecf4, 0.6, 0xaac0e0, 0.4), dark = new T.MeshBasicMaterial({ color: 0x080a10 });
  // Billowing shroud that widens into a ragged, tapering skirt of streaming cloth.
  const prof = [[0.22, 1.7], [0.42, 1.55], [0.55, 1.1], [0.6, 0.6], [0.5, 0.15], [0.12, -0.5]].map(([r, y]) => new T.Vector2(r, y));
  const cloak = new T.Mesh(new T.LatheGeometry(prof, 20), shroud);
  cloak.position.y = 0.55;
  g.add(cloak);
  const trails = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const t = tapered(T, [V(c * 0.45, 1.5, s * 0.45), V(c * 0.75, 0.9, s * 0.75), V(c * 0.8, 0.3, s * 0.8 - 0.1), V(c * 0.55, -0.1, s * 0.55 - 0.3)], [0.1, 0.12, 0.09, 0.01], shroud, 6);
    g.add(t);
    trails.push([t, i]);
  }
  // Wide cape arms thrown out like wings, with clawed hands reaching forward.
  const wings = [];
  for (const sd of [-1, 1]) {
    const w = tapered(T, [V(sd * 0.3, 2.1, 0), V(sd * 0.8, 2.15, 0.05), V(sd * 1.3, 1.9, 0), V(sd * 1.5, 1.2, -0.05)], [0.1, 0.2, 0.28, 0.01], shroud, 8);
    g.add(w);
    wings.push([w, sd]);
    for (let k = 0; k < 4; k++) g.add(tapered(T, [V(sd * 0.42, 1.6, 0.3), V(sd * (0.5 + k * 0.04), 1.55, 0.6), V(sd * (0.55 + k * 0.07), 1.45 - k * 0.04, 0.85)], [0.035, 0.025, 0.005], face, 5));
  }
  // Head: long-haired, hollow-eyed face with a wide wailing mouth.
  const head = new T.Group();
  head.position.set(0, 2.3, 0.05);
  head.add(smooth(T, 0.19, 0.25, 0.19, face));
  for (const s of [-1, 1]) head.add(smooth(T, 0.05, 0.04, 0.04, dark, V(s * 0.08, 0.05, 0.17)));
  head.add(smooth(T, 0.07, 0.1, 0.05, dark, V(0, -0.1, 0.17)));
  const hairs = [];
  for (let i = 0; i < 14; i++) {
    const a = ((i - 6.5) / 13) * Math.PI * 1.7, c = Math.sin(a), s = Math.cos(a);
    const h = tapered(T, [V(c * 0.18, 0.2, -0.05 - s * 0.08), V(c * 0.3, -0.1, -0.12), V(c * 0.4, -0.7, -0.2), V(c * 0.55 + (rnd() - 0.5) * 0.2, -1.3, -0.3)], [0.03, 0.035, 0.03, 0.003], hair, 5);
    head.add(h);
    hairs.push([h, i]);
  }
  g.add(head);
  g.add(smooth(T, 0.07, 0.07, 0.03, new T.MeshStandardMaterial({ color: 0xd8d0b0, metalness: 0.6, roughness: 0.3 }), V(0, 1.82, 0.28)));
  g.userData.tick = t => {
    head.rotation.z = Math.sin(t * 1.5) * 0.07;
    head.position.y = 2.3 + Math.sin(t * 1.2) * 0.03;
    hairs.forEach(([h, i]) => { h.rotation.z = Math.sin(t * 2 + i * 0.7) * 0.07; });
    trails.forEach(([tr, i]) => { tr.rotation.y = Math.sin(t * 1.6 + i) * 0.1; });
    wings.forEach(([w, s]) => { w.rotation.z = s * Math.sin(t * 1.4) * 0.06; });
  };
  return g;
};
