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
  red: { base: 0x9c2a1a, belly: 0xd8a35e, membrane: 0xb04030, horn: 0x6a5846, eye: 0xffa010, bulk: 1.15, neck: 1.1, snout: 0.8, width: 1.25, depth: 1.2, head: 1.2,
    horns: ['swept', 'cheek', 'brow'], frill: ['jaw'], crest: 'plates', crestH: 1.1, cols: 13, nh: 0.85, ws: 1.15, wh: 1.0, tail: 1, scallop: 0.15 },
  blue: { base: 0x3a6cae, belly: 0xa9bdcf, membrane: 0x2c5688, horn: 0xcfc6a8, eye: 0xffe040, bulk: 1, neck: 1, snout: 1.05, width: 0.95, depth: 1, head: 1,
    horns: ['nose', 'brow', 'cheek'], frill: ['ears', 'jaw'], crest: 'spikes', crestH: 0.9, cols: 15, nh: 1.05, ws: 1.05, wh: 1.05, tail: 1, scallop: 0.2 },
  green: { base: 0x47873a, belly: 0xb9c27a, membrane: 0x2e5c27, horn: 0xcdbf93, eye: 0xffe040, bulk: 0.95, neck: 0.95, snout: 1.35, width: 0.85, depth: 0.9, head: 1,
    horns: ['swept', 'brow'], frill: ['headsail', 'jaw'], crest: 'sail', crestH: 1.5, cols: 15, nh: 1.3, ws: 0.85, wh: 1.2, tail: 1.2, scallop: 0.12 },
  black: { base: 0x2b2c33, belly: 0x5d5862, membrane: 0x1c1c22, horn: 0x8a8274, eye: 0xff5030, bulk: 0.88, neck: 0.85, snout: 1.25, width: 0.75, depth: 0.85, head: 1,
    horns: ['long', 'brow'], frill: ['fins'], crest: 'ridge', crestH: 0.9, cols: 16, rough: 0.4, nh: 1.15, ws: 1.05, wh: 1.0, tail: 1.1, scallop: 0.38 },
  white: { base: 0xdfe6ea, belly: 0xf6f7f1, membrane: 0xa9c6dc, horn: 0xc8dce8, eye: 0x50b8ff, bulk: 1.1, neck: 1.15, snout: 0.75, width: 1.2, depth: 1.1, head: 1.05,
    horns: ['crown', 'brow'], frill: ['jaw'], crest: 'plates', crestH: 0.85, cols: 12, rough: 0.5, nh: 0.78, ws: 0.8, wh: 0.8, tail: 0.8, scallop: 0.1 },
  gold: { base: 0xd2a01c, belly: 0xefd078, membrane: 0x9c7418, horn: 0xe8d9a0, eye: 0xffffff, bulk: 1.05, neck: 1, snout: 1.15, width: 0.95, depth: 1, head: 1.05,
    horns: ['long', 'brow'], frill: ['mane'], crest: 'sail', crestH: 1.1, barbels: true, cols: 16, metal: 0.15, rough: 0.35, nh: 1.15, ws: 1.2, wh: 1.1, tail: 1.15, scallop: 0.2 },
  silver: { base: 0xbcc4cc, belly: 0xe9edf1, membrane: 0x9a8ca8, horn: 0xe0e4e8, eye: 0x90d8ff, bulk: 0.98, neck: 0.95, snout: 1.15, width: 0.85, depth: 0.95, head: 1,
    horns: ['long', 'brow'], frill: ['ears'], crest: 'ridge', crestH: 1, cols: 17, metal: 0.15, rough: 0.35, nh: 1.05, ws: 1.1, wh: 1.15, tail: 1.05, scallop: 0.25 },
  brass: { base: 0xb88a2c, belly: 0xd8b868, membrane: 0x7e612a, horn: 0xcdb078, eye: 0xffe070, bulk: 1, neck: 1, snout: 1, width: 1.05, depth: 1, head: 1,
    horns: ['swept'], frill: ['bigears'], crest: 'spikes', crestH: 0.8, cols: 14, metal: 0.15, rough: 0.4, nh: 0.95, ws: 0.95, wh: 0.95, tail: 0.95, scallop: 0.1 },
  bronze: { base: 0x96622a, belly: 0xc29a58, membrane: 0x5e8a6a, horn: 0xb89a62, eye: 0x70e0b0, bulk: 1.05, neck: 1.05, snout: 1.1, width: 1, depth: 1, head: 1,
    horns: ['ram', 'brow'], frill: ['fins', 'ears'], crest: 'sail', crestH: 0.9, cols: 14, metal: 0.15, rough: 0.4, nh: 1, ws: 1.0, wh: 0.9, tail: 1.05, scallop: 0.3 },
  copper: { base: 0xb4562c, belly: 0xd89c6a, membrane: 0x844628, horn: 0x5a4030, eye: 0xffc040, bulk: 1.1, neck: 1.05, snout: 0.9, width: 1.1, depth: 1.05, head: 1.05,
    horns: ['ram', 'brow', 'crown'], frill: ['jaw'], crest: 'spikes', crestH: 1, cols: 13, metal: 0.15, rough: 0.42, nh: 0.9, ws: 0.9, wh: 0.9, tail: 0.9, scallop: 0.2 },
  platinum: { base: 0xd0d6de, belly: 0xf0f3f8, membrane: 0x9aa8bc, horn: 0xeef0f4, eye: 0x60a0ff, bulk: 1.12, neck: 1.05, snout: 1.1, width: 0.95, depth: 1, head: 1.1,
    horns: ['long', 'nose', 'brow'], frill: ['ears', 'mane'], crest: 'plates', crestH: 1.1, cols: 17, metal: 0.15, rough: 0.3, nh: 1.1, ws: 1.25, wh: 1.15, tail: 1.1, scallop: 0.15 },
  chromatic: { base: 0x6a3a8a, belly: 0xd0a8c8, membrane: 0x4a2860, horn: 0xcfc6a8, eye: 0xff9030, bulk: 1.15, neck: 1.1, snout: 1, width: 1.05, depth: 1.05, head: 1.1,
    horns: ['swept', 'nose', 'cheek', 'brow'], frill: ['ears', 'jaw'], crest: 'plates', crestH: 1.2, cols: 13, nh: 1, ws: 1.2, wh: 1.1, tail: 1.1, scallop: 0.2 },
  default: { base: 0x4d7a3a, belly: 0xc0b078, membrane: 0x365a2c, horn: 0xcdbf93, eye: 0xffc040, bulk: 1, neck: 1, snout: 1, width: 1, depth: 1, head: 1,
    horns: ['swept', 'brow'], frill: ['jaw'], crest: 'spikes', crestH: 1, cols: 14, nh: 1, ws: 1, wh: 1, tail: 1, scallop: 0.15 }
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
  gr.addColorStop(0, chan(hex, 0.8)); gr.addColorStop(1, chan(hex, 1.25));
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  blotches(g, S, rnd, 40, 0.14);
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
    membrane: std({ map: mem, side: THREE.DoubleSide, roughness: 0.7, metalness: 0, emissive: sp.membrane, emissiveIntensity: 0.22 }),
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
  const a0 = o.a0 ?? -Math.PI / 2, a1 = o.a1 ?? a0 + Math.PI * 2;
  const tex = o.texWorld ?? 1, inflate = o.inflate ?? 1;
  const rxs = ctrl.map(c => c[3]), rys = ctrl.map(c => c[4]);
  const pos = [], uv = [], col = [], idx = [], frames = [];
  const nPrev = new THREE.Vector3(0, 1, 0);
  const T0 = curve.getTangent(0);
  if (Math.abs(T0.y) > 0.95) nPrev.set(0, 0, 1);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPoint(t), T = curve.getTangent(t).normalize();
    nPrev.addScaledVector(T, -nPrev.dot(T)).normalize();
    const side = new THREE.Vector3().crossVectors(nPrev, T).normalize();
    const nrm = nPrev.clone();
    const rx = Math.max(0.003, interp(rxs, t * (ctrl.length - 1))) * inflate, ry = Math.max(0.003, interp(rys, t * (ctrl.length - 1))) * inflate;
    frames.push({ p, T, side, nrm, rx, ry });
    const rAvg = Math.sqrt((rx * rx + ry * ry) / 2);
    for (let j = 0; j <= M; j++) {
      const th = a0 + (a1 - a0) * j / M, c = Math.cos(th), s = Math.sin(th);
      pos.push(p.x + side.x * c * rx + nrm.x * s * ry, p.y + side.y * c * rx + nrm.y * s * ry, p.z + side.z * c * rx + nrm.z * s * ry);
      uv.push(o.unitU ? j / M : (th - a0) * rAvg / tex, t * len / (o.vWorld ?? tex));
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

// Membrane between two bones (A0 -> A1 and B0 -> B1), its free edge scalloped inwards.
function panel(THREE, A0, A1, B0, B1, mat, o = {}) {
  const rows = 14, cols = 8, pos = [], uv = [], idx = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const u = i / rows, v = j / cols;
    const a = A0.clone().lerp(A1, u), b = B0.clone().lerp(B1, u), org = A0.clone().lerp(B0, v);
    const p = a.lerp(b, v);
    p.lerp(org, (o.scallop ?? 0.16) * Math.sin(Math.PI * v) * u * u * u);
    p.y += (o.sag ?? 0.12) * Math.sin(Math.PI * v) * Math.sin(Math.PI * Math.min(1, u * 1.1));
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

export function buildDragon(ctx) {
  const { THREE, spec } = ctx;
  const sp = { ...SPECIES.default, ...(SPECIES[spec.dragon] ?? {}) };
  const M = materials(THREE, sp);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const k = sp.bulk, nk = sp.neck;
  const dorsal = (th) => 0.94 - 0.16 * Math.sin(th);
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
  spineCtrl.forEach((c, i) => { if (i >= 8) c[1] = 1.5 + (c[1] - 1.5) * sp.nh; if (i <= 4) { c[0] *= sp.tail; c[2] *= sp.tail; } });
  const spine = loft(THREE, spineCtrl, M.scale, { a0: -40 * DEG, a1: 220 * DEG, texWorld: sp.cols * 0.2, shade: dorsal, seg: 34, density: 20 });
  body.add(spine.mesh);
  const belly = loft(THREE, spineCtrl, M.belly, { a0: 220 * DEG, a1: 320 * DEG, unitU: true, vWorld: 3.2, inflate: 1.012, seg: 14, density: 20 });
  body.add(belly.mesh);

  // Dorsal crest from the neck down the tail.
  const crestMat = sp.crest === 'ridge' || sp.crest === 'sail' ? M.hornFlat : M.hornFlat;
  const crestN = sp.crest === 'ridge' ? 46 : 34;
  const sailTips = [], sailBases = [];
  for (let i = 0; i < crestN; i++) {
    const t = 0.1 + 0.88 * (i / (crestN - 1)), f = spine.at(t);
    const fall = Math.min(1, Math.sin(Math.PI * Math.min(1, (t - 0.08) / 0.92)) * 1.6);
    let h = sp.crestH * (0.1 + 0.62 * Math.min(0.55, f.ry) + 0.05) * fall * (sp.crest === 'sail' ? 1.9 : sp.crest === 'ridge' ? 0.55 : sp.crest === 'plates' ? 1.25 : 1);
    if (t > 0.88) h *= 0.8;
    const base = f.p.clone().addScaledVector(f.nrm, f.ry * 0.96);
    const tip = base.clone().addScaledVector(f.nrm, h).addScaledVector(f.T, -h * (sp.crest === 'sail' ? 0.15 : 0.45));
    if (sp.crest === 'sail') { sailBases.push(base); sailTips.push(tip); }
    const r = sp.crest === 'plates' ? 0.1 + h * 0.2 : sp.crest === 'ridge' ? 0.03 : 0.05 + h * 0.1;
    body.add(spike(THREE, base, tip, r * (sp.crest === 'sail' ? 0.35 : 1), crestMat, { flat: sp.crest === 'plates' ? 0.3 : 1, side: f.side, seg: 5 }));
  }
  if (sp.crest === 'sail') {
    const pos = [], uv = [], idx = [];
    sailBases.forEach((b, i) => { const t = sailTips[i]; pos.push(b.x, b.y, b.z, t.x, t.y, t.z); uv.push(i / (sailBases.length - 1), 0, i / (sailBases.length - 1), 1); });
    for (let i = 0; i < sailBases.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    body.add(new THREE.Mesh(geo, M.membrane));
  }
  // Tail blade.
  const tf = spine.at(0.012);
  body.add(spike(THREE, tf.p.clone().addScaledVector(tf.T, 0.05), tf.p.clone().addScaledVector(tf.T, -0.55).add(V(0, 0.18, 0)), 0.12, M.hornFlat, { flat: 0.3, side: V(1, 0, 0) }));

  // Legs: hind legs heavy and digitigrade, forelegs shorter with clawed hands.
  const toes = (cx, cy, cz, s, big) => {
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 0.13 * (big ? 1.1 : 1), tipZ = cz + (big ? 0.5 : 0.44) - Math.abs(i) * 0.06;
      const toe = loft(THREE, [[x - i * 0.02, cy + 0.03, cz - 0.05, 0.06, 0.055], [x, cy, (cz + tipZ) / 2, 0.05, 0.045], [x + i * 0.03, cy - 0.01, tipZ, 0.038, 0.034]], M.scale, { texWorld: 0.8, seg: 10, rings: 8 });
      body.add(toe.mesh);
      body.add(claw(V(x + i * 0.03, cy - 0.01, tipZ), V(i * 0.18, -0.2, 1), 0.2 * (big ? 1.15 : 1), 0.034));
    }
    body.add(ell(M.flat, 0.2, 0.09, 0.18, V(cx, cy + 0.02, cz - 0.02)));
  };
  for (const s of [-1, 1]) {
    const hind = loft(THREE, [
      [s * 0.5, 1.5, -1.05, 0.3 * k, 0.3 * k], [s * 0.7, 1.2, -0.8, 0.38 * k, 0.37 * k], [s * 0.88, 0.95, -0.4, 0.25 * k, 0.25 * k], [s * 0.84, 0.7, -0.75, 0.2, 0.2],
      [s * 0.8, 0.45, -0.98, 0.13, 0.13], [s * 0.78, 0.2, -0.65, 0.1, 0.1], [s * 0.78, 0.09, -0.52, 0.09, 0.07]
    ].map(c => { const f = c[3] < 0.25 ? 1.7 : 1.15; return [c[0], c[1], c[2], c[3] * f, c[4] * f]; }), M.scale, { texWorld: 0.9, seg: 18, density: 24 });
    body.add(hind.mesh);
    toes(s * 0.78, 0.07, -0.52, s, true);
    body.add(spike(THREE, V(s * 0.8, 0.45, -1.02), V(s * 0.82, 0.32, -1.32), 0.045, M.claw));
    const fore = loft(THREE, [
      [s * 0.52, 1.55, 0.85, 0.3 * k, 0.3 * k], [s * 0.72, 1.2, 0.75, 0.28 * k, 0.28 * k], [s * 0.82, 0.85, 0.55, 0.19, 0.19], [s * 0.78, 0.5, 0.85, 0.15, 0.15],
      [s * 0.76, 0.22, 1.05, 0.11, 0.11], [s * 0.76, 0.09, 1.12, 0.1, 0.07]
    ].map(c => { const f = c[3] < 0.25 ? 1.7 : 1.15; return [c[0], c[1], c[2], c[3] * f, c[4] * f]; }), M.scale, { texWorld: 0.9, seg: 18, density: 24 });
    body.add(fore.mesh);
    toes(s * 0.76, 0.07, 1.12, s, false);
  }

  // Head.
  const head = new THREE.Group();
  head.position.set(0, spineCtrl[12][1], spineCtrl[12][2]);
  head.rotation.x = 0.3;
  head.scale.setScalar(sp.head * 1.15);
  body.add(head);
  const sn = sp.snout, wd = sp.width, dp = sp.depth, zEnd = 0.45 + 1.2 * sn;
  const skull = loft(THREE, [
    [0, 0, -0.3, 0.27 * wd, 0.26 * dp], [0, 0.02, 0.08, 0.34 * wd, 0.31 * dp], [0, 0, 0.45, 0.33 * wd, 0.29 * dp], [0, -0.02, 0.45 + 0.4 * sn, 0.28 * wd, 0.24 * dp],
    [0, -0.04, 0.45 + 0.85 * sn, 0.23 * wd, 0.19 * dp], [0, -0.06, zEnd, 0.2 * wd, 0.155 * dp], [0, -0.06, zEnd + 0.07, 0.16 * wd, 0.12 * dp], [0, -0.06, zEnd + 0.15, 0.1 * wd, 0.07 * dp], [0, -0.06, zEnd + 0.19, 0.02, 0.02]
  ], M.scale, { texWorld: sp.cols * 0.075, seg: 30, density: 34, shade: th => 0.95 - 0.2 * Math.sin(th) });
  head.add(skull.mesh);
  head.add(ell(M.flat, 0.3 * wd, 0.28 * dp, 0.3, V(0, 0.0, -0.2)));
  const atZ = z => { let best = skull.frames[0]; for (const f of skull.frames) if (Math.abs(f.p.z - z) < Math.abs(best.p.z - z)) best = f; return best; };

  // Lower jaw hinged under the skull, held slightly open to show teeth.
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.2, 0.02);
  head.add(jaw);
  const jawLoft = loft(THREE, [
    [0, 0.0, 0.0, 0.2 * wd, 0.1], [0, -0.03, 0.4, 0.2 * wd, 0.09], [0, -0.02, 0.45 + 0.7 * sn, 0.14 * wd, 0.065], [0, -0.0, zEnd - 0.02, 0.1 * wd, 0.055], [0, 0.0, zEnd + 0.04, 0.02, 0.02]
  ], M.scale, { texWorld: sp.cols * 0.075, seg: 20, density: 30, shade: th => 1.02 - 0.12 * Math.sin(th) });
  jaw.add(jawLoft.mesh);
  jaw.rotation.x = 0.14;
  const jf = z => { let best = jawLoft.frames[0]; for (const f of jawLoft.frames) if (Math.abs(f.p.z - z) < Math.abs(best.p.z - z)) best = f; return best; };
  head.add(ell(M.mouth, 0.16 * wd, 0.07, 0.5 * sn + 0.2, V(0, -0.18, 0.5 + 0.3 * sn)));
  jaw.add(ell(M.tongue, 0.07 * wd, 0.03, 0.3 * sn + 0.15, V(0, 0.07, 0.38 + 0.25 * sn)));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 0.42 + i * (zEnd - 0.5) / 8, f = atZ(z), big = i === 2 || i === 8;
      const len = (big ? 0.15 : 0.07) * (1 - i * 0.02), p = V(s * f.rx * 0.9, f.p.y - f.ry * 0.78, z);
      head.add(spike(THREE, p, p.clone().add(V(0, -len, big ? 0.03 : 0)), big ? 0.022 : 0.016, M.tooth, { seg: 5 }));
      const lf = jf(z - 0.02), lp = V(s * lf.rx * 0.85, lf.p.y + lf.ry * 0.7, lf.p.z);
      jaw.add(spike(THREE, lp, lp.clone().add(V(0, big ? 0.13 : 0.06, 0)), big ? 0.02 : 0.014, M.tooth, { seg: 5 }));
    }
  }

  // Eyes, brow ridges and nostrils.
  for (const s of [-1, 1]) {
    const E = V(s * 0.28 * wd, 0.1 * dp, 0.38);
    head.add(ell(M.eye, 0.062, 0.062, 0.062, E));
    const out = V(s * 0.75, 0.15, 0.65).normalize();
    const pupil = ell(M.pupil, 0.012, 0.05, 0.02, E.clone().addScaledVector(out, 0.052));
    pupil.rotation.y = s * 0.9; head.add(pupil);
    const brow = ell(M.flat, 0.09, 0.05, 0.22, V(s * 0.27 * wd, 0.2 * dp, 0.34));
    brow.rotation.set(0.1, s * 0.3, s * 0.35); head.add(brow);
    head.add(ell(M.flat, 0.04, 0.035, 0.05, V(s * 0.07 * wd, 0.0, zEnd + 0.02)));
    head.add(ell(M.pupil, 0.016, 0.02, 0.03, V(s * 0.065 * wd, -0.006, zEnd + 0.075)));
  }

  // Horns.
  const hornLoft = (ctrl, r, texW = 0.5) => loft(THREE, ctrl.map((c, i, a) => [c[0], c[1], c[2], r * (1 - i / (a.length - 1) * 0.94), r * (1 - i / (a.length - 1) * 0.94)]), M.horn, { seg: 12, texWorld: texW, density: 26 }).mesh;
  const hs = sp.horns.includes('long') ? 1 : 1.1;
  for (const s of [-1, 1]) {
    for (const kind of sp.horns) {
      if (kind === 'swept') head.add(hornLoft([[s * 0.14, 0.22, 0.04], [s * 0.2, 0.38, -0.22], [s * 0.25, 0.52, -0.6], [s * 0.21, 0.62, -1.0], [s * 0.16, 0.66, -1.3]], 0.085 * hs, 0.3));
      if (kind === 'long') head.add(hornLoft([[s * 0.13, 0.2, 0.05], [s * 0.18, 0.34, -0.3], [s * 0.2, 0.44, -0.8], [s * 0.15, 0.5, -1.3], [s * 0.1, 0.5, -1.8]], 0.062, 0.3));
      if (kind === 'ram') head.add(hornLoft([[s * 0.2, 0.2, 0.02], [s * 0.42, 0.28, -0.12], [s * 0.6, 0.14, 0.2], [s * 0.52, -0.02, 0.5], [s * 0.36, 0.04, 0.62]], 0.1, 0.3));
      if (kind === 'nose' && s === 1) head.add(hornLoft([[0, 0.15, 0.45 + 0.68 * sn], [0, 0.26, 0.45 + 0.8 * sn], [0, 0.42, 0.45 + 0.76 * sn], [0, 0.55, 0.45 + 0.66 * sn]], 0.07, 0.3));
      if (kind === 'crown') for (let i = 0; i < 4; i++) {
        const b = V(s * (0.12 + i * 0.07), 0.28 - i * 0.02, 0.12 - i * 0.14);
        head.add(spike(THREE, b, b.clone().add(V(s * 0.06 * i, 0.3 - i * 0.03, -0.18)), 0.055, M.hornFlat));
      }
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
        head.add(spike(THREE, b, b.clone().add(V(s * (0.26 - i * 0.03), -0.06, -0.3)), 0.03, M.hornFlat, { side: V(0, 1, 0) }));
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
        const tips = [V(s * 0.5, 0.45, -0.3), V(s * 0.7, 0.3, -0.8), V(s * 0.75, 0.0, -1.2), V(s * 0.55, -0.25, -1.1), V(s * 0.3, -0.35, -0.8)];
        frill(THREE, head, V(s * 0.3 * wd, 0.05, 0.05), tips, M, 0.024, V(0, 1, 0));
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

  // Wings: arm, wrist claw, four finger bones and scalloped membranes.
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.42, 2.05, 0.55);
    const ws = sp.ws, wh = sp.wh, S = V(0, 0, 0), E = V(s * 0.8 * ws, 0.55 * wh, -0.55), W = V(s * 2.2 * ws, 1.55 * wh, -0.05);
    const rel = [[2.4, -0.2, -1.0], [2.0, -1.2, -2.0], [1.2, -2.0, -2.9], [0.3, -2.2, -3.2]];
    const T = rel.map(r => V(W.x + s * r[0] * ws, W.y + r[1] * wh, W.z + r[2] * (ws + 1) / 2));
    const B = V(s * 0.45, -0.65, -2.1);
    w.add(loft(THREE, [[S.x, S.y, S.z, 0.16, 0.16], [E.x * 0.5, E.y * 0.5, E.z * 0.5, 0.14, 0.14], [E.x, E.y, E.z, 0.1, 0.1], [(E.x + W.x) / 2, (E.y + W.y) / 2 + 0.1, (E.z + W.z) / 2 + 0.1, 0.085, 0.085], [W.x, W.y, W.z, 0.065, 0.065]], M.scale, { texWorld: 0.6, seg: 12, density: 20 }).mesh);
    w.add(ell(M.flat, 0.11, 0.11, 0.11, W));
    w.add(ell(M.flat, 0.13, 0.13, 0.13, E));
    T.forEach(t => {
      const mid = W.clone().lerp(t, 0.5).add(V(0, 0.18, 0.05));
      w.add(loft(THREE, [[W.x, W.y, W.z, 0.055, 0.055], [mid.x, mid.y, mid.z, 0.04, 0.04], [t.x, t.y, t.z, 0.006, 0.006]], M.scale, { texWorld: 0.5, seg: 8, density: 14 }).mesh);
    });
    w.add(spike(THREE, W.clone().add(V(0, 0.05, 0.08)), W.clone().add(V(s * 0.1, 0.4, 0.5)), 0.05, M.claw));
    for (let i = 0; i < 3; i++) w.add(panel(THREE, W, T[i], W, T[i + 1], M.membrane, { sag: 0.32, scallop: sp.scallop }));
    w.add(panel(THREE, W, T[3], S, B, M.membrane, { sag: 0.3, scallop: sp.scallop * 0.8 }));
    w.userData.side = s;
    wings.push(w);
    body.add(w);
  }

  const baseHead = head.rotation.x;
  g.userData.tick = t => {
    body.position.y = Math.sin(t * 1.6) * 0.03;
    head.rotation.y = Math.sin(t * 0.7) * 0.28;
    head.rotation.x = baseHead + Math.sin(t * 1.3) * 0.06;
    jaw.rotation.x = 0.12 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 0.12;
    wings.forEach(w => { w.rotation.z = w.userData.side * (0.16 + Math.sin(t * 1.8) * 0.3); });
  };
  return g;
}
