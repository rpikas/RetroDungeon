// Species-specific monster models. Each builder gets the creature context from creatures.js (materials, ellipsoid and
// limb helpers) and returns a group that faces +z and stands on y = 0, with an optional userData.tick(t) idle animation.

const lighten = (T, hex, f) => new T.Color(hex).multiplyScalar(f).getHex();

// Smooth (non-lumpy) ellipsoid for hard shells, teeth and horns.
function smooth(T, rx, ry, rz, m, pos, rot) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 20), m);
  mesh.scale.set(rx, ry, rz);
  if (pos) mesh.position.copy(pos);
  if (rot) mesh.rotation.set(rot.x ?? 0, rot.y ?? 0, rot.z ?? 0);
  return mesh;
}

// A cone whose axis runs from a to b.
function spike(T, a, b, r, m) {
  const dir = b.clone().sub(a);
  const mesh = new T.Mesh(new T.ConeGeometry(r, dir.length(), 10), m);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

// ---- Big cats: lion (with mane), tiger (stripes), leopard (spots), panther, lynx ---------------------------------
export function buildCat(ctx) {
  const { THREE: T, spec, mat, flat, V, ellipsoid, limb, eyes } = ctx;
  const g = new T.Group();
  const body = new T.Group();
  g.add(body);
  const kind = spec.cat;
  const m = mat(spec.color);
  const belly = mat(lighten(T, spec.color, kind === 'panther' ? 1.0 : 1.3));
  const dark = flat(0x1a1410);
  const clawMat = flat(0xe8e2d0);
  const lynx = kind === 'lynx';

  // A deep chest, a narrow waist and strong hips: the silhouette that separates a cat from a bear.
  body.add(ellipsoid(0.42, 0.46, 0.55, m, V(0, 0.95, 0.42)));
  body.add(ellipsoid(0.3, 0.32, 0.5, m, V(0, 0.88, -0.15)));
  body.add(ellipsoid(0.34, 0.37, 0.42, m, V(0, 0.86, -0.65)));
  body.add(ellipsoid(0.26, 0.2, 0.75, belly, V(0, 0.64, 0.02)));
  body.add(ellipsoid(0.3, 0.16, 0.3, m, V(0, 1.3, 0.38)));   // shoulder blades

  // Forelegs are straight pillars with big paws; hind legs fold at the hock.
  for (const s of [-1, 1]) {
    body.add(limb(V(s * 0.22, 0.95, 0.5), V(s * 0.2, 0.5, 0.46), 0.14, 0.1, m));
    body.add(limb(V(s * 0.2, 0.5, 0.46), V(s * 0.2, 0.12, 0.56), 0.1, 0.085, m));
    body.add(ellipsoid(0.1, 0.1, 0.15, belly, V(s * 0.2, 0.07, 0.62)));
    body.add(limb(V(s * 0.26, 0.9, -0.62), V(s * 0.28, 0.5, -0.4), 0.17, 0.1, m));
    body.add(ellipsoid(0.15, 0.2, 0.2, m, V(s * 0.28, 0.72, -0.55)));   // thigh
    body.add(limb(V(s * 0.28, 0.5, -0.4), V(s * 0.24, 0.3, -0.85), 0.1, 0.07, m));
    body.add(limb(V(s * 0.24, 0.3, -0.85), V(s * 0.24, 0.1, -0.74), 0.07, 0.07, m));
    body.add(ellipsoid(0.1, 0.07, 0.17, belly, V(s * 0.24, 0.07, -0.68)));
    for (const [px, pz] of [[s * 0.2, 0.74], [s * 0.24, -0.56]]) {
      for (let t = -1; t <= 1; t++) {
        body.add(smooth(T, 0.022, 0.018, 0.05, clawMat, V(px + t * 0.05, 0.05, pz + 0.05)));
      }
    }
  }

  // Head, carried low and forward as a stalking cat does.
  const neckBase = V(0, 1.08, 0.7), headC = V(0, 1.02, 1.12);
  body.add(limb(neckBase, headC.clone().add(V(0, 0, -0.1)), 0.3, 0.23, m));
  const head = new T.Group();
  head.position.copy(headC);
  head.add(ellipsoid(0.24, 0.22, 0.25, m));
  head.add(ellipsoid(0.15, 0.11, 0.15, belly, V(0, -0.07, 0.23)));           // muzzle
  head.add(smooth(T, 0.075, 0.045, 0.04, flat(0x3a2020), V(0, -0.01, 0.37)));  // nose pad
  head.add(smooth(T, 0.1, 0.045, 0.13, belly, V(0, -0.15, 0.19)));            // lower jaw
  for (const s of [-1, 1]) {
    head.add(spike(T, V(s * 0.07, -0.11, 0.33), V(s * 0.07, -0.25, 0.33), 0.022, flat(0xf4eedc)));   // canines
    head.add(smooth(T, 0.075, 0.06, 0.07, belly, V(s * 0.075, -0.08, 0.3)));                         // whisker pads
    for (let w = 0; w < 3; w++) {
      head.add(limb(V(s * 0.1, -0.07 + w * 0.018, 0.33), V(s * 0.38, -0.03 + w * 0.05 - 0.02, 0.28), 0.004, 0.002, flat(0xf2f2ea)));
    }
    head.add(smooth(T, 0.1, 0.035, 0.07, m, V(s * 0.1, 0.12, 0.17), { z: s * 0.3 }));                // brow
    head.add(ellipsoid(lynx ? 0.07 : 0.085, lynx ? 0.14 : 0.085, 0.035, m, V(s * 0.17, 0.2, -0.04)));  // ears
    head.add(smooth(T, 0.045, lynx ? 0.09 : 0.045, 0.012, dark, V(s * 0.17, 0.2, -0.015)));
    if (lynx) {
      head.add(spike(T, V(s * 0.17, 0.32, -0.04), V(s * 0.19, 0.5, -0.04), 0.02, dark));             // ear tufts
      head.add(smooth(T, 0.06, 0.12, 0.05, belly, V(s * 0.24, -0.08, 0.02)));                        // cheek ruff
    }
  }
  eyes(head, 0.1, 0.07, 0.19, 0.035, kind === 'panther' ? 0xd0e030 : 0xe8b020);

  // Lion mane: rings of shaggy tufts behind the face that spill down the chest.
  if (kind === 'lion') {
    const mane = mat(0x4a2c12);
    for (let ring = 0; ring < 3; ring++) {
      const R = 0.27 + ring * 0.1, n = 11 + ring * 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.3;
        const sy = Math.sin(a), cx = Math.cos(a);
        if (ring === 0 && sy < -0.6 && Math.abs(cx) < 0.5) continue;   // keep the chin clear
        head.add(ellipsoid(0.13, 0.17, 0.15, mane, V(cx * R, sy * R * 0.95, -0.07 - ring * 0.1)));
      }
    }
    body.add(ellipsoid(0.46, 0.4, 0.32, mane, V(0, 1.0, 0.7)));
    body.add(ellipsoid(0.38, 0.22, 0.4, mane, V(0, 0.78, 0.55)));
  }
  body.add(head);

  // Markings.
  const widthAt = z => 0.46 - Math.abs(z - 0.4) * 0.16;
  if (kind === 'tiger') {
    const stripe = flat(0x14100c);
    for (let i = 0; i < 11; i++) {
      const z = -0.85 + i * 0.16;
      const w = Math.max(0.3, widthAt(z));
      const cy = z > 0 ? 0.95 : 0.86;
      for (const s of [-1, 1]) {
        body.add(smooth(T, 0.03, 0.16, 0.05, stripe, V(s * w * 0.95, cy + 0.06, z), { z: s * 0.35 }));
        body.add(smooth(T, 0.025, 0.1, 0.035, stripe, V(s * w * 0.7, cy + 0.2, z + 0.04), { z: s * 0.9 }));
      }
      body.add(smooth(T, 0.08, 0.018, 0.035, stripe, V(0, cy + 0.33, z)));
    }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      body.add(smooth(T, 0.1, 0.02, 0.04, stripe, V(s * 0.21, 0.78 - i * 0.14, -0.6 + i * 0.0), { z: 0 }));
      head.add(smooth(T, 0.03, 0.1, 0.03, stripe, V(s * 0.1 + s * i * 0.02, 0.16, 0.1 - i * 0.05), { z: s * 0.3 }));
    }
  } else if (kind === 'leopard') {
    const spot = flat(0x22180f);
    for (let i = 0; i < 46; i++) {
      const z = -0.9 + ctx.rnd() * 1.65, a = (ctx.rnd() * 2 - 1) * 2.1;
      const w = Math.max(0.28, widthAt(z));
      const cy = z > 0 ? 0.95 : 0.86;
      const sx = Math.sin(a) * w * 1.02, sy = cy + Math.cos(a) * w * 0.98;
      body.add(smooth(T, 0.04, 0.04, 0.025, spot, V(sx, sy, z), { y: Math.sin(a) > 0 ? 1.2 : -1.2 }));
    }
  }

  // Tail with a dark tuft for a lion, a stub for a lynx.
  const tail = new T.Group();
  tail.position.set(0, 0.95, -1.02);
  const pts = lynx ? [V(0, -0.05, -0.12), V(0, 0.0, -0.22)] : [V(0, -0.15, -0.3), V(0, -0.35, -0.6), V(0, -0.35, -0.95), V(0, -0.12, -1.2), V(0, 0.15, -1.3)];
  let prev = V(0, 0, 0), r = lynx ? 0.07 : 0.06;
  const chimera = !!spec.chimera;
  const tailM = chimera ? mat(0x4f7a3a, 'scale') : m;
  for (const p of pts) { tail.add(limb(prev, p, r, r * 0.9, tailM)); prev = p; r *= 0.93; }
  if (chimera) {
    // The chimera's tail is a snake: arrowhead skull, slit eyes, fangs.
    const sh = new T.Group();
    sh.position.copy(prev).add(V(0, 0.04, -0.06));
    sh.rotation.x = -0.5;
    sh.add(ellipsoid(0.07, 0.055, 0.12, tailM));
    for (const s of [-1, 1]) {
      sh.add(smooth(T, 0.016, 0.02, 0.016, flat(0xf0d020), V(s * 0.05, 0.025, -0.05)));
      sh.add(spike(T, V(s * 0.025, -0.04, -0.1), V(s * 0.025, -0.1, -0.1), 0.01, flat(0xf4eedc)));
    }
    tail.add(sh);
  } else if (kind === 'lion') tail.add(ellipsoid(0.09, 0.09, 0.19, mat(0x3a2410), prev.clone().add(V(0, 0.02, -0.12))));
  else if (!lynx) tail.add(smooth(T, 0.06, 0.06, 0.08, dark, prev.clone().add(V(0, 0.0, -0.05))));
  body.add(tail);

  const jaw = head.children.find(c => c.scale.y === 0.045 && c.scale.x === 0.1);
  g.userData.tick = t => {
    body.position.y = Math.sin(t * 2) * 0.012;
    tail.rotation.y = Math.sin(t * 1.6) * 0.35;
    tail.rotation.x = Math.sin(t * 1.1) * 0.08;
    head.rotation.y = Math.sin(t * 0.8) * 0.3;
    head.rotation.x = 0.05 + Math.sin(t * 1.3) * 0.05;
    if (jaw) jaw.position.y = -0.15 - (Math.sin(t * 0.7) > 0.85 ? 0.05 : 0);
  };
  return g;
}

// ---- Beetles: domed wing cases, shield-like thorax, big mandibles (stag), horn (rhinoceros), glowing glands (fire) -
export function buildBeetle(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const v = spec.beetle;
  const shell = mat(spec.color, 'skin', { roughness: 0.18, metalness: v === 'fire' ? 0.25 : 0.65 });
  const edge = flat(lighten(T, spec.color, 0.45), { roughness: 0.4, metalness: 0.3 });
  const legMat = flat(lighten(T, spec.color, 0.55), { roughness: 0.4, metalness: 0.3 });
  const seam = flat(0x050505);

  // Wing cases: two halves meeting at a dark seam, with ridges along them.
  for (const s of [-1, 1]) {
    g.add(smooth(T, 0.36, 0.46, 0.9, shell, V(s * 0.3, 0.55, -0.25), { z: -s * 0.08 }));
    for (let i = 0; i < 4; i++) {
      const x = s * (0.14 + i * 0.1), top = 0.55 + 0.44 * Math.sqrt(Math.max(0, 1 - (x / 0.62) ** 2)) - 0.02;
      g.add(limb(V(x, top, 0.35 - i * 0.08), V(x, top - 0.02 - i * 0.05, -0.95 + i * 0.08), 0.012, 0.008, edge));
    }
  }
  g.add(limb(V(0, 1.0, 0.4), V(0, 0.96, -1.1), 0.014, 0.01, seam));
  g.add(smooth(T, 0.62, 0.13, 0.95, edge, V(0, 0.2, -0.2)));                     // underside rim
  g.add(smooth(T, 0.4, 0.28, 0.46, shell, V(0, 0.55, 0.68)));                    // pronotum
  g.add(smooth(T, 0.42, 0.05, 0.1, edge, V(0, 0.45, 0.98)));                     // collar

  if (v === 'fire') {
    for (const s of [-1, 1]) g.add(smooth(T, 0.075, 0.05, 0.1, flat(0xff7a10, { emissive: 0xff5a00, emissiveIntensity: 1.3 }), V(s * 0.17, 0.78, 0.82)));
  }

  // Head with eyes and mandibles.
  const head = new T.Group();
  head.position.set(0, 0.4, 1.02);
  head.add(smooth(T, 0.2, 0.15, 0.2, shell));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.06, 0.07, 0.06, flat(0x050505, { roughness: 0.1, metalness: 0.5 }), V(s * 0.17, 0.07, 0.07)));
    // Antennae with a clubbed tip.
    const a0 = V(s * 0.08, 0.1, 0.17), a1 = V(s * 0.2, 0.28, 0.4), a2 = V(s * 0.3, 0.4, 0.55);
    head.add(limb(a0, a1, 0.02, 0.015, legMat), limb(a1, a2, 0.015, 0.012, legMat));
    for (let k = 0; k < 3; k++) head.add(smooth(T, 0.04 - k * 0.006, 0.02, 0.05, legMat, a2.clone().add(V(s * 0.03 * k, 0.02 * k, 0.05 * k))));
  }
  const big = v === 'stag' ? 2.1 : 1;
  const jaws = [-1, 1].map(s => {
    const j = new T.Group();
    j.position.set(s * 0.1, -0.02, 0.17);
    const p1 = V(s * 0.03, 0, 0.12 * big), p2 = V(-s * 0.02 * big, 0, 0.28 * big), p3 = V(-s * 0.1 * big, 0, 0.4 * big);
    j.add(limb(V(0, 0, 0), p1, 0.06, 0.05, shell), limb(p1, p2, 0.05, 0.035, shell), limb(p2, p3, 0.035, 0.01, shell));
    if (v === 'stag') {
      j.add(spike(T, p1.clone().lerp(p2, 0.6), p1.clone().lerp(p2, 0.6).add(V(-s * 0.12, 0, 0.1)), 0.025, shell));
      j.add(spike(T, p2, p2.clone().add(V(-s * 0.1, 0, 0.14)), 0.022, shell));
    }
    head.add(j);
    return { j, s };
  });
  if (v === 'rhino') {
    head.add(limb(V(0, 0.1, 0.1), V(0, 0.42, 0.28), 0.07, 0.05, shell));
    head.add(limb(V(0, 0.42, 0.28), V(0, 0.65, 0.2), 0.05, 0.012, shell));
    g.add(spike(T, V(0, 0.8, 0.7), V(0, 1.05, 0.6), 0.07, shell));
  }
  g.add(head);

  // Six stout legs, with spiked shins.
  for (const [z, reach] of [[0.62, 1.0], [0.1, 1.15], [-0.45, 1.05]]) {
    for (const s of [-1, 1]) {
      const root = V(s * 0.38, 0.38, z), knee = V(s * 0.8, 0.55, z + reach * 0.2 * (z > 0 ? 1 : -0.2)), foot = V(s * 1.0, 0.03, z + reach * 0.4 * (z > 0 ? 1 : -0.4));
      g.add(limb(root, knee, 0.075, 0.06, legMat), limb(knee, foot, 0.06, 0.025, legMat));
      g.add(smooth(T, 0.08, 0.08, 0.08, legMat, knee));
      for (let k = 1; k <= 3; k++) {
        const p = knee.clone().lerp(foot, k * 0.22);
        g.add(spike(T, p, p.clone().add(V(s * 0.1, 0.06, 0.03)), 0.018, seam));
      }
      g.add(spike(T, foot, foot.clone().add(V(s * 0.08, -0.02, 0.1)), 0.02, seam));
    }
  }

  g.userData.tick = t => {
    head.rotation.y = Math.sin(t * 1.3) * 0.18;
    for (const { j, s } of jaws) j.rotation.y = -s * (0.12 + Math.sin(t * 2.2) * 0.1);
    g.position.y = Math.abs(Math.sin(t * 2.5)) * 0.01;
  };
  return g;
}

// ---- Scorpion: flat armoured body, two pincers, tail arched over the back with a stinger ---------------------------
export function buildScorpion(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const shell = mat(spec.color, 'skin', { roughness: 0.3, metalness: 0.35 });
  const joint = flat(lighten(T, spec.color, 0.6), { roughness: 0.4 });
  const dark = flat(0x120a06);

  g.add(smooth(T, 0.42, 0.16, 0.62, shell, V(0, 0.3, -0.1)));
  g.add(smooth(T, 0.34, 0.12, 0.3, shell, V(0, 0.4, 0.38)));
  for (let i = 0; i < 4; i++) g.add(smooth(T, 0.4 - i * 0.02, 0.025, 0.07, joint, V(0, 0.41 - i * 0.02, -0.25 - i * 0.14)));
  for (const s of [-1, 1]) g.add(smooth(T, 0.05, 0.05, 0.05, flat(0x050505, { roughness: 0.1 }), V(s * 0.09, 0.53, 0.5)));

  // Tail: a ring of segments curling back, up and forward over the body.
  const tail = new T.Group();
  tail.position.set(0, 0.35, -0.6);
  const R = 0.5;
  let prev = V(0, 0, 0);
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const th = (i / n) * 3.5;
    const p = V(0, R * (1 - Math.cos(th)), -R * Math.sin(th));
    const r = 0.12 - i * 0.007;
    tail.add(limb(prev, p, r, r * 0.9, shell));
    tail.add(smooth(T, r * 1.1, r * 1.1, r * 1.1, shell, p));
    prev = p;
  }
  const tip = prev.clone();
  tail.add(smooth(T, 0.1, 0.1, 0.12, flat(0x6a1a10), tip));
  tail.add(spike(T, tip.clone().add(V(0, 0.04, 0.04)), tip.clone().add(V(0, -0.22, 0.2)), 0.045, flat(0xe0d8c0)));
  g.add(tail);

  const claws = [];
  for (const s of [-1, 1]) {
    const c = new T.Group();
    c.position.set(s * 0.28, 0.3, 0.55);
    const elbow = V(s * 0.35, 0.02, 0.3), hand = V(s * 0.28, 0, 0.62);
    c.add(limb(V(0, 0, 0), elbow, 0.08, 0.07, shell), limb(elbow, hand, 0.07, 0.07, shell));
    c.add(smooth(T, 0.15, 0.07, 0.2, shell, hand.clone().add(V(0, 0, 0.12))));
    const fixed = spike(T, hand.clone().add(V(s * 0.08, 0, 0.1)), hand.clone().add(V(s * 0.02, 0, 0.5)), 0.05, shell);
    const mover = new T.Group();
    mover.position.copy(hand).add(V(-s * 0.08, 0, 0.1));
    mover.add(spike(T, V(0, 0, 0), V(s * 0.05, 0, 0.4), 0.045, shell));
    c.add(fixed, mover);
    claws.push({ mover, s });
    g.add(c);
  }
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const z = 0.3 - i * 0.22;
      const root = V(s * 0.3, 0.28, z), knee = V(s * 0.75, 0.5, z + 0.08), foot = V(s * 0.95, 0.02, z + 0.2 - i * 0.12);
      g.add(limb(root, knee, 0.045, 0.035, joint), limb(knee, foot, 0.035, 0.015, joint));
    }
  }
  g.userData.tick = t => {
    tail.rotation.y = Math.sin(t * 1.4) * 0.12;
    tail.rotation.x = Math.sin(t * 2.2) * 0.04;
    for (const { mover, s } of claws) mover.rotation.y = s * (0.15 + Math.sin(t * 2.6) * 0.15);
  };
  void dark;
  return g;
}

// ---- Giant centipede: a long, segmented body with a pair of legs per segment and venomous fangs --------------------
export function buildCentipede(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const a = mat(spec.color, 'skin', { roughness: 0.4, metalness: 0.2 });
  const b = mat(lighten(T, spec.color, 0.65), 'skin', { roughness: 0.4, metalness: 0.2 });
  const legMat = flat(0xb08a30, { roughness: 0.5 });
  const segs = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const z = 0.9 - i * 0.2;
    const seg = new T.Group();
    seg.position.set(0, 0.24, z);
    const k = 1 - Math.abs(i - 4) * 0.025 - (i > 8 ? (i - 8) * 0.04 : 0);
    seg.add(smooth(T, 0.28 * k, 0.17 * k, 0.15, i % 2 ? b : a));
    for (const s of [-1, 1]) {
      const knee = V(s * 0.45, 0.08, 0.02), foot = V(s * 0.62, -0.2, 0.12 + (i % 2) * 0.04);
      seg.add(limb(V(s * 0.2, -0.05, 0), knee, 0.025, 0.02, legMat), limb(knee, foot, 0.02, 0.008, legMat));
    }
    g.add(seg);
    segs.push(seg);
  }
  // Head with antennae and curved venom fangs.
  const head = new T.Group();
  head.position.set(0, 0.25, 1.12);
  head.add(smooth(T, 0.22, 0.14, 0.2, flat(lighten(T, spec.color, 1.5), { roughness: 0.4 })));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.04, 0.04, 0.04, flat(0x050505), V(s * 0.12, 0.06, 0.12)));
    head.add(limb(V(s * 0.1, 0.06, 0.15), V(s * 0.25, 0.14, 0.5), 0.016, 0.008, legMat), limb(V(s * 0.25, 0.14, 0.5), V(s * 0.42, 0.06, 0.78), 0.008, 0.004, legMat));
    head.add(limb(V(s * 0.08, -0.07, 0.15), V(s * 0.17, -0.1, 0.34), 0.04, 0.025, flat(0x5a1a10)), limb(V(s * 0.17, -0.1, 0.34), V(s * 0.05, -0.06, 0.5), 0.025, 0.005, flat(0x5a1a10)));
  }
  g.add(head);
  const sting = new T.Group();
  for (const s of [-1, 1]) sting.add(limb(V(s * 0.1, 0.26, -1.9), V(s * 0.2, 0.2, -2.3), 0.025, 0.006, legMat));
  g.add(sting);
  g.userData.tick = t => {
    segs.forEach((s, i) => { s.position.x = Math.sin(t * 2.4 - i * 0.6) * 0.09; s.rotation.y = Math.cos(t * 2.4 - i * 0.6) * 0.12; });
    head.position.x = Math.sin(t * 2.4 + 0.6) * 0.09;
    head.rotation.y = Math.cos(t * 2.4 + 0.6) * 0.15;
  };
  return g;
}

// ---- Oozes: black pudding, ochre jelly, gray ooze, slimes, gelatinous cubes -------------------------------------
export function buildOoze(ctx) {
  const { THREE: T, spec, V } = ctx;
  const g = new T.Group();
  const cube = spec.ooze === 'cube';
  const m = new T.MeshPhysicalMaterial({
    color: spec.color, roughness: spec.ooze === 'pudding' ? 0.15 : 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1,
    transparent: cube || spec.ooze === 'jelly',     opacity: cube ? 0.38 : spec.ooze === 'jelly' ? 0.85 : 1, depthWrite: !cube
  });
  const blob = (rx, ry, rz, x, y, z) => {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 20), m);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const parts = [];
  if (cube) {
    const box = new T.Mesh(new T.BoxGeometry(1.5, 1.5, 1.5), m);
    box.position.y = 0.78;
    g.add(box);
    // Everything the cube has swallowed hangs inside it: bones, skulls and the gear of dead adventurers.
    const boneM = new T.MeshStandardMaterial({ color: 0xd8d0b8, roughness: 0.8 });
    const darkM = new T.MeshStandardMaterial({ color: 0x1a1612, roughness: 1 });
    const steelM = new T.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.35, metalness: 0.8 });
    const woodM = new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.85 });
    const leatherM = new T.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 });
    const goldM = new T.MeshStandardMaterial({ color: 0xe8c040, roughness: 0.3, metalness: 0.9 });
    const glassM = new T.MeshStandardMaterial({ color: 0xc03050, roughness: 0.1, transparent: true, opacity: 0.8 });
    const place = (obj, x, y, z, rx = 0, ry = 0, rz = 0) => { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); g.add(obj); parts.push(obj); return obj; };
    const mk = (geo, mt, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); return o; };

    const bone = len => {
      const b = new T.Group();
      b.add(mk(new T.CylinderGeometry(0.03, 0.03, len, 6), boneM));
      for (const s of [-1, 1]) for (const k of [-1, 1]) b.add(mk(new T.SphereGeometry(0.045, 8, 6), boneM, k * 0.03, s * len / 2, 0));
      return b;
    };
    const skull = () => {
      const s = new T.Group();
      s.add(mk(new T.SphereGeometry(0.15, 14, 12), boneM, 0, 0.02, 0));
      s.add(mk(new T.BoxGeometry(0.15, 0.07, 0.14), boneM, 0, -0.13, 0.03));
      for (const k of [-1, 1]) s.add(mk(new T.SphereGeometry(0.04, 8, 6), darkM, k * 0.06, 0.03, 0.13));
      s.add(mk(new T.BoxGeometry(0.03, 0.04, 0.03), darkM, 0, -0.05, 0.14));
      return s;
    };
    const sword = () => {
      const s = new T.Group();
      s.add(mk(new T.BoxGeometry(0.07, 0.62, 0.015), steelM, 0, 0.2, 0));
      s.add(mk(new T.BoxGeometry(0.26, 0.04, 0.04), goldM, 0, -0.12, 0));
      s.add(mk(new T.CylinderGeometry(0.022, 0.022, 0.16, 6), leatherM, 0, -0.22, 0));
      return s;
    };
    const shield = () => {
      const s = new T.Group();
      const disc = mk(new T.CylinderGeometry(0.28, 0.28, 0.04, 20), woodM);
      disc.rotation.x = Math.PI / 2;
      const boss = mk(new T.SphereGeometry(0.07, 10, 8), steelM, 0, 0, 0.03);
      const rim = mk(new T.TorusGeometry(0.28, 0.018, 6, 24), steelM);
      s.add(disc, boss, rim);
      return s;
    };
    const helmet = () => {
      const h = new T.Group();
      h.add(mk(new T.SphereGeometry(0.17, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), steelM));
      const rim = mk(new T.TorusGeometry(0.17, 0.02, 6, 16));
      rim.material = steelM;
      rim.rotation.x = Math.PI / 2;
      h.add(rim);
      return h;
    };
    const pack = () => {
      const p = new T.Group();
      p.add(mk(new T.BoxGeometry(0.26, 0.32, 0.14), leatherM));
      p.add(mk(new T.BoxGeometry(0.2, 0.1, 0.16), woodM, 0, 0.1, 0));
      return p;
    };
    const potion = () => {
      const p = new T.Group();
      p.add(mk(new T.SphereGeometry(0.075, 10, 8), glassM, 0, 0, 0));
      p.add(mk(new T.CylinderGeometry(0.025, 0.03, 0.09, 8), glassM, 0, 0.09, 0));
      p.add(mk(new T.CylinderGeometry(0.03, 0.03, 0.03, 8), woodM, 0, 0.16, 0));
      return p;
    };
    const coins = () => {
      const c = new T.Group();
      for (let i = 0; i < 6; i++) c.add(mk(new T.CylinderGeometry(0.035, 0.035, 0.008, 10), goldM, (i % 3) * 0.06 - 0.06, 0, Math.floor(i / 3) * 0.06 - 0.03));
      return c;
    };
    const torch = () => {
      const t = new T.Group();
      t.add(mk(new T.CylinderGeometry(0.02, 0.026, 0.4, 6), woodM));
      t.add(mk(new T.CylinderGeometry(0.035, 0.022, 0.08, 8), darkM, 0, 0.22, 0));
      return t;
    };

    // Fixed spread so every item stays inside the cube and is readable from the front; the idle tick only turns them.
    const spots = [
      [-0.35, 0.45, 0.1], [0.3, 0.55, -0.2], [0, 0.35, 0.3], [0.35, 1.1, 0.25], [-0.3, 1.15, -0.15],
      [-0.05, 0.85, 0.3], [0.1, 1.2, -0.3], [-0.4, 0.8, 0.3], [0.4, 0.85, 0.05], [0.0, 0.7, -0.25], [0.2, 0.3, -0.3]
    ];
    const tilt = (obj, i, rz) => place(obj, ...spots[i], 0, (i * 1.7) % 1.2 - 0.6, rz);
    tilt(bone(0.5), 0, 0.9); tilt(bone(0.45), 1, -0.5); tilt(bone(0.4), 2, 1.4); tilt(bone(0.45), 3, -1.1);
    tilt(skull(), 4, 0.15); tilt(skull(), 5, -0.2);
    tilt(sword(), 6, -0.7); tilt(shield(), 7, 0); tilt(helmet(), 8, 0); tilt(pack(), 9, 0.2);
    tilt(potion(), 10, 0.3); place(coins(), 0.3, 0.2, 0.3); place(torch(), -0.45, 0.75, -0.3, 0, 0, 0.25);

    g.userData.tick = t => {
      box.scale.set(1 + Math.sin(t * 1.6) * 0.02, 1 - Math.sin(t * 1.6) * 0.03, 1 + Math.sin(t * 1.3) * 0.02);
      parts.forEach((b, i) => { b.rotation.y += 0.002 * (i % 3 + 1); b.position.y += Math.sin(t * 0.8 + i) * 0.0004; });
    };
    return g;
  }
  // A low heaped mound with lobes and trailing pseudopods.
  const core = blob(0.95, 0.55, 0.95, 0, 0.5, 0);
  blob(0.65, 0.5, 0.6, 0.15, 0.85, -0.05);
  const lobes = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const r = 0.8 + Math.random() * 0.25;
    lobes.push({ mesh: blob(0.34 + Math.random() * 0.12, 0.2 + Math.random() * 0.08, 0.34, Math.cos(a) * r, 0.2, Math.sin(a) * r), a, r, ph: Math.random() * 6 });
  }
  const bubbles = [];
  for (let i = 0; i < 4; i++) bubbles.push({ mesh: blob(0.06, 0.06, 0.06, (Math.random() - 0.5) * 0.9, 0.7 + Math.random() * 0.5, (Math.random() - 0.5) * 0.9), ph: Math.random() * 6 });
  // A pale skull half-swallowed by the mound (pudding and ooze only).
  if (spec.ooze === 'pudding' || spec.ooze === 'ooze') {
    const bone = new T.MeshStandardMaterial({ color: 0xcfc6aa, roughness: 0.8 });
    const sk = new T.Mesh(new T.SphereGeometry(0.16, 12, 10), bone);
    sk.position.set(-0.5, 0.78, 0.55);
    g.add(sk);
  }
  g.userData.tick = t => {
    core.scale.set(0.95 + Math.sin(t * 1.5) * 0.04, 0.55 - Math.sin(t * 1.5) * 0.05, 0.95 + Math.cos(t * 1.2) * 0.04);
    lobes.forEach(({ mesh, a, r, ph }) => {
      const rr = r + Math.sin(t * 1.1 + ph) * 0.12;
      mesh.position.set(Math.cos(a) * rr, 0.2, Math.sin(a) * rr);
      mesh.scale.y = 0.22 + Math.sin(t * 1.7 + ph) * 0.05;
    });
    bubbles.forEach(({ mesh, ph }) => { mesh.position.y = 0.75 + ((t * 0.25 + ph) % 1) * 0.5; mesh.scale.setScalar(0.06 * (1 - ((t * 0.25 + ph) % 1) * 0.5)); });
  };
  return g;
}

// ---- Chimera: a maned lion with a goat's head rising from the back, bat wings and a snake for a tail ---------------
export function buildChimera(ctx) {
  const { THREE: T, mat, flat, V, limb, ellipsoid } = ctx;
  const g = buildCat(ctx);
  const goatM = mat(0xc8c0a8, 'fur');
  const hornM = flat(0x4a3a2a, { roughness: 0.6 });
  const wingM = new T.MeshStandardMaterial({ color: 0x6a3a2a, roughness: 0.8, side: T.DoubleSide });
  const boneM = mat(0x4a2c1c, 'skin');

  // Goat head on a neck that grows out of the shoulders.
  const goat = new T.Group();
  goat.position.set(0, 1.28, 0.3);
  goat.add(limb(V(0, 0, 0), V(0, 0.42, 0.14), 0.15, 0.1, goatM));
  const gh = new T.Group();
  gh.position.set(0, 0.52, 0.2);
  gh.rotation.x = 0.25;
  gh.add(ellipsoid(0.13, 0.15, 0.2, goatM));
  gh.add(ellipsoid(0.09, 0.09, 0.16, goatM, V(0, -0.06, 0.18)));          // muzzle
  gh.add(ellipsoid(0.03, 0.025, 0.02, flat(0x2a1a18), V(0, -0.03, 0.33)));
  for (const s of [-1, 1]) {
    gh.add(ellipsoid(0.1, 0.03, 0.05, goatM, V(s * 0.2, 0.06, -0.04), { z: s * 0.5 }));    // ears
    gh.add(ellipsoid(0.025, 0.022, 0.02, flat(0xe8c820), V(s * 0.1, 0.05, 0.12)));       // eyes
    // Ridged horns sweeping back and out.
    let prev = V(s * 0.06, 0.13, 0.0);
    for (let i = 1; i <= 5; i++) {
      const t = i / 5;
      const p = V(s * (0.06 + t * 0.12), 0.13 + Math.sin(t * 2.2) * 0.2, -t * 0.34);
      gh.add(limb(prev, p, 0.035 * (1 - t * 0.6), 0.035 * (1 - (i / 5) * 0.6), hornM));
      prev = p;
    }
  }
  gh.add(limb(V(0, -0.12, 0.26), V(0, -0.3, 0.22), 0.03, 0.005, goatM));      // beard
  goat.add(gh);
  g.add(goat);

  // Wings: arm bones and a fan of leathery membrane that flaps.
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new T.Group();
    w.position.set(s * 0.26, 1.32, 0.1);
    const shoulder = V(0, 0, 0), elbow = V(s * 0.5, 0.35, -0.15), wrist = V(s * 1.1, 0.7, -0.1);
    const tips = [V(s * 1.7, 0.45, -0.45), V(s * 1.55, 0.1, -0.75), V(s * 1.15, -0.2, -0.9), V(s * 0.6, -0.25, -0.75)];
    w.add(limb(shoulder, elbow, 0.05, 0.04, boneM), limb(elbow, wrist, 0.04, 0.03, boneM));
    const pos = [];
    const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const root = V(s * 0.05, -0.2, -0.5);
    let last = wrist;
    for (const tip of tips) {
      w.add(limb(wrist, tip, 0.025, 0.01, boneM));
      tri(wrist, last, tip);
      tri(root, last, tip);
      last = tip;
    }
    tri(shoulder, elbow, root); tri(elbow, wrist, root);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    w.add(new T.Mesh(geo, wingM));
    g.add(w);
    wings.push({ w, s });
  }

  const baseTick = g.userData.tick;
  g.userData.tick = t => {
    baseTick?.(t);
    wings.forEach(({ w, s }) => {
      w.rotation.z = -s * (0.15 + Math.sin(t * 1.4) * 0.22);
      w.rotation.y = s * Math.sin(t * 1.4 + 0.5) * 0.08;
    });
    goat.rotation.y = Math.sin(t * 0.9 + 1) * 0.35;
    goat.rotation.x = Math.sin(t * 1.2) * 0.06;
  };
  return g;
}

// ---- Shrieker: a thick ridged stalk, a broad dark cap patterned with pale rosettes, bulbous toes, shriek waves --------
export function buildShrieker(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const stalkM = mat(spec.color, 'skin', { roughness: 0.9 });
  const capM = mat(0x2c2a2a, 'skin', { roughness: 0.85 });
  const paleM = flat(0xd8d2bc, { roughness: 0.7 });
  const gillM = flat(lighten(T, spec.color, 0.7), { roughness: 0.9 });

  const lathe = (pts, m) => {
    const mesh = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 28), m);
    return mesh;
  };
  // Stalk: swells at the foot, narrows at the waist and flares under the cap.
  g.add(lathe([[0.001, 0], [0.34, 0.04], [0.36, 0.2], [0.27, 0.6], [0.25, 1.0], [0.29, 1.3], [0.34, 1.42], [0.001, 1.45]], stalkM));
  // Vertical ridges down the stalk.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = (y) => (y < 0.2 ? 0.34 : y < 0.6 ? 0.3 : y < 1.0 ? 0.26 : 0.29);
    g.add(limb(V(Math.cos(a) * r(0.3), 0.25, Math.sin(a) * r(0.3)), V(Math.cos(a) * r(1.2), 1.3, Math.sin(a) * r(1.2)), 0.02, 0.016, gillM));
  }
  // Cap: a wide dome with a drooping rim, and gills underneath.
  const cap = new T.Group();
  cap.position.y = 1.38;
  cap.add(lathe([[0.001, 0.62], [0.2, 0.6], [0.45, 0.5], [0.66, 0.3], [0.72, 0.1], [0.68, 0.0], [0.4, 0.06], [0.001, 0.08]], capM));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    cap.add(limb(V(Math.cos(a) * 0.12, 0.07, Math.sin(a) * 0.12), V(Math.cos(a) * 0.66, 0.02, Math.sin(a) * 0.66), 0.012, 0.01, gillM));
  }
  // Pale rosettes (ring, spokes and a centre) scattered over the dome, like the cap's web of cells.
  const rosette = (x, z, s) => {
    const y = 0.62 - (x * x + z * z) * 0.62 / 0.45;
    const r = new T.Group();
    r.position.set(x, Math.max(0.2, y) + 0.015, z);
    r.lookAt(x * 3, 2, z * 3);
    r.rotateX(Math.PI / 2);
    const ring = new T.Mesh(new T.TorusGeometry(0.09 * s, 0.012 * s, 6, 18), paleM);
    r.add(ring);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      r.add(limb(V(Math.cos(a) * 0.02 * s, 0, Math.sin(a) * 0.02 * s), V(Math.cos(a) * 0.085 * s, 0, Math.sin(a) * 0.085 * s), 0.006 * s, 0.006 * s, paleM));
    }
    const dot = new T.Mesh(new T.SphereGeometry(0.02 * s, 8, 6), paleM);
    r.add(dot);
    cap.add(r);
  };
  rosette(0, 0, 1.3);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; rosette(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; rosette(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.8); }
  g.add(cap);
  // Rounded toes where the stalk meets the ground.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    g.add(smooth(T, 0.1, 0.07, 0.12, stalkM, V(Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4), { y: -a }));
  }
  // Shriek: rings of sound rising off the cap.
  const waveM = new T.MeshBasicMaterial({ color: 0xe8e4c8, transparent: true, opacity: 0.5 });
  const waves = [0, 1, 2].map(() => {
    const w = new T.Mesh(new T.TorusGeometry(0.5, 0.012, 6, 32), waveM.clone());
    w.rotation.x = Math.PI / 2;
    g.add(w);
    return w;
  });
  g.userData.tick = t => {
    waves.forEach((w, i) => {
      const p = (t * 0.5 + i / 3) % 1;
      w.position.y = 2.15 + p * 0.6;
      w.scale.setScalar(0.6 + p * 0.9);
      w.material.opacity = 0.5 * (1 - p);
    });
    cap.rotation.z = Math.sin(t * 1.3) * 0.015;
  };
  return g;
}

// ---- Mind flayer: a long robe with wide flared sleeves, a hooded cephalopod head with writhing tentacles, a skull charm ----
export function buildMindFlayer(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const robeM = mat(spec.color, 'skin', { roughness: 0.95 });
  const skinM = mat(0xb49aa8, 'skin', { roughness: 0.6 });
  const darkM = flat(lighten(T, spec.color, 0.45), { roughness: 1 });
  const trimM = flat(0xd8c890, { roughness: 0.6 });
  const boneM = flat(0xe4dcc4, { roughness: 0.7 });
  const holeM = flat(0x0a0608);

  const lathe = (pts, m) => new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 24), m);
  // Robe: wide hem, narrow waist, sloping shoulders.
  g.add(lathe([[0.001, 0], [0.62, 0.0], [0.55, 0.35], [0.38, 0.85], [0.3, 1.05], [0.36, 1.35], [0.4, 1.5], [0.14, 1.64], [0.001, 1.66]], robeM));
  // Pale V-shaped trim down the chest.
  g.add(limb(V(-0.2, 1.52, 0.33), V(0, 0.95, 0.35), 0.022, 0.03, trimM));
  g.add(limb(V(0.2, 1.52, 0.33), V(0, 0.95, 0.35), 0.022, 0.03, trimM));
  g.add(limb(V(0, 0.95, 0.35), V(0, 0.2, 0.55), 0.03, 0.04, trimM));

  // Head and hood.
  const head = new T.Group();
  head.position.set(0, 1.82, 0.02);
  head.add(smooth(T, 0.3, 0.36, 0.3, darkM, V(0, 0.04, -0.1)));            // hood, open at the front
  head.add(smooth(T, 0.19, 0.26, 0.2, skinM, V(0, 0, 0.1)));               // domed face
  head.add(smooth(T, 0.15, 0.12, 0.12, skinM, V(0, -0.2, 0.18)));          // jaw and mouth area
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.045, 0.05, 0.03, flat(0xf0ecd8), V(s * 0.09, 0.05, 0.27)));
    head.add(smooth(T, 0.02, 0.025, 0.02, holeM, V(s * 0.09, 0.05, 0.295)));
    head.add(limb(V(s * 0.14, 0.12, 0.25), V(s * 0.05, 0.1, 0.29), 0.012, 0.012, skinM));   // brow
  }
  head.add(smooth(T, 0.04, 0.03, 0.03, holeM, V(0, -0.12, 0.27)));          // nose slits stand in for a nose
  // Tentacles from the mouth: two long trailing ones and two shorter hanging ones.
  const tentacles = [];
  const tent = (side, len, spread, hang) => {
    const piv = new T.Group();
    piv.position.set(side * 0.05, -0.24, 0.26);
    const n = 6;
    let prev = V(0, 0, 0);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const p = V(side * spread * t * t, -hang * t - Math.sin(t * 3) * 0.05, len * t * 0.4);
      piv.add(limb(prev, p, 0.036 * (1 - t * 0.7), 0.036 * (1 - (i / n) * 0.7), skinM));
      prev = p;
    }
    head.add(piv);
    tentacles.push({ piv, side, phase: Math.random() * 6 });
  };
  tent(-1, 1.2, 0.5, 0.65); tent(1, 1.6, 1.0, 0.45);
  tent(-1, 0.9, 0.15, 0.55); tent(1, 0.9, 0.15, 0.55);
  g.add(head);

  // Arms: wide flared sleeves ending in bare, clawed hands.
  const hands = [];
  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.36, 1.45, 0), elbow = V(s * 0.55, 1.2, 0.2), hand = V(s * 0.72, 0.98, 0.58);
    g.add(limb(shoulder, elbow, 0.12, 0.1, robeM));
    const sleeve = spike(T, V(s * 0.66, 1.03, 0.5), elbow, 0.22, robeM);
    g.add(sleeve);
    const cuff = new T.Mesh(new T.TorusGeometry(0.22, 0.018, 6, 20), trimM);
    cuff.position.set(s * 0.66, 1.03, 0.5);
    cuff.quaternion.setFromUnitVectors(V(0, 0, 1), V(s * 0.66, 1.03, 0.5).sub(elbow).normalize());
    g.add(cuff);
    const h = new T.Group();
    h.position.copy(hand);
    h.add(smooth(T, 0.05, 0.04, 0.07, skinM));
    for (let f = -1.5; f <= 1.5; f++) {
      h.add(limb(V(f * 0.025, 0, 0.05), V(f * 0.04 + s * 0.01, -0.04, 0.22), 0.014, 0.008, skinM));
    }
    g.add(h);
    hands.push({ h, s });
  }

  // Skull charm on a cord at the hip.
  g.add(limb(V(0.1, 1.08, 0.3), V(0.3, 0.8, 0.43), 0.008, 0.008, trimM));
  g.add(smooth(T, 0.075, 0.08, 0.07, boneM, V(0.3, 0.72, 0.45)));
  g.add(smooth(T, 0.05, 0.035, 0.05, boneM, V(0.3, 0.65, 0.46)));
  for (const s of [-1, 1]) g.add(smooth(T, 0.02, 0.022, 0.02, holeM, V(0.3 + s * 0.03, 0.74, 0.51)));

  g.userData.tick = t => {
    tentacles.forEach(({ piv, side, phase }) => {
      piv.rotation.z = Math.sin(t * 1.7 + phase) * 0.18 * side;
      piv.rotation.x = Math.sin(t * 1.3 + phase * 1.3) * 0.12;
    });
    hands.forEach(({ h, s }, i) => { h.rotation.x = Math.sin(t * 2 + i) * 0.1; });
    head.rotation.y = Math.sin(t * 0.7) * 0.12;
    g.rotation.z = Math.sin(t * 0.9) * 0.012;
  };
  return g;
}

// ---- Giant wasp / bee: striped abdomen, big eyes, four beating wings, a stinger ----------------------------------
export function buildWasp(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const bee = spec.wasp === 'bee';
  const black = mat(0x15110d, 'skin', { roughness: 0.4 });
  const yellow = mat(bee ? 0xd8a020 : 0xe8c820, 'skin', { roughness: 0.4 });
  const wingMat = new T.MeshStandardMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false, roughness: 0.2 });
  const legMat = flat(0x15110d);

  g.add(smooth(T, 0.26, 0.24, 0.3, bee ? yellow : black, V(0, 0, 0)));
  g.add(smooth(T, 0.1, 0.08, 0.12, black, V(0, -0.03, -0.3)));   // waist
  // Abdomen as a stack of alternating stripes whose radius follows a teardrop.
  for (let i = 0; i < 6; i++) {
    const t = i / 5, rad = 0.22 * Math.sin(0.35 + t * 2.4);
    g.add(smooth(T, rad, rad * 0.95, 0.12, i % 2 ? black : yellow, V(0, -0.1 - t * 0.18, -0.5 - i * 0.15)));
  }
  g.add(spike(T, V(0, -0.3, -1.4), V(0, -0.45, -1.8), 0.035, flat(0x2a1a10)));

  const head = new T.Group();
  head.position.set(0, 0.04, 0.4);
  head.add(smooth(T, 0.2, 0.18, 0.17, yellow));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.1, 0.14, 0.1, flat(0x501810, { roughness: 0.15, metalness: 0.2 }), V(s * 0.14, 0.04, 0.06)));
    head.add(limb(V(s * 0.05, 0.12, 0.12), V(s * 0.16, 0.34, 0.3), 0.012, 0.008, legMat), limb(V(s * 0.16, 0.34, 0.3), V(s * 0.12, 0.42, 0.5), 0.008, 0.005, legMat));
    head.add(limb(V(s * 0.04, -0.12, 0.12), V(s * 0.02, -0.2, 0.26), 0.035, 0.012, flat(0x3a2010)));
  }
  g.add(head);

  const shape = new T.Shape();
  shape.moveTo(0, 0); shape.quadraticCurveTo(0.7, -0.35, 1.4, -0.1); shape.quadraticCurveTo(0.8, 0.28, 0, 0.12); shape.closePath();
  const wingGeo = new T.ShapeGeometry(shape);
  const wings = [];
  for (const s of [-1, 1]) {
    for (const [z, len] of [[0.12, 1], [-0.05, 0.75]]) {
      const pivot = new T.Group();
      pivot.position.set(s * 0.14, 0.2, z);
      const w = new T.Mesh(wingGeo, wingMat);
      w.rotation.x = -Math.PI / 2;
      w.scale.set(s * len, len, len);
      pivot.add(w);
      pivot.userData = { s, len };
      g.add(pivot);
      wings.push(pivot);
    }
  }
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      const root = V(s * 0.12, -0.18, 0.15 - i * 0.12);
      g.add(limb(root, root.clone().add(V(s * 0.16, -0.2, 0.1)), 0.02, 0.014, legMat), limb(root.clone().add(V(s * 0.16, -0.2, 0.1)), root.clone().add(V(s * 0.2, -0.42, 0.18)), 0.014, 0.007, legMat));
    }
  }
  g.userData.tick = t => {
    for (const w of wings) w.rotation.z = w.userData.s * Math.sin(t * 60 + (w.userData.len < 1 ? 1 : 0)) * 0.45;
    g.rotation.x = Math.sin(t * 1.5) * 0.06 - 0.12;
  };
  return g;
}

// ---- Manes: gaunt, pot-bellied, long-armed lesser demon with stringy hair, one big eye and a raised clawed hand ----
export function buildManes(ctx) {
  const { THREE: T, mat, flat, V, ellipsoid, limb } = ctx;
  const g = new T.Group();
  const skin = mat(0x9aa08a, 'skin', { roughness: 0.9 });
  const belly = mat(0xb4b49c, 'skin', { roughness: 0.9 });
  const dark = mat(0x4a4e40, 'skin', { roughness: 0.9 });
  const hairMat = flat(0x17150f);
  const clawMat = flat(0xe4dcc0);
  const teeth = flat(0xe8e2c8);

  const body = new T.Group();
  g.add(body);
  body.add(ellipsoid(0.24, 0.24, 0.16, skin, V(0, 1.38, 0)));               // narrow chest
  body.add(ellipsoid(0.27, 0.3, 0.24, belly, V(0, 1.04, 0.05)));             // big round belly
  body.add(ellipsoid(0.2, 0.14, 0.14, skin, V(0, 0.72, 0)));                 // hips
  for (const s of [-1, 1]) {
    body.add(limb(V(s * 0.13, 0.72, 0), V(s * 0.2, 0.4, 0.06), 0.075, 0.055, skin));
    body.add(limb(V(s * 0.2, 0.4, 0.06), V(s * 0.2, 0.08, 0.0), 0.055, 0.04, skin));
    body.add(ellipsoid(0.07, 0.04, 0.14, dark, V(s * 0.2, 0.04, 0.08)));
    for (let t = -1; t <= 1; t++) body.add(spike(T, V(s * 0.2 + t * 0.04, 0.04, 0.2), V(s * 0.2 + t * 0.05, 0.03, 0.31), 0.016, clawMat));
  }

  // Arms: the left (viewer's right) hangs and clutches; the right is raised with spread claws.
  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new T.Group();
    shoulder.position.set(s * 0.27, 1.48, 0);
    const raised = s === 1;
    const elbow = raised ? V(s * 0.38, 1.6, 0.08) : V(s * 0.36, 1.12, 0.1);
    const hand = raised ? V(s * 0.46, 1.95, 0.14) : V(s * 0.28, 0.9, 0.28);
    const sh = shoulder.position;
    shoulder.add(limb(V(0, 0, 0), elbow.clone().sub(sh), 0.055, 0.042, skin));
    shoulder.add(limb(elbow.clone().sub(sh), hand.clone().sub(sh), 0.042, 0.032, skin));
    const palm = hand.clone().sub(sh);
    shoulder.add(ellipsoid(0.06, 0.07, 0.03, skin, palm));
    for (let f = -2; f <= 2; f++) {
      const base = palm.clone().add(V(f * 0.03, 0.05, 0));
      const tip = base.clone().add(V(f * 0.05, raised ? 0.22 : 0.08, raised ? 0.02 : 0.1));
      shoulder.add(limb(base, tip, 0.014, 0.008, skin));
      shoulder.add(spike(T, tip, tip.clone().add(V(f * 0.02, raised ? 0.06 : 0.02, 0.03)), 0.01, clawMat));
    }
    body.add(shoulder);
    arms.push({ shoulder, raised });
  }

  // Head: bald dome, one huge staring eye, a wide toothy grin and long stringy hair hanging down the back.
  const head = new T.Group();
  head.position.set(0, 1.66, 0.04);
  body.add(head);
  head.add(ellipsoid(0.17, 0.2, 0.17, skin));
  head.add(ellipsoid(0.11, 0.08, 0.1, skin, V(0, -0.12, 0.06)));           // jaw
  // Two staring eyes with dark pupils under a heavy brow.
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.05, 0.055, 0.035, flat(0xf0eee0, { roughness: 0.2 }), V(s * 0.075, 0.05, 0.15)));
    head.add(smooth(T, 0.022, 0.022, 0.016, flat(0x101010), V(s * 0.075, 0.05, 0.18)));
  }
  for (const s of [-1, 1]) head.add(smooth(T, 0.06, 0.02, 0.04, dark, V(s * 0.075, 0.115, 0.14), { z: -s * 0.3 }));   // heavy brows
  head.add(smooth(T, 0.09, 0.025, 0.03, flat(0x2a0e0e), V(0, -0.1, 0.15)));
  for (let i = -3; i <= 3; i++) head.add(spike(T, V(i * 0.022, -0.085, 0.165), V(i * 0.022, -0.125, 0.17), 0.009, teeth));
  for (const s of [-1, 1]) head.add(smooth(T, 0.03, 0.05, 0.02, skin, V(s * 0.17, 0.0, 0)));   // ears
  const hairs = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24 - 0.5) * 3.4;
    const root = V(Math.sin(a) * 0.15, 0.12 + Math.cos(a) * 0.04, -0.06 - Math.abs(a) * 0.015);
    const tip = root.clone().add(V(Math.sin(a) * 0.12, -0.45 - (i % 4) * 0.12, -0.12));
    const strand = limb(root, tip, 0.011, 0.004, hairMat);
    head.add(strand);
    hairs.push(strand);
  }
  head.rotation.x = 0.12;

  g.userData.tick = t => {
    body.rotation.x = 0.1 + Math.sin(t * 1.4) * 0.02;
    for (const a of arms) a.shoulder.rotation.z = a.raised ? Math.sin(t * 2.2) * 0.12 : Math.sin(t * 1.5) * 0.05;
    head.rotation.y = Math.sin(t * 0.9) * 0.12;
  };
  return g;
}

// ---- Rust monster: armoured, plated shell, thin legs, two long feelers and a ribbed tail ending in a propeller ---------
export function buildRustMonster(ctx) {
  const { THREE: T, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const shell = mat(0x8a5a3a, 'skin', { roughness: 0.85, metalness: 0.2 });
  const plate = mat(0xa8704a, 'skin', { roughness: 0.8, metalness: 0.25 });
  const rust = mat(0x6a3a22, 'skin', { roughness: 0.95 });
  const bone = mat(0xc8bca0, 'skin', { roughness: 0.8 });
  const dark = flat(0x120a06);

  // Domed shell tiled with lumpy plates.
  const body = new T.Group();
  g.add(body);
  body.add(smooth(T, 0.4, 0.3, 0.58, rust, V(0, 0.78, 0)));
  const rows = [[0.18, 3, 0.15], [0.45, 7, 0.15], [0.72, 11, 0.14], [1.0, 14, 0.14], [1.27, 17, 0.13]];
  let k = 0;
  for (const [phi, count, size] of rows) {
    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2 + (k % 2) * 0.2;
      const x = Math.sin(phi) * Math.cos(th) * 0.4, y = Math.cos(phi) * 0.3, z = Math.sin(phi) * Math.sin(th) * 0.58;
      const p = smooth(T, size, size * 0.4, size, k++ % 3 ? plate : shell, V(x * 1.03, 0.78 + y * 1.03, z * 1.03));
      p.quaternion.setFromUnitVectors(V(0, 1, 0), V(x / 0.16, y / 0.09, z / 0.34).normalize());
      body.add(p);
    }
  }
  body.add(smooth(T, 0.13, 0.05, 0.13, plate, V(0, 1.085, 0)));

  // Thin, bony legs: front pair reach forward, hind pair splay back.
  const legMat = bone;
  for (const s of [-1, 1]) {
    for (const front of [true, false]) {
      const z = front ? 0.38 : -0.34;
      const hip = V(s * 0.3, 0.62, z);
      const knee = V(s * 0.48, 0.38, z + (front ? 0.14 : -0.12));
      const foot = V(s * 0.42, 0.03, z + (front ? 0.36 : -0.08));
      g.add(limb(hip, knee, 0.05, 0.035, legMat), limb(knee, foot, 0.035, 0.022, legMat));
      for (const t of [-1, 0, 1]) g.add(spike(T, foot.clone().add(V(0, 0.01, 0.02)), foot.clone().add(V(t * 0.06 + s * 0.02, 0, 0.2)), 0.014, dark));
    }
  }

  // Small low head with a dark mouth.
  const head = new T.Group();
  head.position.set(0, 0.52, 0.66);
  g.add(head);
  head.add(smooth(T, 0.12, 0.1, 0.17, bone, V(0, 0, 0.05)));
  head.add(smooth(T, 0.07, 0.04, 0.09, dark, V(0, -0.05, 0.16)));
  for (const s of [-1, 1]) head.add(smooth(T, 0.025, 0.025, 0.025, dark, V(s * 0.07, 0.04, 0.15)));

  // Two very long, thin feelers that trail up and back from the head.
  const feelers = [];
  for (const s of [-1, 1]) {
    const f = new T.Group();
    f.position.set(s * 0.05, 0.03, 0.14);
    const pts = [V(0, 0, 0), V(s * 0.1, 0.1, -0.1), V(s * 0.2, 0.32, -0.35), V(s * 0.3, 0.6, -0.7), V(s * 0.4, 0.8, -1.1)];
    for (let i = 1; i < pts.length; i++) f.add(limb(pts[i - 1], pts[i], 0.014 - i * 0.002, 0.012 - i * 0.002, bone));
    head.add(f);
    feelers.push({ f, s });
  }

  // Ribbed tail curling up behind the shell and ending in a two-bladed propeller.
  const tail = new T.Group();
  tail.position.set(0, 0.7, -0.5);
  g.add(tail);
  const n = 12;
  let prev = V(0, 0, 0);
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const p = V(0, 0.05 + u * 1.05 + Math.sin(u * Math.PI) * 0.02, -0.15 - Math.sin(u * Math.PI * 0.9) * 0.55);
    tail.add(limb(prev, p, 0.07 - u * 0.03, 0.065 - u * 0.03, bone));
    tail.add(smooth(T, 0.09 - u * 0.04, 0.025, 0.09 - u * 0.04, plate, p));
    prev = p;
  }
  const prop = new T.Group();
  prop.position.copy(prev).add(V(0, 0.08, 0));
  const bladeMat = flat(0xd8ccae, { roughness: 0.6 });
  prop.add(smooth(T, 0.04, 0.04, 0.04, bone));
  for (const s of [-1, 1]) prop.add(smooth(T, 0.28, 0.03, 0.075, bladeMat, V(s * 0.17, 0, 0), { z: s * 0.35 }));
  tail.add(prop);

  g.userData.tick = t => {
    tail.rotation.y = Math.sin(t * 1.3) * 0.12;
    prop.rotation.y = t * 5;
    for (const { f, s } of feelers) { f.rotation.y = Math.sin(t * 1.8 + s) * 0.08; f.rotation.z = Math.sin(t * 1.4 + s) * 0.05; }
    head.rotation.y = Math.sin(t * 0.9) * 0.1;
    body.position.y = Math.sin(t * 2) * 0.01;
  };
  return g;
}

// ---- Shadow: a ragged mass of darkness with two glaring white eyes and long, clawed hands -------------------------
export function buildShadow(ctx) {
  const { THREE: T, V, limb } = ctx;
  const g = new T.Group();
  const dark = new T.MeshStandardMaterial({ color: 0x0b0b10, roughness: 1, metalness: 0 });
  const dim = new T.MeshStandardMaterial({ color: 0x15151c, roughness: 1, metalness: 0 });
  const eyeMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const claw = new T.MeshStandardMaterial({ color: 0xcfcab8, roughness: 0.5 });

  const body = new T.Group();
  g.add(body);
  body.add(smooth(T, 0.55, 0.7, 0.4, dark, V(0, 0.95, 0)));        // hunched torso of shadow
  body.add(smooth(T, 0.75, 0.35, 0.6, dim, V(0, 0.4, -0.1)));      // low trailing mass
  const head = new T.Group();
  head.position.set(0, 1.62, 0.12);
  body.add(head);
  head.add(smooth(T, 0.3, 0.36, 0.28, dark));
  for (const s of [-1, 1]) {
    const e = smooth(T, 0.07, 0.035, 0.02, eyeMat, V(s * 0.11, 0.04, 0.26), { z: -s * 0.35 });
    head.add(e);
  }
  // Wispy hair-like tatters rising off the head.
  const wisps = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14 - 0.5) * 3.2;
    const root = V(Math.sin(a) * 0.2, 0.28, -0.04 - Math.abs(a) * 0.02);
    const tip = root.clone().add(V(Math.sin(a) * 0.22, 0.12 + (i % 3) * 0.08, -0.3 - (i % 4) * 0.06));
    const w = limb(root, tip, 0.02, 0.004, dark);
    head.add(w);
    wisps.push(w);
  }

  // Ragged hanging tatters all round the body and trailing behind.
  const tatters = [];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const r = 0.45 + (i % 3) * 0.12;
    const top = V(Math.cos(a) * r * 0.8, 1.0 + (i % 4) * 0.1, Math.sin(a) * r * 0.55);
    const bot = V(Math.cos(a) * (r + 0.2), 0.0 + (i % 5) * 0.06, Math.sin(a) * (r + 0.2) * 0.75 - 0.15);
    const t = new T.Group();
    t.add(limb(top, bot, 0.05, 0.008, i % 2 ? dark : dim));
    body.add(t);
    tatters.push({ t, p: i });
  }

  // Arms reaching forward, each ending in a big hand with long hooked claws.
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.45, 1.3, 0.05);
    const elbow = V(s * 0.3, -0.25, 0.35), hand = V(s * 0.15, -0.55, 0.75);
    arm.add(limb(V(0, 0, 0), elbow, 0.12, 0.09, dark), limb(elbow, hand, 0.09, 0.07, dark));
    arm.add(smooth(T, 0.1, 0.07, 0.12, dark, hand.clone().add(V(0, 0, 0.05))));
    for (let f = -2; f <= 2; f++) {
      const b = hand.clone().add(V(f * 0.045, -0.02, 0.1));
      const tip = b.clone().add(V(f * 0.06 + s * 0.02, -0.2, 0.34));
      arm.add(spike(T, b, tip, 0.026, claw));
    }
    body.add(arm);
    arms.push({ arm, s });
  }

  g.userData.tick = t => {
    body.position.y = Math.sin(t * 1.3) * 0.04;
    head.rotation.y = Math.sin(t * 0.7) * 0.15;
    for (const { arm, s } of arms) { arm.rotation.x = Math.sin(t * 1.6 + s) * 0.1; arm.rotation.z = s * (0.05 + Math.sin(t * 1.1) * 0.05); }
    for (const { t: tt, p } of tatters) tt.rotation.z = Math.sin(t * 1.8 + p) * 0.06;
    for (const w of wisps) w.rotation.z = Math.sin(t * 2.4 + w.position.x * 9) * 0.1;
  };
  return g;
}

// ---- Willowisp: a glowing orb with a soft halo and orbiting sparks; no body, no background ------------------------
export function buildWisp(ctx) {
  const { THREE: T } = ctx;
  const g = new T.Group();
  const glow = (r, color, opacity) => new T.Mesh(new T.SphereGeometry(r, 20, 14), new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  const core = glow(0.16, 0xf4fff0, 1);
  const mid = glow(0.26, 0x9af0c8, 0.45);
  const halo = glow(0.45, 0x4ad0b0, 0.16);
  const orb = new T.Group();
  orb.position.y = 0.5;
  orb.add(core, mid, halo);
  const sparks = [];
  for (let i = 0; i < 6; i++) {
    const s = glow(0.035, 0xd8fff0, 0.9);
    orb.add(s);
    sparks.push(s);
  }
  const light = new T.PointLight(0x7af0c8, 0.9, 6);
  orb.add(light);
  g.add(orb);
  g.userData.tick = t => {
    const f = 1 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 3.1) * 0.06;
    mid.scale.setScalar(f);
    halo.scale.setScalar(1 + Math.sin(t * 2.2) * 0.15);
    light.intensity = 0.8 + Math.sin(t * 6.1) * 0.2;
    orb.position.y = 0.5 + Math.sin(t * 1.4) * 0.08;
    sparks.forEach((s, i) => {
      const a = t * (1.2 + i * 0.25) + i * 1.05;
      s.position.set(Math.cos(a) * 0.4, Math.sin(a * 1.7) * 0.18, Math.sin(a) * 0.4);
    });
  };
  return g;
}

// ---- Stirge: round feathered body, spiky crest, drooping lids, a long proboscis and bat wings -------------------
export function buildStirge(ctx) {
  const { THREE: T, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const fur = mat(0x9a5a38, 'skin', { roughness: 0.9 });
  const belly = mat(0xc89a6a, 'skin', { roughness: 0.9 });
  const lid = mat(0x7a4a30, 'skin', { roughness: 0.8 });
  const beakMat = flat(0xd6b46a, { roughness: 0.5 });
  const clawMat = flat(0x2a2018);
  const membrane = new T.MeshStandardMaterial({ color: 0x2c2028, side: T.DoubleSide, roughness: 0.85 });
  const bone = flat(0x1c1418);

  const body = new T.Group();
  body.rotation.x = 0.35; // chest forward, tail low
  g.add(body);
  body.add(smooth(T, 0.3, 0.36, 0.3, fur, V(0, 0, 0)));
  body.add(smooth(T, 0.22, 0.26, 0.2, belly, V(0, -0.05, 0.14)));
  // Feather tufts speckling the chest and flanks.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, y = -0.25 + (i % 5) * 0.12;
    const p = V(Math.sin(a) * 0.27, y, Math.cos(a) * 0.27 + 0.04);
    body.add(spike(T, p, p.clone().add(V(Math.sin(a) * 0.08, -0.07, Math.cos(a) * 0.08)), 0.03, i % 2 ? fur : belly));
  }
  // Short fanned tail feathers.
  for (let i = -1; i <= 1; i++) body.add(spike(T, V(i * 0.04, -0.3, -0.18), V(i * 0.14, -0.55, -0.4), 0.04, fur));

  const head = new T.Group();
  head.position.set(0, 0.34, 0.2);
  body.add(head);
  head.add(smooth(T, 0.2, 0.19, 0.2, fur));
  // Big round eyes under heavy, drooping lids.
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.075, 0.075, 0.07, flat(0xe6e070, { roughness: 0.2 }), V(s * 0.12, 0.02, 0.14)));
    head.add(smooth(T, 0.03, 0.035, 0.02, flat(0x101010), V(s * 0.14, 0.0, 0.2)));
    head.add(smooth(T, 0.09, 0.05, 0.085, lid, V(s * 0.12, 0.06, 0.145)));
  }
  // Crest: a spiky fan of feathers swept back from the crown.
  for (let i = 0; i < 15; i++) {
    const a = (i / 14 - 0.5) * 2.6;
    const base = V(Math.sin(a) * 0.12, 0.15, -0.02 - Math.abs(a) * 0.03);
    head.add(spike(T, base, base.clone().add(V(Math.sin(a) * 0.2, 0.5 - Math.abs(a) * 0.1, -0.2)), 0.034, i % 2 ? fur : lid));
  }
  // The long thin proboscis.
  head.add(spike(T, V(0, -0.04, 0.17), V(0, -0.2, 1.1), 0.05, beakMat));
  head.add(smooth(T, 0.07, 0.06, 0.08, beakMat, V(0, -0.03, 0.2)));

  // Dangling legs with three hooked claws each.
  for (const s of [-1, 1]) {
    const hip = V(s * 0.13, -0.3, 0.05), knee = V(s * 0.17, -0.5, 0.0), foot = V(s * 0.15, -0.68, 0.14);
    body.add(limb(hip, knee, 0.04, 0.03, belly), limb(knee, foot, 0.03, 0.02, belly));
    for (const d of [-0.07, 0, 0.07]) body.add(spike(T, foot, foot.clone().add(V(d, -0.14, 0.1)), 0.014, clawMat));
  }

  // Bat wings: a scalloped membrane stretched between finger bones.
  const rim = [[1.6, 0], [1.2, 0.55], [0.95, 0.35], [0.8, 0.75], [0.5, 0.5], [0.3, 0.8]];
  const shape = new T.Shape();
  shape.moveTo(0, -0.15); shape.quadraticCurveTo(0.8, -0.38, 1.6, 0);
  for (const [x, y] of rim.slice(1)) shape.lineTo(x, y);
  shape.lineTo(0, 0.5); shape.closePath();
  const wingGeo = new T.ShapeGeometry(shape);
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(s * 0.22, 0.12, 0.02);
    const w = new T.Mesh(wingGeo, membrane);
    w.rotation.x = -Math.PI / 2;
    w.scale.x = s;
    pivot.add(w);
    // Arm and finger bones: shape (x, y) lies at (x, 0, -y) in the pivot.
    pivot.add(limb(V(0, 0, 0.1), V(s * 0.8, 0.02, 0.2), 0.03, 0.02, bone));
    pivot.add(limb(V(s * 0.8, 0.02, 0.2), V(s * 1.6, 0, 0), 0.02, 0.01, bone));
    for (const [x, y] of rim.slice(1)) pivot.add(limb(V(s * 0.8, 0.02, 0.2), V(s * x, 0, -y), 0.012, 0.006, bone));
    pivot.userData = { s };
    g.add(pivot);
    wings.push(pivot);
  }
  g.userData.tick = t => {
    for (const w of wings) w.rotation.z = w.userData.s * Math.sin(t * 9) * 0.5;
    g.rotation.x = Math.sin(t * 1.5) * 0.05;
  };
  return g;
}

// ---- Aviak: an upright bird-man with a hooked beak, layered feathers, folded wing-arms and taloned bird legs --------
export function buildAviak(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const main = spec.color ?? 0x3a3f58;
  const plume = mat(main, 'skin', { roughness: 0.9 });
  const dark = mat(lighten(T, main, 0.6), 'skin', { roughness: 0.9 });
  const pale = mat(lighten(T, main, 1.7), 'skin', { roughness: 0.9 });
  const skin = flat(0xb89a78, { roughness: 0.8 });
  const beakMat = flat(0xd8b24a, { roughness: 0.4 });
  const clawMat = flat(0x1c1814, { roughness: 0.5 });
  const leather = flat(0x5a3e28, { roughness: 0.85 });

  const body = new T.Group();
  body.rotation.x = 0.18; // hunched, chest forward
  g.add(body);
  const hipY = 0.95;
  body.add(smooth(T, 0.3, 0.42, 0.26, plume, V(0, hipY + 0.5, 0)));
  body.add(smooth(T, 0.22, 0.34, 0.2, pale, V(0, hipY + 0.45, 0.12)));
  body.add(smooth(T, 0.27, 0.2, 0.24, dark, V(0, hipY + 0.05, -0.02)));
  // Belt and a pouch.
  const belt = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.07, 18), leather);
  belt.position.set(0, hipY + 0.18, 0);
  body.add(belt);
  body.add(smooth(T, 0.08, 0.1, 0.06, leather, V(0.24, hipY + 0.05, 0.1)));
  // Rows of chest and shoulder feathers.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, row = i % 3, y = hipY + 0.3 + row * 0.18;
    const r = 0.27 - row * 0.02;
    const p = V(Math.sin(a) * r, y, Math.cos(a) * r * 0.85);
    body.add(spike(T, p, p.clone().add(V(Math.sin(a) * 0.08, -0.14, Math.cos(a) * 0.07)), 0.035, i % 2 ? plume : dark));
  }
  // Ruffed neck collar.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const p = V(Math.sin(a) * 0.14, hipY + 0.9, Math.cos(a) * 0.12);
    body.add(spike(T, p, p.clone().add(V(Math.sin(a) * 0.12, -0.14, Math.cos(a) * 0.1)), 0.035, pale));
  }

  // Head: round skull, big hooked beak, ringed yellow eyes and a swept-back crest.
  const head = new T.Group();
  head.position.set(0, hipY + 1.08, 0.1);
  body.add(head);
  head.add(smooth(T, 0.17, 0.19, 0.19, plume));
  head.add(smooth(T, 0.12, 0.1, 0.1, pale, V(0, -0.1, 0.08)));
  const upper = new T.Mesh(new T.ConeGeometry(0.1, 0.34, 14), beakMat);
  upper.rotation.x = Math.PI / 2 + 0.25;
  upper.position.set(0, -0.02, 0.3);
  head.add(upper);
  head.add(spike(T, V(0, 0.0, 0.42), V(0, -0.12, 0.5), 0.045, beakMat)); // hooked tip
  const lower = new T.Mesh(new T.ConeGeometry(0.07, 0.22, 12), beakMat);
  lower.rotation.x = Math.PI / 2 - 0.1;
  lower.position.set(0, -0.1, 0.25);
  head.add(lower);
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.055, 0.055, 0.04, flat(0xf0d040, { emissive: 0xf0d040, emissiveIntensity: 0.5, roughness: 0.2 }), V(s * 0.115, 0.04, 0.13)));
    head.add(smooth(T, 0.025, 0.03, 0.02, flat(0x050505), V(s * 0.125, 0.04, 0.165)));
    head.add(smooth(T, 0.07, 0.03, 0.06, dark, V(s * 0.115, 0.1, 0.12))); // brow
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 1.6;
    const base = V(Math.sin(a) * 0.08, 0.16, 0.0);
    head.add(spike(T, base, base.clone().add(V(Math.sin(a) * 0.1, 0.18 - Math.abs(a) * 0.05, -0.26)), 0.03, i % 2 ? dark : plume));
  }

  // Wing-arms hang at the sides: a bare forearm with a hand below a feathered wing that folds back and flaps.
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(s * 0.33, hipY + 0.85, 0);
    pivot.userData = { s };
    const elbow = V(s * 0.12, -0.38, -0.05), hand = V(s * 0.1, -0.72, 0.14);
    pivot.add(smooth(T, 0.1, 0.1, 0.1, plume, V(0, 0, 0)));
    pivot.add(limb(V(0, 0, 0), elbow, 0.08, 0.06, plume));
    pivot.add(limb(elbow, hand, 0.06, 0.04, skin));
    pivot.add(smooth(T, 0.06, 0.07, 0.05, skin, hand));
    for (const d of [-0.04, 0, 0.04]) pivot.add(spike(T, hand, hand.clone().add(V(d, -0.1, 0.06)), 0.014, clawMat));
    // Layered primaries and coverts fanning back from the forearm.
    for (let i = 0; i < 9; i++) {
      const f = i / 8;
      const from = V(s * 0.1, -0.1 - f * 0.45, -0.08);
      const to = V(s * (0.5 + 0.3 * Math.sin(f * 2.4)), -0.3 - f * 0.75, -0.42 - f * 0.12);
      pivot.add(spike(T, from, to, 0.055 - f * 0.012, i % 2 ? dark : plume));
    }
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const from = V(s * 0.08, -0.05 - f * 0.35, -0.04);
      const to = V(s * (0.3 + 0.1 * f), -0.2 - f * 0.55, -0.22);
      pivot.add(spike(T, from, to, 0.06, pale));
    }
    body.add(pivot);
    wings.push(pivot);
  }

  // Tail: a fan of long feathers behind the hips.
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 1.1;
    const from = V(0, hipY + 0.05, -0.2);
    body.add(spike(T, from, V(Math.sin(a) * 0.38, hipY - 0.55, -0.6 - Math.cos(a) * 0.3), 0.06, i % 2 ? dark : plume));
  }

  // Digitigrade bird legs: feathered thigh, long scaled shank, backward knee, three toes and a rear spur.
  const scaly = flat(0xc8a040, { roughness: 0.6 });
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new T.Group();
    leg.userData = { s };
    const hip = V(s * 0.15, hipY, 0), knee = V(s * 0.17, hipY - 0.35, 0.18), ankle = V(s * 0.17, 0.2, -0.05), foot = V(s * 0.17, 0.04, 0.1);
    leg.add(smooth(T, 0.12, 0.2, 0.12, plume, V(s * 0.16, hipY - 0.16, 0.08)));
    leg.add(limb(hip, knee, 0.1, 0.07, plume));
    leg.add(limb(knee, ankle, 0.055, 0.035, scaly));
    leg.add(limb(ankle, foot, 0.035, 0.03, scaly));
    for (const d of [-0.1, 0, 0.1]) leg.add(spike(T, foot, V(s * 0.17 + d, 0.02, 0.4), 0.028, scaly), spike(T, V(s * 0.17 + d, 0.02, 0.36), V(s * 0.17 + d, -0.02, 0.5), 0.02, clawMat));
    leg.add(spike(T, ankle, V(s * 0.17, 0.05, -0.28), 0.025, clawMat));
    g.add(leg);
    legs.push(leg);
  }

  g.userData.tick = t => {
    const breath = Math.sin(t * 1.8);
    body.position.y = breath * 0.012;
    head.rotation.y = Math.sin(t * 0.9) * 0.35;
    head.rotation.x = Math.sin(t * 2.3) * 0.05;
    for (const w of wings) w.rotation.z = w.userData.s * (0.06 + Math.max(0, Math.sin(t * 0.7)) ** 6 * 0.4);
  };
  return g;
}


// ---- Elephant: massive barrel body, pillar legs, fan ears, a curling trunk and curved ivory tusks --------------------
export function buildElephant(ctx) {
  const { THREE: T, spec, mat, flat, V, ellipsoid, limb } = ctx;
  const g = new T.Group();
  const hide = mat(spec.color, 'skin', { roughness: 0.95 });
  const inner = flat(lighten(T, spec.color, 1.25), { roughness: 0.9 });
  const ivory = flat(0xf0e8d0, { roughness: 0.35 });
  const nail = flat(0xcfc6b0, { roughness: 0.6 });
  const body = new T.Group();
  g.add(body);
  body.add(ellipsoid(0.62, 0.62, 0.95, hide, V(0, 1.35, -0.05)));
  body.add(ellipsoid(0.5, 0.5, 0.55, hide, V(0, 1.5, 0.55)));
  body.add(ellipsoid(0.4, 0.38, 0.4, hide, V(0, 1.4, -0.6)));
  for (const [sx, z] of [[-1, 0.5], [1, 0.5], [-1, -0.55], [1, -0.55]]) {
    const top = V(sx * 0.4, 1.1, z), foot = V(sx * 0.4, 0.1, z + 0.02);
    body.add(limb(top, foot, 0.25, 0.2, hide));
    body.add(ellipsoid(0.24, 0.1, 0.28, hide, V(sx * 0.4, 0.07, z + 0.04)));
    for (const d of [-0.1, 0, 0.1]) body.add(ellipsoid(0.045, 0.04, 0.04, nail, V(sx * 0.4 + d, 0.07, z + 0.3)));
  }
  const head = new T.Group();
  head.position.set(0, 1.75, 1.05);
  body.add(head);
  head.add(ellipsoid(0.38, 0.42, 0.42, hide, V(0, 0, 0)));
  head.add(ellipsoid(0.3, 0.3, 0.22, hide, V(0, 0.12, 0.12)));
  for (const s of [-1, 1]) {
    const ear = ellipsoid(0.05, 0.5, 0.42, hide, V(s * 0.45, 0.02, -0.12));
    ear.rotation.y = -s * 0.5;
    head.add(ear);
    const lining = ellipsoid(0.03, 0.4, 0.33, inner, V(s * 0.43, 0.0, -0.1));
    lining.rotation.y = -s * 0.5;
    head.add(lining);
    head.add(ellipsoid(0.05, 0.05, 0.04, flat(0x120e0c), V(s * 0.3, 0.12, 0.32)));
    // Tusks sweep down, out and forward.
    const pts = [V(s * 0.2, -0.18, 0.3), V(s * 0.3, -0.5, 0.45), V(s * 0.34, -0.72, 0.8), V(s * 0.3, -0.62, 1.15)];
    for (let i = 0; i < 3; i++) head.add(limb(pts[i], pts[i + 1], 0.07 - i * 0.015, 0.06 - i * 0.015, ivory));
  }
  // Trunk: a tapering chain of segments that hangs and curls up at the tip.
  const trunkPts = [V(0, -0.05, 0.42), V(0, -0.35, 0.6), V(0, -0.85, 0.72), V(0, -1.3, 0.78), V(0, -1.5, 0.95), V(0, -1.45, 1.2)];
  const trunk = new T.Group();
  head.add(trunk);
  for (let i = 0; i < trunkPts.length - 1; i++) trunk.add(limb(trunkPts[i], trunkPts[i + 1], 0.17 - i * 0.025, 0.145 - i * 0.025, hide));
  // Tail with a tuft.
  const tail = new T.Group();
  tail.position.set(0, 1.45, -1.0);
  body.add(tail);
  tail.add(limb(V(0, 0, 0), V(0, -0.65, -0.12), 0.04, 0.025, hide));
  tail.add(ellipsoid(0.05, 0.13, 0.05, flat(0x2a2420), V(0, -0.72, -0.13)));
  g.userData.tick = t => {
    trunk.rotation.x = Math.sin(t * 0.9) * 0.12;
    head.rotation.y = Math.sin(t * 0.5) * 0.12;
    tail.rotation.x = Math.sin(t * 1.7) * 0.2;
  };
  return g;
}
