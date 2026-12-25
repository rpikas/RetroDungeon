// Photo-real procedural dragons modelled on the AD&D Monster Manual species. The body, neck, tail, legs, head and horns
// are smooth lofted tubes with painted overlapping scales (colour + bump maps), plated bellies, fanned frills, bat wings
// with finger bones and scalloped membranes, and curved claws. Every dragon faces +z and stands on y = 0.

const cache = new Map();
const DEG = Math.PI / 180;

const seeded = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Species. base/belly/membrane/horn are sRGB hex colours; the rest shape the head, horns, frills and crest.
const SPECIES = {
  wyvern: { bulk: 0.88, neck: 0.82, snout: 0.74, horns: ['sickle'], crest: 'ridge', tail: 1.18, scallop: 0.29 },
  red: { base: 0x9c2a1a, belly: 0xd8a35e, membrane: 0xb04030, horn: 0x6a5846, eye: 0xffa010, bulk: 1.25, neck: 1.45, snout: 0.52, width: 1.57, depth: 1.28, head: 1.2,
    horns: ['swept', 'cheek', 'brow'], frill: ['jaw'], crest: 'plates', crestH: 1.1, cols: 13, tail: 1, scallop: 0.15 },
  blue: { base: 0x3a6cae, belly: 0xa9bdcf, membrane: 0x2c5688, horn: 0xcfc6a8, eye: 0xffe040, bulk: 1, neck: 1, snout: 0.64, width: 1.15, depth: 1.25, head: 1,
    horns: ['nose', 'brow', 'cheek'], frill: ['jaw'], crest: 'spikes', crestH: 0.9, cols: 15, tail: 1, scallop: 0.2 },
  green: { base: 0x47873a, belly: 0xb9c27a, membrane: 0x2e5c27, horn: 0xcdbf93, eye: 0xffe040, bulk: 0.95, neck: 0.95, snout: 1.35, width: 0.85, depth: 0.9, head: 1,
    horns: ['nose'], frill: ['headsail'], crest: 'sail', crestH: 1.1, cols: 15, tail: 1.2, scallop: 0.12 },
  black: { base: 0x2b2c33, belly: 0x5d5862, membrane: 0x1c1c22, horn: 0x8a8274, eye: 0xff5030, bulk: 0.88, neck: 0.85, snout: 1.25, width: 0.75, depth: 0.85, head: 1,
    horns: ['lance'], frill: ['fins'], crest: 'ridge', crestH: 0.9, cols: 16, rough: 0.4, tail: 1.1, scallop: 0.38 },
  white: { base: 0xdfe6ea, belly: 0xf6f7f1, membrane: 0xa9c6dc, horn: 0xc8dce8, eye: 0x50b8ff, bulk: 1.1, neck: 1.15, snout: 0.75, width: 1.2, depth: 1.1, head: 1.05,
    horns: ['sickle'], frill: [], crest: 'plates', crestH: 0.65, cols: 12, rough: 0.5, tail: 0.8, scallop: 0.1 },
  gold: { base: 0xd2a01c, belly: 0xefd078, membrane: 0x9c7418, horn: 0xe8d9a0, eye: 0xffffff, bulk: 0.72, neck: 0.87, snout: 0.84, width: 1, depth: 1, head: 1.05,
    horns: ['long', 'brow'], frill: ['mane'], crest: 'ridge', crestH: 0.8, barbels: true, cols: 16, metal: 0.15, rough: 0.35, wingless: true },
  silver: { base: 0xbcc4cc, belly: 0xe9edf1, membrane: 0x9a8ca8, horn: 0xe0e4e8, eye: 0x90d8ff, bulk: 0.98, neck: 0.95, snout: 1.15, width: 0.85, depth: 0.95, head: 1,
    horns: ['swept'], frill: [], crest: 'sail', crestH: 1.5, cols: 17, metal: 0.15, rough: 0.35, tail: 1.05, scallop: 0.25 },
  brass: { base: 0xad7828, belly: 0xc89343, membrane: 0xcba75e, horn: 0xe0be79, eye: 0xffce59, bulk: 0.92, neck: 0.86, snout: 0.54, width: 0.98, depth: 0.92, head: 1.1,
    horns: [], frill: [], crest: 'ridge', crestH: 0.22, cols: 12, metal: 0.24, rough: 0.4, tail: 0.95, scallop: 0.088 },
  bronze: { base: 0x96622a, belly: 0xc29a58, membrane: 0x5e8a6a, horn: 0xb89a62, eye: 0x70e0b0, bulk: 1.05, neck: 1.05, snout: 1.1, width: 1, depth: 1, head: 1,
    horns: ['ram', 'brow'], frill: [], crest: 'plates', crestH: 0.72, cols: 14, metal: 0.15, rough: 0.4, tail: 1.05, scallop: 0.3 },
  copper: { base: 0xb4562c, belly: 0xd89c6a, membrane: 0x844628, horn: 0x5a4030, eye: 0xffc040, bulk: 0.71, neck: 0.58, snout: 0.68, width: 0.95, depth: 0.97, head: 0.68,
    horns: ['backswept'], frill: [], crest: 'ridge', crestH: 0.65, cols: 13, metal: 0.15, rough: 0.42, tail: 0.9, scallop: 0.1 },
  platinum: { base: 0xd0d6de, belly: 0xf0f3f8, membrane: 0x9aa8bc, horn: 0xeef0f4, eye: 0x60a0ff, bulk: 1.12, neck: 1.05, snout: 1.1, width: 0.95, depth: 1, head: 1.1,
    horns: ['long', 'brow'], frill: ['jaw'], crest: 'sail', crestH: 1.1, barbels: true, cols: 17, metal: 0.15, rough: 0.3, tail: 1.1, scallop: 0.15 },
  chromatic: { base: 0x6a3a8a, belly: 0xd0a8c8, membrane: 0x4a2860, horn: 0xcfc6a8, eye: 0xff9030, bulk: 1.15, neck: 1.1, snout: 1, width: 1.05, depth: 1.05, head: 1.1,
    horns: ['swept', 'nose', 'cheek', 'brow'], frill: ['ears', 'jaw'], crest: 'plates', crestH: 1.2, cols: 13, tail: 1.1, scallop: 0.2 },
  default: { base: 0x4d7a3a, belly: 0xc0b078, membrane: 0x365a2c, horn: 0xcdbf93, eye: 0xffc040, bulk: 1, neck: 1, snout: 1, width: 1, depth: 1, head: 1,
    horns: ['swept', 'brow'], frill: ['jaw'], crest: 'spikes', crestH: 1, cols: 14, tail: 1, scallop: 0.15 }
};

// Five neck stations from the chest to the skull, in (height, forward reach) pairs.
const POSTURE = {
  wyvern:   { neck: [[1.68,1.58],[1.91,2.1],[2.24,2.52],[2.47,2.89],[2.66,3.22]], pitch: -0.16 },
  red:      { neck: [[2,1.32],[3,1.25],[3.82,1.74],[3.95,2.6],[3.27,3.23]], pitch: 0.56 },
  blue:     { neck: [[1.84,1.61],[2.48,2.21],[3.19,1.61],[3.91,1.15],[4.42,1.88]], pitch: -0.119 },
  black:    { neck: [[1.71,1.64],[2.22,2.25],[2.94,2.48],[3.61,1.98],[4.16,2.06]], pitch: 0.31 },
  white:    { neck: [[1.91,1.64],[2.66,1.92],[3.52,1.61],[4.32,1.21],[4.94,1.69]], pitch: 0.31 },
  green:    { neck: [[1.92,1.58],[2.97,1.91],[4.19,1.88],[4.93,2.48],[4.61,3.51]], pitch: 0.533 },
  gold:     { neck: [[1.83,1.63],[2.54,2.08],[3.34,1.94],[3.96,1.68],[4.22,2.22]], pitch: 0.35 },
  brass:    { neck: [[1.98,1.51],[2.63,1.46],[3.3,1.01],[3.98,0.93],[4.42,1.28]], pitch: -0.055 },
  bronze:   { neck: [[1.76,1.68],[2.37,2.19],[3.38,1.98],[4.14,2.31],[4.29,3.12]], pitch: 0.283 },
  copper:   { neck: [[1.66,2.01],[2.08,2.55],[2.69,2.41],[3.35,1.93],[3.92,1.77]], pitch: 0.08 },
  silver:   { neck: [[1.95,1.46],[2.48,1.89],[3.14,2.03],[3.94,1.95],[4.58,2.17]], pitch: 0.04 },
  platinum: { neck: [[1.98,1.57],[2.56,2.17],[3.28,2.5],[4.04,2.36],[4.55,2.14]], pitch: 0.18 }
};

const canvas = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
const chan = (hex, f, a = 1) => `rgba(${Math.min(255, (((hex >> 16) & 255) * f) | 0)},${Math.min(255, (((hex >> 8) & 255) * f) | 0)},${Math.min(255, ((hex & 255) * f) | 0)},${a})`;

// Calls draw at every wrapped copy of (x, y) that touches the square tile, so the texture repeats seamlessly.
function wrapped(S, x, y, m, draw) {
  for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) {
    const px = x + dx, py = y + dy;
    if (px >= -m && px <= S + m && py >= -m && py <= S + m) draw(px, py);
  }
}

function textureOf(THREE, c, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function blotches(g, S, rnd, n, strong) {
  for (let k = 0; k < n; k++) {
    const x = rnd() * S, y = rnd() * S, r = 40 + rnd() * 90, dark = rnd() < 0.5;
    wrapped(S, x, y, r, (px, py) => {
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, dark ? `rgba(0,0,0,${strong})` : `rgba(255,255,255,${strong * 0.7})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
    });
  }
}

// Overlapping fish-style scales, the upper rows lying over the lower ones; the second canvas is the matching height map.
function scaleTextures(THREE, hex, cols) {
  const key = `s${hex}:${cols}`;
  if (cache.has(key)) return cache.get(key);
  const S = 512, rnd = seeded(hex ^ (cols * 7919));
  const rows = Math.round(cols * 1.3 / 2) * 2, cw = S / cols, rh = S / rows;
  const cc = canvas(S), ch = canvas(S), g = cc.getContext('2d'), h = ch.getContext('2d');
  g.fillStyle = chan(hex, 0.3); g.fillRect(0, 0, S, S);
  h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  const shape = (ctx, x, y, w, t) => {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y - t * 0.5);
    ctx.bezierCurveTo(x - w * 0.56, y + t * 0.3, x - w * 0.26, y + t * 0.8, x, y + t * 0.92);
    ctx.bezierCurveTo(x + w * 0.26, y + t * 0.8, x + w * 0.56, y + t * 0.3, x + w * 0.5, y - t * 0.5);
    ctx.closePath();
  };
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + cw / 2 + (r & 1 ? cw / 2 : 0), y = r * rh + rh * 0.4;
      const w = cw * (1.12 + rnd() * 0.1), t = rh * (1.55 + rnd() * 0.2), f = 0.78 + rnd() * 0.4;
      wrapped(S, x, y, t, (px, py) => {
        const gr = g.createLinearGradient(0, py - t * 0.5, 0, py + t * 0.92);
        gr.addColorStop(0, chan(hex, f * 0.5)); gr.addColorStop(0.35, chan(hex, f * 0.95)); gr.addColorStop(0.8, chan(hex, f * 1.18)); gr.addColorStop(1, chan(hex, f * 0.65));
        g.fillStyle = gr; shape(g, px, py, w, t); g.fill();
        g.strokeStyle = chan(hex, 0.18, 0.85); g.lineWidth = 1.8; g.stroke();
        g.strokeStyle = chan(hex, f * 1.35, 0.45); g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(px, py - t * 0.1); g.lineTo(px, py + t * 0.72); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.ellipse(px - w * 0.12, py + t * 0.3, w * 0.14, t * 0.1, -0.5, 0, Math.PI * 2); g.fill();
        const hg = h.createLinearGradient(0, py - t * 0.5, 0, py + t * 0.92);
        hg.addColorStop(0, '#303030'); hg.addColorStop(0.55, '#a8a8a8'); hg.addColorStop(1, '#e4e4e4');
        h.fillStyle = hg; shape(h, px, py, w, t); h.fill();
        h.strokeStyle = '#000'; h.lineWidth = 2.6; h.stroke();
      });
    }
  }
  blotches(g, S, rnd, 70, 0.1);
  const out = { map: textureOf(THREE, cc, true), bump: textureOf(THREE, ch, false) };
  cache.set(key, out);
  return out;
}

// Broad transverse belly plates.
function plateTextures(THREE, hex) {
  const key = `p${hex}`;
  if (cache.has(key)) return cache.get(key);
  const S = 512, rows = 9, rh = S / rows, rnd = seeded(hex ^ 4242);
  const cc = canvas(S), ch = canvas(S), g = cc.getContext('2d'), h = ch.getContext('2d');
  g.fillStyle = chan(hex, 0.3); g.fillRect(0, 0, S, S);
  h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  for (let r = rows - 1; r >= -1; r--) {
    const y = r * rh, f = 0.88 + rnd() * 0.2;
    const shape = ctx => { ctx.beginPath(); ctx.moveTo(-6, y); ctx.lineTo(S + 6, y); ctx.lineTo(S + 6, y + rh * 1.15); ctx.quadraticCurveTo(S / 2, y + rh * 1.45, -6, y + rh * 1.15); ctx.closePath(); };
    const gr = g.createLinearGradient(0, y, 0, y + rh * 1.3);
    gr.addColorStop(0, chan(hex, f * 0.6)); gr.addColorStop(0.4, chan(hex, f * 1.05)); gr.addColorStop(0.9, chan(hex, f * 1.15)); gr.addColorStop(1, chan(hex, f * 0.7));
    g.fillStyle = gr; shape(g); g.fill();
    g.strokeStyle = chan(hex, 0.2, 0.8); g.lineWidth = 2.2; g.stroke();
    const hg = h.createLinearGradient(0, y, 0, y + rh * 1.3);
    hg.addColorStop(0, '#303030'); hg.addColorStop(0.6, '#b0b0b0'); hg.addColorStop(1, '#e8e8e8');
    h.fillStyle = hg; shape(h); h.fill(); h.strokeStyle = '#000'; h.lineWidth = 3; h.stroke();
  }
  for (const x of [0, S]) { const gr = g.createLinearGradient(x === 0 ? 0 : S, 0, x === 0 ? 120 : S - 120, 0); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
  blotches(g, S, rnd, 30, 0.08);
  const out = { map: textureOf(THREE, cc, true), bump: textureOf(THREE, ch, false) };
  out.map.wrapS = out.bump.wrapS = THREE.ClampToEdgeWrapping;
  cache.set(key, out);
  return out;
}

function hornTextures(THREE, hex) {
  const key = `h${hex}`;
  if (cache.has(key)) return cache.get(key);
  const S = 128, rnd = seeded(hex ^ 77);
  const cc = canvas(S), ch = canvas(S), g = cc.getContext('2d'), h = ch.getContext('2d');
  g.fillStyle = chan(hex, 1); g.fillRect(0, 0, S, S);
  h.fillStyle = '#909090'; h.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 8) {
    const gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, chan(hex, 0.6)); gr.addColorStop(0.5, chan(hex, 1.05)); gr.addColorStop(1, chan(hex, 0.8));
    g.fillStyle = gr; g.fillRect(0, y, S, 8);
    const hg = h.createLinearGradient(0, y, 0, y + 8); hg.addColorStop(0, '#404040'); hg.addColorStop(1, '#d0d0d0');
    h.fillStyle = hg; h.fillRect(0, y, S, 8);
  }
  for (let i = 0; i < 160; i++) { const x = rnd() * S; g.fillStyle = `rgba(0,0,0,${rnd() * 0.18})`; g.fillRect(x, 0, 1 + rnd() * 2, S); }
  const out = { map: textureOf(THREE, cc, true), bump: textureOf(THREE, ch, false) };
  cache.set(key, out);
  return out;
}

// Wing membrane: mottled skin with veins running out from the wrist along v.
function membraneTexture(THREE, hex) {
  const key = `m${hex}`;
  if (cache.has(key)) return cache.get(key);
  const S = 256, rnd = seeded(hex ^ 99), c = canvas(S), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, S);
  gr.addColorStop(0, chan(hex, 1.32)); gr.addColorStop(1, chan(hex, 0.48));
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  blotches(g, S, rnd, 85, 0.11);
  for (let i = 0; i < 8000; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,230,190,0.065)' : 'rgba(0,0,0,0.12)';
    g.fillRect(rnd() * S, rnd() * S, 1, 1 + rnd() * 4);
  }
  g.lineCap = 'round';
  for (let k = 0; k < 9; k++) {
    const x0 = (k + 0.5) * S / 9 + (rnd() - 0.5) * 12;
    g.strokeStyle = chan(hex, 0.45, 0.55); g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(x0, 0);
    for (let y = 8; y <= S; y += 8) g.lineTo(x0 + Math.sin(y * 0.05 + k) * 4, y);
    g.stroke();
  }
  for (let k = 0; k < 60; k++) {
    const x = rnd() * S, y = rnd() * S;
    g.strokeStyle = chan(hex, 0.5, 0.3); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 36, y + (rnd() - 0.5) * 36); g.stroke();
  }
  const t = textureOf(THREE, c, true);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, t);
  return t;
}

function materials(THREE, sp) {
  const s = scaleTextures(THREE, sp.base, sp.cols), b = plateTextures(THREE, sp.belly), h = hornTextures(THREE, sp.horn), mem = membraneTexture(THREE, sp.membrane);
  const std = o => new THREE.MeshStandardMaterial(o);
  const rough = sp.rough ?? 0.55, metal = sp.metal ?? 0.05;
  return {
    scale: std({ map: s.map, bumpMap: s.bump, bumpScale: 3.5, vertexColors: true, roughness: rough, metalness: metal }),
    flat: std({ map: s.map, bumpMap: s.bump, bumpScale: 3.5, roughness: rough, metalness: metal }),
    belly: std({ map: b.map, bumpMap: b.bump, bumpScale: 3, vertexColors: true, roughness: rough + 0.1, metalness: metal }),
    horn: std({ map: h.map, bumpMap: h.bump, bumpScale: 2, vertexColors: true, roughness: 0.4, metalness: 0.05 }),
    hornFlat: std({ map: h.map, bumpMap: h.bump, bumpScale: 2, roughness: 0.4, metalness: 0.05 }),
    claw: std({ color: 0x241c16, roughness: 0.35, metalness: 0.1 }),
    membrane: std({ map: mem, bumpMap: mem, bumpScale: 0.16, side: THREE.DoubleSide, roughness: 0.68, emissive: sp.membrane, emissiveIntensity: 0.08 }),
    eye: std({ color: sp.eye, emissive: sp.eye, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0 }),
    pupil: std({ color: 0x050303, roughness: 0.3 }),
    tooth: std({ color: 0xece4cc, roughness: 0.35 }),
    mouth: std({ color: 0x5a1612, roughness: 0.5 }),
    tongue: std({ color: 0x8a2a2a, roughness: 0.45 })
  };
}

function interp(vals, x) {
  const n = vals.length - 1;
  x = Math.max(0, Math.min(n, x));
  const i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = vals[Math.max(0, i - 1)], p1 = vals[i], p2 = vals[i + 1], p3 = vals[Math.min(n, i + 2)];
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}

// A tube lofted along a Catmull-Rom path through ctrl = [x, y, z, rx, ry]; rx/ry are the half-width and half-height.
// a0..a1 is the arc of the ring that is built (angle 0 = right, 90 deg = up). Returns the mesh and a frame sampler.
function loft(THREE, ctrl, mat, o = {}) {
  const curve = new THREE.CatmullRomCurve3(ctrl.map(c => new THREE.Vector3(c[0], c[1], c[2])), false, 'centripetal');
  const len = curve.getLength();
  const N = o.rings ?? Math.max(8, Math.min(180, Math.ceil(len * (o.density ?? 22))));
  const M = o.seg ?? 28;
  const distances = curve.getLengths(N);
  const a0 = o.a0 ?? -Math.PI / 2, a1 = o.a1 ?? a0 + Math.PI * 2;
  const tex = o.texWorld ?? 1, inflate = o.inflate ?? 1;
  const rxs = ctrl.map(c => c[3]), rys = ctrl.map(c => c[4]);
  const pos = [], uv = [], col = [], idx = [], frames = [];
  const nPrev = new THREE.Vector3(0, 1, 0);
  // Transport the upright rib cage frame backwards through a coiled tail before lofting forwards.
  if (o.uprightAt) {
    for (let i = Math.round(o.uprightAt * N); i >= 0; i--) {
      const tangent = curve.getTangent(i / N);
      nPrev.addScaledVector(tangent, -nPrev.dot(tangent)).normalize();
    }
  }
  const T0 = curve.getTangent(0);
  if (o.initialNormal) nPrev.copy(o.initialNormal);
  else if (!o.uprightAt && Math.abs(T0.y) > 0.95) nPrev.set(0, 0, 1);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPoint(t), T = curve.getTangent(t).normalize();
    nPrev.addScaledVector(T, -nPrev.dot(T)).normalize();
    const side = new THREE.Vector3().crossVectors(nPrev, T).normalize();
    const nrm = nPrev.clone();
    const rx = Math.max(0.003, interp(rxs, t * (ctrl.length - 1))) * inflate, ry = Math.max(0.003, interp(rys, t * (ctrl.length - 1))) * inflate;
    frames.push({ p, T, side, nrm, rx, ry });
    const rAvg = o.textureRadius ?? Math.sqrt((rx * rx + ry * ry) / 2);
    for (let j = 0; j <= M; j++) {
      const th = a0 + (a1 - a0) * j / M, c = Math.cos(th), s = Math.sin(th);
      pos.push(p.x + side.x * c * rx + nrm.x * s * ry, p.y + side.y * c * rx + nrm.y * s * ry, p.z + side.z * c * rx + nrm.z * s * ry);
      uv.push(o.unitU ? j / M : (th - a0) * rAvg / tex, distances[i] / (o.vWorld ?? tex));
      const shade = o.shade ? o.shade(th, t) : 1;
      col.push(shade, shade, shade);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + 1, c = a + M + 1;
    idx.push(a, b, c, b, c + 1, c); // dtheta x dv is outward
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (Math.abs((a1 - a0) - Math.PI * 2) < 1e-6) {
    const n = geo.attributes.normal;
    for (let i = 0; i <= N; i++) {
      const f = i * (M + 1), l = f + M;
      const x = (n.getX(f) + n.getX(l)) / 2, y = (n.getY(f) + n.getY(l)) / 2, z = (n.getZ(f) + n.getZ(l)) / 2;
      n.setXYZ(f, x, y, z); n.setXYZ(l, x, y, z);
    }
  }
  const mesh = new THREE.Mesh(geo, mat);
  const at = t => {
    const f = Math.max(0, Math.min(N, t * N)), i = Math.min(N - 1, Math.floor(f)), k = f - i, A = frames[i], B = frames[i + 1];
    return {
      p: A.p.clone().lerp(B.p, k), T: A.T.clone().lerp(B.T, k).normalize(), side: A.side.clone().lerp(B.side, k).normalize(),
      nrm: A.nrm.clone().lerp(B.nrm, k).normalize(), rx: A.rx + (B.rx - A.rx) * k, ry: A.ry + (B.ry - A.ry) * k
    };
  };
  return { mesh, at, frames, length: len };
}

function spike(THREE, base, tip, r, mat, o = {}) {
  const dir = tip.clone().sub(base), len = dir.length();
  dir.normalize();
  const geo = new THREE.ConeGeometry(r, len, o.seg ?? 6, 1, false);
  geo.translate(0, len / 2, 0);
  const m = new THREE.Mesh(geo, mat);
  const ref = o.side ?? new THREE.Vector3(1, 0, 0);
  const x = ref.clone().addScaledVector(dir, -ref.dot(dir));
  if (x.lengthSq() < 1e-6) x.set(0, 0, 1).addScaledVector(dir, -dir.z);
  x.normalize();
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, new THREE.Vector3().crossVectors(x, dir)));
  m.position.copy(base);
  if (o.flat) m.scale.set(o.flat, 1, 1);
  return m;
}

// Triangle fan of membrane from pts[0] over the remaining points.
function web(THREE, pts, mat) {
  const pos = [], uv = [], idx = [];
  pts.forEach((p, i) => { pos.push(p.x, p.y, p.z); uv.push(i === 0 ? 0.5 : (i - 1) / (pts.length - 2), i === 0 ? 0 : 1); });
  for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// A frill: slender spokes from a common base joined by membrane.
function frill(THREE, group, base, tips, mats, r = 0.03, side) {
  group.add(web(THREE, [base, ...tips], mats.membrane));
  for (const t of tips) group.add(spike(THREE, base, t, r, mats.hornFlat, { side }));
}

// Sample the actual finger curves so the membrane cannot separate from its bones.
function panel(THREE, left, right, mat, scallop) {
  const rows = 14, cols = 8, pos = [], uv = [], idx = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const u = i / rows, v = j / cols;
    const t = u - scallop * Math.sin(Math.PI * v) * u ** 3;
    const p = left(t).lerp(right(t), v);
    p.y += 0.14 * Math.sin(Math.PI * v) * Math.sin(Math.PI * t);
    pos.push(p.x, p.y, p.z); uv.push(v, u);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1;
    idx.push(a, b, c, b, c + 1, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// Staggered scutes follow the spine's cross-sections, including the bend into the neck.
function dragonScutes(THREE, spine, material, colorHex) {
  const positions = [], colors = [], uv = [], indices = [];
  const random = seeded(157);
  const outline = [[-0.5,-0.65],[-0.32,-1],[0.32,-1],[0.52,-0.56],
    [0.52,0.55],[0.32,1],[-0.32,1],[-0.5,0.65]];
  for (let row = -2; row <= 2; row++) {
    for (let t = 0.31 + (row % 2 ? 0.012 : 0); t < 0.985;) {
      const step = (0.021 + 0.008 * random()) * (t > 0.78 ? 1.25 : 1);
      const angle = Math.PI / 2 + row * 0.62;
      const start = positions.length / 3;
      const color = new THREE.Color(colorHex).multiplyScalar(0.77 + random() * 0.39);
      for (const [size, height, light] of [[1.04,0.985,0.19],[0.91,1.05,0.78],[0.55,1.085,1.07]]) {
        for (const [x, y] of outline) {
          const f = spine.at(t + x * step * size);
          const a = angle + y * size * 0.325;
          const p = f.p.addScaledVector(f.side, Math.cos(a) * f.rx * height)
            .addScaledVector(f.nrm, Math.sin(a) * f.ry * height);
          positions.push(p.x, p.y, p.z);
          uv.push(t * 11 + x * size * 0.37, row + y * size * 0.28);
          colors.push(color.r * light, color.g * light, color.b * light);
        }
      }
      const n = outline.length;
      for (let i = 0; i < 2 * n; i++) {
        const a = start + i, b = i % n === n - 1 ? a - n + 1 : a + 1;
        indices.push(a, a+n, b, b, a+n, b+n);
      }
      const top = start + 2 * n;
      for (let i = 1; i < n - 1; i++) indices.push(top, top+i+1, top+i);
      t += step;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.47, metalness: 0.18, bumpMap: material.bumpMap, bumpScale: 0.32
  }));
}

export function buildHydra({ THREE: T, spec }) {
  const { sin, cos, PI } = Math;
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const g = new T.Group();
  const M = materials(T, { base: spec.pyro ? 0x9e402c : 0x756858, belly: spec.pyro ? 0xe6ad63 : 0xd3b785,
    membrane: spec.pyro ? 0xb54b27 : 0x89735a, horn: 0xb79f75, eye: 0xffa121, cols: 12 });
  const oval = (material, p, x,y,z) => {
    const mesh = new T.Mesh(new T.SphereGeometry(1,16,12),material);
    mesh.position.copy(p);
    mesh.scale.set(x,y,z);
    return mesh;
  };
  const tube = (parent, points, material, texWorld = 0.7) => {
    parent.add(loft(T, points, material, { seg: 14, density: 19, texWorld }).mesh);
  };
  const plated = (parent, points, options, spacing) => {
    const scales = loft(T, points, M.scale, { ...options, a0: -37*DEG, a1: 217*DEG, seg: 22 });
    const plates = loft(T, points, M.belly, { ...options, a0: 217*DEG, a1: 323*DEG, seg: 10, unitU: true, vWorld: spacing });
    parent.add(scales.mesh, plates.mesh);
    return scales;
  };
  plated(g, [[2.12,0.17,0.27,0.008,0.008],[2.01,0.21,-0.94,0.106,0.102],
    [1.56,0.28,-1.91,0.169,0.178],[0.66,0.39,-2.36,0.223,0.241],
    [-0.03,0.61,-1.85,0.318,0.33],[0,0.733,-1,0.657,0.527],[0,0.734,-0.02,0.751,0.563],
    [0,0.819,0.668,0.786,0.686],[0,1.073,1.028,0.622,0.565],[0,1.408,1.031,0.328,0.315],
    [0,1.505,0.952,0.009,0.009]], { uprightAt: 0.6, density: 19, texWorld: 1.72 }, 1.41);
  for (const s of [-1,1]) for (const front of [true,false]) {
    const z = front ? 0.68 : -1.014, x = s*(front ? 0.926 : 0.99);
    tube(g, [[s*0.39,0.823,z,0.262,0.253],[s*0.674,0.675,z-0.079,0.327,0.309],
      [x,0.409,z-0.217,0.219,0.222],[x,0.222,z+0.076,0.174,0.152],[x,0.14,z+0.311,0.159,0.093]], M.scale,1.19);
    g.add(oval(M.flat,V(x,0.141,z+0.329),0.242,0.134,0.249));
    for (const toe of [-1.5,-0.5,0.5,1.5]) {
      const tx = x+toe*0.137, tz = z+0.542-0.05*Math.abs(toe);
      g.add(oval(M.flat,V(tx,0.105,tz),0.076,0.09,0.153));
      tube(g, [[tx,0.122,tz+0.069,0.054,0.058],[tx+toe*0.019,0.106,tz+0.174,0.046,0.045],
        [tx+toe*0.036,0.011,tz+0.248,0.002,0.002]],M.horn);
    }
  }

  // Clone the skull and its hinged jaw, but give each neck its own curve and motion.
  const skull = new T.Group(), jaw = new T.Group();
  jaw.name = 'Hydra jaw';
  jaw.position.set(0,-0.101,0.038);
  skull.add(jaw);
  tube(skull, [[0,0,-0.203,0.042,0.046],[0,0.021,-0.054,0.21,0.194],[0,0.032,0.14,0.214,0.167],
    [0,0.002,0.306,0.158,0.115],[0,-0.019,0.488,0.121,0.086],[0,-0.062,0.576,0.013,0.014]],M.scale);
  tube(jaw, [[0,0,-0.075,0.119,0.073],[0,-0.026,0.162,0.143,0.066],
    [0,-0.019,0.398,0.084,0.041],[0,0.042,0.481,0.006,0.005]],M.scale);
  jaw.add(oval(M.mouth,V(0,0.019,0.203),0.103,0.024,0.198));
  for (const z of [0.286,0.378,0.461]) {
    const ridge = oval(M.hornFlat,V(0,0.119-(z-0.286)*0.23,z),0.217-0.217*z,0.046,0.073);
    ridge.rotation.x = 0.24;
    skull.add(ridge);
  }
  for (const s of [-1,1]) {
    skull.add(oval(M.pupil,V(s*0.185,0.061,0.177),0.047,0.056,0.093));
    skull.add(oval(M.eye,V(s*0.201,0.06,0.185),0.039,0.038,0.062));
    skull.add(oval(M.pupil,V(s*0.238,0.061,0.197),0.006,0.031,0.01));
    const lid = oval(M.flat,V(s*0.166,0.124,0.167),0.069,0.047,0.152);
    lid.rotation.set(0.262,-s*0.238,0);
    skull.add(lid);
    skull.add(oval(M.pupil,V(s*0.083,0.022,0.501),0.016,0.013,0.029));
    for (const z of [0.194,0.279,0.357,0.438]) {
      const x = s*(0.177-0.19*z);
      skull.add(spike(T,V(x,-0.052,z),V(x,-0.168-(z===0.438 ? 0.065 : 0),z-0.026),0.022,M.tooth));
    }
    skull.add(spike(T,V(s*0.142,-0.035,0.032),V(s*0.265,-0.183,-0.139),0.071,M.flat));
  }

  // Stagger the crowns in depth so even the seventeen-headed variant reads from the front.
  const count = spec.heads, tiers = Math.max(2, Math.ceil(count/5));
  const heads = [];
  const scale = Math.min(1.14, 1.39 - count*0.031);
  for (let row = 0; row < tiers; row++) {
    const n = Math.floor(count/tiers) + (row < count%tiers ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : 2*i/(n-1)-1;
      const side = Math.abs(f), depth = row/Math.max(1,tiers-1);
      const phase = heads.length*2.4;
      const neck = new T.Group();
      neck.position.set(f*0.418,1.008,1.107-depth*0.859);
      g.add(neck);
      const spread = 0.556+0.195*n-0.241*depth;
      const x = f*spread + (tiers > 2 ? 0.064 : 0.124)*sin(phase);
      const y = 0.861+row*0.956-0.279*side+(tiers > 2 ? 0.069 : 0.137)*cos(phase);
      const z = 0.973-0.646*side-0.338*depth+0.171*cos(phase), r = 0.149*scale;
      const curve = plated(neck, [[0,0,0,r*1.34,r*1.34],[x*0.174+0.146*sin(phase),y*0.476,0.017,r*1.14,r*1.14],
        [x*0.479,y+0.209,z*0.214,r,r],[x*0.828,y+0.13,z*0.596,r*0.877,r*0.877],
        [x,y,z,r*0.84,r*0.84]], { initialNormal: V(-f,0,-0.51), rings: 44, texWorld: 0.68 }, 0.831);
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= 24; j++) {
        const t = 0.194+j*0.75/24, frame = curve.at(t);
        const root = frame.p.clone().addScaledVector(frame.nrm,frame.ry*0.928);
        const h = 0.026 + (0.328+depth*0.137)*sin(PI*j/24);
        const tip = root.clone().addScaledVector(frame.nrm,h).addScaledVector(frame.T,-h*0.44);
        if (j%4 === 0) neck.add(spike(T,root,tip,0.023,M.hornFlat));
        else tip.lerp(root,0.272*sin(PI*(j%4)/4));
        pos.push(...root.toArray(),...tip.toArray());
        uv.push(j/24,0,j/24,1);
        const k = 2*j;
        if (j) idx.push(k-2,k-1,k,k-1,k+1,k);
      }
      const fin = new T.BufferGeometry();
      fin.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      fin.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      fin.setIndex(idx);
      fin.computeVertexNormals();
      neck.add(new T.Mesh(fin,M.membrane));
      const head = skull.clone();
      head.scale.setScalar(scale);
      head.position.set(x,y,z);
      neck.add(head);
      heads.push({ neck,head,jaw:head.getObjectByName('Hydra jaw'),yaw:f*0.714,phase });
    }
  }
  const offset = Math.random()*2*PI;
  g.userData.tick = time => {
    for (const { neck,head,jaw,yaw,phase } of heads) {
      const t = time+offset+phase;
      neck.rotation.set(0.041*sin(t*1.46),0,0.047*cos(t*1.31));
      head.rotation.set(0.181+0.121*sin(t*1.84),yaw+0.164*sin(t*1.27),0.076*cos(t),'YXZ');
      jaw.rotation.x = 0.457+0.239*sin(t*2.18);
    }
  };
  return g;
}

export function buildDragon(ctx) {
  const { THREE, spec } = ctx;
  const sp = { ...SPECIES.default, ...(SPECIES[spec.dragon] ?? {}) };
  const black = spec.dragon === 'black';
  const brass = spec.dragon === 'brass';
  const white = spec.dragon === 'white';
  const blue = spec.dragon === 'blue', green = spec.dragon === 'green', bronze = spec.dragon === 'bronze';
  // These silhouettes are for the full-sized dragons, not the chromatic dragon's smaller heads.
  if (blue) Object.assign(sp, { neck: 1.17, head: 1.14, snout: 0.513, horns: [], frill: [],
    cols: 11, crestH: 0.61, membrane: 0x213b66, scallop: 0.11 });
  if (green) Object.assign(sp, { neck: 0.88, snout: 1.013, width: 0.794, depth: 0.817, horns: [], frill: [],
    cols: 10, membrane: 0x73974c, crestH: 0.89, scallop: 0.076 });
  if (bronze) Object.assign(sp, { neck: 1.12, snout: 0.712, width: 0.927, depth: 0.94, horns: [], frill: [],
    cols: 12, belly: 0xe1b575, membrane: 0x527765, crest: 'sail', crestH: 0.57, scallop: 0.104 });
  if (white) Object.assign(sp, { neck: 1.06, membrane: 0xd4e4ed, horn: 0xb1c5d4, scallop: 0.065 });
  // Keep the smaller black head on the chromatic dragon in its original proportions.
  if (black) Object.assign(sp, { neck: 1.08, snout: 0.58, width: 1.06, depth: 1.1, head: 1.16,
    belly: 0x848388, cols: 11, crestH: 0.31, scallop: 0.19, horns: [], frill: [] });
  const M = materials(THREE, sp);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const k = sp.bulk, nk = sp.neck;
  const copper = spec.dragon === 'copper';
  const dorsal = (th, t) => 0.85 - 0.19 * Math.sin(th) + 0.09 * Math.cos(46 * t + 2 * Math.sin(th));
  const ell = (mat, sx, sy, sz, p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat); m.scale.set(sx, sy, sz); m.position.copy(p); return m; };
  const claw = (p, dir, len, r) => {
    const d = dir.clone().normalize();
    const c = loft(THREE, [[p.x, p.y, p.z, r, r], [p.x + d.x * len * 0.5, p.y + d.y * len * 0.5 + len * 0.05, p.z + d.z * len * 0.5, r * 0.7, r * 0.7],
      [p.x + d.x * len, p.y + d.y * len - len * 0.35, p.z + d.z * len, 0.004, 0.004]], M.claw, { seg: 8, rings: 6 });
    return c.mesh;
  };

  // Torso, neck and tail as one continuous spine.
  const spineCtrl = [
    [1.25, 0.5, -5.7, 0.012, 0.012], [0.65, 0.3, -4.85, 0.08, 0.08], [-0.1, 0.38, -3.95, 0.17 * k, 0.18 * k], [-0.55, 0.62, -3.05, 0.27 * k, 0.29 * k],
    [-0.2, 1.1, -2.1, 0.4 * k, 0.42 * k], [0, 1.45, -1.05, 0.62 * k, 0.62 * k], [0, 1.5, 0, 0.72 * k, 0.74 * k], [0, 1.55, 0.9, 0.64 * k, 0.74 * k],
    [0, 1.75, 1.5, 0.46 * nk, 0.52 * nk], [0, 2.2, 1.95, 0.4 * nk, 0.43 * nk], [0, 2.7, 2.2, 0.32 * nk, 0.35 * nk], [0, 3.15, 2.3, 0.3 * nk, 0.31 * nk], [0, 3.45, 2.45, 0.3 * nk, 0.3 * nk]
  ];
  const pose = POSTURE[spec.dragon];
  spineCtrl.forEach((c, i) => {
    if (i >= 8 && pose) [c[1], c[2]] = pose.neck[i - 8];
    if (i <= 4) { c[0] *= sp.tail; c[2] *= sp.tail; }
  });
  if (sp.wingless) {
    spineCtrl.splice(0, 5,
      [2.7,0.65,1.7,0.012,0.012],[2.3,0.42,0.45,0.09,0.09],[0.85,0.28,-0.45,0.14,0.14],
      [-1.5,0.48,-0.75,0.19,0.19],[-2.5,1.7,-1.55,0.23,0.23],[-2.1,3.2,-2.4,0.26,0.26],
      [-0.4,3.85,-2.75,0.29,0.29],[1.4,3.2,-2.65,0.31,0.31],[1.86,1.81,-2.45,0.34,0.34],
      [1.2,1.04,-2.13,0.37,0.37],[0.34,1.15,-1.78,0.4,0.4]);
  } else if (green || bronze || blue) {
    const curl = green ? 2.78 : bronze ? 1.38 : 0.49;
    spineCtrl.splice(0, 4, [2.32,0.37,curl,0.009,0.009],[2.64,0.26,curl-1.26,0.064,0.064],
      [2.34,0.19,-2.13,0.124,0.123],[1.37,0.32,-3.42,0.187,0.193],
      [0.12,0.57,-3.39,0.24,0.251],[-0.39,0.83,-2.81,0.295,0.31]);
  } else if (black) {
    spineCtrl.splice(0, 4, [2.88,2.34,1.85,0.046,0.046],[2.85,1.31,1.49,0.072,0.072],
      [2.57,0.91,-0.67,0.115,0.115],[2.06,0.72,-2.64,0.165,0.165],
      [0.76,0.67,-3.31,0.23,0.23],[-0.19,0.86,-2.97,0.29,0.29]);
  } else if (spec.dragon === 'wyvern') {
    spineCtrl.splice(0, 4, [1.28,2.74,-3.12,0.046,0.046],[1.75,2.61,-4.24,0.1,0.1],
      [1.5,1.58,-4.98,0.15,0.15],[0.6,0.48,-4.6,0.21,0.21],[-0.3,0.45,-3.34,0.28,0.28]);
  } else if (copper) {
    spineCtrl.splice(0, 8, [4.15,0.04,2.08,0.008,0.008],[3.77,0.23,0.31,0.035,0.035],
      [3.52,0.44,-1.91,0.06,0.06],[3.02,0.74,-3.46,0.084,0.084],[1.94,1.04,-4.14,0.105,0.105],
      [0.69,1.32,-3.84,0.16,0.16],
      [0,1.48,-2.56,0.3,0.29],[0,1.64,-1.57,0.46,0.42],[0,1.59,-0.12,0.49,0.45],[0,1.52,1.22,0.43,0.41]);
  } else if (brass) {
    spineCtrl.splice(0, 4, [2.28,-0.19,1.41,0.008,0.008],[2.34,-0.13,0.51,0.275,0.053],
      [2.27,-0.09,-0.87,0.266,0.084],[1.98,0.08,-2.41,0.169,0.113],
      [1.17,0.32,-3.46,0.15,0.14],[-0.18,0.51,-3.97,0.2,0.2],[-0.57,0.79,-3.32,0.28,0.28]);
  }
  const uprightAt = (spineCtrl.length - 7) / (spineCtrl.length - 1);
  const spine = loft(THREE, spineCtrl, M.scale, { uprightAt, a0: -40 * DEG, a1: 220 * DEG, textureRadius: 0.48, texWorld: sp.cols * 0.115, shade: dorsal, seg: 34, density: 20 });
  body.add(spine.mesh);
  if (copper || black) body.add(dragonScutes(THREE, spine, M.horn, black ? 0x383d49 : 0xbb6535));
  const belly = loft(THREE, spineCtrl, M.belly, { uprightAt, a0: 220 * DEG, a1: 320 * DEG, unitU: true, vWorld: white || blue ? 1.49 : bronze ? 2.86 : 2.25, seg: 14, density: 20 });
  body.add(belly.mesh);
  if (white) {
    // Flared collars overlap down the nape, leaving the segmented throat exposed.
    for (let i = 0; i < 8; i++) {
      const t = 0.675 + i * 0.041;
      const rows = [[-0.025,1.29],[-0.021,1.32],[0.003,1.14],[0.024,0.98]].map(([offset, scale]) => {
        const f = spine.at(t + offset);
        return [f.p.x, f.p.y, f.p.z, f.rx * scale, f.ry * scale];
      });
      body.add(loft(THREE, rows, M.horn, { initialNormal: spine.at(t - 0.025).nrm,
        a0: -0.12, a1: Math.PI + 0.12, seg: 26, rings: 12, texWorld: 1.9 }).mesh);
    }
  }

  // Dorsal crest from the neck down the tail.
  const crestMat = sp.crest === 'ridge' ? M.flat : M.hornFlat;
  const crestN = green ? 39 : bronze ? 42 : sp.crest === 'ridge' ? 46 : 34;
  const sailTips = [], sailBases = [];
  for (let i = 0; i < crestN; i++) {
    const t = 0.1 + (green || bronze ? 0.9 : 0.88) * (i / (crestN - 1)), f = spine.at(t);
    if (white && t > 0.64) break;
    const fall = Math.min(1, Math.sin(Math.PI * Math.min(1, (t - 0.08) / 0.92)) * 1.6);
    let h = sp.crestH * (0.1 + 0.62 * Math.min(0.55, f.ry) + 0.05) * fall * (sp.crest === 'sail' ? 1.9 : sp.crest === 'ridge' ? 0.55 : sp.crest === 'plates' ? 1.25 : 1);
    if (sp.crest === 'sail') {
      const fan = Math.sin(Math.PI * THREE.MathUtils.smoothstep(t, 0.57, 1.08));
      h = sp.crestH * (0.16 * fall + fan * (spec.dragon === 'silver' ? 0.87 : 0.63));
      if (green || bronze) h = sp.crestH * (0.225 * fall + THREE.MathUtils.smoothstep(t, 0.61, 0.764) * (0.48 + 0.163 * fan));
    }
    if (copper && t > 0.82) h *= 2.6;
    const base = f.p.clone().addScaledVector(f.nrm, f.ry * 0.96);
    const tip = base.clone().addScaledVector(f.nrm, h).addScaledVector(f.T, -h * (sp.crest === 'sail' ? 0.15 : 0.45));
    if (sp.crest === 'sail') {
      if (sailBases.length) {
        const notch = green ? 0.273 : bronze ? 0.454 : 0.13;
        const lastBase = sailBases.at(-1), lastTip = sailTips.at(-1), steps = green ? 6 : 2;
        for (let j = 1; j < steps; j++) {
          const u = j / steps, mid = lastBase.clone().lerp(base, u);
          sailBases.push(mid);
          sailTips.push(lastTip.clone().lerp(tip, u).lerp(mid, notch * Math.sin(Math.PI * u)));
        }
      }
      sailBases.push(base);
      sailTips.push(tip);
    }
    const r = sp.crest === 'plates' ? 0.1 + h * 0.2 : sp.crest === 'ridge' ? 0.03 : 0.05 + h * 0.1;
    body.add(spike(THREE, base, tip, r * (sp.crest === 'sail' ? 0.35 : 1), crestMat, { flat: sp.crest === 'plates' ? 0.3 : 1, side: f.side, seg: 5 }));
  }
  if (sp.crest === 'sail') {
    const pos = [], uv = [], idx = [];
    sailBases.forEach((b, i) => { const t = sailTips[i]; pos.push(b.x, b.y, b.z, t.x, t.y, t.z); uv.push(i / (sailBases.length - 1), 0, i / (sailBases.length - 1), 1); });
    for (let i = 0; i < sailBases.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const fin = M.membrane.clone();
    fin.color.set(spec.dragon === 'silver' ? 0xffffff : 0xc4cec3);
    body.add(new THREE.Mesh(geo, fin));
  }
  // Tail blade.
  if (black || spec.dragon === 'wyvern') {
    const tf = spine.at(0);
    const tip = tf.p.clone().addScaledVector(tf.T, -0.72);
    const mid = tf.p.clone().lerp(tip, 0.38);
    const blade = black ? M.flat : M.hornFlat;
    const shape = { flat: 0.33, side: black ? V(-0.55, 0, 1) : tf.side };
    body.add(spike(THREE, mid, tip, 0.2, blade, shape));
    body.add(spike(THREE, mid, tf.p.clone().addScaledVector(tf.T, 0.07), 0.2, blade, shape));
  }

  // Legs: hind legs heavy and digitigrade, forelegs shorter with clawed hands.
  const toes = (parent, cx, cy, cz, big) => {
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 0.13 * (big ? 1.1 : 1), tipZ = cz + (big ? 0.5 : 0.44) - Math.abs(i) * 0.06;
      const toe = loft(THREE, [[x - i * 0.02, cy + 0.03, cz - 0.05, 0.06, 0.055], [x, cy, (cz + tipZ) / 2, 0.05, 0.045], [x + i * 0.03, cy - 0.01, tipZ, 0.038, 0.034]], M.scale, { texWorld: 0.8, seg: 10, rings: 8 });
      parent.add(toe.mesh);
      parent.add(claw(V(x + i * 0.03, cy - 0.01, tipZ), V(i * 0.18, -0.2, 1), 0.2 * (big ? 1.15 : 1), 0.034));
    }
    parent.add(ell(M.flat, 0.2, 0.09, 0.18, V(cx, cy + 0.02, cz - 0.02)));
  };
  for (const s of [-1, 1]) {
    if (brass) {
      // Low, braced elbows and splayed talons curling down over the rock.
      for (const front of [true, false]) {
        const x = s * (front ? 0.85 : 0.97), y = front ? 0.864 : 0.472, z = front ? 2.07 : -0.51;
        const leg = front ? [
          [s*0.42,1.56,0.69,0.325,0.334],[s*0.79,1.35,0.76,0.282,0.271],
          [s*1.01,1.09,1.04,0.211,0.203],[s*0.96,1.03,1.57,0.184,0.187]
        ] : [
          [s*0.44,1.52,-1.13,0.343,0.342],[s*0.83,1.24,-0.86,0.394,0.38],
          [s*1.06,0.97,-0.64,0.278,0.261],[s*1.08,0.64,-1.12,0.194,0.189]
        ];
        leg.push([x,y,z,0.132,0.119]);
        body.add(loft(THREE, leg, M.scale, { texWorld: 0.88, seg: 20, density: 24 }).mesh);
        body.add(ell(M.flat, 0.211, 0.126, 0.224, V(x,y,z)));
        for (const toe of [-1,0,1]) {
          const tip = V(x + toe * 0.218, y - 0.121, z + 0.403 - Math.abs(toe) * 0.072);
          body.add(loft(THREE, [[x+toe*0.095,y,z,0.079,0.074],[x+toe*0.17,y+0.014,z+0.22,0.065,0.064],
            [tip.x,tip.y,tip.z,0.044,0.038]], M.scale, { texWorld: 0.57, seg: 12, rings: 12 }).mesh);
          body.add(claw(tip, V(toe * 0.25,-0.84,0.67), 0.212, 0.048));
        }
      }
      continue;
    }
    if (copper) {
      // The forefeet reach for a ledge while the tucked hocks trail behind the hips.
      const lift = s < 0 ? 0.38 : 0;
      const limbs = [
        [[s*0.23,1.62,-1.54,0.22,0.23],[s*0.53,1.43,-1.4,0.245,0.22],
          [s*0.78,1.27,-1.19,0.15,0.14],[s*0.87,1.07,-1.48,0.14,0.13],
          [s*0.91,0.85,-1.8,0.079,0.084],[s*0.94,0.55+lift*0.5,-1.54,0.071,0.068]],
        [[s*0.27,1.55,1.25,0.16,0.17],[s*0.46,1.34,1.13,0.17,0.16],
          [s*0.69,0.93+lift*0.5,0.97,0.11,0.1],[s*0.77,0.78+lift,1.27,0.13,0.12],
          [s*0.87,0.65+lift,1.63,0.084,0.085],[s*1.02,0.58+lift,1.91,0.065,0.06]]
      ];
      for (const limb of limbs) {
        body.add(loft(THREE, limb, M.scale, { texWorld: 0.84, seg: 18, density: 26 }).mesh);
        const [x, y, z] = limb.at(-1);
        body.add(ell(M.flat, 0.125, 0.075, 0.16, V(x, y, z + 0.075)));
        for (const toe of [-1.5, -0.5, 0.5, 1.5]) {
          const spread = toe * 0.2, reach = 0.63 - 0.087 * Math.abs(toe);
          const tip = V(x + spread, y - 0.07 + toe * 0.034, z + reach);
          body.add(loft(THREE, [
            [x+spread*0.22,y,z+0.085,0.048,0.046],
            [x+spread*0.66,y+toe*0.018,z+reach*0.66,0.038,0.034],
            [tip.x,tip.y,tip.z,0.027,0.028]
          ], M.scale, { texWorld: 0.48, seg: 9, rings: 9 }).mesh);
          body.add(claw(tip, V(spread * 1.6, -0.44, 1), 0.2, 0.032));
        }
      }
      continue;
    }
    const hind = loft(THREE, [
      [s * 0.5, 1.5, -1.05, 0.3 * k, 0.3 * k], [s * 0.7, 1.2, -0.8, 0.38 * k, 0.37 * k], [s * 0.88, 0.95, -0.4, 0.25 * k, 0.25 * k], [s * 0.84, 0.7, -0.75, 0.2, 0.2],
      [s * 0.8, 0.45, -0.98, 0.13, 0.13], [s * 0.78, 0.2, -0.65, 0.1, 0.1], [s * 0.78, 0.09, -0.52, 0.09, 0.07]
    ].map(c => { const f = c[3] < 0.25 ? 1.7 : 1.15; return [c[0], c[1], c[2], c[3] * f, c[4] * f]; }), M.scale, { texWorld: 0.9, seg: 18, density: 24 });
    body.add(hind.mesh);
    toes(body, s * 0.78, 0.07, -0.52, true);
    body.add(spike(THREE, V(s * 0.8, 0.45, -1.02), V(s * 0.82, 0.32, -1.32), 0.045, M.claw));
    if (spec.dragon === 'wyvern') continue;
    if (green) {
      const raised = s < 0, x = s*0.978, y = raised ? 2.617 : 0.981, z = raised ? 2.943 : 2.637;
      body.add(loft(THREE, [[s*0.477,1.61,0.891,0.306,0.324],[s*0.795,1.327,1.357,0.256,0.233],
        [s*0.945,1.14,1.941,0.159,0.153],[x,raised ? 1.724 : 1.087,raised ? 2.424 : 2.32,0.14,0.138],
        [x,y,z,0.097,0.094]], M.scale, { texWorld: 1.24, seg: 20, density: 26 }).mesh);
      body.add(ell(M.flat,0.15,0.111,0.12,V(x,y,z)));
      for (const i of [-1,0,1]) {
        const p = V(x+i*0.146,y+(raised ? 0.149 : 0.026),z+0.239-Math.abs(i)*0.056);
        body.add(loft(THREE, [[x+0.071*i,y,z,0.061,0.058],[x+0.12*i,p.y+0.041,z+0.12,0.05,0.046],
          [p.x,p.y,p.z,0.031,0.029]], M.scale, { seg: 10, rings: 10 }).mesh);
        body.add(claw(p,V(i*0.24,-0.407,1),0.169,0.036));
      }
      continue;
    }
    if (white) {
      const x = s * 0.81, z = 2.21 + s * 0.13;
      body.add(loft(THREE, [[s*0.49,1.59,0.76,0.33,0.33],[s*0.76,1.12,0.53,0.364,0.351],
        [s*0.93,0.489,0.43,0.259,0.265],[s*0.92,0.294,0.854,0.234,0.228],
        [x,0.195,1.66,0.16,0.153],[x,0.149,z,0.195,0.119]], M.scale, { seg: 24, density: 24, texWorld: 1.56 }).mesh);
      body.add(ell(M.flat, 0.253, 0.134, 0.274, V(x,0.15,z)));
      for (const toe of [-1.5,-0.5,0.5,1.5]) {
        const tip = V(x+toe*0.185,0.119,z+0.729-0.107*Math.abs(toe));
        body.add(loft(THREE, [[x+toe*0.091,0.13,z,0.084,0.075],[x+toe*0.14,0.151,z+0.294,0.073,0.066],
          [tip.x,tip.y,tip.z,0.043,0.041]], M.scale, { rings: 12, seg: 12, texWorld: 0.67 }).mesh);
        body.add(claw(tip, V(toe*0.35,-0.065,1), 0.263, 0.047));
      }
      continue;
    }
    const arm = new THREE.Group();
    const shoulder = V(s * 0.52, 1.55, 0.85);
    const pivot = new THREE.Group();
    pivot.position.copy(shoulder);
    arm.position.copy(shoulder).negate();
    pivot.add(arm);
    body.add(pivot);
    const reach = { gold: -0.68, silver: -0.45, blue: -0.527, bronze: -0.387, black: 0.48 }[spec.dragon] ?? 0;
    pivot.rotation.set(reach + s * 0.11, 0, s * (spec.dragon === 'red' ? 0.29 : 0.09));
    pivot.scale.set(k, spec.dragon === 'gold' ? 0.67 : 1, k);
    const fore = loft(THREE, [
      [s * 0.52, 1.55, 0.85, 0.3 * k, 0.3 * k], [s * 0.72, 1.2, 0.75, 0.28 * k, 0.28 * k], [s * 0.82, 0.85, 0.55, 0.19, 0.19], [s * 0.78, 0.5, 0.85, 0.15, 0.15],
      [s * 0.76, 0.22, 1.05, 0.11, 0.11], [s * 0.76, 0.09, 1.12, 0.1, 0.07]
    ].map(c => { const f = c[3] < 0.25 ? 1.7 : 1.15; return [c[0], c[1], c[2], c[3] * f, c[4] * f]; }), M.scale, { texWorld: 0.9, seg: 18, density: 24 });
    arm.add(fore.mesh);
    toes(arm, s * 0.76, 0.07, 1.12, false);
  }

  const heads = [];
  function addHead(sp, M, top, pitch, yaw, size) {
    const head = new THREE.Group();
    head.position.fromArray(top);
    head.rotation.set(pitch, yaw, 0, 'YXZ');
    head.scale.setScalar(sp.head * size);
    body.add(head);
    if (white) {
      const ivory = new THREE.MeshStandardMaterial({ color: 0xe6edf3, roughness: 0.46,
        bumpMap: M.scale.bumpMap, bumpScale: 0.24 });
      head.add(loft(THREE, [[0,0,-0.42,0.019,0.021],[0,0.027,-0.218,0.309,0.287],
        [0,0.044,0.088,0.383,0.37],[0,0.062,0.388,0.336,0.299],[0,0.052,0.694,0.252,0.201],
        [0,-0.013,1.023,0.151,0.11],[0,-0.08,1.255,0.074,0.06],[0,-0.157,1.313,0.006,0.005]],
        ivory, { seg: 32, density: 34 }).mesh);
      const jaw = new THREE.Group();
      jaw.position.set(0,-0.176,0.152);
      head.add(jaw);
      jaw.add(loft(THREE, [[0,0,-0.123,0.164,0.107],[0,-0.019,0.094,0.236,0.146],
        [0,-0.046,0.443,0.156,0.094],[0,-0.016,0.722,0.087,0.055],[0,0.062,0.807,0.009,0.008]],
        ivory, { seg: 24, density: 36 }).mesh);
      const palate = ell(M.mouth,0.112,0.027,0.217,V(0,0.058,0.287));
      palate.rotation.x = 0.22;
      jaw.add(palate);
      for (const s of [-1,1]) {
        head.add(loft(THREE, [[s*0.206,0.193,0.111,0.104,0.125],[s*0.31,0.319,-0.092,0.105,0.129],
          [s*0.383,0.425,-0.426,0.069,0.084],[s*0.409,0.498,-0.751,0.034,0.04],
          [s*0.391,0.54,-0.931,0.003,0.003]], M.horn, { seg: 18, density: 32, texWorld: 0.68 }).mesh);
        head.add(ell(M.pupil,0.049,0.086,0.119,V(s*0.315,0.115,0.419)));
        head.add(ell(M.eye,0.039,0.057,0.079,V(s*0.337,0.114,0.431)));
        head.add(ell(M.pupil,0.009,0.052,0.018,V(s*0.374,0.116,0.442)));
        const brow = ell(ivory,0.074,0.052,0.228,V(s*0.288,0.207,0.423));
        brow.rotation.set(0.31,-s*0.305,0);
        head.add(brow);
        head.add(ell(M.pupil,0.017,0.014,0.038,V(s*0.093,-0.021,1.144)));
        for (const z of [0.454,0.636,0.813,0.968]) {
          const x = s * (0.244 - 0.152*z);
          head.add(spike(THREE,V(x,-0.057,z),V(x,-0.211+0.043*z,z-0.023),0.018,M.tooth));
        }
      }
      heads.push({ head, jaw, pitch, yaw, gape: 0.856 });
      return;
    }
    const sn = sp.snout, wd = sp.width, dp = sp.depth, zEnd = 0.45 + 1.2 * sn;
    const skull = loft(THREE, blue ? [
      [0,0,-0.34,0.212,0.206],[0,0.031,0.041,0.424,0.392],[0,0.032,0.411,0.378,0.335],
      [0,0.066,0.724,0.309,0.216],[0,0.027,zEnd,0.242,0.161],[0,-0.056,zEnd+0.101,0.174,0.117],
      [0,-0.201,zEnd+0.135,0.021,0.026]
    ] : bronze ? [
      [0,0,-0.344,0.204,0.191],[0,0.03,0.087,0.334,0.323],[0,0.018,0.418,0.303,0.261],
      [0,-0.017,0.896,0.219,0.166],[0,-0.045,zEnd,0.182,0.124],[0,-0.084,zEnd+0.072,0.136,0.091],
      [0,-0.151,zEnd+0.106,0.017,0.019]
    ] : brass ? [
      [0,0,-0.36,0.13,0.16],[0,0.045,0.02,0.336,0.327],[0,0.047,0.34,0.354,0.283],
      [0,0.013,0.625,0.282,0.203],[0,-0.013,0.947,0.207,0.126],[0,-0.047,zEnd,0.159,0.103],
      [0,-0.097,zEnd+0.083,0.113,0.075],[0,-0.201,zEnd+0.111,0.009,0.009]
    ] : copper ? [
      [0,0,-0.39,0.003,0.003],[0,0,-0.32,0.16,0.16],[0,0.055,0,0.33,0.27],[0,0.045,0.32,0.32,0.255],
      [0,0.01,0.56,0.25,0.205],[0,-0.045,0.87,0.19,0.15],[0,-0.088,zEnd,0.128,0.106],
      [0,-0.127,zEnd+0.074,0.091,0.076],[0,-0.19,zEnd+0.11,0.012,0.012]
    ] : [
      [0, 0, -0.3, 0.27 * wd, 0.26 * dp], [0, 0.02, 0.08, 0.34 * wd, 0.31 * dp], [0, 0, 0.45, 0.33 * wd, 0.29 * dp], [0, -0.02, 0.45 + 0.4 * sn, 0.28 * wd, 0.24 * dp],
      [0, -0.04, 0.45 + 0.85 * sn, 0.23 * wd, 0.19 * dp], [0, -0.06, zEnd, 0.2 * wd, 0.155 * dp], [0, -0.06, zEnd + 0.07, 0.16 * wd, 0.12 * dp], [0, -0.06, zEnd + 0.15, 0.1 * wd, 0.07 * dp], [0, -0.06, zEnd + 0.19, 0.02, 0.02]
    ], M.scale, { textureRadius: 0.26, texWorld: sp.cols * 0.056, seg: 30, density: 34, shade: th => 0.95 - 0.2 * Math.sin(th) });
    head.add(skull.mesh);
    if (!copper) head.add(ell(M.flat, 0.3 * wd, 0.28 * dp, 0.3, V(0, 0.0, -0.2)));
    const atZ = z => { let best = skull.frames[0]; for (const f of skull.frames) if (Math.abs(f.p.z - z) < Math.abs(best.p.z - z)) best = f; return best; };

    // Lower jaw hinged under the skull, held slightly open to show teeth.
    const jaw = new THREE.Group();
    jaw.position.set(0, copper ? -0.235 : -0.2, 0.02);
    if (copper) jaw.scale.set(0.83, 0.69, 0.94);
    if (brass) jaw.scale.set(0.91, 0.72, 0.92);
    if (bronze) jaw.scale.set(0.92, 0.681, 0.985);
    if (blue) jaw.scale.set(1, 1.13, 0.908);
    head.add(jaw);
    const jawLoft = loft(THREE, [
      [0, 0.02, -0.11, 0.23 * wd, 0.15 * dp], [0, -0.03, 0.33, 0.265 * wd, 0.14 * dp], [0, -0.02, 0.45 + 0.7 * sn, 0.195 * wd, 0.092 * dp], [0, 0, zEnd - 0.02, 0.157 * wd, 0.085 * dp], [0, 0.045, zEnd + 0.1, 0.02, 0.02]
    ], M.scale, { texWorld: sp.cols * 0.075, seg: 20, density: 30, shade: th => 1.02 - 0.12 * Math.sin(th) });
    jaw.add(jawLoft.mesh);
    const gape = { black: 0.38, blue: 0.786, green: 0.274, red: 0.38, brass: 0.117, copper: 0.016, bronze: 0.032 }[spec.dragon] ?? 0.15;
    jaw.rotation.x = gape;
    const jf = z => { let best = jawLoft.frames[0]; for (const f of jawLoft.frames) if (Math.abs(f.p.z - z) < Math.abs(best.p.z - z)) best = f; return best; };
    head.add(ell(M.mouth, 0.16 * wd, copper ? 0.034 : 0.07, 0.5 * sn + 0.2, V(0, copper ? -0.208 : -0.18, 0.5 + 0.3 * sn)));
    jaw.add(ell(M.tongue, 0.14 * wd, 0.045, 0.43 * sn + 0.15, V(0, 0.085 * dp, 0.38 + 0.45 * sn)));
    if (brass) {
      jaw.add(loft(THREE, [[0,-0.065,0.717,0.111,0.088],[0,-0.213,0.578,0.079,0.056],
        [0,-0.39,0.293,0.003,0.003]], M.horn, { seg: 16, density: 32 }).mesh);
      for (const s of [-1, 1]) {
        for (const [x,y,z,len] of [[0.22,-0.046,0.16,1.08],[0.286,0.062,0.287,0.629]]) {
          const fin = loft(THREE, [[s*x,y,z,0.074,0.091],[s*(x+0.09),y+0.036,z-len*0.3,0.063,0.184],
            [s*(x+0.155),y+0.103,z-len*0.7,0.047,0.162],[s*(x+0.186),y+0.394,z-len,0.003,0.003]],
            M.horn, { seg: 22, density: 34, texWorld: 0.93 });
          head.add(fin.mesh);
        }
      }
    }
    if (black) {
      // Transverse shields wrap the narrowing muzzle, leaving the nostrils clear.
      const armor = new THREE.MeshStandardMaterial({ color: 0x505462, roughness: 0.39, metalness: 0.2,
        bumpMap: M.horn.bumpMap, bumpScale: 0.1 });
      for (const z of [0.29, 0.52, 0.71, 0.856, 0.972, 1.062]) {
        const len = 0.17 - 0.095 * z;
        const shield = [[-1,0.87],[-0.72,1.14],[0.51,1.18],[0.87,1.12],[1,0.96]].map(([offset, scale]) => {
          const p = atZ(z + offset * len);
          return [0, p.p.y, z + offset * len, p.rx * scale, p.ry * scale];
        });
        head.add(loft(THREE, shield, armor, { a0: 0.24, a1: Math.PI - 0.24, seg: 22, rings: 14 }).mesh);
      }
      jaw.add(loft(THREE, [[0,0.095,0.62,0.103,0.041],[0,0.147,1.04,0.098,0.046],
        [0,0.126,1.336,0.084,0.038],[0.045,-0.028,1.582,0.067,0.033],
        [0.081,-0.379,1.825,0.042,0.026]], M.tongue, { seg: 16, density: 32 }).mesh);
      for (const s of [-1, 1]) {
        jaw.add(loft(THREE, [[0.081,-0.379,1.825,0.042,0.026],[0.08+s*0.045,-0.51,1.93,0.023,0.017],
          [0.07+s*0.103,-0.602,2.089,0.002,0.002]], M.tongue, { seg: 10, rings: 10 }).mesh);
        const root = V(s * 0.24, 0.025, -0.082);
        const rays = [V(s*0.22,0.79,-0.22), V(s*0.41,0.583,-0.537), V(s*0.49,0.27,-0.692),
          V(s*0.511,-0.063,-0.686), V(s*0.456,-0.345,-0.563), V(s*0.341,-0.53,-0.318)];
        rays.forEach((tip, i) => {
          head.add(spike(THREE, root, tip, 0.031, M.hornFlat));
          if (!i) return;
          const edge = [root];
          for (let j = 0; j <= 8; j++) {
            edge.push(rays[i - 1].clone().lerp(tip, j / 8).lerp(root, 0.136 * Math.sin(Math.PI * j / 8)));
          }
          head.add(web(THREE, edge, M.membrane));
        });
        head.add(loft(THREE, [[s*0.256,0.184,0.034,0.106,0.106],[s*0.406,0.316,0.197,0.09,0.09],
          [s*0.698,0.405,0.682,0.048,0.048],[s*0.942,0.477,1.265,0.003,0.003]],
          M.horn, { seg: 16, texWorld: 0.36, density: 30 }).mesh);
      }
    }
    for (const s of [-1, 1]) {
      head.add(ell(M.flat, 0.14 * wd, 0.19 * dp, 0.35, V(s * 0.21 * wd, -0.085, 0.13)));
      if (blue || bronze) {
        for (const z of (blue ? [0.541,0.682,0.817,1.016] : [0.613,0.752,0.889,1.079,1.19])) {
          const f = atZ(z), root = V(s * f.rx * 0.69, f.p.y - f.ry * 0.655, z);
          const len = bronze ? 0.086 : z > 1 ? 0.339 : 0.119;
          head.add(spike(THREE, root, root.clone().add(V(0,-len,-0.058)), len * 0.235, M.tooth));
        }
        if (blue) jaw.add(spike(THREE, V(s*0.121,0.04,0.923), V(s*0.134,0.241,0.969), 0.047, M.tooth));
        continue;
      }
      if (brass) {
        for (const z of [0.58,0.713,0.849,0.971]) {
          const f = atZ(z), root = V(s * f.rx * 0.59, f.p.y - f.ry * 0.74, z);
          head.add(spike(THREE, root, root.clone().add(V(0,-0.073,-0.017)), 0.016, M.tooth));
        }
        continue;
      }
      if (copper) {
        const cheek = V(s * 0.22, -0.15, 0.18);
        head.add(spike(THREE, cheek, V(s * 0.31, -0.43, 0.29), 0.1, M.flat, { flat: 0.48 }));
        for (const z of [0.62, 0.84, 1.06]) {
          const f = atZ(z), root = V(s * f.rx * 0.67, f.p.y - f.ry * 0.68, z);
          head.add(spike(THREE, root, root.clone().add(V(0, -0.064, -0.014)), 0.014, M.tooth));
        }
        continue;
      }
      for (let i = 0; i < 9; i++) {
        const z = 0.42 + i * (zEnd - 0.5) / 8, f = atZ(z), big = i === 2 || i === 8;
        const len = (big ? 0.215 : 0.12) * (1 - i * 0.02), p = V(s * f.rx * 0.76, f.p.y - f.ry * 0.56, z);
        head.add(spike(THREE, p, p.clone().add(V(0, -len, -0.03)), big ? 0.036 : 0.023, M.tooth, { seg: 8 }));
        const lf = jf(z - 0.02), lp = V(s * lf.rx * 0.72, lf.p.y + lf.ry * 0.55, lf.p.z);
        jaw.add(spike(THREE, lp, lp.clone().add(V(0, big ? 0.13 : 0.078, -0.018)), big ? 0.026 : 0.018, M.tooth, { seg: 8 }));
      }
    }

    // Eyes, brow ridges and nostrils.
    for (const s of [-1, 1]) {
      if (brass) {
        head.add(ell(M.pupil, 0.038, 0.069, 0.137, V(s*0.321,0.071,0.424)));
        head.add(ell(M.eye, 0.032, 0.036, 0.075, V(s*0.342,0.071,0.443)));
        head.add(ell(M.pupil, 0.008, 0.032, 0.012, V(s*0.372,0.072,0.453)));
        const lid = ell(M.flat, 0.069, 0.053, 0.235, V(s*0.301,0.15,0.447));
        lid.rotation.set(0.29,-s*0.27,0);
        head.add(lid);
        head.add(ell(M.pupil, 0.021, 0.018, 0.053, V(s*0.145,0.035,1.011)));
        continue;
      }
      if (copper) {
        const socket = V(s * 0.277, 0.081, 0.45);
        head.add(ell(M.pupil, 0.035, 0.051, 0.084, socket));
        head.add(ell(M.eye, 0.026, 0.029, 0.045, V(s * 0.294, 0.078, 0.461)));
        head.add(ell(M.pupil, 0.008, 0.024, 0.01, V(s * 0.318, 0.078, 0.469)));
        const lid = ell(M.flat, 0.065, 0.043, 0.185, V(s * 0.267, 0.147, 0.42));
        lid.rotation.set(0.23, -s * 0.3, 0);
        head.add(lid);
        head.add(ell(M.pupil, 0.019, 0.014, 0.047, V(s * 0.108, -0.019, zEnd - 0.09)));
        continue;
      }
      const E = V(s * 0.316 * wd, 0.1 * dp, 0.38);
      head.add(ell(M.pupil, 0.066, 0.086, 0.107, E));
      E.x += s * 0.028;
      head.add(ell(M.eye, 0.064, 0.065, 0.079, E));
      const out = V(s * 0.75, 0.15, 0.65).normalize();
      const pupil = ell(M.pupil, 0.012, 0.054, 0.02, E.clone().addScaledVector(out, 0.065));
      pupil.rotation.y = s * 0.9; head.add(pupil);
      const brow = ell(M.flat, 0.09, 0.05, 0.22, V(s * 0.27 * wd, 0.2 * dp, 0.34));
      brow.rotation.set(0.1, s * 0.3, s * 0.35); head.add(brow);
      head.add(ell(M.flat, 0.082 * wd, 0.066, 0.112, V(s * 0.103 * wd, 0.033, zEnd + 0.023)));
      head.add(ell(M.pupil, 0.038 * wd, 0.025, 0.046, V(s * 0.114 * wd, 0.078, zEnd + 0.08)));
    }

    // Horns.
    const hornLoft = (ctrl, r, texW = 0.5) => loft(THREE, ctrl.map((c, i, a) => [c[0], c[1], c[2], r * (1 - i / (a.length - 1) * 0.94), r * (1 - i / (a.length - 1) * 0.94)]), M.horn, { seg: 12, texWorld: texW, density: 26 }).mesh;
    const hs = sp.horns.includes('long') ? 1 : 1.1;
    if (blue) {
      head.add(hornLoft([[0,0.144,0.889],[0,0.283,1.038],[0,0.457,1.203],[0,0.608,1.421]],0.112));
      for (const z of [0.46,0.647,0.788]) {
        const f = atZ(z), p = V(0,f.p.y+f.ry*0.87,z);
        head.add(spike(THREE,p,p.clone().add(V(0,0.275-0.143*z,0.085)),0.079,M.horn));
      }
    }
    if (green) {
      head.add(hornLoft([[0,0.151,0.422],[0,0.316,0.571],[0,0.421,0.798],[0,0.571,1.185]],0.068));
      frill(THREE,head,V(0,0.152,0.128),[V(0,0.702,-0.329),V(0,0.542,-0.113),
        V(0,0.723,0.093),V(0,0.446,0.293),V(0,0.457,0.577)],M,0.019,V(1,0,0));
    }
    for (const s of [-1, 1]) {
      if (blue) {
        const crown = [V(s*0.233,0.862,0.097),V(s*0.437,0.824,-0.349),V(s*0.579,0.608,-0.659),
          V(s*0.624,0.214,-0.858),V(s*0.557,-0.048,-0.689)];
        const root = V(s*0.234,0.149,0.112);
        const edge = [];
        crown.forEach((tip,i) => {
          if (i) edge.push(tip.clone().lerp(crown[i-1],0.5).lerp(root,0.225));
          edge.push(tip);
          head.add(spike(THREE,root,tip,0.051,M.hornFlat));
        });
        head.add(web(THREE,[root,...edge],M.membrane));
        head.add(hornLoft([[s*0.267,0.221,0.467],[s*0.423,0.322,0.138],[s*0.516,0.404,-0.322],
          [s*0.556,0.518,-0.891]],0.097));
      }
      if (bronze) {
        head.add(hornLoft([[s*0.271,0.12,0.255],[s*0.357,0.179,0.021],[s*0.41,0.218,-0.362]],0.061));
        for (let i = 0; i < 4; i++) {
          const p = V(s*0.241,-0.119,0.06+i*0.108);
          head.add(spike(THREE,p,p.clone().add(V(s*0.169,-0.246+i*0.017,-0.137)),0.078,M.horn,{flat:0.52}));
        }
        head.add(spike(THREE,V(s*0.107,0.092,1.049),V(s*0.142,0.211,1.119),0.039,M.horn));
      }
      for (const kind of sp.horns) {
        if (kind === 'swept') head.add(hornLoft([[s * 0.14, 0.22, 0.04], [s * 0.2, 0.38, -0.22], [s * 0.25, 0.52, -0.6], [s * 0.21, 0.62, -1.0], [s * 0.16, 0.66, -1.3]], 0.085 * hs, 0.3));
        if (kind === 'backswept') head.add(hornLoft([[s*0.16,0.23,0.23],[s*0.21,0.264,-0.23],[s*0.28,0.17,-0.82],[s*0.35,-0.015,-1.29],[s*0.39,-0.28,-1.72]], 0.057));
        if (kind === 'long') head.add(hornLoft([[s * 0.13, 0.2, 0.05], [s * 0.18, 0.34, -0.3], [s * 0.2, 0.44, -0.8], [s * 0.15, 0.5, -1.3], [s * 0.1, 0.5, -1.8]], 0.062, 0.3));
        if (kind === 'ram') head.add(hornLoft([[s * 0.2, 0.2, 0.02], [s * 0.42, 0.28, -0.12], [s * 0.6, 0.14, 0.2], [s * 0.52, -0.02, 0.5], [s * 0.36, 0.04, 0.62]], 0.1, 0.3));
        if (kind === 'nose' && s === 1) head.add(hornLoft([[0, 0.08, zEnd - 0.2], [0, 0.29, zEnd - 0.1], [0, 0.51, zEnd - 0.09], [0, 0.78, zEnd - 0.19]], 0.14, 0.3));
        if (kind === 'sickle') head.add(hornLoft([[s*0.24,0.1,0.12],[s*0.36,0.2,-0.24],[s*0.39,0.42,-0.52],[s*0.32,0.69,-0.65]], 0.155));
        if (kind === 'lance') head.add(hornLoft([[s*0.17,0.17,0.1],[s*0.31,0.36,0.34],[s*0.35,0.48,0.94],[s*0.31,0.53,1.54]], 0.088));
        if (kind === 'brow') {
          const b = V(s * 0.27 * wd, 0.25 * dp, 0.4);
          head.add(spike(THREE, b, b.clone().add(V(s * 0.1, 0.22, -0.14)), 0.04, M.hornFlat));
          const b2 = V(s * 0.3 * wd, 0.2 * dp, 0.55);
          head.add(spike(THREE, b2, b2.clone().add(V(s * 0.08, 0.14, -0.08)), 0.03, M.hornFlat));
        }
        if (kind === 'cheek') for (let i = 0; i < 2; i++) {
          const b = V(s * 0.31 * wd, -0.08 - i * 0.05, 0.12 - i * 0.12);
          head.add(spike(THREE, b, b.clone().add(V(s * 0.3, -0.04, -0.2)), 0.045, M.hornFlat, { side: V(0, 1, 0) }));
        }
      }
      for (const kind of sp.frill) {
        if (kind === 'jaw') for (let i = 0; i < 4; i++) {
          const b = V(s * 0.3 * wd, -0.12 - i * 0.015, 0.2 - i * 0.1);
          head.add(hornLoft([b.toArray(), [b.x+s*0.16,-0.19, b.z-0.1],
            [b.x+s*(0.32-i*0.04),-0.34-i*0.025,b.z-0.23], [b.x+s*0.27,-0.46,b.z-0.32]], 0.044));
        }
        if (kind === 'ears' || kind === 'bigears') {
          const z = kind === 'bigears' ? 1.5 : 1;
          const tips = [V(s * 0.6, 0.55, -0.15), V(s * 0.85, 0.4, -0.45), V(s * 0.95, 0.15, -0.72), V(s * 0.85, -0.12, -0.9), V(s * 0.6, -0.3, -0.8)].map(p => V(p.x * z, p.y * z, p.z * z));
          frill(THREE, head, V(s * 0.3 * wd, 0.1, 0.0), tips, M, 0.028, V(0, 1, 0));
        }
        if (kind === 'fins') {
          const tips = [V(s * 0.5, 0.5, -0.1), V(s * 0.72, 0.38, -0.5), V(s * 0.78, 0.12, -0.9), V(s * 0.6, -0.15, -0.85)];
          frill(THREE, head, V(s * 0.3 * wd, 0.08, 0.05), tips, M, 0.022, V(0, 1, 0));
        }
        if (kind === 'mane') {
          for (let i = 0; i < 9; i++) {
            const y = 0.27 - 0.06 * i, spread = 0.28 + Math.sin(i * 0.39) * 0.32;
            head.add(hornLoft([[s*0.18,y,0.04],[s*spread,y*1.6,-0.3],
              [s*(spread+0.07),y*2.1,-0.67],[s*spread,y*2.5+0.13,-1.03]], 0.078));
          }
        }
      }
      if (sp.barbels) {
        const bar = loft(THREE, [[s * 0.1, -0.12, zEnd - 0.2, 0.018, 0.018], [s * 0.26, -0.3, zEnd - 0.5, 0.016, 0.016], [s * 0.4, -0.6, zEnd - 0.7, 0.012, 0.012], [s * 0.34, -0.95, zEnd - 0.9, 0.006, 0.006]], M.hornFlat, { seg: 6, rings: 14 }).mesh;
        head.add(bar);
      }
    }
    if (sp.frill.includes('headsail')) {
      const bases = [], tips = [];
      for (let i = 0; i < 9; i++) {
        const z = 0.55 - i * 0.12, f = atZ(z), h = 0.22 + 0.3 * Math.sin(Math.PI * Math.min(1, (i + 1) / 8.5)) ;
        const b = f.p.clone().add(V(0, f.ry * 0.96, 0)); bases.push(b); tips.push(b.clone().add(V(0, h, -h * 0.35)));
        head.add(spike(THREE, b, tips[i], 0.016, M.hornFlat, { seg: 5 }));
      }
      const pos = [], uv = [], idx = [];
      bases.forEach((b, i) => { const t = tips[i]; pos.push(b.x, b.y, b.z, t.x, t.y, t.z); uv.push(i / 8, 0, i / 8, 1); });
      for (let i = 0; i < bases.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      head.add(new THREE.Mesh(geo, M.membrane));
    }

    heads.push({ head, jaw, pitch, yaw, gape });
  }

  if (spec.dragon === 'chromatic') {
    addHead(SPECIES.red, materials(THREE, SPECIES.red), spineCtrl.at(-1), 0.12, 0, 0.83);
    for (const [kind, x, y, z] of [['black',-2.05,2.25,2.4], ['blue',-1.11,3.08,2.17],
      ['green',1.12,3.13,2.08], ['white',2.07,2.23,2.35]]) {
      const species = SPECIES[kind], mats = materials(THREE, species);
      const neck = [[0,1.58,1.04,0.36,0.36],[x*0.41,1.87,1.54,0.29,0.28],
        [x*0.85,y-0.36,z-0.43,0.23,0.23],[x,y,z,0.2,0.2]];
      body.add(loft(THREE, neck, mats.scale, { texWorld: 1.6, seg: 22 }).mesh);
      addHead(species, mats, neck.at(-1), 0.2, x * 0.23, 0.79);
    }
  } else addHead(sp, M, spineCtrl.at(-1), pose?.pitch ?? 0.3, 0, 1.15);

  // Wrist position, outermost digit and inner trailing digit relative to the shoulder.
  const wingspan = {
    wyvern: [[1.4,2.3,0.6],[3.35,3.45,-2.25],[1.35,-0.72,-3.65]],
    red: [[1.8,1.05,0.1],[4.9,0.35,-1.8],[1.65,-1.28,-3.2]],
    black: [[1.45,1.54,-0.21],[3.96,2.58,-1.6],[1.34,-0.31,-3.3]],
    blue: [[1.84,2.671,-0.373],[4.38,3.63,-1.59],[1.63,-0.49,-3.5]],
    white: [[1.39,3.91,-0.29],[3.68,2.14,-2.96],[1.19,-0.73,-3.52]],
    green: [[1.31,3.62,0.132],[3.04,2.21,-2.65],[1.13,-0.61,-3.71]],
    brass: [[0,0,0],[2.65,3.84,-1.62],[1.43,0.21,-3.59]],
    bronze: [[1.52,2.659,-0.538],[3.96,2.39,-2.1],[1.46,-0.76,-3.51]],
    copper: [[0,0,0],[2.55,4.08,-1.76],[1.52,0.79,-3.56]],
    silver: [[2.25,1.4,0.12],[5.4,1.7,-1.6],[1.9,-1.25,-3.65]],
    platinum: [[2.2,2.15,0.2],[5.35,2.85,-2.6],[2,-0.95,-4]]
  }[spec.dragon];
  const wings = [];
  for (const s of sp.wingless ? [] : [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.34 * k, 1.5 + 0.44 * k, 0.55);
    const [W, outer, inner] = (wingspan ?? [[2.2,1.55,-0.05],[4.6,1.35,-1],[2.5,-0.65,-3.25]]).map(([x,y,z]) => V(s*x,y,z));
    const S = V(0, 0, 0), E = V(W.x * 0.42, W.y * 0.36, -0.55);
    const digits = { brass: 12, copper: 8, white: 7, blue: 6, bronze: 5, green: 5 }[spec.dragon] ?? 4;
    const B = V(-s * 0.25, -0.65, -2.1);
    if (!copper && !brass) {
      w.add(web(THREE, [S, E, W], M.membrane));
      w.add(loft(THREE, [[S.x, S.y, S.z, 0.16, 0.16], [E.x * 0.5, E.y * 0.5, E.z * 0.5, 0.14, 0.14], [E.x, E.y, E.z, 0.1, 0.1], [(E.x + W.x) / 2, (E.y + W.y) / 2 + 0.1, (E.z + W.z) / 2 + 0.1, 0.085, 0.085], [W.x, W.y, W.z, 0.065, 0.065]], M.scale, { texWorld: 0.6, seg: 12, density: 20 }).mesh);
      w.add(ell(M.flat, 0.11, 0.11, 0.11, W));
      w.add(ell(M.flat, 0.13, 0.13, 0.13, E));
      if (white) {
        w.add(loft(THREE, [[W.x,W.y,W.z,0.065,0.065],[W.x+s*0.04,W.y+0.124,W.z+0.166,0.041,0.041],
          [W.x+s*0.08,W.y+0.126,W.z+0.291,0.023,0.023],[W.x+s*0.1,W.y+0.059,W.z+0.373,0.003,0.003]],
          M.horn, { rings: 16, seg: 12 }).mesh);
      } else w.add(spike(THREE, W.clone().add(V(0, 0.05, 0.08)), W.clone().add(V(s * 0.1, 0.4, 0.5)), 0.05, M.claw));
    }
    const fingers = [];
    for (let i = 0; i < digits; i++) {
      const f = i / (digits - 1);
      const t = outer.clone().lerp(inner, f).addScaledVector(V(s * 0.72, -0.12, -0.68), Math.sin(Math.PI * f));
      const root = brass ? V(0.057*s, -0.144-0.27*f, 0.26-1.98*f) : copper ? V(0, -0.12, 0.5 - 2.18 * f) : W;
      const mid = root.clone().lerp(t, 0.5).add(V(0, 0.18, 0.05));
      const r = white ? 0.033 : 0.055, m = white ? 0.021 : 0.04;
      const bone = loft(THREE, [[root.x, root.y, root.z, r, r], [mid.x, mid.y, mid.z, m, m], [t.x, t.y, t.z, 0.006, 0.006]], M.scale, { texWorld: 0.5, seg: 8, density: 14 });
      w.add(bone.mesh);
      fingers.push(u => bone.at(u).p);
    }
    if (!copper && !brass) fingers.push(u => S.clone().lerp(B, u));
    for (let i = 1; i < fingers.length; i++) w.add(panel(THREE, fingers[i - 1], fingers[i], M.membrane, sp.scallop));
    w.userData.side = s;
    wings.push(w);
    body.add(w);
  }

  const beat = { brass: 1.24, copper: 1.48, green: 1.62, white: 2.24, wyvern: 2.45, red: 1.36, silver: 1.28 }[spec.dragon] ?? 1.8;
  const stroke = { brass: 0.13, copper: 0.17, white: 0.18, blue: 0.24, wyvern: 0.37 }[spec.dragon] ?? 0.28;
  g.userData.tick = t => {
    const phase = t * beat;
    body.position.y = Math.cos(phase) * 0.045;
    if (sp.wingless) {
      body.rotation.z = 0.085 * Math.sin(phase * 0.52);
      body.rotation.y = 0.13 * Math.sin(phase * 0.43);
    }
    heads.forEach(({ head, jaw, pitch, yaw, gape }, i) => {
      const phase = t + 2.4 * i;
      head.rotation.y = yaw + Math.sin(phase * 0.7) * (heads.length > 1 ? 0.12 : 0.28);
      head.rotation.x = pitch + Math.sin(phase * 1.3) * 0.06;
      jaw.rotation.x = gape + (copper || bronze ? 0.012 : 0.055) * Math.sin(phase * 0.9);
    });
    wings.forEach(w => {
      w.rotation.z = w.userData.side * ((copper ? -0.04 : 0.12) + Math.sin(phase) * stroke);
      w.rotation.y = w.userData.side * Math.cos(phase) * stroke * 0.29;
    });
  };
  return g;
}
