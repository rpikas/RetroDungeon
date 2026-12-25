// Eldoria models: magical beasts and monstrosities. Each builder gets the creature context from creatures.js (see beasts.js) and returns a group
// that faces +z and stands on y = 0. classify(n) gets the lower-case monster name and returns a spec or null.
import { smooth, spike, tapered, lighten } from './beasts.js';

export const builders = {};

const eyePair = (T, V, head, x, y, z, r, color, pupil = 0x0a0a0a) => {
  for (const s of [-1, 1]) {
    head.add(smooth(T, r, r * 0.85, r * 0.7, new T.MeshStandardMaterial({ color, roughness: 0.3 }), V(s * x, y, z)));
    head.add(smooth(T, r * 0.45, r * 0.6, r * 0.3, new T.MeshStandardMaterial({ color: pupil, roughness: 0.3 }), V(s * x, y, z + r * 0.5)));
  }
};

// Shared four-legged body along z: chest at the front, hips behind. userData carries anchor points for neck and tail.
function quad(ctx, o) {
  const { THREE: T, V, limb, ellipsoid } = ctx;
  const { m, r, len: L, h } = o;
  const lr = o.lr ?? r * 0.3, belly = o.belly ?? m;
  const g = new T.Group(), by = h + r * 0.75;
  g.add(ellipsoid(r, r * 0.95, L * 0.55, m, V(0, by, L * 0.45)));
  g.add(ellipsoid(r * 0.9, r * 0.88, L * 0.5, m, V(0, by - 0.02, -L * 0.5)));
  g.add(ellipsoid(r * 0.85, r * 0.8, L * 0.7, m, V(0, by, 0)));
  g.add(ellipsoid(r * 0.7, r * 0.45, L * 0.8, belly, V(0, by - r * 0.45, 0.05)));
  if (o.hump) g.add(ellipsoid(r * 0.7, r * 0.5, L * 0.3, m, V(0, by + r * 0.7, L * 0.5)));
  const zf = L * 0.5, zh = -L * 0.5;
  const foot = (x, y, z) => {
    if (o.paw) {
      g.add(ellipsoid(lr * 1.3, lr * 0.8, lr * 1.9, o.pawM ?? m, V(x, y + 0.02, z + lr * 0.5)));
      for (let t = -1; t <= 1; t++) g.add(spike(T, V(x + t * lr * 0.6, y, z + lr * 2.2), V(x + t * lr * 0.6, y - 0.04, z + lr * 2.7), lr * 0.22, ctx.flat(0xe8e2d0)));
    } else {
      for (const k of [-1, 1]) g.add(smooth(T, lr * 0.55, lr * 0.75, lr * 1.05, o.hoofM, V(x + k * lr * 0.55, y + 0.02, z + lr * 0.3)));
    }
  };
  for (const s of [-1, 1]) {
    const x = s * r * 0.6;
    if (o.lift === s) {
      g.add(limb(V(x, by - r * 0.3, zf), V(x, by - r * 0.6, zf + 0.4), lr * 1.15, lr, m));
      g.add(limb(V(x, by - r * 0.6, zf + 0.4), V(x, by - r * 0.55 - 0.3, zf + 0.62), lr, lr * 0.8, m));
      foot(x, by - r * 0.55 - 0.34, zf + 0.55);
    } else {
      g.add(limb(V(x, by - r * 0.3, zf), V(x * 0.95, h * 0.45, zf + 0.03), lr * 1.2, lr * 0.9, m));
      g.add(limb(V(x * 0.95, h * 0.45, zf + 0.03), V(x * 0.95, 0.09, zf + 0.04), lr * 0.9, lr * 0.75, m));
      foot(x * 0.95, 0.05, zf + 0.04);
    }
    const hock = o.hock ?? 0.14;
    g.add(ellipsoid(lr * 1.5, r * 0.55, r * 0.6, m, V(s * r * 0.7, by - r * 0.15, zh)));
    g.add(limb(V(x, by - r * 0.35, zh), V(x * 0.85, h * 0.5, zh - hock), lr * 1.15, lr * 0.8, m));
    g.add(limb(V(x * 0.85, h * 0.5, zh - hock), V(x * 0.85, 0.09, zh - hock * 0.3), lr * 0.8, lr * 0.7, m));
    foot(x * 0.85, 0.05, zh - hock * 0.3);
  }
  g.userData = { by, zf, zh };
  return g;
}

function tail(ctx, base, pts, r, m, tuft) {
  const { THREE: T, V, limb, ellipsoid } = ctx;
  const t = new T.Group();
  t.position.copy(base);
  let prev = V(0, 0, 0);
  for (const p of pts) { t.add(limb(prev, p, r, r * 0.85, m)); prev = p; r *= 0.88; }
  if (tuft) t.add(ellipsoid(tuft.rx, tuft.ry, tuft.rz, tuft.m, prev.clone().add(V(0, -tuft.ry * 0.5, -tuft.rz * 0.4))));
  return t;
}

function bullHead(ctx, o) {
  const { THREE: T, V, ellipsoid } = ctx;
  const h = new T.Group(), dark = ctx.flat(0x14100e), horn = ctx.flat(o.hornC ?? 0xe8e0c8, { roughness: 0.4 });
  const k = o.s ?? 1;
  h.add(ellipsoid(0.26 * k, 0.26 * k, 0.32 * k, o.m));
  h.add(ellipsoid(0.17 * k, 0.15 * k, 0.26 * k, o.snout ?? o.m, V(0, -0.1 * k, 0.3 * k)));
  h.add(smooth(T, 0.14 * k, 0.07 * k, 0.05 * k, o.snout ?? o.m, V(0, -0.08 * k, 0.52 * k)));
  h.add(smooth(T, 0.1 * k, 0.045 * k, 0.2 * k, o.snout ?? o.m, V(0, -0.24 * k, 0.3 * k - (o.open ?? 0) * 0.1), { x: (o.open ?? 0) * 0.5 }));
  for (const s of [-1, 1]) {
    h.add(smooth(T, 0.03 * k, 0.025 * k, 0.03 * k, dark, V(s * 0.06 * k, -0.06 * k, 0.56 * k)));
    h.add(ellipsoid(0.14 * k, 0.05 * k, 0.07 * k, o.m, V(s * 0.3 * k, 0.1 * k, -0.07 * k)));
    const L = o.horn ?? 1, up = o.hornUp ?? 0.3;
    h.add(tapered(T, [V(s * 0.2 * k, 0.2 * k, 0), V(s * 0.45 * k * L, 0.22 * k, 0.02), V(s * 0.62 * k * L, 0.22 * k + up * 0.5 * k * L, 0.2 * k * L), V(s * 0.6 * k * L, 0.2 * k + up * k * L, 0.42 * k * L)],
      [0.07 * k, 0.055 * k, 0.03 * k, 0.006], horn));
  }
  eyePair(T, V, h, 0.17 * k, 0.1 * k, 0.17 * k, 0.04 * k, o.eye ?? 0xd8a020);
  return h;
}

function wing(ctx, s, o) {
  const { THREE: T, V, limb } = ctx;
  const w = new T.Group();
  const span = o.span, fm = o.m;
  w.add(limb(V(0, 0, 0), V(s * span * 0.45, 0.1, -0.05), 0.045, 0.035, o.bone));
  w.add(limb(V(s * span * 0.45, 0.1, -0.05), V(s * span * 0.95, 0.03, -0.25), 0.035, 0.015, o.bone));
  for (let i = 0; i < 11; i++) {
    const u = i / 10, x = s * span * (0.12 + 0.85 * u);
    const len = span * (0.75 - 0.25 * Math.abs(u - 0.4));
    const f = smooth(T, 0.065, 0.012, len / 2, fm, V(x, 0.02 - u * 0.02, -len / 2 - 0.05));
    f.rotation.y = -s * (0.05 + 0.1 * u);
    w.add(f);
  }
  for (let i = 0; i < 7; i++) {
    const x = s * span * (0.1 + 0.55 * i / 6);
    w.add(smooth(T, 0.09, 0.015, 0.2, o.cover, V(x, 0.045, -0.16)));
  }
  return w;
}

function humanHead(ctx, o) {
  const { THREE: T, V } = ctx;
  const h = new T.Group(), skin = o.skin, hair = o.hair;
  h.add(smooth(T, 0.17, 0.21, 0.19, skin));
  h.add(smooth(T, 0.032, 0.055, 0.05, skin, V(0, -0.02, 0.19), { x: 0.3 }));
  for (const s of [-1, 1]) {
    h.add(smooth(T, 0.06, 0.02, 0.04, hair, V(s * 0.065, 0.075, 0.17), { z: -s * 0.2 }));
    h.add(smooth(T, 0.03, 0.05, 0.02, skin, V(s * 0.18, -0.01, 0.0)));
  }
  eyePair(T, V, h, 0.065, 0.04, 0.165, 0.026, 0xf2eee4, 0x1a1008);
  h.add(smooth(T, 0.05, 0.012, 0.02, ctx.flat(o.lips ?? 0x6a2a24), V(0, -0.1, 0.17)));
  h.add(smooth(T, 0.19, 0.2, 0.2, hair, V(0, 0.07, -0.06)));
  if (o.band) {
    const band = new T.Mesh(new T.TorusGeometry(0.2, 0.02, 8, 28), o.band);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.11, -0.03);
    h.add(band);
  }
  if (o.beard) {
    h.add(smooth(T, 0.15, 0.16, 0.12, hair, V(0, -0.17, 0.09)));
    h.add(smooth(T, 0.1, 0.1, 0.1, hair, V(0, -0.3, 0.07)));
    h.add(smooth(T, 0.07, 0.025, 0.04, hair, V(0, -0.075, 0.19)));
  }
  return h;
}

function arm(ctx, shoulder, elbow, hand, r, m) {
  const { THREE: T, limb, ellipsoid } = ctx;
  const a = new T.Group();
  a.add(limb(shoulder, elbow, r, r * 0.8, m), limb(elbow, hand, r * 0.8, r * 0.6, m), ellipsoid(r * 0.75, r * 0.8, r * 0.9, m, hand));
  return a;
}

// ---- Gorgon: iron-scaled bull breathing petrifying vapour ------------------------------------------------------
function buildGorgon(ctx) {
  const { THREE: T, V, mat, flat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'scale', { metalness: 0.5, roughness: 0.4 });
  const plate = mat(lighten(T, spec.color, 1.5), 'scale', { metalness: 0.5, roughness: 0.4 });
  const q = quad(ctx, { m, belly: plate, r: 0.62, len: 2.0, h: 0.7, lr: 0.2, hoofM: flat(0x16161a), hump: true, hock: 0.22 });
  g.add(q);
  const { by, zf } = q.userData;
  g.add(limb(V(0, by + 0.2, zf + 0.2), V(0, by - 0.05, zf + 0.85), 0.5, 0.36, m));
  for (let i = 0; i < 5; i++) g.add(smooth(T, 0.4 - i * 0.02, 0.07, 0.09, plate, V(0, by + 0.05 - i * 0.06, zf + 0.35 + i * 0.12), { x: -0.5 }));
  const head = bullHead(ctx, { m, snout: plate, s: 1.5, horn: 1.9, hornUp: 0.7, open: 0.6, eye: 0xf0e020 });
  head.position.set(0, by - 0.08, zf + 1.05);
  head.rotation.x = 0.35;
  g.add(head);
  for (const [dx, dy] of [[0.08, 0.04], [-0.1, 0.12]]) head.add(ellipsoid(0.1 + dy, 0.08, 0.07, flat(0xaaa8a0, { transparent: true, opacity: 0.55 }), V(dx, -0.2 - dy * 3, 0.95)));
  const mane = flat(0x14100e);
  for (let i = 0; i < 7; i++) head.add(spike(T, V((i - 3) * 0.07, 0.3, 0.0 - i % 2 * 0.1), V((i - 3) * 0.11, 0.55, -0.22), 0.05, mane));
  const t = tail(ctx, V(0, by + 0.1, -1.2), [V(0, -0.1, -0.3), V(0, -0.3, -0.6), V(0, -0.45, -0.85)], 0.07, m, { rx: 0.08, ry: 0.1, rz: 0.2, m: flat(0x14100e) });
  g.add(t);
  g.userData.tick = tm => { head.rotation.x = 0.35 + Math.sin(tm * 1.4) * 0.06; head.rotation.y = Math.sin(tm * 0.7) * 0.15; t.rotation.y = Math.sin(tm * 1.6) * 0.3; };
  return g;
}
builders.x_gorgon = buildGorgon;

// ---- Wild cattle ------------------------------------------------------------------------------------------------
function buildCattle(ctx) {
  const { THREE: T, V, mat, flat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'fur'), pale = mat(lighten(T, spec.color, 1.6), 'fur');
  const q = quad(ctx, { m, belly: pale, r: 0.5, len: 1.7, h: 0.55, lr: 0.14, hoofM: flat(0x1a1410), hump: true });
  g.add(q);
  const { by, zf, zh } = q.userData;
  g.add(limb(V(0, by + 0.2, zf), V(0, by - 0.12, zf + 0.7), 0.4, 0.27, m));
  g.add(ellipsoid(0.17, 0.3, 0.14, m, V(0, by - 0.4, zf + 0.4)));
  const head = bullHead(ctx, { m, snout: pale, s: 1.0, horn: 0.8, hornUp: 0.7 });
  head.position.set(0, by - 0.18, zf + 0.95);
  head.rotation.x = 0.4;
  g.add(head);
  g.add(ellipsoid(0.14, 0.14, 0.14, flat(0x1a120c), V(0, by - 0.05, zf + 0.78)));
  const t = tail(ctx, V(0, by + 0.05, zh - 0.25), [V(0, -0.1, -0.15), V(0, -0.45, -0.2), V(0, -0.8, -0.22)], 0.04, m, { rx: 0.07, ry: 0.16, rz: 0.07, m: flat(0x1a120c) });
  g.add(t);
  g.userData.tick = tm => { head.rotation.x = 0.4 + Math.sin(tm * 1.1) * 0.07; t.rotation.z = Math.sin(tm * 2.2) * 0.25; };
  return g;
}
builders.x_cattle = buildCattle;

// ---- Catoblepas: swamp-dwelling hulk whose weak neck lets the heavy head rest on the ground ----------------------
function buildCatoblepas(ctx) {
  const { THREE: T, V, mat, flat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'skin'), belly = mat(lighten(T, spec.color, 1.25), 'skin');
  g.add(ellipsoid(0.85, 0.72, 1.0, m, V(0, 1.0, 0.45)));
  g.add(ellipsoid(0.8, 0.7, 1.0, m, V(0, 0.98, -0.5)));
  g.add(ellipsoid(0.62, 0.4, 1.6, belly, V(0, 0.65, 0)));
  g.add(ellipsoid(0.5, 0.3, 0.6, m, V(0, 1.6, 0.5)));
  for (const s of [-1, 1]) for (const z of [0.85, -0.9]) {
    g.add(limb(V(s * 0.55, 0.9, z), V(s * 0.6, 0.15, z + 0.05), 0.3, 0.2, m));
    g.add(ellipsoid(0.24, 0.1, 0.3, m, V(s * 0.6, 0.08, z + 0.1)));
  }
  const neck = [V(0, 1.2, 1.1), V(0, 1.55, 1.6), V(0, 1.1, 2.1), V(0, 0.4, 2.2), V(0, 0.28, 2.35)];
  g.add(tapered(T, neck, [0.38, 0.3, 0.26, 0.26, 0.28], m, 14));
  const frill = flat(lighten(T, spec.color, 0.6));
  for (let i = 0; i < 8; i++) { const p = neck[1].clone().lerp(neck[3], i / 8); g.add(spike(T, p.clone().add(V(0, 0.2, 0)), p.clone().add(V(0, 0.42, -0.1)), 0.05, frill)); }
  const head = new T.Group();
  head.position.set(0, 0.3, 2.45);
  head.rotation.x = 0.35;
  head.add(ellipsoid(0.33, 0.27, 0.4, m));
  head.add(ellipsoid(0.27, 0.2, 0.3, belly, V(0, -0.1, 0.35)));
  head.add(smooth(T, 0.2, 0.08, 0.2, flat(0x1a1210), V(0, -0.25, 0.4)));
  eyePair(T, V, head, 0.2, 0.12, 0.25, 0.05, 0xd04030);
  for (const s of [-1, 1]) {
    head.add(spike(T, V(s * 0.22, -0.2, 0.5), V(s * 0.3, -0.45, 0.7), 0.05, flat(0xece4cc)));
    head.add(tapered(T, [V(s * 0.25, 0.2, 0.0), V(s * 0.45, 0.35, 0.05), V(s * 0.5, 0.55, 0.0)], [0.07, 0.05, 0.01], flat(0xd8cfb0)));
    head.add(smooth(T, 0.04, 0.22, 0.05, flat(0x181410), V(s * 0.16, -0.38, 0.52)));
  }
  g.add(head);
  const tp = [V(0, 0.9, -1.5), V(0, 1.4, -2.3), V(0, 2.3, -2.1), V(0, 2.7, -1.4), V(0, 2.5, -0.9)];
  g.add(tapered(T, tp, [0.16, 0.12, 0.1, 0.08, 0.07], m, 10));
  const bulb = mat(0x7a5a8a, 'skin');
  for (let i = 0; i < 9; i++) g.add(ellipsoid(0.1, 0.1, 0.1, bulb, tp[4].clone().add(V(Math.sin(i * 2.4) * 0.14, Math.cos(i * 1.7) * 0.12 - 0.1, 0.1 + (i % 3) * 0.08))));
  g.userData.tick = t => { head.rotation.x = 0.35 + Math.sin(t * 1.2) * 0.05; head.position.y = 0.3 + Math.sin(t * 1.2) * 0.01; };
  return g;
}
builders.x_catoblepas = buildCatoblepas;

// ---- Leucrotta: black stag-legged, lion-bodied hunter with a long badger-like head -----------------------------
function buildLeucrotta(ctx) {
  const { THREE: T, V, mat, flat, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'fur'), pale = mat(0xd8d0c0, 'fur');
  const q = quad(ctx, { m, belly: m, r: 0.4, len: 1.7, h: 0.95, lr: 0.1, hoofM: flat(0x2a2420), hock: 0.3 });
  g.add(q);
  const { by, zf, zh } = q.userData;
  g.add(ellipsoid(0.27, 0.34, 0.26, pale, V(0, by - 0.12, zf + 0.35)));
  g.add(tapered(T, [V(0, by + 0.1, zf + 0.1), V(0, by + 0.55, zf + 0.4), V(0, by + 0.8, zf + 0.7)], [0.3, 0.2, 0.15], m, 12));
  const head = new T.Group();
  head.position.set(0, by + 0.85, zf + 0.82);
  head.rotation.x = 0.3;
  head.add(ellipsoid(0.15, 0.16, 0.22, m));
  head.add(ellipsoid(0.1, 0.1, 0.3, m, V(0, -0.08, 0.3)));
  head.add(smooth(T, 0.07, 0.04, 0.22, m, V(0, -0.23, 0.26), { x: 0.4 }));
  head.add(smooth(T, 0.045, 0.04, 0.04, flat(0x0a0808), V(0, -0.03, 0.57)));
  const bone = flat(0xe8e0c8);
  for (const s of [-1, 1]) {
    head.add(spike(T, V(s * 0.05, -0.15, 0.42), V(s * 0.05, -0.28, 0.44), 0.018, bone));
    head.add(spike(T, V(s * 0.05, -0.17, 0.3), V(s * 0.05, -0.08, 0.3), 0.018, bone));
    head.add(spike(T, V(s * 0.08, 0.12, -0.05), V(s * 0.16, 0.36, -0.12), 0.045, m));
  }
  eyePair(T, V, head, 0.1, 0.07, 0.12, 0.028, 0xe0c020);
  g.add(head);
  const t = tail(ctx, V(0, by + 0.05, zh - 0.2), [V(0, -0.1, -0.3), V(0, -0.35, -0.55), V(0, -0.35, -0.85), V(0, -0.1, -1.0)], 0.07, m, { rx: 0.1, ry: 0.1, rz: 0.2, m: flat(0x14100e) });
  g.add(t);
  g.userData.tick = tm => { head.rotation.x = 0.3 + Math.sin(tm * 1.3) * 0.05; head.rotation.y = Math.sin(tm * 0.8) * 0.2; t.rotation.y = Math.sin(tm * 1.6) * 0.3; };
  return g;
}
builders.x_leucrotta = buildLeucrotta;

// ---- Ki-rin: scaled, white-maned celestial horse with a single spiral horn and flame-like wisps ---------------------
function buildKirin(ctx) {
  const { THREE: T, V, mat, flat, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'scale', { roughness: 0.45 }), fur = mat(0xf6f2e6, 'fur');
  const q = quad(ctx, { m, belly: m, r: 0.4, len: 1.7, h: 0.9, lr: 0.1, hoofM: flat(0xe2d8c0), hock: 0.22 });
  g.add(q);
  const { by, zf, zh } = q.userData;
  g.add(ellipsoid(0.3, 0.36, 0.3, fur, V(0, by - 0.1, zf + 0.35)));
  g.add(tapered(T, [V(0, by + 0.1, zf + 0.05), V(0, by + 0.5, zf + 0.35), V(0, by + 0.85, zf + 0.5)], [0.32, 0.22, 0.17], m, 12));
  for (const s of [-1, 1]) for (const z of [zf, zh]) g.add(ellipsoid(0.055, 0.1, 0.06, fur, V(s * (z === zf ? 0.228 : 0.204), 0.17, z + (z === zf ? 0.04 : -0.05))));
  const head = new T.Group();
  head.position.set(0, by + 0.95, zf + 0.62);
  head.rotation.x = -0.15;
  head.add(ellipsoid(0.16, 0.18, 0.22, fur));
  head.add(ellipsoid(0.11, 0.12, 0.26, fur, V(0, -0.08, 0.26)));
  head.add(smooth(T, 0.03, 0.025, 0.03, flat(0x2a1e18), V(0, -0.05, 0.5)));
  head.add(ellipsoid(0.06, 0.12, 0.06, fur, V(0, -0.25, 0.28)));
  eyePair(T, V, head, 0.12, 0.07, 0.12, 0.03, 0x3a2a14);
  const horn = flat(0xf2ead2, { roughness: 0.3 });
  head.add(spike(T, V(0, 0.14, 0.12), V(0, 0.72, 0.38), 0.045, horn));
  for (let i = 1; i < 6; i++) { const u = i / 7, p = V(0, 0.14 + 0.58 * u, 0.12 + 0.26 * u); head.add(smooth(T, 0.047 * (1 - u) + 0.008, 0.012, 0.047 * (1 - u) + 0.008, flat(0xcdbf98), p, { x: 0.55 })); }
  for (const s of [-1, 1]) head.add(spike(T, V(s * 0.08, 0.14, -0.02), V(s * 0.13, 0.32, -0.08), 0.03, fur));
  g.add(head);
  const flame = flat(0xf2c04a, { emissive: 0xc86a10, emissiveIntensity: 0.5 }), flames = [];
  for (let i = 0; i < 9; i++) {
    const u = i / 8, a = V(0.05, by + 0.95 - u * 0.6, zf + 0.5 - u * 0.4);
    const f = spike(T, a.clone().add(V(0, 0.05, 0)), a.clone().add(V(0, 0.16 + u * 0.1, -0.5 - u * 0.2)), 0.06, flame);
    g.add(f);
    flames.push(f);
  }
  g.add(ellipsoid(0.07, 0.3, 0.2, fur, V(0, by + 0.8, zf + 0.35)));
  const t = tail(ctx, V(0, by + 0.05, zh - 0.15), [V(0, -0.05, -0.3), V(0, -0.4, -0.5), V(0, -0.8, -0.55)], 0.09, fur, { rx: 0.14, ry: 0.35, rz: 0.16, m: fur });
  g.add(t);
  g.userData.tick = tm => { head.rotation.x = -0.15 + Math.sin(tm * 1.2) * 0.05; t.rotation.z = Math.sin(tm * 1.7) * 0.2; flames.forEach((f, i) => { f.rotation.z = Math.sin(tm * 3 + i) * 0.12; }); };
  return g;
}
builders.x_kirin = buildKirin;

// ---- Lammasu (winged lion with a human face in its mane) and Shedu (winged bull/horse with a bearded human head) ----
function buildLammasu(ctx) {
  const { THREE: T, V, mat, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'fur'), mane = mat(0x6a4a22, 'fur'), feather = mat(0xe8dcc0, 'fur'), cover = mat(0xcbb78a, 'fur');
  const q = quad(ctx, { m, belly: mat(lighten(T, spec.color, 1.2), 'fur'), r: 0.42, len: 1.6, h: 0.5, lr: 0.13, paw: true });
  g.add(q);
  const { by, zf, zh } = q.userData;
  g.add(ellipsoid(0.4, 0.38, 0.3, mane, V(0, by + 0.05, zf + 0.35)));
  const head = new T.Group();
  head.position.set(0, by + 0.4, zf + 0.72);
  head.rotation.x = 0.1;
  const face = humanHead(ctx, { skin: mat(0xe0b890, 'skin'), hair: mane, beard: false });
  face.scale.setScalar(1.3);
  head.add(face);
  for (let ring = 0; ring < 2; ring++) {
    const R = 0.3 + ring * 0.1, n = 12 + ring * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.3;
      head.add(ellipsoid(0.1, 0.13, 0.12, mane, V(Math.cos(a) * R, Math.sin(a) * R * 0.95, -0.12 - ring * 0.1)));
    }
  }
  g.add(head);
  const wings = [-1, 1].map(s => {
    const w = wing(ctx, s, { span: 1.5, m: feather, cover, bone: m });
    w.position.set(s * 0.25, by + 0.4, zf - 0.2);
    w.rotation.z = s * 0.75;
    g.add(w);
    return w;
  });
  const t = tail(ctx, V(0, by + 0.05, zh - 0.25), [V(0, -0.1, -0.3), V(0, -0.2, -0.6), V(0, 0.0, -0.85)], 0.06, m, { rx: 0.1, ry: 0.1, rz: 0.2, m: mane });
  g.add(t);
  g.userData.tick = tm => { wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.75 + Math.sin(tm * 1.5) * 0.08); }); t.rotation.y = Math.sin(tm * 1.5) * 0.3; head.rotation.y = Math.sin(tm * 0.7) * 0.2; };
  return g;
}
builders.x_lammasu = buildLammasu;

function buildShedu(ctx) {
  const { THREE: T, V, mat, flat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'fur'), feather = mat(0xece4d0, 'fur'), cover = mat(0xd8c9a8, 'fur');
  const q = quad(ctx, { m, belly: m, r: 0.45, len: 1.7, h: 0.8, lr: 0.12, hoofM: flat(0x16120e), lift: 1, hock: 0.25 });
  g.add(q);
  const { by, zf, zh } = q.userData;
  g.add(limb(V(0, by + 0.1, zf + 0.1), V(0, by + 0.65, zf + 0.35), 0.4, 0.3, m));
  g.add(ellipsoid(0.34, 0.4, 0.3, m, V(0, by - 0.05, zf + 0.35)));
  const hair = mat(0x1c1410, 'fur');
  const head = humanHead(ctx, { skin: mat(0xd8aa80, 'skin'), hair, beard: true, band: flat(0xb89030, { metalness: 0.6, roughness: 0.3 }) });
  head.scale.setScalar(1.55);
  head.position.set(0, by + 0.95, zf + 0.5);
  head.rotation.x = 0.15;
  g.add(head);
  const wings = [-1, 1].map(s => {
    const w = wing(ctx, s, { span: 1.7, m: feather, cover, bone: m });
    w.position.set(s * 0.3, by + 0.45, zf - 0.25);
    w.rotation.z = s * 0.8;
    g.add(w);
    return w;
  });
  const t = tail(ctx, V(0, by + 0.05, zh - 0.25), [V(0, -0.1, -0.25), V(0, -0.45, -0.4), V(0, -0.7, -0.2), V(0, -0.65, 0.05)], 0.07, m, { rx: 0.08, ry: 0.1, rz: 0.12, m: hair });
  g.add(t);
  g.userData.tick = tm => { wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.8 + Math.sin(tm * 1.5) * 0.08); }); head.rotation.y = Math.sin(tm * 0.7) * 0.2; };
  return g;
}
builders.x_shedu = buildShedu;

// ---- Lamia: woman's torso and arms on a crouching shaggy beast body ------------------------------------------------
function buildLamia(ctx) {
  const { THREE: T, V, mat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const fur = mat(0x1e1812, 'fur'), tawny = mat(0x9a7c5a, 'fur'), skin = mat(spec.color, 'skin');
  const q = quad(ctx, { m: fur, belly: tawny, r: 0.4, len: 1.3, h: 0.4, lr: 0.12, paw: true, pawM: tawny });
  g.add(q);
  const { by, zf, zh } = q.userData;
  const waist = V(0, by + 0.15, zf + 0.1), chest = V(0, by + 0.8, zf + 0.25);
  g.add(limb(waist, chest, 0.27, 0.23, skin));
  g.add(ellipsoid(0.27, 0.3, 0.2, skin, chest.clone()));
  g.add(limb(chest.clone().add(V(0, 0.2, 0)), chest.clone().add(V(0, 0.38, 0.03)), 0.075, 0.065, skin));
  const hair = mat(0x0c0810, 'fur');
  const head = humanHead(ctx, { skin, hair, lips: 0x8a2a30 });
  head.position.copy(chest).add(V(0, 0.55, 0.05));
  g.add(head);
  g.add(tapered(T, [chest.clone().add(V(0, 0.65, -0.1)), chest.clone().add(V(0, 0.3, -0.22)), chest.clone().add(V(0, -0.2, -0.28)), chest.clone().add(V(0, -0.7, -0.22))], [0.19, 0.2, 0.17, 0.05], hair, 10));
  g.add(arm(ctx, chest.clone().add(V(0.28, 0.15, 0)), chest.clone().add(V(0.5, 0.35, 0.1)), chest.clone().add(V(0.5, 0.75, 0.15)), 0.07, skin));
  g.add(arm(ctx, chest.clone().add(V(-0.28, 0.15, 0)), chest.clone().add(V(-0.55, 0.1, 0.3)), chest.clone().add(V(-0.85, 0.0, 0.55)), 0.07, skin));
  const t = tail(ctx, V(0, by + 0.05, zh - 0.2), [V(0, 0.05, -0.3), V(0, 0.25, -0.55), V(0, 0.5, -0.65)], 0.07, fur, { rx: 0.1, ry: 0.2, rz: 0.1, m: fur });
  g.add(t);
  g.userData.tick = tm => { head.rotation.y = Math.sin(tm * 0.8) * 0.2; head.rotation.z = Math.sin(tm * 1.1) * 0.04; t.rotation.y = Math.sin(tm * 1.5) * 0.3; };
  return g;
}
builders.x_lamia = buildLamia;

// ---- Carrion crawler: pale segmented grub with its front raised and eight writhing tentacles --------------------------
function buildCarrionCrawler(ctx) {
  const { THREE: T, V, mat, flat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const a = mat(spec.color, 'skin', { roughness: 0.5 }), b = mat(lighten(T, spec.color, 0.72), 'skin', { roughness: 0.5 });
  const legM = flat(lighten(T, spec.color, 0.85));
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rise = Math.max(0, 4 - i);
    pts.push(V(0, 0.3 + rise * 0.24, rise ? 0.95 - i * 0.14 : 0.45 - (i - 4) * 0.32));
  }
  pts.forEach((p, i) => {
    const k = 1 - Math.max(0, i - 4) * 0.05;
    g.add(ellipsoid(0.3 * k, 0.23 * k, 0.17, i % 2 ? b : a, p));
    for (const s of [-1, 1]) {
      const low = i >= 4, drop = low ? p.y * 0.4 : p.y * 0.15 + 0.08;
      const knee = V(s * 0.38, Math.max(0.05, drop), p.z + 0.06);
      g.add(limb(p.clone().add(V(s * 0.2, -0.05, 0)), knee, 0.06, 0.04, legM));
      g.add(limb(knee, V(s * 0.45, low ? 0.04 : drop - 0.12, p.z + 0.14), 0.04, 0.025, legM));
    }
  });
  const head = new T.Group();
  head.position.copy(pts[0]).add(V(0, 0.12, 0.08));
  head.rotation.x = 0.4;
  head.add(ellipsoid(0.24, 0.2, 0.28, mat(lighten(T, spec.color, 1.1), 'skin')));
  head.add(smooth(T, 0.1, 0.05, 0.1, flat(0x3a1010), V(0, -0.1, 0.22)));
  eyePair(T, V, head, 0.13, 0.05, 0.2, 0.04, 0xc8c020);
  g.add(head);
  const tents = [];
  const tm = mat(0x9aa878, 'skin');
  for (let i = 0; i < 8; i++) {
    const ang = i / 8 * Math.PI * 2, tg = new T.Group();
    tg.position.set(Math.sin(ang) * 0.12, 0.1, 0.12 + Math.cos(ang) * 0.1);
    tg.add(tapered(T, [V(0, 0, 0), V(Math.sin(ang) * 0.1, 0.2, Math.cos(ang) * 0.1 + 0.05), V(Math.sin(ang) * 0.2, 0.42, Math.cos(ang) * 0.1 + 0.18), V(Math.sin(ang) * 0.25, 0.6, 0.3)], [0.035, 0.03, 0.02, 0.006], tm, 6));
    head.add(tg);
    tents.push(tg);
  }
  const last = pts[pts.length - 1];
  g.add(spike(T, last.clone().add(V(0, 0, -0.1)), last.clone().add(V(0, 0.05, -0.45)), 0.1, legM));
  g.userData.tick = t => {
    tents.forEach((tg, i) => { tg.rotation.x = Math.sin(t * 3 + i * 0.9) * 0.25; tg.rotation.z = Math.cos(t * 2.6 + i) * 0.25; });
    head.rotation.y = Math.sin(t * 1.1) * 0.25;
  };
  return g;
}
builders.x_carrioncrawler = buildCarrionCrawler;

// ---- Umber hulk: hunched burrower with huge mandibles, four eyes and shovel claws ------------------------------------
function buildUmberHulk(ctx) {
  const { THREE: T, V, mat, flat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const m = mat(spec.color, 'skin', { roughness: 0.6 }), plate = mat(lighten(T, spec.color, 1.5), 'skin');
  const claw = flat(0xd8d0b8), dark = flat(0x120c0a);
  const body = new T.Group();
  g.add(body);
  body.add(ellipsoid(0.7, 0.75, 0.55, m, V(0, 1.2, 0)));
  body.add(ellipsoid(0.52, 0.62, 0.3, plate, V(0, 1.12, 0.34)));
  body.add(ellipsoid(0.62, 0.4, 0.5, m, V(0, 1.85, 0.15)));
  for (const s of [-1, 1]) {
    body.add(limb(V(s * 0.62, 1.7, 0.1), V(s * 0.95, 1.1, 0.35), 0.24, 0.19, m));
    body.add(limb(V(s * 0.95, 1.1, 0.35), V(s * 0.85, 0.4, 0.8), 0.19, 0.15, m));
    body.add(ellipsoid(0.17, 0.15, 0.22, m, V(s * 0.85, 0.32, 0.88)));
    for (let t = -1; t <= 1; t++) body.add(spike(T, V(s * 0.85 + t * 0.09, 0.28, 0.98), V(s * 0.85 + t * 0.12, 0.1, 1.28), 0.04, claw));
    body.add(limb(V(s * 0.38, 0.95, -0.1), V(s * 0.55, 0.5, 0.35), 0.24, 0.17, m));
    body.add(limb(V(s * 0.55, 0.5, 0.35), V(s * 0.5, 0.09, 0.4), 0.17, 0.14, m));
    body.add(ellipsoid(0.17, 0.08, 0.26, m, V(s * 0.5, 0.06, 0.5)));
    for (let t = -1; t <= 1; t++) body.add(spike(T, V(s * 0.5 + t * 0.07, 0.07, 0.7), V(s * 0.5 + t * 0.08, 0.04, 0.9), 0.03, claw));
  }
  const head = new T.Group();
  head.position.set(0, 1.9, 0.62);
  head.add(ellipsoid(0.5, 0.36, 0.38, m));
  head.add(ellipsoid(0.34, 0.2, 0.18, plate, V(0, -0.12, 0.28)));
  head.add(smooth(T, 0.3, 0.13, 0.12, dark, V(0, -0.17, 0.4)));
  const eye = flat(0xe8e0a8, { roughness: 0.3 });
  for (const s of [-1, 1]) {
    head.add(tapered(T, [V(s * 0.28, -0.14, 0.38), V(s * 0.52, -0.2, 0.5), V(s * 0.5, -0.3, 0.75), V(s * 0.3, -0.28, 0.88)], [0.07, 0.065, 0.045, 0.006], claw));
    head.add(spike(T, V(s * 0.12, -0.12, 0.45), V(s * 0.12, -0.3, 0.46), 0.03, claw));
    head.add(smooth(T, 0.1, 0.06, 0.08, eye, V(s * 0.17, 0.1, 0.3)));
    head.add(smooth(T, 0.06, 0.04, 0.05, eye, V(s * 0.33, 0.04, 0.22)));
    head.add(smooth(T, 0.03, 0.03, 0.03, dark, V(s * 0.17, 0.1, 0.37)));
    head.add(smooth(T, 0.02, 0.02, 0.02, dark, V(s * 0.33, 0.04, 0.26)));
  }
  body.add(head);
  g.userData.tick = t => { body.position.y = Math.sin(t * 2) * 0.015; head.rotation.y = Math.sin(t * 0.9) * 0.2; };
  return g;
}
builders.x_umberhulk = buildUmberHulk;

// ---- Xorn: brick-textured barrel with three arms, three legs and three eyes around a mouth on top ------------------------
function buildXorn(ctx) {
  const { THREE: T, V, flat, limb, ellipsoid, spec } = ctx;
  const g = new T.Group();
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const base = new T.Color(spec.color);
  x.fillStyle = '#2a241e';
  x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 5; col++) {
    const v = 1.1 + ctx.rnd() * 0.35;
    x.fillStyle = `rgb(${base.r * 255 * v | 0},${base.g * 255 * v | 0},${base.b * 255 * v | 0})`;
    x.fillRect(col * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2, 1.2);
  const m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: 0.8 });
  const limbM = flat(lighten(T, spec.color, 0.8), { roughness: 0.8 });
  const torso = new T.Mesh(new T.CylinderGeometry(0.6, 0.72, 1.2, 20, 4), m);
  torso.position.y = 1.15;
  g.add(torso);
  g.add(smooth(T, 0.64, 0.12, 0.64, m, V(0, 1.78, 0)));
  const mouth = new T.Group();
  mouth.position.set(0, 1.84, 0.06);
  mouth.rotation.x = 0.35;
  mouth.add(smooth(T, 0.36, 0.08, 0.28, flat(0x5a2a26)));
  mouth.add(smooth(T, 0.3, 0.09, 0.2, flat(0x120808), V(0, 0.03, 0)));
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) mouth.add(spike(T, V(i * 0.08, 0.1, s * 0.15), V(i * 0.08, 0.0, s * 0.15), 0.02, flat(0xe0d8b8)));
  g.add(mouth);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI * 2 * i / 3 + 0.5;
    const ex = Math.sin(a) * 0.5, ez = Math.cos(a) * 0.5;
    g.add(smooth(T, 0.13, 0.11, 0.1, flat(0xe0d050, { roughness: 0.3 }), V(ex, 1.8, ez)));
    g.add(smooth(T, 0.1, 0.02, 0.1, flat(0x1a1a10), V(ex, 1.9, ez)));
    const b = a + Math.PI / 3;
    const sx = Math.sin(b), sz = Math.cos(b);
    const sh = V(sx * 0.7, 1.4, sz * 0.7), el = V(sx * 1.05, 1.0, sz * 1.05), hd = V(sx * 1.0 + sz * 0.15, 0.55, sz * 1.0 - sx * 0.15);
    g.add(limb(sh, el, 0.17, 0.13, limbM), limb(el, hd, 0.13, 0.1, limbM), ellipsoid(0.12, 0.14, 0.12, limbM, hd));
    for (let t = -1; t <= 1; t++) g.add(spike(T, hd.clone().add(V(sz * t * 0.07, -0.08, -sx * t * 0.07)), hd.clone().add(V(sz * t * 0.09 + sx * 0.04, -0.3, -sx * t * 0.09 + sz * 0.04)), 0.03, flat(0xd8d0b8)));
    const l = Math.PI * 2 * i / 3;
    const lx = Math.sin(l), lz = Math.cos(l);
    g.add(limb(V(lx * 0.45, 0.65, lz * 0.45), V(lx * 0.72, 0.1, lz * 0.72), 0.24, 0.2, limbM));
    g.add(ellipsoid(0.24, 0.07, 0.3, limbM, V(lx * 0.76, 0.06, lz * 0.76)));
  }
  g.userData.tick = t => { mouth.scale.y = 1 + Math.sin(t * 2) * 0.2; };
  return g;
}
builders.x_xorn = buildXorn;

export function classify(n) {
  switch (n) {
    case 'cattle, wild': return { kind: 'x_cattle', color: 0x6b4a30, size: 1.0, tex: 'fur' };
    case 'catoblepas': return { kind: 'x_catoblepas', color: 0x6a7058, size: 1.15, tex: 'skin' };
    case 'gorgon': return { kind: 'x_gorgon', color: 0x4a5058, size: 1.1, tex: 'scale' };
    case 'leucrotta': return { kind: 'x_leucrotta', color: 0x2a2622, size: 1.05, tex: 'fur' };
    case 'ki-rin': return { kind: 'x_kirin', color: 0xe8dcb8, size: 1.3, tex: 'scale' };
    case 'lammasu': return { kind: 'x_lammasu', color: 0xc8a060, size: 1.1, tex: 'fur' };
    case 'shedu': return { kind: 'x_shedu', color: 0xd8c8a8, size: 1.15, tex: 'fur' };
    case 'lamia': return { kind: 'x_lamia', color: 0xe6c4a4, size: 1.0, tex: 'skin' };
    case 'carrion crawler': return { kind: 'x_carrioncrawler', color: 0xd8cca0, size: 1.0, tex: 'skin' };
    case 'umber hulk': return { kind: 'x_umberhulk', color: 0x5a4e40, size: 1.1, tex: 'skin' };
    case 'xorn': return { kind: 'x_xorn', color: 0x9a8a78, size: 0.95, tex: 'rock' };
    default: return null;
  }
}
