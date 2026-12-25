// Eldoria models: Devils. Each builder gets the creature context from creatures.js (see beasts.js) and returns a group
// that faces +z and stands on y = 0. classify(n) gets the lower-case monster name and returns a spec or null.
import { smooth, spike, tapered } from './beasts.js';

const NAMES = {
  asmodeus: { kind: 'devil_arch', arch: 'asmodeus', color: 0xc79a80, cloth: 0x16121a, trim: 0xb89a40, size: 1.3, tex: 'skin' },
  baalzebul: { kind: 'devil_arch', arch: 'baalzebul', color: 0x9aa070, cloth: 0x3c4030, trim: 0x8a7a3a, size: 1.45, tex: 'skin' },
  dispater: { kind: 'devil_arch', arch: 'dispater', color: 0xa84a38, cloth: 0x4a4a52, trim: 0x8a8a92, size: 1.3, tex: 'skin' },
  geryon: { kind: 'devil_arch', arch: 'geryon', color: 0xd0a888, cloth: 0xece4d4, trim: 0xc8b080, size: 1.5, tex: 'skin' },
  'devil, barbed': { kind: 'devil_barbed', color: 0x7a3a2c, size: 1.2, tex: 'skin' },
  'devil, bone': { kind: 'devil_bone', color: 0xd4cbb0, size: 1.3, tex: 'bone' },
  'devil, erinyes': { kind: 'devil_erinyes', color: 0xe6c4aa, size: 1.1, tex: 'skin', hover: 0.9 },
  'devil, horned': { kind: 'devil_horned', color: 0x74503c, size: 1.35, tex: 'scale' },
  'devil, ice': { kind: 'devil_ice', color: 0x86a6c2, size: 1.3, tex: 'skin' }
};
export function classify(n) {
  const spec = NAMES[n.trim()];
  return spec ? { ...spec } : null;
}

const mid = (a, b, f = 0.5) => a.clone().lerp(b, f);
const horn = (T, a, b, r, m, bend) => tapered(T, [a, mid(a, b).add(bend), b], [r, r * 0.55, 0.006], m, 10);

// Membrane wing of one side (s = +1 / -1): bones run from the wrist to each tip, scalloped skin spans between them.
function batWing(T, s, root, wrist, tips, skin, bone, r = 0.03) {
  const g = new T.Group();
  const P = p => new T.Vector3(p.x * s, p.y, p.z);
  const R = P(root), W = P(wrist), ts = tips.map(P), rim = [...ts, R], v = [];
  const tri = (...p) => p.forEach(q => v.push(q.x, q.y, q.z));
  rim.slice(0, -1).forEach((a, i) => {
    const b = rim[i + 1], m = mid(a, b).lerp(W, 0.2);
    tri(W, a, m); tri(W, m, b);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  geo.computeVertexNormals();
  g.add(new T.Mesh(geo, skin));
  g.add(tapered(T, [R, mid(R, W).add(new T.Vector3(0, 0.1, -0.05)), W], [r * 1.7, r * 1.3, r], bone, 8));
  ts.forEach(t => g.add(tapered(T, [W, mid(W, t), t], [r * 0.85, r * 0.5, 0.006], bone, 6)));
  return g;
}
const fan = (T, W, n, L, a0, a1, back = 0.2) => Array.from({ length: n }, (_, i) => {
  const a = a0 + (a1 - a0) * i / (n - 1), l = L * (1 - 0.3 * (i / (n - 1)) ** 2);
  return new T.Vector3(W.x + Math.cos(a) * l, W.y + Math.sin(a) * l, W.z - back * l);
});

// Digitigrade leg: thigh, shin down to the heel, then a clawed foot.
function leg(ctx, m, claw, hip, knee, heel, toe, [r1, r2, r3]) {
  const { THREE: T, limb, V } = ctx, g = new T.Group();
  g.add(limb(hip, knee, r1, r2, m), limb(knee, heel, r2, r3 * 0.8, m), limb(heel, toe, r3, r3 * 0.7, m));
  g.add(smooth(T, r2 * 1.05, r2 * 1.05, r2 * 1.05, m, knee));
  for (let i = -1; i <= 1; i++) {
    const t = toe.clone().add(V(i * r3 * 0.9, 0, 0));
    g.add(spike(T, t.clone().add(V(0, r3 * 0.2, -0.01)), t.clone().add(V(i * 0.02, -0.03, 0.14)), r3 * 0.42, claw));
  }
  return g;
}

// ---- Asmodeus, Baalzebul, Dispater and Geryon: the archdevils share a robed or coiled upper body ----
function buildArch(ctx) {
  const { THREE: T, V, mat, flat, limb, spec } = ctx, k = spec.arch;
  const g = new T.Group(), robed = k !== 'geryon';
  const skin = mat(spec.color, 'skin', { roughness: 0.55 });
  const cloth = mat(spec.cloth, k === 'baalzebul' ? 'scale' : 'skin', { roughness: 0.8 });
  const trim = flat(spec.trim, { roughness: 0.4, metalness: 0.5 });
  const dark = flat(0x16100e, { roughness: 0.4 }), ivory = flat(0xe4dcc4, { roughness: 0.45 });
  const wingMat = mat(k === 'geryon' ? 0xb89a80 : 0x6a3a2c, 'skin', { side: T.DoubleSide, roughness: 0.7 });
  const bone = flat(k === 'geryon' ? 0x6a5a48 : 0x3a2820, { roughness: 0.6 });
  const white = mat(0xf0e8d8, 'fur');

  const robes = {
    asmodeus: [[0.6, 0], [0.58, 0.1], [0.45, 0.7], [0.3, 1.2], [0.34, 1.4], [0.3, 1.6], [0.12, 1.7]],
    baalzebul: [[0.6, 0], [0.58, 0.1], [0.5, 0.6], [0.42, 1.1], [0.46, 1.35], [0.36, 1.55], [0.14, 1.65]],
    dispater: [[0.52, 0], [0.5, 0.1], [0.36, 0.8], [0.27, 1.15], [0.3, 1.4], [0.27, 1.55], [0.11, 1.65]]
  };
  const lathe = (pts, f = 1, a0 = 0, a1 = Math.PI * 2, m = cloth) => {
    const mesh = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r * f, y)), 40, a0, a1), m);
    mesh.scale.z = 0.78;
    return mesh;
  };

  let neckY = 1.7;
  if (robed) {
    g.add(lathe(robes[k]));
    g.add(smooth(T, k === 'baalzebul' ? 0.46 : 0.36, 0.17, 0.22, cloth, V(0, 1.5, 0)));
    if (k === 'asmodeus') {
      g.add(lathe(robes[k].slice(2, 5), 1.012, -0.14, 0.28, trim));
      g.add(tapered(T, [V(-0.22, 1.62, 0.2), V(0, 1.3, 0.3), V(0.22, 1.62, 0.2)], [0.014, 0.014, 0.014], trim, 6));
      g.add(smooth(T, 0.075, 0.075, 0.03, trim, V(0, 1.27, 0.3)));
      g.add(smooth(T, 0.055, 0.055, 0.02, dark, V(0, 1.27, 0.325)));
      g.add(smooth(T, 0.38, 0.1, 0.13, dark, V(0, 1.6, -0.05)));
    } else if (k === 'dispater') {
      for (const a of [-0.3, 0, 0.3]) g.add(lathe(robes[k].slice(0, 5), 1.014, a - 0.055, 0.11, trim));
      g.add(new T.Mesh(new T.CylinderGeometry(0.42, 0.2, 0.6, 28, 1, true, 0.9, Math.PI * 2 - 1.8), flat(0x7a7a84, { side: T.DoubleSide, metalness: 0.5, roughness: 0.4 })).translateY(1.85));
    } else {
      for (const s of [-1, 1]) g.add(smooth(T, 0.22, 0.2, 0.25, mat(0x2a2a22, 'fur'), V(s * 0.38, 1.55, 0.02)));
    }
  } else {
    const pts = [V(0, 0.95, 0), V(0, 0.55, 0.05), V(0.05, 0.3, 0.3), V(0.5, 0.26, 0.6), V(0.95, 0.24, 0.25),
      V(0.7, 0.22, -0.4), V(0, 0.2, -0.65), V(-0.8, 0.2, -0.3), V(-0.7, 0.18, 0.5), V(-0.1, 0.16, 1.0), V(0.7, 0.12, 1.1), V(1.3, 0.08, 0.6)];
    g.add(tapered(T, pts, [0.3, 0.32, 0.32, 0.3, 0.28, 0.26, 0.23, 0.2, 0.16, 0.11, 0.06, 0.012], mat(0xece4d4, 'skin', { roughness: 0.5 }), 20));
    g.add(smooth(T, 0.34, 0.36, 0.28, white, V(0, 1.1, 0)));
    g.add(smooth(T, 0.4, 0.3, 0.32, white, V(0, 1.38, 0.02)));
    for (const s of [-1, 1]) g.add(smooth(T, 0.22, 0.17, 0.24, white, V(s * 0.38, 1.42, 0)));
    neckY = 1.62;
  }

  const head = new T.Group();
  head.position.set(0, neckY + 0.15, 0.03);
  g.add(head);
  g.add(smooth(T, 0.09, 0.14, 0.09, skin, V(0, neckY - 0.02, 0)));
  const eyeCol = flat(0xfff0a0, { roughness: 0.2 });
  if (k === 'baalzebul') {
    head.position.set(0, neckY + 0.13, 0.12);
    head.add(smooth(T, 0.2, 0.25, 0.2, skin, V(0, 0, 0)));
    head.add(smooth(T, 0.12, 0.17, 0.1, mat(0x7a8058, 'skin'), V(0, -0.14, 0.14)));
    for (const s of [-1, 1]) {
      head.add(smooth(T, 0.115, 0.14, 0.1, mat(0x2a2a18, 'scale', { roughness: 0.3 }), V(s * 0.13, 0.07, 0.12)));
      head.add(spike(T, V(s * 0.06, -0.2, 0.2), V(s * 0.05, -0.34, 0.2), 0.025, dark));
      head.add(horn(T, V(s * 0.17, 0.17, 0), V(s * 0.46, 0.4, 0.05), 0.045, ivory, V(s * 0.08, -0.12, 0.05)));
      head.add(horn(T, V(s * 0.46, 0.4, 0.05), V(s * 0.4, 0.52, 0.08), 0.02, ivory, V(0, 0, 0)));
    }
    head.add(smooth(T, 0.1, 0.03, 0.04, dark, V(0, -0.22, 0.2)));
  } else {
    head.add(smooth(T, 0.17, 0.22, 0.18, skin, V(0, 0, 0)));
    head.add(smooth(T, 0.13, 0.12, 0.15, skin, V(0, -0.16, 0.06)));
    head.add(spike(T, V(0, 0.03, 0.17), V(0, -0.1, 0.3), 0.04, skin));
    for (const s of [-1, 1]) {
      head.add(smooth(T, 0.04, 0.025, 0.03, eyeCol, V(s * 0.075, 0.05, 0.15)));
      head.add(smooth(T, 0.012, 0.012, 0.012, dark, V(s * 0.075, 0.05, 0.18)));
      head.add(tapered(T, [V(s * 0.03, 0.1, 0.17), V(s * 0.08, 0.1, 0.17), V(s * 0.13, 0.07, 0.13)], [0.014, 0.014, 0.01], dark, 6));
      head.add(spike(T, V(s * 0.16, 0.02, 0), V(s * 0.3, 0.14, -0.05), 0.04, skin));
    }
    head.add(tapered(T, [V(0, -0.2, 0.15), V(0, -0.36, 0.2), V(0, -0.5, 0.18)], [0.1, 0.07, 0.01], k === 'geryon' ? skin : dark, 8));
    if (k === 'asmodeus') {
      head.add(smooth(T, 0.19, 0.12, 0.2, dark, V(0, 0.15, -0.03)));
      for (const s of [-1, 1]) {
        head.add(smooth(T, 0.05, 0.16, 0.08, dark, V(s * 0.17, -0.04, 0.03)));
        head.add(horn(T, V(s * 0.1, 0.2, 0.04), V(s * 0.16, 0.42, 0), 0.04, ivory, V(s * 0.03, 0, 0)));
      }
    } else if (k === 'dispater') {
      for (const s of [-1, 1]) head.add(horn(T, V(s * 0.1, 0.2, 0.02), V(s * 0.16, 0.36, -0.12), 0.035, dark, V(s * 0.04, 0, 0)));
      head.add(smooth(T, 0.17, 0.08, 0.19, dark, V(0, 0.19, -0.02)));
    } else {
      head.add(smooth(T, 0.19, 0.13, 0.2, white, V(0, 0.15, -0.02)));
      for (let i = 0; i < 9; i++) {
        const a = -1.1 + i * 0.28;
        head.add(spike(T, V(Math.sin(a) * 0.15, 0.2, -0.02 + Math.cos(a) * 0.1), V(Math.sin(a) * 0.22, 0.42 - Math.abs(a) * 0.05, -0.04), 0.035, white));
      }
    }
  }

  const sl = mat(spec.cloth, k === 'baalzebul' ? 'scale' : 'skin', { roughness: 0.8 });
  const hand = (p, r = 0.075) => {
    g.add(smooth(T, r, r * 0.95, r * 1.1, skin, p));
    for (let i = -1; i <= 1; i++) g.add(tapered(T, [p.clone().add(V(i * 0.03, -0.04, 0.05)), p.clone().add(V(i * 0.035, -0.12, 0.07)), p.clone().add(V(i * 0.035, -0.17, 0.05))], [0.02, 0.016, 0.006], skin, 6));
  };
  const arm = (a, b, c, wide = 0.1) => {
    g.add(limb(a, b, wide, wide * 0.85, sl), limb(b, c, wide * 0.9, 0.07, sl));
    g.add(smooth(T, wide * 0.95, wide * 0.95, wide * 0.95, sl, b));
    hand(c);
  };
  const staff = (x, z, top) => {
    g.add(limb(V(x, 0, z), V(x, 2.15, z), 0.03, 0.03, flat(0x2a2018, { roughness: 0.4, metalness: 0.3 })));
    top(V(x, 2.15, z));
  };
  if (k === 'asmodeus') {
    arm(V(0.36, 1.5, 0), V(0.52, 1.2, 0.1), V(0.62, 1.12, 0.2));
    arm(V(-0.36, 1.5, 0), V(-0.48, 1.15, 0.1), V(-0.42, 0.9, 0.28));
    staff(0.62, 0.24, p => {
      g.add(smooth(T, 0.05, 0.05, 0.05, trim, p.clone().add(V(0, 0.02, 0))));
      g.add(smooth(T, 0.1, 0.13, 0.1, flat(0xa02838, { roughness: 0.2, metalness: 0.2 }), p.clone().add(V(0, 0.13, 0))));
      g.add(smooth(T, 0.07, 0.09, 0.07, ivory, p.clone().add(V(0, 0.3, 0))));
      g.add(spike(T, p.clone().add(V(0, 0.36, 0)), p.clone().add(V(0, 0.46, 0)), 0.03, trim));
    });
  } else if (k === 'baalzebul') {
    arm(V(0.38, 1.5, 0.05), V(0.46, 1.2, 0.2), V(-0.18, 1.3, 0.42), 0.13);
    arm(V(-0.38, 1.5, 0.05), V(-0.46, 1.15, 0.26), V(0.2, 1.2, 0.5), 0.13);
    g.add(limb(V(0.46, 1.2, 0.2), V(-0.18, 1.3, 0.42), 0.12, 0.1, sl));
  } else if (k === 'dispater') {
    arm(V(0.34, 1.5, 0), V(0.46, 1.2, 0.1), V(0.4, 1.0, 0.3));
    g.add(limb(V(0.1, 0.95, 0.42), V(0.5, 0.78, 0.3), 0.025, 0.02, flat(0x6a6a72, { metalness: 0.6 })));
    arm(V(-0.34, 1.5, 0), V(-0.5, 1.25, 0.15), V(-0.62, 1.1, 0.3));
    staff(-0.62, 0.3, p => {
      g.add(smooth(T, 0.1, 0.12, 0.1, ivory, p.clone().add(V(0, 0.1, 0))));
      for (const s of [-1, 1]) g.add(horn(T, p.clone().add(V(s * 0.05, 0.18, 0)), p.clone().add(V(s * 0.12, 0.34, 0)), 0.025, ivory, V(s * 0.02, 0, 0)));
    });
    for (const s of [-1, 1]) {
      g.add(smooth(T, 0.1, 0.05, 0.16, dark, V(s * 0.18, 0.05, 0.4)));
      g.add(batWing(T, s, V(0.2, 1.5, -0.2), V(0.55, 2.0, -0.25), fan(T, V(0.55, 2.0, -0.25), 5, 0.75, 1.3, -0.5), wingMat, bone, 0.025));
    }
    g.add(tapered(T, [V(0, 0.3, -0.45), V(0.3, 0.12, -0.6), V(0.5, 0.1, -0.2), V(0.4, 0.06, 0.2)], [0.05, 0.035, 0.025, 0.008], skin, 8));
  } else {
    arm(V(0.38, 1.42, 0.05), V(0.55, 1.4, 0.3), V(0.16, 1.7, 0.4), 0.11);
    arm(V(-0.38, 1.42, 0.05), V(-0.5, 1.15, 0.25), V(-0.3, 0.95, 0.5), 0.11);
    g.add(horn(T, V(0.22, 1.66, 0.4), V(0.2, 1.98, 0.28), 0.1, ivory, V(0.1, 0.04, 0.1)));
    g.add(new T.Mesh(new T.TorusGeometry(0.1, 0.012, 6, 16), trim).translateX(0.2).translateY(1.7).translateZ(0.38).rotateX(1.3));
    g.add(batWing(T, 1, V(0.2, 1.5, -0.25), V(0.65, 2.1, -0.3), fan(T, V(0.65, 2.1, -0.3), 5, 0.9, 1.2, 2.4, -0.2), wingMat, bone, 0.028));
    g.add(batWing(T, -1, V(0.2, 1.5, -0.25), V(0.7, 1.9, -0.3), fan(T, V(0.7, 1.9, -0.3), 5, 0.8, 0.5, 1.7, -0.2), wingMat, bone, 0.028));
  }

  const phase = Math.random() * 6;
  g.userData.tick = t => {
    head.rotation.y = 0.12 * Math.sin(t * 0.7 + phase);
    g.position.y = k === 'geryon' ? 0.03 * Math.sin(t * 1.4 + phase) : 0;
  };
  return g;
}

// ---- Barbed devil (hamatula): crouching, spiked, with a handful of flame ----
function buildBarbed(ctx) {
  const { THREE: T, V, mat, flat, limb, spec } = ctx;
  const g = new T.Group(), body = new T.Group();
  g.add(body);
  const skin = mat(spec.color, 'skin', { roughness: 0.6 }), pale = mat(0xc09478, 'skin');
  const bone = flat(0xe6dcc0, { roughness: 0.4 }), dark = flat(0x120c0a), claw = flat(0x2a1c18, { roughness: 0.35 });
  body.add(smooth(T, 0.4, 0.46, 0.34, skin, V(0, 1.05, -0.05), { x: -0.5 }));
  body.add(smooth(T, 0.3, 0.34, 0.14, pale, V(0, 1.0, 0.18), { x: -0.5 }));
  body.add(smooth(T, 0.36, 0.3, 0.3, skin, V(0, 0.72, -0.1)));
  for (let i = 0; i < 12; i++) {
    const u = i / 11, y = 1.45 - u * 0.65, z = -0.3 + u * 0.12;
    for (const x of [-0.12, 0.12, 0]) body.add(spike(T, V(x * (1 + u * 0.4), y - 0.05, z), V(x * 1.4, y + 0.1, z - 0.2 - 0.05 * (1 - u)), 0.035 - u * 0.01, bone));
  }
  const head = new T.Group();
  head.position.set(0, 1.5, 0.42);
  body.add(head);
  head.add(smooth(T, 0.2, 0.19, 0.22, skin, V(0, 0, 0)));
  head.add(smooth(T, 0.15, 0.1, 0.17, pale, V(0, -0.1, 0.12)));
  head.add(spike(T, V(0, -0.02, 0.2), V(0, -0.08, 0.36), 0.06, skin));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.05, 0.035, 0.04, flat(0xffd040, { emissive: 0x803000 }), V(s * 0.09, 0.06, 0.17)));
    head.add(horn(T, V(s * 0.09, 0.15, 0.12), V(s * 0.1, 0.3, 0.42), 0.04, bone, V(0, 0.1, 0.05)));
    head.add(spike(T, V(s * 0.13, 0.1, -0.02), V(s * 0.26, 0.4, -0.15), 0.08, skin));
    head.add(spike(T, V(s * 0.05, -0.15, 0.24), V(s * 0.05, -0.28, 0.26), 0.018, bone));
  }
  head.add(smooth(T, 0.1, 0.02, 0.03, dark, V(0, -0.13, 0.27)));
  const armPts = s => ({ sh: V(s * 0.42, 1.28, 0.08), el: V(s * 0.62, 0.95, 0.25), wr: V(s * 0.3, 0.9, 0.62) });
  for (const s of [-1, 1]) {
    const { sh, el, wr } = armPts(s);
    body.add(smooth(T, 0.16, 0.16, 0.16, skin, sh));
    body.add(limb(sh, el, 0.14, 0.11, skin), limb(el, wr, 0.11, 0.08, skin));
    body.add(smooth(T, 0.1, 0.1, 0.1, skin, el));
    body.add(smooth(T, 0.09, 0.08, 0.1, skin, wr));
    for (let i = -1; i <= 1; i++) body.add(spike(T, wr.clone().add(V(i * 0.035, 0, 0.07)), wr.clone().add(V(i * 0.045, 0.1, 0.18)), 0.022, claw));
    for (let i = 0; i < 3; i++) {
      const p = mid(el, wr, 0.2 + i * 0.3).add(V(s * 0.05, 0.07, 0));
      body.add(spike(T, p, p.clone().add(V(s * 0.1, 0.13, -0.04)), 0.028, bone));
    }
    body.add(leg(ctx, skin, claw, V(s * 0.28, 0.75, -0.1), V(s * 0.45, 0.62, 0.38), V(s * 0.36, 0.2, 0.05), V(s * 0.34, 0.04, 0.4), [0.16, 0.11, 0.07]));
  }
  const flame = new T.Group();
  flame.position.copy(armPts(-1).wr).add(V(0, 0.2, 0.1));
  const fm = flat(0xff8a1a, { emissive: 0xff5a00, emissiveIntensity: 1.2, roughness: 0.5 });
  for (const [x, h, r] of [[0, 0.32, 0.07], [0.07, 0.22, 0.05], [-0.07, 0.24, 0.05]]) flame.add(spike(T, V(x, 0, 0), V(x * 0.6, h, 0), r, fm));
  body.add(flame);
  const tailPts = [V(0, 0.6, -0.35), V(0, 0.3, -0.75), V(0.35, 0.15, -1.0), V(0.7, 0.28, -0.8), V(0.9, 0.5, -0.45)];
  body.add(tapered(T, tailPts, [0.13, 0.1, 0.07, 0.045, 0.012], skin, 10));
  const tailCurve = new T.CatmullRomCurve3(tailPts);
  [0.1, 0.3, 0.5, 0.7, 0.9].forEach((u, i) => {
    const c = tailCurve.getPointAt(u);
    body.add(spike(T, c, c.clone().add(V(0, 0.2, 0.05)), 0.03, bone));
    body.add(spike(T, c, c.clone().add(V(0.1 * (i % 2 ? 1 : -1), -0.04, -0.12)), 0.026, bone));
  });
  const phase = Math.random() * 6;
  g.userData.tick = t => {
    body.position.y = 0.015 * Math.sin(t * 1.6 + phase);
    head.rotation.y = 0.15 * Math.sin(t * 0.8 + phase);
    flame.scale.y = 1 + 0.2 * Math.sin(t * 9 + phase);
  };
  return g;
}

// ---- Bone devil: skeletal, skull face, insect wings, scorpion tail, hooked fauchard ----
function buildBone(ctx) {
  const { THREE: T, V, mat, flat, limb, spec } = ctx;
  const g = new T.Group(), body = new T.Group();
  g.add(body);
  const bone = mat(spec.color, 'bone', { roughness: 0.55 });
  const dark = flat(0x1a1410, { roughness: 0.5 }), eye = flat(0xf4f0e0, { roughness: 0.2 });
  const steel = flat(0x9a9a9a, { metalness: 0.7, roughness: 0.3 });
  body.add(smooth(T, 0.2, 0.24, 0.14, bone, V(0, 1.1, 0), { x: -0.3 }));
  for (let i = 0; i < 6; i++) {
    const rib = new T.Mesh(new T.TorusGeometry(0.2 - i * 0.012, 0.018, 6, 18), bone);
    rib.position.set(0, 1.32 - i * 0.075, 0);
    rib.rotation.x = Math.PI / 2 - 0.3;
    body.add(rib);
  }
  body.add(tapered(T, [V(0, 0.55, -0.1), V(0, 1.0, -0.17), V(0, 1.4, -0.1)], [0.05, 0.04, 0.045], bone, 8));
  body.add(smooth(T, 0.22, 0.1, 0.16, bone, V(0, 0.62, 0)));
  const head = new T.Group();
  head.position.set(0, 1.6, 0.14);
  body.add(head);
  head.add(smooth(T, 0.17, 0.2, 0.18, bone, V(0, 0.03, 0)));
  head.add(smooth(T, 0.11, 0.09, 0.12, bone, V(0, -0.13, 0.1)));
  head.add(smooth(T, 0.075, 0.04, 0.03, dark, V(0, -0.17, 0.2)));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.075, 0.08, 0.06, dark, V(s * 0.08, 0.05, 0.15)));
    head.add(smooth(T, 0.052, 0.055, 0.05, eye, V(s * 0.08, 0.05, 0.17)));
    head.add(smooth(T, 0.022, 0.022, 0.02, dark, V(s * 0.08, 0.05, 0.215)));
    head.add(smooth(T, 0.012, 0.03, 0.02, dark, V(s * 0.02, -0.04, 0.2)));
  }
  for (const s of [-1, 1]) {
    const sh = V(s * 0.24, 1.35, 0), el = V(s * 0.38, 1.05, 0.25), wr = s > 0 ? V(0.4, 1.35, 0.5) : V(-0.1, 1.0, 0.45);
    body.add(limb(sh, el, 0.05, 0.04, bone), limb(el, wr, 0.04, 0.03, bone));
    body.add(smooth(T, 0.055, 0.055, 0.055, bone, el), smooth(T, 0.07, 0.05, 0.08, bone, wr));
    for (let i = -1; i <= 1; i++) body.add(spike(T, wr.clone().add(V(i * 0.025, 0, 0.05)), wr.clone().add(V(i * 0.03, -0.02, 0.17)), 0.013, dark));
    body.add(leg(ctx, bone, dark, V(s * 0.14, 0.62, 0), V(s * 0.3, 0.55, 0.38), V(s * 0.24, 0.16, 0.1), V(s * 0.24, 0.03, 0.4), [0.065, 0.05, 0.04]));
  }
  body.add(tapered(T, [V(0.6, 0.1, 0.5), V(0.5, 0.8, 0.5), V(0.4, 1.35, 0.5), V(0.38, 2.1, 0.45)], [0.028, 0.028, 0.026, 0.02], flat(0x3a2c20), 8));
  body.add(tapered(T, [V(0.38, 2.1, 0.45), V(0.5, 2.3, 0.45), V(0.52, 2.55, 0.45), V(0.3, 2.45, 0.45), V(0.28, 2.3, 0.45)], [0.05, 0.05, 0.04, 0.02, 0.006], steel, 6));
  body.add(spike(T, V(0.4, 2.0, 0.45), V(0.12, 2.0, 0.45), 0.03, steel));
  const tailPts = [V(0, 0.6, -0.12), V(0, 0.45, -0.55), V(0, 0.9, -0.85), V(0, 1.5, -0.8), V(0, 1.95, -0.5), V(0, 2.05, -0.1), V(0, 1.85, 0.1)];
  body.add(tapered(T, tailPts, [0.07, 0.06, 0.06, 0.055, 0.05, 0.075, 0.045], bone, 10));
  body.add(spike(T, V(0, 1.85, 0.1), V(0, 1.55, 0.2), 0.04, steel));
  const wingMat = flat(0x5a4a38, { side: T.DoubleSide, transparent: true, opacity: 0.8, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const a = V(s * 0.1, 1.45, -0.2);
    for (const [len, ang, width] of [[1.2, 0.9, 0.16], [1.0, 0.35, 0.14], [0.7, -0.1, 0.1]]) {
      const tip = a.clone().add(V(s * Math.cos(ang) * len, Math.sin(ang) * len, -0.15 * len));
      body.add(tapered(T, [a, mid(a, tip), tip], [0.02, 0.014, 0.004], dark, 6));
      const mem = smooth(T, len * 0.5, width, 0.006, wingMat, mid(a, tip).add(V(0, 0, -0.01)));
      mem.lookAt(tip.clone().add(V(0, 0, -0.01)));
      mem.rotation.set(0, 0, s * ang);
      body.add(mem);
    }
  }
  const phase = Math.random() * 6;
  g.userData.tick = t => { head.rotation.y = 0.2 * Math.sin(t * 0.9 + phase); body.position.y = 0.012 * Math.sin(t * 1.5 + phase); };
  return g;
}

// ---- Erinyes: winged woman, hovering and leaning into a dive ----
function buildErinyes(ctx) {
  const { THREE: T, V, mat, flat, limb, spec } = ctx;
  const g = new T.Group(), body = new T.Group();
  g.add(body);
  const skin = mat(spec.color, 'skin', { roughness: 0.5 }), hair = mat(0x6a4426, 'fur');
  const feather = flat(0xf2eee6, { roughness: 0.6, emissive: 0x4a4a46 }), dark = flat(0x2a1a14, { roughness: 0.4 });
  body.add(smooth(T, 0.2, 0.3, 0.14, skin, V(0, 1.15, 0)));
  body.add(smooth(T, 0.17, 0.12, 0.13, skin, V(0, 0.85, 0)));
  body.add(smooth(T, 0.22, 0.18, 0.16, skin, V(0, 0.68, 0)));
  for (const s of [-1, 1]) body.add(smooth(T, 0.075, 0.075, 0.07, skin, V(s * 0.09, 1.25, 0.1)));
  body.add(limb(V(0, 1.4, 0), V(0, 1.55, 0.04), 0.06, 0.05, skin));
  const head = new T.Group();
  head.position.set(0, 1.7, 0.05);
  body.add(head);
  head.add(smooth(T, 0.115, 0.14, 0.12, skin, V(0, 0, 0)));
  head.add(smooth(T, 0.125, 0.12, 0.125, hair, V(0, 0.05, -0.03)));
  head.add(smooth(T, 0.025, 0.018, 0.02, skin, V(0, -0.02, 0.12)));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.022, 0.014, 0.01, dark, V(s * 0.05, 0.03, 0.11)));
    head.add(tapered(T, [V(s * 0.1, 0.1, -0.02), V(s * 0.16, -0.2, -0.06), V(s * 0.2, -0.55, -0.12)], [0.03, 0.04, 0.012], hair, 8));
  }
  head.add(tapered(T, [V(0, 0.08, -0.1), V(0, -0.2, -0.17), V(0, -0.6, -0.2), V(0.03, -0.85, -0.15)], [0.08, 0.1, 0.09, 0.01], hair, 10));
  const arm = (sh, el, wr) => {
    body.add(smooth(T, 0.06, 0.06, 0.06, skin, sh), limb(sh, el, 0.055, 0.045, skin), limb(el, wr, 0.045, 0.032, skin));
    body.add(smooth(T, 0.035, 0.04, 0.045, skin, wr));
  };
  arm(V(0.22, 1.42, 0), V(0.3, 1.2, 0.12), V(0.12, 1.02, 0.18));
  arm(V(-0.22, 1.42, 0), V(-0.34, 1.25, 0.18), V(-0.4, 1.0, 0.35));
  for (const [s, k] of [[-1, 0], [1, 1]]) {
    const hip = V(s * 0.1, 0.62, 0), knee = V(s * 0.12, 0.25 - k * 0.1, -0.1 - k * 0.1), foot = V(s * 0.1, -0.15 - k * 0.1, -0.5 - k * 0.2);
    body.add(limb(hip, knee, 0.095, 0.06, skin), limb(knee, foot, 0.06, 0.035, skin));
    body.add(smooth(T, 0.04, 0.03, 0.08, skin, foot.clone().add(V(0, -0.03, 0.05))));
  }
  const wings = [-1, 1].map(s => {
    const w = new T.Group();
    w.position.set(s * 0.1, 1.38, -0.12);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 9 - row * 2; i++) {
        const a = 0.55 + i * 0.16 + row * 0.25, len = 1.35 - row * 0.28 - i * 0.03;
        w.add(smooth(T, 0.075 - row * 0.01, len / 2, 0.012, feather, V(Math.sin(a) * s * len / 2, Math.cos(a) * len / 2 * 0.95, -0.02 * i - row * 0.02), { z: -s * a }));
      }
    }
    body.add(w);
    return w;
  });
  body.rotation.x = 0.5;
  body.position.y = 0.25;
  const phase = Math.random() * 6;
  g.userData.tick = t => {
    wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * 0.12 * Math.sin(t * 2.4 + phase); });
    head.rotation.z = 0.06 * Math.sin(t + phase);
  };
  return g;
}

// ---- Horned devil: crouched scaly brute with huge wings, frilled horns and a trident ----
function buildHorned(ctx) {
  const { THREE: T, V, mat, flat, limb, spec } = ctx;
  const g = new T.Group(), body = new T.Group();
  g.add(body);
  const skin = mat(spec.color, 'scale', { roughness: 0.5 }), pale = mat(0xb89a78, 'scale');
  const bone = flat(0xe0d6b8, { roughness: 0.4 }), dark = flat(0x1a1210), steel = flat(0x4a4a50, { metalness: 0.7, roughness: 0.35 });
  const wingMat = mat(0x6a4a3a, 'skin', { side: T.DoubleSide, roughness: 0.7 });
  body.add(smooth(T, 0.42, 0.48, 0.34, skin, V(0, 0.95, -0.05), { x: -0.3 }));
  body.add(smooth(T, 0.32, 0.36, 0.15, pale, V(0, 0.9, 0.2), { x: -0.3 }));
  body.add(smooth(T, 0.38, 0.28, 0.3, skin, V(0, 0.55, 0)));
  const head = new T.Group();
  head.position.set(0, 1.45, 0.35);
  body.add(head);
  head.add(smooth(T, 0.28, 0.22, 0.25, skin, V(0, 0, 0)));
  head.add(smooth(T, 0.2, 0.1, 0.16, pale, V(0, -0.14, 0.14)));
  head.add(smooth(T, 0.12, 0.03, 0.04, dark, V(0, -0.16, 0.28)));
  head.add(spike(T, V(0, 0, 0.22), V(0, -0.06, 0.38), 0.06, skin));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.055, 0.04, 0.04, flat(0xffc030, { emissive: 0x703000 }), V(s * 0.12, 0.07, 0.2)));
    head.add(smooth(T, 0.1, 0.07, 0.04, dark, V(s * 0.12, 0.13, 0.2), { z: -s * 0.4 }));
    head.add(horn(T, V(s * 0.12, 0.17, 0.1), V(s * 0.18, 0.42, 0.18), 0.05, bone, V(s * 0.03, 0.05, 0.1)));
    head.add(smooth(T, 0.04, 0.22, 0.2, mat(0x8a6a50, 'skin', { side: T.DoubleSide }), V(s * 0.2, 0.24, -0.08), { z: -s * 0.35 }));
    head.add(spike(T, V(s * 0.28, 0.05, -0.02), V(s * 0.46, 0.08, -0.1), 0.07, skin));
    for (const x of [-0.05, 0.05]) head.add(spike(T, V(s * 0.1 + x, -0.18, 0.27), V(s * 0.1 + x, -0.28, 0.27), 0.016, bone));
  }
  for (const s of [-1, 1]) {
    const sh = V(s * 0.46, 1.15, 0.1), el = V(s * 0.6, 0.8, 0.3), wr = V(s * (s > 0 ? 0.28 : 0.4), 0.8, 0.62);
    body.add(smooth(T, 0.16, 0.16, 0.16, skin, sh), limb(sh, el, 0.14, 0.11, skin), limb(el, wr, 0.11, 0.08, skin));
    body.add(smooth(T, 0.1, 0.1, 0.1, skin, el), smooth(T, 0.09, 0.09, 0.1, skin, wr));
    for (let i = -1; i <= 1; i++) body.add(spike(T, wr.clone().add(V(i * 0.035, 0, 0.07)), wr.clone().add(V(i * 0.04, -0.03, 0.18)), 0.022, dark));
    body.add(leg(ctx, skin, dark, V(s * 0.3, 0.6, -0.05), V(s * 0.5, 0.5, 0.35), V(s * 0.38, 0.18, 0.02), V(s * 0.36, 0.04, 0.4), [0.17, 0.12, 0.08]));
    body.add(batWing(T, s, V(0.25, 1.3, -0.3), V(0.85, 2.0, -0.4), fan(T, V(0.85, 2.0, -0.4), 5, 1.4, 1.0, 2.3, -0.25), wingMat, mat(0x4a3228, 'skin'), 0.035));
  }
  const tx = 0.28, tz = 0.62, tip = V(tx + 0.05, 2.1, tz - 0.02);
  body.add(limb(V(tx - 0.12, 0, tz + 0.25), tip, 0.03, 0.03, flat(0x3a2c20)));
  for (const s of [-1, 0, 1]) body.add(spike(T, tip.clone().add(V(s * 0.12, 0.15, 0)), tip.clone().add(V(s * 0.14, s ? 0.55 : 0.65, 0)), 0.03, steel));
  body.add(tapered(T, [tip.clone().add(V(-0.12, 0.15, 0)), tip.clone().add(V(0, 0.08, 0)), tip.clone().add(V(0.12, 0.15, 0))], [0.02, 0.02, 0.02], steel, 6));
  const tailPts = [V(0, 0.4, -0.3), V(0, 0.15, -0.8), V(-0.4, 0.12, -1.1), V(-0.8, 0.3, -0.9), V(-0.9, 0.55, -0.55)];
  body.add(tapered(T, tailPts, [0.14, 0.1, 0.07, 0.045, 0.012], skin, 10));
  body.add(spike(T, V(-0.9, 0.55, -0.55), V(-0.88, 0.75, -0.3), 0.045, bone));
  const phase = Math.random() * 6;
  g.userData.tick = t => { head.rotation.y = 0.12 * Math.sin(t * 0.8 + phase); body.position.y = 0.015 * Math.sin(t * 1.5 + phase); };
  return g;
}

// ---- Ice devil: pale, frog-faced, bug-eyed, with a bulbous belly and a spiked tail ----
function buildIce(ctx) {
  const { THREE: T, V, mat, flat, limb, spec } = ctx;
  const g = new T.Group(), body = new T.Group();
  g.add(body);
  const skin = mat(spec.color, 'skin', { roughness: 0.4 }), belly = mat(0xe4eef4, 'skin', { roughness: 0.4 });
  const ice = flat(0xd8ecf8, { roughness: 0.2, metalness: 0.1 }), dark = flat(0x1a2430), eyeM = mat(0x405a40, 'scale', { roughness: 0.25 });
  const steel = flat(0xb8c4d0, { metalness: 0.7, roughness: 0.3 });
  body.add(smooth(T, 0.36, 0.45, 0.32, skin, V(0, 1.3, -0.02)));
  body.add(smooth(T, 0.4, 0.5, 0.36, belly, V(0, 0.95, 0.06)));
  body.add(smooth(T, 0.27, 0.28, 0.14, belly, V(0, 1.2, 0.3)));
  const head = new T.Group();
  head.position.set(0, 1.85, 0.12);
  body.add(head);
  head.add(smooth(T, 0.19, 0.2, 0.2, skin, V(0, 0, 0)));
  head.add(smooth(T, 0.11, 0.22, 0.12, belly, V(0, -0.13, 0.1)));
  head.add(spike(T, V(0, 0, 0.1), V(0, 0.3, 0.1), 0.08, skin));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.115, 0.1, 0.115, eyeM, V(s * 0.16, 0.1, 0.1)));
    head.add(horn(T, V(s * 0.08, 0.2, 0.02), V(s * 0.2, 0.5, -0.1), 0.045, ice, V(0, 0.05, 0.05)));
    head.add(spike(T, V(s * 0.16, 0, -0.05), V(s * 0.35, -0.12, -0.15), 0.05, skin));
    head.add(spike(T, V(s * 0.07, -0.28, 0.12), V(s * 0.08, -0.4, 0.17), 0.02, ice));
  }
  head.add(smooth(T, 0.07, 0.015, 0.03, dark, V(0, -0.22, 0.17)));
  for (const s of [-1, 1]) {
    const sh = V(s * 0.38, 1.6, 0), el = s > 0 ? V(0.5, 1.25, 0.12) : V(-0.1, 1.2, 0.32), wr = s > 0 ? V(0.4, 1.0, 0.52) : V(0.33, 1.52, 0.5);
    body.add(limb(sh, el, 0.08, 0.06, skin), limb(el, wr, 0.06, 0.05, skin));
    body.add(smooth(T, 0.075, 0.075, 0.075, skin, sh), smooth(T, 0.06, 0.06, 0.06, skin, el), smooth(T, 0.07, 0.06, 0.08, skin, wr));
    for (let i = -1; i <= 1; i++) body.add(spike(T, wr.clone().add(V(i * 0.03, 0, 0.05)), wr.clone().add(V(i * 0.035, -0.03, 0.16)), 0.016, dark));
    body.add(leg(ctx, skin, dark, V(s * 0.25, 0.7, 0), V(s * 0.45, 0.5, 0.3), V(s * 0.38, 0.15, 0.1), V(s * 0.38, 0.03, 0.5), [0.13, 0.08, 0.06]));
  }
  body.add(limb(V(0.5, 0, 0.55), V(0.25, 2.4, 0.5), 0.028, 0.028, flat(0x4a3a30)));
  const bt = V(0.25, 2.4, 0.5);
  body.add(spike(T, bt, bt.clone().add(V(-0.03, 0.45, 0)), 0.06, steel));
  body.add(spike(T, bt.clone().add(V(0, -0.05, 0)), bt.clone().add(V(0.18, 0.15, 0)), 0.03, steel));
  const tailPts = [V(0, 0.5, -0.3), V(0, 0.15, -0.8), V(-0.5, 0.1, -1.1), V(-1.0, 0.3, -0.9), V(-1.2, 0.6, -0.5)];
  body.add(tapered(T, tailPts, [0.12, 0.09, 0.07, 0.05, 0.012], skin, 10));
  const tailCurve = new T.CatmullRomCurve3(tailPts);
  [0.15, 0.35, 0.55, 0.75, 0.92].forEach(u => {
    const c = tailCurve.getPointAt(u);
    body.add(spike(T, c, c.clone().add(V(0, 0.2, 0)), 0.03, ice));
  });
  const phase = Math.random() * 6;
  g.userData.tick = t => { head.rotation.y = 0.15 * Math.sin(t * 0.8 + phase); body.position.y = 0.012 * Math.sin(t * 1.5 + phase); };
  return g;
}

export const builders = {
  devil_arch: buildArch,
  devil_barbed: buildBarbed,
  devil_bone: buildBone,
  devil_erinyes: buildErinyes,
  devil_horned: buildHorned,
  devil_ice: buildIce
};
