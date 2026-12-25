// Eldoria models: Demons. Each builder gets the creature context from creatures.js (see beasts.js) and returns a group
// that faces +z and stands on y = 0. classify(n) gets the lower-case monster name and returns a spec or null.
import { smooth, spike, tapered, lighten } from './beasts.js';

const SPECS = {
  'demon, succubus': { kind: 'demon_succubus', color: 0xdcae98, size: 1.05, tex: 'skin' },
  'demon, type i': { kind: 'demon_vrock', color: 0x8a7860, size: 1.4, tex: 'skin' },
  'demon, type ii': { kind: 'demon_hezrou', color: 0x6f7c4c, size: 1.25, tex: 'skin' },
  'demon, type iii': { kind: 'demon_glabrezu', color: 0x8a8890, size: 1.5, tex: 'skin' },
  'demon, type iv': { kind: 'demon_nalfeshnee', color: 0x7a6c60, size: 1.55, tex: 'fur' },
  'demon, type v': { kind: 'demon_marilith', color: 0xc99d82, size: 1.25, tex: 'skin' },
  'demon, type vi': { kind: 'demon_balor', color: 0x4a1c18, size: 1.85, tex: 'skin' },
  quasit: { kind: 'demon_quasit', color: 0x4f5a44, size: 0.6, tex: 'skin' },
  mezzodaemon: { kind: 'demon_mezzo', color: 0x4a423a, size: 1.3, tex: 'skin' },
  nycadaemon: { kind: 'demon_nyca', color: 0x6c6a5c, size: 1.35, tex: 'skin' },
  demogorgon: { kind: 'demon_demogorgon', color: 0x3a342e, size: 1.9, tex: 'skin' },
  orcus: { kind: 'demon_orcus', color: 0xb8a690, size: 1.7, tex: 'skin' },
};

export function classify(n) {
  const s = SPECS[String(n).trim().toLowerCase()];
  return s ? { ...s } : null;
}

// Small construction kit: points are [x, y, z] arrays.
function kit({ THREE: T, V }) {
  const K = {
    ball: (g, m, r, p, rot) => g.add(smooth(T, r[0], r[1], r[2], m, V(...p), rot)),
    tube: (g, m, pts, radii, sides = 12) => g.add(tapered(T, pts.map(p => V(...p)), radii, m, sides)),
    cone: (g, m, a, b, r) => g.add(spike(T, V(...a), V(...b), r, m)),
    mirror: (s, p) => [p[0] * s, p[1], p[2]],
  };
  // Hooked claws fanning out of a hand at p, pointing along d (unit [x,y,z]); curl bends the fingertips downward.
  K.hand = (g, m, cm, p, d, size, curl = 0.35, fingers = 3) => {
    K.ball(g, m, [0.05 * size, 0.045 * size, 0.06 * size], p);
    const side = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [-d[2], 0, d[0]];
    const L = 0.2 * size;
    for (let i = 0; i < fingers; i++) {
      const o = (i - (fingers - 1) / 2) * 0.045 * size;
      const a = [p[0] + side[0] * o, p[1], p[2] + side[2] * o];
      const mid = [a[0] + d[0] * L * 0.6, a[1] + d[1] * L * 0.6 + curl * L * 0.1, a[2] + d[2] * L * 0.6];
      const tip = [a[0] + d[0] * L, a[1] + d[1] * L * 0.9 - curl * L * 0.55, a[2] + d[2] * L];
      K.tube(g, m, [a, mid, tip], [0.022 * size, 0.017 * size, 0.011 * size], 8);
      K.cone(g, cm, tip, [tip[0] + d[0] * 0.07 * size, tip[1] - 0.05 * size * (0.3 + curl), tip[2] + d[2] * 0.07 * size], 0.012 * size);
    }
  };
  K.arm = (g, m, cm, sh, el, wr, r, curl, fingers) => {
    K.tube(g, m, [sh, el, wr], [r, r * 0.8, r * 0.58], 12);
    K.ball(g, m, [r * 1.15, r * 1.15, r * 1.15], sh);
    const d = [wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]], l = Math.hypot(...d);
    K.hand(g, m, cm, wr, d.map(v => v / l), r / 0.06, curl, fingers);
  };
  // Digitigrade leg ending in a clawed three-toed foot.
  K.leg = (g, m, cm, s, hip, knee, ankle, r, toe = 0.2) => {
    const h = K.mirror(s, hip), k = K.mirror(s, knee), a = K.mirror(s, ankle);
    K.tube(g, m, [h, k, a, [a[0], 0.04 + r * 0.5, a[2] + toe * 0.3]], [r, r * 0.62, r * 0.45, r * 0.5], 12);
    K.ball(g, m, [r * 0.85, r * 0.85, r * 0.85], k);
    for (let i = -1; i <= 1; i++) {
      const x = a[0] + i * toe * 0.3;
      K.tube(g, m, [[a[0], 0.04 + r * 0.4, a[2]], [x, 0.04 + r * 0.3, a[2] + toe * 0.6], [x, r * 0.25, a[2] + toe]], [r * 0.5, r * 0.4, r * 0.28], 8);
      K.cone(g, cm, [x, r * 0.25, a[2] + toe * 0.95], [x, 0.01, a[2] + toe * 1.35], r * 0.26);
    }
  };
  // Bat wing: arm bone, spread fingers and a scalloped membrane fanning out of the shoulder.
  K.wing = (g, skin, bone, s, root, elbow, wrist, tips, low, r = 0.03) => {
    const P = p => K.mirror(s, p);
    const ring = [wrist];
    tips.forEach((t, i) => {
      const n = tips[i + 1] ?? low;
      ring.push(t, t.map((v, k) => (v + n[k]) / 2 + (root[k] - (v + n[k]) / 2) * 0.14));
    });
    ring.push(low);
    const pos = [...P(root)];
    ring.forEach(p => pos.push(...P(p)));
    const idx = [];
    for (let i = 1; i < ring.length - 1; i++) idx.push(0, i, i + 1);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    g.add(new T.Mesh(geo, skin));
    K.tube(g, bone, [P(root), P(elbow), P(wrist)], [r * 1.3, r, r * 0.7], 8);
    tips.forEach(t => {
      const w = P(wrist), e = P(t);
      K.tube(g, bone, [w, [(w[0] + e[0]) / 2, (w[1] + e[1]) / 2 + 0.02, (w[2] + e[2]) / 2], e], [r * 0.6, r * 0.42, r * 0.2], 6);
    });
  };
  // Flat blade pointing from p along unit vector d.
  K.blade = (g, m, p, d, len, w) => {
    const mesh = new T.Mesh(new T.ConeGeometry(1, 1, 4), m);
    mesh.scale.set(w, len, w * 0.18);
    mesh.position.set(p[0] + d[0] * len / 2, p[1] + d[1] * len / 2, p[2] + d[2] * len / 2);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), V(...d));
    g.add(mesh);
  };
  K.horn = (g, m, base, mid, tip, r) => K.tube(g, m, [base, mid, tip], [r, r * 0.6, 0.004], 10);
  K.eyes = (g, p, r, color = 0xffd23a, gap = 0.06) => {
    const em = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.3 });
    for (const s of [-1, 1]) K.ball(g, em, [r, r * 0.8, r * 0.6], [p[0] + s * gap, p[1], p[2]]);
  };
  return K;
}

const glow = (T, hex, op = 0.85) => new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide });

// ---- Succubus: beautiful woman on all fours with horns and bat wings ----
function buildSuccubus(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.5 }), dark = flat(0x2b1a16);
  const hair = flat(0x3a2016, { roughness: 0.55 }), wingM = flat(0x4e3038, { side: T.DoubleSide }), bone = flat(0x2a1a20);
  const horn = flat(0x3a2a2a), lip = flat(0xa04050);
  K.tube(g, skin, [[0, 0.74, -0.52], [0, 0.72, -0.2], [0, 0.84, 0.12]], [0.19, 0.14, 0.17], 18);
  K.ball(g, skin, [0.25, 0.21, 0.23], [0, 0.72, -0.52]);
  for (const s of [-1, 1]) {
    K.ball(g, skin, [0.085, 0.09, 0.09], [s * 0.09, 0.72, 0.17]);
    K.tube(g, skin, [[s * 0.2, 0.84, 0.1], [s * 0.3, 0.5, 0.22], [s * 0.26, 0.06, 0.32]], [0.08, 0.06, 0.04], 10);
    K.ball(g, skin, [0.08, 0.08, 0.08], [s * 0.2, 0.84, 0.1]);
    K.ball(g, skin, [0.05, 0.03, 0.09], [s * 0.26, 0.04, 0.38]);
    K.tube(g, skin, [[s * 0.2, 0.7, -0.52], [s * 0.28, 0.14, -0.3], [s * 0.2, 0.07, -0.8]], [0.15, 0.075, 0.05], 12);
    K.ball(g, skin, [0.085, 0.085, 0.085], [s * 0.26, 0.12, -0.3]);
    K.ball(g, skin, [0.04, 0.03, 0.09], [s * 0.2, 0.05, -0.86]);
    K.horn(g, horn, [s * 0.055, 1.08, 0.3], [s * 0.1, 1.17, 0.26], [s * 0.14, 1.2, 0.18], 0.03);
    K.wing(g, wingM, bone, s, [s * 0.1, 0.86, -0.02], [0.4, 1.32, -0.22], [0.85, 1.75, -0.36],
      [[1.2, 1.95, -0.5], [1.22, 1.5, -0.55], [0.95, 1.1, -0.55], [0.6, 0.85, -0.5]], [0.14, 0.64, -0.42]);
  }
  K.tube(g, skin, [[0, 0.84, 0.12], [0, 0.96, 0.24], [0, 1.0, 0.31]], [0.07, 0.06, 0.06], 10);
  K.ball(g, skin, [0.1, 0.12, 0.11], [0, 1.0, 0.36]);
  K.ball(g, skin, [0.05, 0.05, 0.04], [0, 0.92, 0.44]);
  K.ball(g, lip, [0.035, 0.012, 0.015], [0, 0.945, 0.465]);
  K.eyes(g, [0, 1.03, 0.45], 0.013, 0x30201a, 0.045);
  K.ball(g, hair, [0.112, 0.125, 0.115], [0, 1.03, 0.33]);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.045;
    K.tube(g, hair, [[x, 1.1, 0.3], [x * 2.2, 1.0, 0.16], [x * 2.6, 0.82, 0.12]], [0.03, 0.04, 0.012], 8);
  }
  K.tube(g, dark, [[0, 0.72, -0.74], [0, 0.5, -1.2], [0.1, 0.2, -1.3], [0.05, 0.1, -1.0]], [0.025, 0.02, 0.014, 0.01], 8);
  K.cone(g, dark, [0.05, 0.1, -1.0], [0.0, 0.06, -0.86], 0.04);
  return g;
}

// ---- Type I (Vrock): vulture-headed demon with a wiry body and ragged wings ----
function buildVrock(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.7 }), pale = mat(0xb8a488, 'skin'), claw = flat(0x2a2220);
  const beak = flat(0xb0a070, { roughness: 0.5 }), feather = flat(0x6a5c48, { roughness: 0.9, side: T.DoubleSide });
  const bone = flat(0x3c3226), ruffM = flat(0xc8c0a8, { roughness: 1 });
  K.tube(g, skin, [[0, 0.95, -0.12], [0, 1.2, -0.05], [0, 1.5, 0.12]], [0.2, 0.2, 0.24], 16);
  K.ball(g, pale, [0.16, 0.26, 0.12], [0, 1.28, 0.1]);
  K.ball(g, skin, [0.22, 0.17, 0.2], [0, 0.98, -0.1]);
  for (const s of [-1, 1]) {
    K.leg(g, skin, claw, s, [0.15, 0.98, -0.1], [0.19, 0.55, 0.18], [0.17, 0.16, -0.1], 0.1, 0.3);
    K.arm(g, skin, claw, [s * 0.26, 1.46, 0.08], [s * 0.42, 1.08, 0.28], [s * 0.4, 0.68, 0.42], 0.09, 0.5, 3);
    K.wing(g, feather, bone, s, [s * 0.14, 1.5, -0.12], [0.4, 1.9, -0.3], [0.72, 2.2, -0.42],
      [[1.05, 2.15, -0.55], [1.15, 1.85, -0.6], [1.05, 1.5, -0.62], [0.82, 1.2, -0.55], [0.55, 1.0, -0.45]], [0.15, 0.95, -0.35], 0.035);
  }
  K.tube(g, skin, [[0, 1.5, 0.1], [0, 1.75, 0.22], [0, 1.9, 0.4]], [0.1, 0.07, 0.07], 12);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    K.cone(g, ruffM, [Math.sin(a) * 0.08, 1.62, 0.13 + Math.cos(a) * 0.08], [Math.sin(a) * 0.2, 1.46, 0.12 + Math.cos(a) * 0.2], 0.05);
  }
  const head = new T.Group();
  g.add(head);
  head.position.set(0, 1.93, 0.4);
  K.ball(head, pale, [0.1, 0.11, 0.14], [0, 0, 0]);
  K.tube(head, beak, [[0, -0.01, 0.1], [0, 0, 0.26], [0, -0.07, 0.34], [0, -0.17, 0.33]], [0.055, 0.05, 0.035, 0.005], 10);
  K.eyes(head, [0, 0.05, 0.09], 0.02, 0xff5a20, 0.075);
  for (const s of [-1, 1]) K.cone(head, bone, [s * 0.06, 0.1, 0], [s * 0.1, 0.2, -0.1], 0.025);
  K.tube(g, skin, [[0, 0.98, -0.2], [0, 0.7, -0.5], [0, 0.3, -0.7]], [0.05, 0.035, 0.01], 8);
  return g;
}

// ---- Type II (Hezrou): hulking toad-headed demon ----
function buildHezrou(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.6, bumpScale: 2.5 }), belly = mat(0xaaa670, 'skin');
  const claw = flat(0x2a2a20), mouth = flat(0x3a1418), eye = flat(0xe0b020, { roughness: 0.2 });
  K.ball(g, skin, [0.5, 0.55, 0.42], [0, 1.1, -0.08], { x: -0.25 });
  K.ball(g, belly, [0.38, 0.45, 0.3], [0, 1.0, 0.18], { x: -0.1 });
  K.ball(g, skin, [0.3, 0.24, 0.26], [0, 1.55, 0.2]);
  for (let i = 0; i < 8; i++) K.ball(g, skin, [0.05, 0.05, 0.05], [0, 1.5 - i * 0.14, -0.4 + i * 0.02]);
  for (const s of [-1, 1]) {
    K.tube(g, skin, [[s * 0.3, 0.9, -0.1], [s * 0.42, 0.45, 0.15], [s * 0.38, 0.1, 0.0], [s * 0.38, 0.05, 0.3]], [0.22, 0.14, 0.09, 0.1], 14);
    K.ball(g, skin, [0.16, 0.12, 0.2], [s * 0.38, 0.07, 0.28]);
    for (let i = -1; i <= 1; i++) K.cone(g, claw, [s * 0.38 + i * 0.07, 0.07, 0.42], [s * 0.38 + i * 0.08, 0.03, 0.55], 0.03);
    K.tube(g, skin, [[s * 0.42, 1.38, 0.05], [s * 0.6, 1.0, 0.2], [s * 0.62, 1.4, 0.55]], [0.13, 0.085, 0.06], 12);
    K.ball(g, skin, [0.12, 0.12, 0.12], [s * 0.42, 1.38, 0.05]);
    K.hand(g, skin, claw, [s * 0.62, 1.46, 0.6], [s * 0.1, 0.3, 0.95], 1.4, 0.5, 3);
    K.ball(g, skin, [0.12, 0.1, 0.1], [s * 0.18, 1.62, 0.42]);
    K.ball(g, eye, [0.06, 0.07, 0.06], [s * 0.19, 1.7, 0.4]);
    K.ball(g, flat(0x101008), [0.02, 0.04, 0.02], [s * 0.19, 1.71, 0.45]);
    K.ball(g, skin, [0.05, 0.04, 0.05], [s * 0.07, 1.55, 0.58]);
  }
  K.ball(g, mouth, [0.26, 0.035, 0.2], [0, 1.5, 0.3]);
  K.ball(g, skin, [0.29, 0.09, 0.24], [0, 1.45, 0.28]);
  K.ball(g, belly, [0.2, 0.08, 0.2], [0, 1.37, 0.3]);
  K.tube(g, skin, [[0, 0.7, -0.35], [0, 0.35, -0.55], [0, 0.08, -0.5]], [0.14, 0.08, 0.02], 8);
  return g;
}

// ---- Type III (Glabrezu): horned dog-faced demon with huge pincer arms and small human arms ----
function buildGlabrezu(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.65, bumpScale: 2 }), claw = flat(0x2a2420), horn = flat(0xc8bca0, { roughness: 0.5 });
  const pinc = flat(0x5c5a64, { roughness: 0.45 }), mouth = flat(0x40181c);
  K.ball(g, skin, [0.42, 0.5, 0.3], [0, 1.45, 0], { x: -0.1 });
  K.ball(g, skin, [0.3, 0.3, 0.25], [0, 0.98, 0]);
  K.ball(g, skin, [0.2, 0.22, 0.24], [0, 2.05, 0.2]);
  K.ball(g, skin, [0.12, 0.1, 0.17], [0, 1.98, 0.4]);
  K.ball(g, mouth, [0.08, 0.02, 0.12], [0, 1.92, 0.42]);
  K.eyes(g, [0, 2.1, 0.38], 0.025, 0xffb020, 0.09);
  for (const s of [-1, 1]) {
    K.horn(g, horn, [s * 0.1, 2.22, 0.15], [s * 0.28, 2.42, 0.05], [s * 0.4, 2.68, 0.15], 0.05);
    K.tube(g, skin, [[s * 0.17, 2.1, 0.12], [s * 0.4, 2.2, 0.0], [s * 0.5, 2.4, -0.1]], [0.05, 0.1, 0.01], 8);
    K.leg(g, skin, claw, s, [0.18, 0.95, 0], [0.26, 0.55, 0.3], [0.22, 0.18, -0.05], 0.16, 0.3);
    const sh = [s * 0.45, 1.75, 0], el = [s * 0.75, 1.5, 0.3], wr = [s * 0.72, 2.0, 0.55];
    K.tube(g, skin, [sh, el, wr], [0.15, 0.12, 0.09], 14);
    K.ball(g, skin, [0.17, 0.17, 0.17], sh);
    K.ball(g, pinc, [0.1, 0.1, 0.1], wr);
    K.tube(g, pinc, [wr, [s * 0.62, 2.3, 0.6], [s * 0.42, 2.45, 0.55]], [0.075, 0.06, 0.005], 10);
    K.tube(g, pinc, [wr, [s * 0.82, 2.3, 0.6], [s * 0.88, 2.5, 0.5]], [0.075, 0.06, 0.005], 10);
    K.arm(g, skin, claw, [s * 0.22, 1.7, 0.2], [s * 0.3, 1.45, 0.4], [s * 0.18, 1.35, 0.55], 0.045, 0.2, 4);
  }
  K.tube(g, skin, [[0, 1.0, -0.2], [0, 0.6, -0.55], [0, 0.15, -0.5]], [0.1, 0.06, 0.01], 8);
  return g;
}

// ---- Type IV (Nalfeshnee): boar-faced ape with a huge belly and tiny wings ----
function buildNalfeshnee(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const fur = mat(spec.color, 'fur', { roughness: 1 }), skin = mat(0xb09484, 'skin'), claw = flat(0x2a2420);
  const tusk = flat(0xe8e0c8, { roughness: 0.4 }), wingM = flat(0x6a5a50, { side: T.DoubleSide }), bone = flat(0x3a2e28);
  K.ball(g, fur, [0.48, 0.5, 0.36], [0, 1.65, 0]);
  K.ball(g, skin, [0.5, 0.55, 0.45], [0, 1.1, 0.12]);
  K.ball(g, fur, [0.32, 0.3, 0.3], [0, 2.1, 0.2]);
  K.ball(g, skin, [0.2, 0.17, 0.26], [0, 2.02, 0.5]);
  K.ball(g, flat(0x3a2428), [0.09, 0.06, 0.04], [0, 2.02, 0.76]);
  K.ball(g, fur, [0.3, 0.05, 0.12], [0, 2.26, 0.42]);
  K.eyes(g, [0, 2.2, 0.44], 0.035, 0xffe060, 0.11);
  K.ball(g, flat(0x3a1418), [0.15, 0.015, 0.14], [0, 1.92, 0.52]);
  for (const s of [-1, 1]) {
    K.horn(g, tusk, [s * 0.1, 1.93, 0.66], [s * 0.15, 1.85, 0.78], [s * 0.13, 2.12, 0.88], 0.04);
    K.cone(g, tusk, [s * 0.28, 2.28, 0.1], [s * 0.4, 2.46, 0.0], 0.07);
    K.leg(g, fur, claw, s, [0.3, 0.8, 0.05], [0.4, 0.45, 0.2], [0.38, 0.12, -0.05], 0.2, 0.3);
    K.arm(g, fur, claw, [s * 0.5, 1.9, 0], [s * 0.85, 1.9, 0.1], [s * 0.9, 2.35, 0.2], 0.14, 0.4, 3);
    K.wing(g, wingM, bone, s, [s * 0.25, 1.95, -0.25], [0.5, 2.3, -0.35], [0.7, 2.5, -0.4],
      [[0.95, 2.45, -0.45], [1.0, 2.1, -0.45], [0.8, 1.9, -0.4]], [0.2, 1.7, -0.3], 0.035);
  }
  K.tube(g, fur, [[0, 1.0, -0.3], [0, 0.7, -0.6], [0, 0.3, -0.6]], [0.1, 0.06, 0.01], 8);
  return g;
}

// ---- Type V (Marilith): six-armed woman on a snake's body ----
function buildMarilith(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.5 }), scale = mat(0x5e6a3c, 'skin', { roughness: 0.45, bumpScale: 3 });
  const hair = flat(0x1e1410), steel = flat(0xc8ccd4, { metalness: 0.8, roughness: 0.25 }), gold = flat(0xd8b030, { metalness: 0.7, roughness: 0.3 });
  const coil = [[0, 0.95, 0], [0, 0.7, -0.15]];
  for (let i = 0; i <= 28; i++) {
    const a = i * 0.34, r = 0.3 + i * 0.026;
    coil.push([Math.sin(a) * r * 0.85, 0.12 + Math.max(0, 0.7 - i * 0.045), -Math.cos(a) * r + 0.15]);
  }
  K.tube(g, scale, coil, coil.map((_, i) => 0.22 - i * 0.006), 14);
  K.tube(g, mat(0xb8b078, 'skin'), [[0, 0.88, 0.1], [0, 0.6, 0.2], [0, 0.3, 0.38]], [0.14, 0.12, 0.1], 10);
  K.tube(g, skin, [[0, 0.9, 0], [0, 1.1, 0.02], [0, 1.3, 0.03], [0, 1.55, 0.04]], [0.17, 0.14, 0.15, 0.2], 18);
  for (const s of [-1, 1]) {
    K.ball(g, skin, [0.1, 0.11, 0.1], [s * 0.09, 1.4, 0.15]);
    const sh = [s * 0.22, 1.55, 0.02];
    K.ball(g, skin, [0.075, 0.075, 0.075], sh);
    // three arms per side, each with a sword: up, out and low
    [[[s * 0.4, 1.75, 0.1], [s * 0.45, 2.0, 0.2], [s * 0.1, 1, 0.2]],
      [[s * 0.55, 1.5, 0.15], [s * 0.85, 1.55, 0.45], [s * 0.5, 0.3, 0.9]],
      [[s * 0.4, 1.25, 0.15], [s * 0.6, 1.0, 0.42], [s * 0.1, 0.5, 0.9]]].forEach(([el, wr, dir], i) => {
      K.tube(g, skin, [[sh[0], sh[1] - 0.04 * i, sh[2]], el, wr], [0.06, 0.05, 0.038], 10);
      K.ball(g, skin, [0.05, 0.05, 0.05], wr);
      const l = Math.hypot(...dir), d = dir.map(v => v / l);
      K.blade(g, steel, wr.map((v, j) => v + d[j] * 0.08), d, 0.9, 0.055);
      K.blade(g, gold, wr.map((v, j) => v - d[j] * 0.0), d, 0.1, 0.1);
    });
  }
  K.tube(g, skin, [[0, 1.55, 0.04], [0, 1.68, 0.06], [0, 1.74, 0.08]], [0.07, 0.055, 0.05], 10);
  K.ball(g, skin, [0.1, 0.12, 0.11], [0, 1.84, 0.1]);
  K.ball(g, skin, [0.03, 0.03, 0.03], [0, 1.82, 0.2]);
  K.ball(g, flat(0xa83848), [0.03, 0.01, 0.01], [0, 1.77, 0.205]);
  K.eyes(g, [0, 1.87, 0.195], 0.014, 0x201010, 0.04);
  K.ball(g, hair, [0.115, 0.13, 0.12], [0, 1.88, 0.07]);
  K.tube(g, hair, [[0, 1.95, 0.0], [0, 1.7, -0.14], [0, 1.2, -0.12]], [0.1, 0.1, 0.03], 10);
  K.tube(g, gold, [[0.11, 1.93, 0.1], [0, 1.98, 0.17], [-0.11, 1.93, 0.1]], [0.015, 0.015, 0.015], 8);
  K.cone(g, gold, [0, 1.97, 0.17], [0, 2.1, 0.17], 0.03);
  return g;
}

// ---- Type VI (Balor): towering winged brute with a flame whip, rising out of fire ----
function buildBalor(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.6 }), claw = flat(0x1c1210), horn = flat(0x2a1c18, { roughness: 0.4 });
  const wingM = flat(0x2a1618, { side: T.DoubleSide }), bone = flat(0x1c1010), steel = flat(0x3a3c44, { metalness: 0.8, roughness: 0.35 });
  const fire = [glow(T, 0xff2a00, 0.85), glow(T, 0xff7a00, 0.9), glow(T, 0xffd030, 0.95)];
  const flames = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, r = i ? 0.25 + (i % 4) * 0.14 : 0, f = new T.Group(), h = 0.6 + (i * 37 % 10) / 10;
    f.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
    fire.forEach((m, j) => K.cone(f, m, [0, 0, 0], [0, (i ? h : 1.5) * (1 - j * 0.28), 0], 0.13 * (1 - j * 0.28)));
    g.add(f);
    flames.push(f);
  }
  K.ball(g, skin, [0.62, 0.6, 0.4], [0, 1.95, 0]);
  K.ball(g, skin, [0.36, 0.32, 0.3], [0, 1.3, 0]);
  K.ball(g, skin, [0.3, 0.3, 0.3], [0, 2.6, 0.1]);
  K.ball(g, skin, [0.16, 0.13, 0.2], [0, 2.46, 0.36]);
  K.eyes(g, [0, 2.65, 0.36], 0.035, 0xff4010, 0.1);
  K.ball(g, flat(0x3a1010), [0.13, 0.02, 0.12], [0, 2.38, 0.4]);
  for (const s of [-1, 1]) {
    K.horn(g, horn, [s * 0.14, 2.75, 0.05], [s * 0.4, 2.85, -0.05], [s * 0.5, 3.15, 0.1], 0.07);
    K.tube(g, skin, [[s * 0.2, 1.3, 0], [s * 0.3, 0.95, 0.25], [s * 0.2, 0.55, 0.0]], [0.18, 0.13, 0.1], 12);
    K.tube(g, skin, [[s * 0.2, 0.7, 0.0], [s * 0.22, 0.25, -0.05], [s * 0.22, 0.2, 0.2]], [0.1, 0.07, 0.06], 8);
    K.wing(g, wingM, bone, s, [s * 0.2, 2.2, -0.2], [0.7, 3.0, -0.4], [1.3, 3.5, -0.55],
      [[1.9, 3.5, -0.7], [2.0, 2.9, -0.75], [1.75, 2.3, -0.7], [1.3, 1.8, -0.6]], [0.25, 1.6, -0.3], 0.06);
  }
  K.arm(g, skin, claw, [0.5, 2.3, 0], [0.8, 2.5, 0.3], [0.85, 3.0, 0.5], 0.14, 0.2, 3);
  K.tube(g, steel, [[0.85, 2.95, 0.5], [0.85, 3.5, 0.5], [0.85, 4.0, 0.5]], [0.04, 0.05, 0.005], 6);
  K.arm(g, skin, claw, [-0.5, 2.3, 0], [-0.9, 2.0, 0.3], [-0.85, 1.9, 0.9], 0.14, 0.2, 3);
  K.tube(g, glow(T, 0xff7a20, 0.9), [[-0.85, 1.9, 0.9], [-1.0, 1.6, 1.4], [-0.6, 1.2, 1.9], [-0.2, 0.9, 2.2]], [0.04, 0.03, 0.025, 0.005], 6);
  g.userData.tick = t => flames.forEach((f, i) => f.scale.set(1 + 0.12 * Math.sin(t * 7 + i), 1 + 0.2 * Math.sin(t * 9 + i * 2), 1 + 0.12 * Math.sin(t * 8 + i * 3)));
  return g;
}

// ---- Quasit: tiny horned crouching imp with a long barbed tail ----
function buildQuasit(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.6 }), claw = flat(0x1e1e18), horn = flat(0x2a2a22);
  K.ball(g, skin, [0.3, 0.42, 0.28], [0, 0.95, -0.05], { x: 0.25 });
  K.ball(g, skin, [0.25, 0.2, 0.24], [0, 0.55, -0.15]);
  K.tube(g, skin, [[0, 1.2, 0.05], [0, 1.4, 0.2], [0, 1.48, 0.3]], [0.1, 0.08, 0.08], 10);
  K.ball(g, skin, [0.17, 0.2, 0.2], [0, 1.58, 0.32]);
  K.ball(g, skin, [0.1, 0.11, 0.18], [0, 1.48, 0.52]);
  K.ball(g, flat(0x201010), [0.045, 0.03, 0.03], [0, 1.52, 0.7]);
  K.ball(g, flat(0x501820), [0.08, 0.015, 0.1], [0, 1.4, 0.55]);
  K.eyes(g, [0, 1.66, 0.46], 0.035, 0xff3010, 0.09);
  for (const s of [-1, 1]) {
    K.horn(g, horn, [s * 0.1, 1.74, 0.3], [s * 0.3, 1.82, 0.22], [s * 0.36, 2.1, 0.2], 0.05);
    K.tube(g, skin, [[s * 0.15, 1.65, 0.25], [s * 0.35, 1.72, 0.15], [s * 0.45, 1.95, 0.05]], [0.05, 0.09, 0.01], 8);
    K.tube(g, skin, [[s * 0.2, 1.2, 0.05], [s * 0.4, 0.8, 0.35], [s * 0.3, 0.45, 0.7]], [0.07, 0.05, 0.04], 10);
    K.hand(g, skin, claw, [s * 0.3, 0.45, 0.7], [0, -0.2, 1], 0.9, 0.6, 3);
    K.tube(g, skin, [[s * 0.2, 0.55, -0.1], [s * 0.4, 0.5, 0.35], [s * 0.3, 0.12, 0.1], [s * 0.3, 0.06, 0.35]], [0.12, 0.09, 0.05, 0.05], 10);
    for (let i = -1; i <= 1; i++) K.cone(g, claw, [s * 0.3 + i * 0.05, 0.06, 0.4], [s * 0.3 + i * 0.06, 0.02, 0.52], 0.02);
  }
  K.tube(g, skin, [[0, 0.5, -0.3], [0, 0.35, -0.9], [0.2, 0.2, -1.5], [0.5, 0.1, -1.7]], [0.07, 0.05, 0.035, 0.01], 8);
  K.cone(g, claw, [0.5, 0.1, -1.7], [0.7, 0.06, -1.85], 0.05);
  return g;
}

// ---- Mezzodaemon: chitinous insectoid daemon with four claw arms and a trident ----
function buildMezzo(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const shell = mat(spec.color, 'skin', { roughness: 0.4 }), plate = flat(lighten(T, spec.color, 1.9), { roughness: 0.35 });
  const claw = flat(0x1a1612, { metalness: 0.3, roughness: 0.3 }), steel = flat(0x4a4c54, { metalness: 0.8, roughness: 0.35 });
  const tooth = flat(0xd8d0b8);
  for (let i = 0; i < 5; i++) K.ball(g, i % 2 ? plate : shell, [0.4 - Math.abs(i - 2) * 0.03, 0.1, 0.32], [0, 1.0 + i * 0.13, 0.03 * i]);
  K.ball(g, shell, [0.4, 0.34, 0.32], [0, 1.8, 0.1]);
  K.ball(g, shell, [0.26, 0.22, 0.26], [0, 0.85, 0]);
  K.ball(g, shell, [0.28, 0.2, 0.3], [0, 2.0, 0.28]);
  K.ball(g, flat(0x2a0c10), [0.15, 0.08, 0.1], [0, 1.92, 0.52]);
  for (let i = -2; i <= 2; i++) K.cone(g, tooth, [i * 0.04, 1.95, 0.55], [i * 0.04, 1.86, 0.58], 0.014);
  K.eyes(g, [0, 2.08, 0.5], 0.028, 0xff7020, 0.12);
  K.eyes(g, [0, 2.15, 0.42], 0.022, 0xff7020, 0.06);
  for (const s of [-1, 1]) {
    K.cone(g, plate, [s * 0.32, 1.9, 0.1], [s * 0.5, 2.2, 0.0], 0.1);
    K.tube(g, shell, [[s * 0.15, 0.85, 0], [s * 0.45, 0.65, 0.3], [s * 0.35, 0.3, -0.15], [s * 0.35, 0.05, 0.15]], [0.1, 0.07, 0.05, 0.04], 10);
    for (let i = -1; i <= 1; i++) K.cone(g, claw, [s * 0.35 + i * 0.05, 0.05, 0.22], [s * 0.35 + i * 0.06, 0.01, 0.4], 0.025);
    K.tube(g, shell, [[s * 0.3, 1.85, 0.1], [s * 0.8, 2.2, 0.3], [s * 1.05, 1.9, 0.6]], [0.08, 0.06, 0.045], 10);
    K.tube(g, claw, [[s * 1.05, 1.9, 0.6], [s * 1.15, 1.7, 0.75], [s * 1.0, 1.6, 0.85]], [0.045, 0.04, 0.005], 8);
    K.tube(g, claw, [[s * 1.05, 1.9, 0.6], [s * 1.25, 1.85, 0.7], [s * 1.3, 1.65, 0.75]], [0.045, 0.04, 0.005], 8);
    K.tube(g, shell, [[s * 0.3, 1.6, 0.15], [s * 0.55, 1.3, 0.35], [s * 0.15, 1.0, 0.55]], [0.075, 0.06, 0.04], 10);
    K.tube(g, claw, [[s * 0.15, 1.0, 0.55], [s * 0.2, 0.85, 0.7], [s * 0.1, 0.8, 0.75]], [0.04, 0.035, 0.005], 8);
    K.tube(g, claw, [[s * 0.15, 1.0, 0.55], [s * 0.05, 0.85, 0.7], [0, 0.8, 0.75]], [0.04, 0.035, 0.005], 8);
  }
  K.tube(g, steel, [[0.2, 0, 0.9], [0.15, 1.2, 0.8], [0.12, 2.6, 0.75]], [0.03, 0.03, 0.03], 8);
  for (const x of [-0.02, 0.12, 0.26]) K.cone(g, steel, [x, 2.55, 0.75], [x, 2.95, 0.75], 0.025);
  K.tube(g, steel, [[-0.02, 2.5, 0.75], [0.12, 2.5, 0.75], [0.26, 2.5, 0.75]], [0.025, 0.025, 0.025], 6);
  return g;
}

// ---- Nycadaemon: broad winged daemon with an armoured pot belly ----
function buildNyca(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.65 }), belly = mat(0xaaa68a, 'scale', { roughness: 0.55 });
  const claw = flat(0x2a2620), horn = flat(0xb8b098, { roughness: 0.5 }), wingM = flat(0x6a6a5c, { side: T.DoubleSide }), bone = flat(0x3a382e);
  K.ball(g, skin, [0.5, 0.55, 0.36], [0, 1.65, 0]);
  K.ball(g, skin, [0.52, 0.6, 0.45], [0, 1.05, 0.05]);
  K.ball(g, belly, [0.4, 0.5, 0.2], [0, 1.1, 0.35]);
  for (let i = 0; i < 6; i++) K.ball(g, belly, [0.36 - i * 0.01, 0.025, 0.07], [0, 0.75 + i * 0.12, 0.5 - Math.abs(i - 2.5) * 0.03]);
  K.ball(g, skin, [0.27, 0.27, 0.26], [0, 2.2, 0.1]);
  K.ball(g, skin, [0.18, 0.12, 0.16], [0, 2.1, 0.33]);
  K.ball(g, flat(0x3a1c1c), [0.12, 0.02, 0.1], [0, 2.02, 0.36]);
  K.eyes(g, [0, 2.28, 0.3], 0.03, 0xffb030, 0.1);
  for (let i = -2; i <= 2; i++) K.cone(g, horn, [i * 0.07, 2.42, 0.08], [i * 0.1, 2.62 - Math.abs(i) * 0.05, 0.02], 0.035);
  for (const s of [-1, 1]) {
    K.horn(g, horn, [s * 0.16, 2.3, 0.1], [s * 0.35, 2.4, 0.0], [s * 0.38, 2.7, 0.1], 0.055);
    K.leg(g, skin, claw, s, [0.3, 0.7, 0.05], [0.38, 0.4, 0.28], [0.34, 0.13, 0.0], 0.2, 0.3);
    K.arm(g, skin, claw, [s * 0.55, 1.95, 0], [s * 0.85, 1.55, 0.2], [s * 0.85, 1.1, 0.45], 0.14, 0.4, 3);
    K.wing(g, wingM, bone, s, [s * 0.3, 2.0, -0.25], [0.8, 2.6, -0.45], [1.4, 3.0, -0.6],
      [[1.95, 3.1, -0.8], [2.1, 2.5, -0.85], [1.85, 1.8, -0.8], [1.3, 1.4, -0.7], [0.7, 1.4, -0.5]], [0.3, 1.5, -0.35], 0.06);
  }
  K.tube(g, skin, [[0, 0.9, -0.3], [0, 0.6, -0.7], [0, 0.2, -0.8]], [0.1, 0.06, 0.012], 8);
  return g;
}

// ---- Demogorgon: two mandrill heads on serpentine necks, tentacle arms and a scaled belly ----
function buildDemogorgon(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.55 }), scale = mat(0x9a9a7c, 'scale', { roughness: 0.5 }), snake = mat(0x52483a, 'skin', { roughness: 0.4 });
  const claw = flat(0x1a1612), face = mat(0xb09a86, 'skin'), eye = flat(0xe83018, { emissive: 0xc02010, emissiveIntensity: 0.7 });
  const mouth = flat(0x3a1014), fang = flat(0xe8e0c8), cheek = mat(0x5a7aa8, 'skin');
  K.ball(g, skin, [0.5, 0.55, 0.38], [0, 1.65, 0]);
  K.ball(g, skin, [0.45, 0.55, 0.4], [0, 1.05, 0]);
  K.ball(g, scale, [0.36, 0.5, 0.2], [0.05, 1.05, 0.3]);
  const mandrill = (base, mid, top, dir) => {
    K.tube(g, skin, [base, mid, top], [0.14, 0.11, 0.1], 12);
    const h = new T.Group();
    h.position.set(...top);
    h.rotation.y = dir;
    g.add(h);
    K.ball(h, skin, [0.2, 0.2, 0.2], [0, 0.04, -0.02]);
    K.ball(h, face, [0.15, 0.14, 0.2], [0, 0.0, 0.1]);
    K.ball(h, face, [0.1, 0.1, 0.3], [0, -0.07, 0.3]);
    K.ball(h, mouth, [0.09, 0.015, 0.2], [0, -0.14, 0.3]);
    K.ball(h, flat(0x201014), [0.06, 0.045, 0.03], [0, -0.04, 0.58]);
    K.ball(h, skin, [0.2, 0.06, 0.1], [0, 0.11, 0.17]);
    for (const s of [-1, 1]) {
      K.ball(h, cheek, [0.045, 0.06, 0.26], [s * 0.115, -0.09, 0.3]);
      K.ball(h, eye, [0.028, 0.028, 0.028], [s * 0.08, 0.08, 0.26]);
      K.cone(h, fang, [s * 0.06, -0.13, 0.42], [s * 0.06, -0.26, 0.43], 0.02);
      K.ball(h, skin, [0.03, 0.1, 0.08], [s * 0.2, 0.06, -0.04]);
    }
  };
  mandrill([-0.15, 1.95, 0], [-0.4, 2.3, 0.1], [-0.45, 2.65, 0.3], -0.35);
  mandrill([0.15, 1.95, 0], [0.3, 2.35, 0.1], [0.35, 2.8, 0.3], 0.25);
  for (const s of [-1, 1]) {
    K.leg(g, skin, claw, s, [0.28, 0.85, 0], [0.36, 0.5, 0.3], [0.32, 0.18, -0.05], 0.2, 0.3);
    const pts = s < 0
      ? [[-0.55, 1.95, 0], [-1.0, 1.75, 0.3], [-1.15, 1.35, 0.7], [-0.8, 1.15, 1.0], [-0.4, 1.3, 1.1]]
      : [[0.55, 1.95, 0], [0.95, 2.1, 0.3], [1.15, 2.4, 0.5], [0.95, 2.7, 0.8], [0.7, 2.7, 1.0]];
    K.tube(g, snake, pts, [0.135, 0.105, 0.085, 0.06, 0.035], 12);
    K.hand(g, skin, claw, pts[4], [0, -0.3, 1], 1.0, 0.7, 3);
  }
  K.tube(g, snake, [[0, 0.9, -0.3], [0, 0.5, -0.8], [0.2, 0.2, -1.3], [0.7, 0.1, -1.5]], [0.14, 0.1, 0.06, 0.01], 10);
  K.tube(g, snake, [[0, 0.9, -0.3], [0, 0.4, -0.7], [-0.3, 0.15, -1.1], [-0.8, 0.1, -1.2]], [0.12, 0.08, 0.05, 0.01], 10);
  return g;
}

// ---- Orcus: ram-horned bloated demon prince with bat wings, goat legs and a skull wand ----
function buildOrcus(ctx) {
  const { THREE: T, spec, mat, flat } = ctx, K = kit(ctx), g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.6 }), fur = mat(0x4a3a30, 'fur', { roughness: 1 });
  const claw = flat(0x1e1814), horn = flat(0xc8b890, { roughness: 0.4 }), wingM = flat(0x24262a, { side: T.DoubleSide }), bone = flat(0x14161a);
  const skull = flat(0xe8e4d0, { roughness: 0.4 }), dark = flat(0x1a1410);
  K.ball(g, skin, [0.45, 0.5, 0.32], [0, 1.85, 0]);
  K.ball(g, skin, [0.55, 0.55, 0.5], [0, 1.2, 0.08]);
  K.ball(g, skin, [0.22, 0.24, 0.24], [0, 2.4, 0.1]);
  K.ball(g, skin, [0.12, 0.12, 0.28], [0, 2.27, 0.34], { x: 0.25 });
  K.ball(g, skin, [0.2, 0.05, 0.1], [0, 2.5, 0.28]);
  K.ball(g, dark, [0.07, 0.045, 0.04], [0, 2.22, 0.6]);
  K.ball(g, dark, [0.1, 0.012, 0.2], [0, 2.16, 0.4]);
  K.cone(g, fur, [0, 2.12, 0.42], [0, 1.85, 0.36], 0.05);
  K.eyes(g, [0, 2.45, 0.3], 0.028, 0xffe080, 0.09);
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const a = -0.9 + i * 0.34, R = 0.3 - i * 0.011;
      pts.push([s * (0.32 + R * Math.sin(a)), 2.35 + R * Math.cos(a), 0.02 + i * 0.004]);
    }
    K.tube(g, horn, pts, pts.map((_, i) => 0.065 - i * 0.0038), 10);
    K.tube(g, skin, [[s * 0.2, 2.4, 0.05], [s * 0.38, 2.34, -0.05], [s * 0.52, 2.22, -0.15]], [0.045, 0.06, 0.01], 8);
    K.tube(g, fur, [[s * 0.3, 0.9, 0.05], [s * 0.34, 0.5, 0.25], [s * 0.3, 0.2, 0], [s * 0.3, 0.1, 0.1]], [0.22, 0.16, 0.08, 0.07], 12);
    K.ball(g, fur, [0.1, 0.1, 0.1], [s * 0.34, 0.5, 0.25]);
    K.ball(g, claw, [0.09, 0.05, 0.12], [s * 0.3, 0.04, 0.14]);
    K.wing(g, wingM, bone, s, [s * 0.25, 2.1, -0.25], [0.7, 2.8, -0.4], [1.25, 3.2, -0.5],
      [[1.8, 3.3, -0.65], [1.95, 2.7, -0.7], [1.7, 2.0, -0.65], [1.2, 1.5, -0.5]], [0.3, 1.5, -0.3], 0.06);
  }
  K.arm(g, skin, claw, [-0.52, 2.1, 0], [-0.8, 1.7, 0.25], [-0.75, 1.3, 0.5], 0.12, 0.3, 3);
  K.arm(g, skin, claw, [0.52, 2.1, 0], [0.85, 2.3, 0.3], [0.8, 2.7, 0.5], 0.12, 0.3, 3);
  K.tube(g, dark, [[0.8, 2.3, 0.5], [0.8, 2.9, 0.5], [0.8, 3.4, 0.5]], [0.035, 0.03, 0.03], 8);
  K.ball(g, skull, [0.14, 0.17, 0.15], [0.8, 3.52, 0.5]);
  K.ball(g, dark, [0.035, 0.04, 0.03], [0.86, 3.54, 0.63]);
  K.ball(g, dark, [0.035, 0.04, 0.03], [0.74, 3.54, 0.63]);
  K.tube(g, skin, [[0, 0.9, -0.4], [0, 0.5, -0.8], [0, 0.2, -1.0], [0, 0.35, -1.3]], [0.07, 0.05, 0.03, 0.02], 8);
  K.cone(g, dark, [0, 0.35, -1.3], [0, 0.5, -1.55], 0.1);
  return g;
}

export const builders = {
  demon_succubus: buildSuccubus,
  demon_vrock: buildVrock,
  demon_hezrou: buildHezrou,
  demon_glabrezu: buildGlabrezu,
  demon_nalfeshnee: buildNalfeshnee,
  demon_marilith: buildMarilith,
  demon_balor: buildBalor,
  demon_quasit: buildQuasit,
  demon_mezzo: buildMezzo,
  demon_nyca: buildNyca,
  demon_demogorgon: buildDemogorgon,
  demon_orcus: buildOrcus,
};
