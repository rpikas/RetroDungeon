// Procedural Eldoria: seeded fBm terrain, rivers/lakes at a water level, biomes by height and moisture.
import { CITY, STATIONS, HALAS, halasDist, onCityRoad, eastwatchRoadDistance, northwatchRoadDistance } from './citylayout.js';
import { applyLandmarks, surfaceAt, walkHeight, isBlocked, everfrostSnow, LAKE, CANAL_SEG, WATER_Y, mountainRise, LAKE_COLOR_AT, inPortalCut, inExitClearing, inBlackburrowClearing } from './landmarks.js';
import { everfrostMasks } from './everfrost.js';
import { qeynosLand, qeynosRoadDist, qeynosMountainRise, inQeynosClearing } from './qeynos.js';
import { inEastwatchClearing, inNorthwatchClearing } from './castlelayout.js';
// Trees, bushes and grass never grow on a road (city roads, the Qeynos road and its spurs, the Karana pass).
const onAnyRoad = (x, z) => onCityRoad(x, z) || qeynosRoadDist(x, z) < 7;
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

function makeNoise(seed) {
  const rnd = mulberry(seed);
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const grad = (h, x, y) => {
    const a = (h & 7) * Math.PI / 4;
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = fade(xf), v = fade(yf);
    const aa = perm[perm[X] + Y], ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y], bb = perm[perm[X + 1] + Y + 1];
    const l1 = grad(aa, xf, yf) + u * (grad(ba, xf - 1, yf) - grad(aa, xf, yf));
    const l2 = grad(ab, xf, yf - 1) + u * (grad(bb, xf - 1, yf - 1) - grad(ab, xf, yf - 1));
    return (l1 + v * (l2 - l1)) * 1.4;
  };
}

const WATER_LEVEL = 0;
const CHUNK = 64;
const CELLS = 32;
const VIEW_CHUNKS = 5;

// A simple sky/ground gradient, prefiltered, so metal has something to reflect instead of rendering black.
function makeEnvironment(THREE, renderer, scene) {
  const envScene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 32, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0x7fa8d8), horizon = new THREE.Color(0xf4f0e4), bottom = new THREE.Color(0x4a5a2a), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 50;
    if (t > 0) c.copy(horizon).lerp(top, Math.pow(t, 0.6)); else c.copy(horizon).lerp(bottom, Math.min(1, -t * 2));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  envScene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sunBlob = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1d0 }));
  sunBlob.position.set(30, 35, 20);
  envScene.add(sunBlob);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.03).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();
}

export function createWorld(THREE, scene, seed, renderer = null) {
  if (renderer) makeEnvironment(THREE, renderer, scene);
  const clearing = { x: 0, z: 0, r: 0 };
  const noise = makeNoise(seed * 7919 + 13);
  const moist = makeNoise(seed * 104729 + 7);
  const warp = makeNoise(seed * 15485863 + 3);

  function baseHeight(x, z) {
    const wx = x + warp(x * 0.002, z * 0.002) * 150;
    const wz = z + warp(x * 0.002 + 9.1, z * 0.002 + 4.7) * 150;
    let amp = 1, freq = 0.0035, h = 0;
    for (let o = 0; o < 6; o++) {
      h += noise(wx * freq, wz * freq) * amp;
      amp *= 0.5;
      freq *= 2;
    }
    // Rivers: carve valleys where a ridged noise is near zero.
    const river = Math.abs(noise(wx * 0.0018 + 50, wz * 0.0018 + 50));
    const carve = Math.max(0, 1 - river / 0.035);
    h = h * 55 + 4 - carve * carve * 9;
    // Level ground for the city, blending back into the wilderness.
    const d = Math.hypot(x - CITY.x, z - CITY.z);
    if (d < CITY.flatOuter) {
      const u = Math.min(1, Math.max(0, (d - CITY.flatInner) / (CITY.flatOuter - CITY.flatInner)));
      const t = 1 - u * u * (3 - 2 * u);
      h += (CITY.height - h) * t;
    }
    // Halas: snow-covered land at the city's level, frozen water a little lower, blending into the wilderness.
    const hd = halasDist(x, z);
    if (hd < 70) {
      const ice = Math.min(1, Math.max(0, hd / 5));
      const fade = Math.min(1, Math.max(0, (hd - 10) / 20));
      const target = HALAS.snowH - HALAS.iceDrop * ice * ice * (3 - 2 * ice) * (1 - fade * fade * (3 - 2 * fade));
      const u = Math.min(1, Math.max(0, (hd - 30) / 40));
      h += (target - h) * (1 - u * u * (3 - 2 * u));
    }
    return applyLandmarks(h, x, z);
  }

  // Each dragonfly station sits on a level, dry pad that blends back into the wilderness.
  const STATION_FLAT = 22, STATION_BLEND = 55;
  // While the party is underground the ground is level at this height (null outdoors).
  let flat = null;
  const stationHeight = new Map(STATIONS.map(s => [s.id, Math.max(8, Math.min(30, baseHeight(s.x, s.z)))]));

  function heightAt(x, z) {
    if (flat !== null) return flat;
    let h = baseHeight(x, z);
    const roadDistance = Math.min(eastwatchRoadDistance(x, z), northwatchRoadDistance(x, z));
    if (roadDistance < 14) {
      const t = Math.max(0, Math.min(1, (roadDistance - 6) / 8));
      h += (CITY.height - h) * (1 - t * t * (3 - 2 * t));
    }
    for (const s of STATIONS) {
      const d = Math.hypot(x - s.x, z - s.z);
      if (d >= STATION_BLEND) continue;
      const u = Math.min(1, Math.max(0, (d - STATION_FLAT) / (STATION_BLEND - STATION_FLAT)));
      h += (stationHeight.get(s.id) - h) * (1 - u * u * (3 - 2 * u));
    }
    return h;
  }

  function moistureAt(x, z) {
    return moist(x * 0.003, z * 0.003) * 0.5 + 0.5;
  }

  function biomeAt(x, z) {
    const h = heightAt(x, z);
    const m = moistureAt(x, z);
    if (h < WATER_LEVEL) return 'Water';
    if (h < WATER_LEVEL + 1.2) return 'Shore';
    if (h > 62) return 'Snowy peaks';
    if (h > 40) return 'Mountains';
    if (m > 0.58) return 'Forest';
    if (m < 0.38) return 'Dry heath';
    return 'Meadow';
  }

  // The terrain classes of the outdoor encounter table (Plain, Scrub, Forest, Rough, Desert, Hills, Mountains, Marsh).
  function terrainAt(x, z) {
    const h = heightAt(x, z);
    const m = moistureAt(x, z);
    if (h < WATER_LEVEL) return 'Water';
    if (h < WATER_LEVEL + 1.2) return 'Marsh';
    if (h > 40) return 'Mountains';
    if (h > 24) return 'Hills';
    if (m > 0.58) return 'Forest';
    if (m < 0.25) return 'Desert';
    if (m < 0.38) return 'Scrub';
    if (h > 14) return 'Rough';
    return 'Plain';
  }

  const colorFor = (h, m, slope) => {
    const c = new THREE.Color();
    if (h < WATER_LEVEL + 1.2) c.set(0xc9b983);
    else if (h > 62) c.set(0xf2f4f7);
    else if (slope > 0.7 || h > 40) c.set(0x7b7468);
    else if (m > 0.58) c.set(0x2f5a2a);
    else if (m < 0.38) c.set(0x8c8a4a);
    else c.set(0x4f7f35);
    c.offsetHSL(0, 0, (Math.sin(h * 3.1) * 0.02));
    return c;
  };

  const group = new THREE.Group();
  scene.add(group);

  scene.background = new THREE.Color(0x9ec3e6);
  scene.fog = new THREE.Fog(0xb8d2ea, 150, 520);
  const sun = new THREE.DirectionalLight(0xfff1d0, 2.4);
  sun.position.set(120, 180, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03; // stops the striped self-shadowing (acne) on the party's arms and clothes
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 500 });
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xbcd6ff, 0x4a5a2a, 0.9);
  scene.add(hemi);

  // ---- time of day: the sun crosses the sky between 06:00 and 18:00, the moon and stars take over at night ----------
  const SKY_DIST = 1000;
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(45, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff1d0, fog: false }));
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const moonLight = new THREE.DirectionalLight(0x7f9fff, 0);
  const starPos = new Float32Array(500 * 3);
  const starRnd = mulberry(seed + 99);
  for (let i = 0; i < 500; i++) {
    const th = starRnd() * Math.PI * 2, ph = Math.acos(starRnd() * 0.95 + 0.05);
    starPos.set([Math.sin(ph) * Math.cos(th) * 1500, Math.cos(ph) * 1500, Math.sin(ph) * Math.sin(th) * 1500], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.5, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  stars.frustumCulled = false;
  // The moon is a billboard whose texture is redrawn per phase (0 = new, 0.5 = full, 1 = new again).
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = moonCanvas.height = 128;
  const moonTex = new THREE.CanvasTexture(moonCanvas);
  moonTex.colorSpace = THREE.SRGBColorSpace;
  const moonMat = new THREE.SpriteMaterial({ map: moonTex, fog: false, transparent: true, depthWrite: false });
  const moonSprite = new THREE.Sprite(moonMat);
  moonSprite.scale.set(110, 110, 1);
  moonSprite.renderOrder = -1;
  const craterRnd = mulberry(seed + 7);
  const craters = Array.from({ length: 14 }, () => ({ x: craterRnd() * 1.6 - 0.8, y: craterRnd() * 1.6 - 0.8, r: 0.06 + craterRnd() * 0.12 }));
  let moonPhase = ((Date.now() / 86400000 - 10.6) / 29.530588) % 1; // real lunar cycle (reference new moon ~ 2000-01-06)
  if (moonPhase < 0) moonPhase += 1;
  let moonIllum = 0;
  function drawMoon() {
    const N = 128, ctx = moonCanvas.getContext('2d'), img = ctx.createImageData(N, N);
    const ang = moonPhase * Math.PI * 2, lx = Math.sin(ang), lz = -Math.cos(ang);
    moonIllum = (1 - Math.cos(ang)) / 2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * 2 - 1, y = 1 - (j + 0.5) / N * 2, d2 = x * x + y * y;
      if (d2 > 1) continue;
      const z = Math.sqrt(1 - d2);
      const lit = smooth(-0.04, 0.08, x * lx + z * lz);
      let tone = 0.88;
      for (const c of craters) { const dd = Math.hypot(x - c.x, y - c.y); if (dd < c.r) tone -= 0.18 * (1 - dd / c.r); }
      const b = lit * tone + (1 - lit) * 0.06; // faint earthshine on the dark side
      const o = (j * N + i) * 4, edge = Math.min(1, (1 - Math.sqrt(d2)) * N / 2);
      img.data[o] = 225 * b + 8; img.data[o + 1] = 230 * b + 10; img.data[o + 2] = 255 * b + 18; img.data[o + 3] = 255 * edge;
    }
    ctx.putImageData(img, 0, 0);
    moonTex.needsUpdate = true;
  }
  function spriteFrom(draw, size, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true, depthWrite: false, opacity: 0 }));
    s.scale.set(size, size * h / w, 1); s.renderOrder = -2;
    return s;
  }
  const saturn = spriteFrom((g, w, h) => {
    g.translate(w / 2, h / 2); g.rotate(-0.4);
    const ring = (front) => { g.save(); g.beginPath(); if (front) g.rect(-w, 0, 2 * w, h); else g.rect(-w, -h, 2 * w, h); g.clip();
      g.lineWidth = 5; g.strokeStyle = 'rgba(225,205,160,0.85)'; g.beginPath(); g.ellipse(0, 0, 56, 14, 0, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 3; g.strokeStyle = 'rgba(200,180,140,0.7)'; g.beginPath(); g.ellipse(0, 0, 46, 11, 0, 0, Math.PI * 2); g.stroke(); g.restore(); };
    ring(false);
    const gr = g.createRadialGradient(-6, -6, 2, 0, 0, 22); gr.addColorStop(0, '#f3dfa8'); gr.addColorStop(1, '#a8884f');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); g.fill();
    ring(true);
  }, 34, 128, 128);
  const redPlanet = spriteFrom((g, w, h) => {
    const gr = g.createRadialGradient(w * 0.4, h * 0.4, 2, w / 2, h / 2, w / 2 - 2);
    gr.addColorStop(0, '#ffb08a'); gr.addColorStop(0.7, '#b0472b'); gr.addColorStop(1, '#3a120a');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); g.fill();
  }, 14, 64, 64);
  const galaxy = spriteFrom((g, w, h) => {
    g.translate(w / 2, h / 2); g.rotate(0.5); g.scale(1, 0.38);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    gr.addColorStop(0, 'rgba(255,240,220,0.95)'); gr.addColorStop(0.15, 'rgba(190,170,255,0.55)'); gr.addColorStop(0.5, 'rgba(110,100,220,0.2)'); gr.addColorStop(1, 'rgba(60,60,160,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w / 2, 0, Math.PI * 2); g.fill();
    const r = mulberry(seed + 21);
    for (let i = 0; i < 160; i++) { const a = r() * 6.283, d = Math.pow(r(), 0.7) * w * 0.45 + 0, sp = a + d / 40; g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; g.fillRect(Math.cos(sp) * d, Math.sin(sp) * d, 1.5, 1.5); }
  }, 330, 256, 256);
  const skyObjs = [[saturn, new THREE.Vector3(-0.55, 0.62, 0.55)], [redPlanet, new THREE.Vector3(0.7, 0.45, -0.55)], [galaxy, new THREE.Vector3(0.25, 0.75, -0.6)]];
  for (const [, v] of skyObjs) v.normalize();
  const moonDisc = moonSprite;
  drawMoon();
  scene.add(sunDisc, moonDisc, stars, moonLight, moonLight.target, saturn, redPlanet, galaxy);
  const sunDir = new THREE.Vector3(0.6, 0.8, 0.35).normalize();
  const skyNight = new THREE.Color(0x04060e), skyDay = new THREE.Color(0x9ec3e6), skyDusk = new THREE.Color(0xf0804a), sky = new THREE.Color();
  const sunWhite = new THREE.Color(0xfff1d0), sunOrange = new THREE.Color(0xff8a40);
  let hour = 9;
  let indoors = false;
  // Weather: `wx` is what is drawn now, `wxTarget` what the weather simulation wants; wx eases towards it.
  const wx = { cloud: 0.1, dark: 0, rain: 0, snow: 0, cover: 0, puddle: 0, wet: 0 };
  let wxTarget = { ...wx, lightning: false };
  let dayLevel = 1, flash = 0, flashing = false;
  const grey = new THREE.Color(0x6f7782), white = new THREE.Color(0xffffff);

  function applyTime() {
    const a = (hour - 6) / 12 * Math.PI;
    sunDir.set(-Math.cos(a), Math.sin(a), 0.35).normalize();
    if (indoors) return;
    const el = sunDir.y;
    const day = smooth(-0.08, 0.3, el);
    const dusk = Math.exp(-Math.pow((el - 0.02) / 0.16, 2));
    dayLevel = day;
    const gloom = Math.max(wx.cloud * 0.45, wx.dark) * 0.85;
    sky.copy(skyNight).lerp(skyDay, day).lerp(skyDusk, dusk * 0.55 * (1 - gloom));
    sky.lerp(grey.clone().multiplyScalar(0.12 + 0.88 * day), gloom);
    sun.color.copy(sunWhite).lerp(sunOrange, dusk);
    sun.intensity = 2.4 * Math.min(1, Math.max(0, (el + 0.02) * 4)) * (1 - gloom * 0.85);
    sunDisc.material.color.copy(sunWhite).lerp(sunOrange, dusk);
    sunDisc.visible = el > -0.12;
    moonDisc.visible = el < 0.12 && moonIllum > 0.01;
    moonLight.intensity = 0.4 * (1 - day) * moonIllum;
    for (const [o] of skyObjs) { o.material.opacity = (1 - day) * (1 - day); o.visible = o.material.opacity > 0.02; }
    hemi.intensity = (0.14 + 0.76 * day) * (1 - gloom * 0.25);
    hemi.color.set(0x4a5a9a).lerp(new THREE.Color(0xbcd6ff), day);
    scene.environmentIntensity = (0.08 + 0.67 * day) * (1 - gloom * 0.4);
    stars.material.opacity = (1 - day) * (1 - day) * (1 - wx.cloud * 0.9);
    stars.visible = stars.material.opacity > 0.02;
    if (scene.background?.isColor) scene.background.copy(sky);
    if (scene.fog) {
      scene.fog.color.copy(sky);
      const precip = Math.max(wx.rain, wx.snow);
      scene.fog.near = 150 * (1 - precip * 0.65);
      scene.fog.far = 520 * (1 - precip * 0.5);
    }
  }
  function setTimeOfDay(h) { hour = ((h % 24) + 24) % 24; applyTime(); }
  applyTime();

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x2a6f9e, transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.2 }));
  water.position.y = WATER_LEVEL;
  scene.add(water);
  // The lake, its canal and the flooded start of the tunnel lie above the sea, so they get their own surface.
  const lakeWater = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(LAKE.rx * 1.02, 1, LAKE.rz * 1.02), water.material);
  lakeWater.position.set(LAKE.x, WATER_Y, LAKE.z);
  scene.add(lakeWater);
  const canalWater = new THREE.Mesh(new THREE.PlaneGeometry(CANAL_SEG.x1 - CANAL_SEG.x0, CANAL_SEG.r * 2).rotateX(-Math.PI / 2), water.material);
  canalWater.position.set((CANAL_SEG.x0 + CANAL_SEG.x1) / 2, WATER_Y, LAKE.z);
  scene.add(canalWater);

  // ---- foliage geometry: layered conifers, leafy broadleaf trees, bushes, grass tufts and flowers (all instanced) ----
  const bake = (geo, color, jitter = 0.12) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pos = g.getAttribute('position');
    const cols = new Float32Array(pos.count * 3);
    const base = new THREE.Color(color), c = new THREE.Color();
    let miny = Infinity, maxy = -Infinity;
    for (let i = 0; i < pos.count; i++) { miny = Math.min(miny, pos.getY(i)); maxy = Math.max(maxy, pos.getY(i)); }
    for (let i = 0; i < pos.count; i += 3) {
      const j = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * jitter;   // each triangle a slightly different shade
      for (let k = 0; k < 3; k++) {
        const t = (pos.getY(i + k) - miny) / Math.max(0.001, maxy - miny);
        c.copy(base).multiplyScalar((0.72 + 0.4 * t) * j);                  // darker underneath, lighter on top
        cols.set([c.r, c.g, c.b], (i + k) * 3);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  };
  const merge = parts => {
    const pos = [], nor = [], col = [];
    for (const g of parts) {
      const ng = g.index ? g.toNonIndexed() : g;
      ng.computeVertexNormals();
      pos.push(...ng.getAttribute('position').array);
      nor.push(...ng.getAttribute('normal').array);
      col.push(...ng.getAttribute('color').array);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return out;
  };
  const blob = (r, x, y, z, sy, color, detail = 1) => {
    const g = new THREE.IcosahedronGeometry(r, detail);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {   // lumpy leaves
      const n = 1 + 0.18 * Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7) * Math.cos(p.getZ(i) * 4.3);
      p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * sy, p.getZ(i) * n);
    }
    g.translate(x, y, z);
    return bake(g, color);
  };
  const coniferGeometry = merge([
    bake(new THREE.ConeGeometry(2.1, 3.2, 8, 1).translate(0, 3.0, 0), 0x1c4a24),
    bake(new THREE.ConeGeometry(1.7, 3.0, 8, 1).translate(0, 4.6, 0), 0x215428),
    bake(new THREE.ConeGeometry(1.2, 2.8, 8, 1).translate(0, 6.1, 0), 0x2a6030),
    bake(new THREE.ConeGeometry(0.7, 2.0, 7, 1).translate(0, 7.4, 0), 0x336c36)
  ]);
  const broadleafGeometry = merge([
    blob(1.9, 0, 4.6, 0, 0.85, 0x3f7a2c), blob(1.4, 1.3, 4.0, 0.5, 0.8, 0x468430),
    blob(1.4, -1.2, 4.2, -0.6, 0.8, 0x38722a), blob(1.3, 0.2, 5.8, 0.3, 0.8, 0x4e8c34),
    blob(1.2, 0.3, 3.8, -1.3, 0.75, 0x3a7428)
  ]);
  const bushGeometry = merge([blob(0.5, 0, 0.28, 0, 0.7, 0x3d7028, 1), blob(0.34, 0.4, 0.2, 0.12, 0.7, 0x467a2e, 1), blob(0.34, -0.34, 0.2, -0.18, 0.7, 0x35652a, 1), blob(0.26, 0.05, 0.4, -0.3, 0.7, 0x4a8030, 1)]);
  const grassGeometry = (() => {
    const pos = [], col = [], nor = [];
    const blades = 12;
    for (let b = 0; b < blades; b++) {
      const a = b / blades * Math.PI * 2 + 0.4, d = 0.05 + (b % 4) * 0.06;
      const bx = Math.cos(a) * d, bz = Math.sin(a) * d, h = 0.2 + ((b * 37) % 7) * 0.045;
      const lx = -Math.sin(a) * 0.018, lz = Math.cos(a) * 0.018, lean = 0.06 + (b % 3) * 0.05;
      pos.push(bx - lx, 0, bz - lz, bx + lx, 0, bz + lz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean);
      col.push(0.1, 0.18, 0.05, 0.1, 0.18, 0.05, 0.38, 0.55, 0.2);
      for (let k = 0; k < 3; k++) nor.push(0, 1, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  })();
  const flowerGeometry = merge([
    bake(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 3).translate(0, 0.175, 0), 0x3d6a2a, 0),
    bake(new THREE.ConeGeometry(0.09, 0.07, 5).rotateX(Math.PI).translate(0, 0.38, 0), 0xffffff, 0)
  ]);
  const sharedGeometries = new Set();
  const windUniform = { value: 0 };
  const terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false });
  const treeMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.9 });
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x5a3b21, roughness: 1 });
  const grassMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 1, side: THREE.DoubleSide });
  grassMaterial.onBeforeCompile = shader => {
    shader.uniforms.uWind = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float sway = sin(uWind * 1.7 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.27) + 0.5 * sin(uWind * 3.1 + instanceMatrix[3].x * 0.9);
transformed.x += sway * 0.07 * position.y * position.y;
transformed.z += sway * 0.04 * position.y * position.y;
#endif`);
  };
  const flowerMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
  const trunkGeometry = new THREE.CylinderGeometry(0.22, 0.38, 2.6, 6).translate(0, 1.3, 0);
  for (const g of [coniferGeometry, broadleafGeometry, bushGeometry, grassGeometry, flowerGeometry, trunkGeometry]) sharedGeometries.add(g);
  const treeGreen = new THREE.Color(0xffffff), treeSnow = new THREE.Color(4, 4, 4);

  // Snow cover and puddles are painted by the terrain shader from world position and slope, so they change without rebuilding chunks.
  const wxUniforms = { uSnow: { value: 0 }, uPuddle: { value: 0 }, uWet: { value: 0 } };
  terrainMaterial.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, wxUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWN = normalize(mat3(modelMatrix) * normal);\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWN;
varying vec3 vWP;
uniform float uSnow;
uniform float uPuddle;
uniform float uWet;
float wxHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wxNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wxHash(i), wxHash(i + vec2(1.0, 0.0)), f.x), mix(wxHash(i + vec2(0.0, 1.0)), wxHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float wxPuddle = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float land = step(0.6, vWP.y);
  diffuseColor.rgb *= 1.0 - 0.25 * uWet;
  // Photo-style grass: patchy lush/dry meadow colour plus fine blade-scale speckle on green, level ground.
  float gGreen = step(diffuseColor.r * 1.05, diffuseColor.g) * land * smoothstep(0.8, 0.95, vWN.y);
  float gBlade = wxNoise(vWP.xz * 5.0) * 0.5 + wxNoise(vWP.xz * 17.0) * 0.3 + wxNoise(vWP.xz * 47.0) * 0.2;
  float gPatch = wxNoise(vWP.xz * 0.3) * 0.6 + wxNoise(vWP.xz * 1.3) * 0.4;
  vec3 gDetail = mix(vec3(0.13, 0.3, 0.08), vec3(0.42, 0.4, 0.17), smoothstep(0.5, 0.85, gPatch) * 0.75) * (0.5 + 0.95 * gBlade);
  diffuseColor.rgb = mix(diffuseColor.rgb, gDetail, gGreen * mix(0.45, 0.7, 1.0 - smoothstep(30.0, 140.0, length(vViewPosition))));
  float pn = wxNoise(vWP.xz * 0.07) * 0.65 + wxNoise(vWP.xz * 0.23) * 0.35;
  float th = 0.9 - 0.35 * uPuddle;
  wxPuddle = uPuddle * smoothstep(th, th + 0.06, pn) * smoothstep(0.9, 0.97, vWN.y) * land;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.28, 0.4), wxPuddle * 0.8);
  float sn = clamp((uSnow * 1.4 - wxNoise(vWP.xz * 0.5) * 0.5) * 3.0, 0.0, 1.0) * smoothstep(0.55, 0.8, vWN.y) * land;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98), sn);
  wxPuddle *= 1.0 - sn;
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.06, wxPuddle);\nroughnessFactor *= 1.0 - 0.3 * uWet;');
  };

  // ---- Clouds: big soft horizontal sheets drifting overhead; more of them and darker as the weather turns.
  const cloudTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const CLOUD_RANGE = 1400;
  const clouds = [];
  const cloudGroup = new THREE.Group();
  const cloudRnd = mulberry(seed + 555);
  for (let i = 0; i < 70; i++) {
    const size = 260 + cloudRnd() * 320;
    const mat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: 0 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * (0.5 + cloudRnd() * 0.4)).rotateX(Math.PI / 2), mat);
    m.rotation.y = cloudRnd() * Math.PI;
    m.renderOrder = -1;
    m.frustumCulled = false;
    m.userData = { x: (cloudRnd() - 0.5) * 2 * CLOUD_RANGE, z: (cloudRnd() - 0.5) * 2 * CLOUD_RANGE, y: 240 + cloudRnd() * 90, thr: cloudRnd(), speed: 4 + cloudRnd() * 3 };
    clouds.push(m);
    cloudGroup.add(m);
  }
  scene.add(cloudGroup);

  // ---- Rain streaks and snowflakes: world-fixed particles wrapped around the player.
  const BOX = 60, BOX_H = 40;
  const RAIN_N = 2500, SNOW_N = 2500;
  const rainRnd = mulberry(seed + 808);
  const rainBase = new Float32Array(RAIN_N * 3), snowBase = new Float32Array(SNOW_N * 3);
  for (let i = 0; i < RAIN_N; i++) rainBase.set([rainRnd() * BOX, rainRnd() * BOX_H, rainRnd() * BOX], i * 3);
  for (let i = 0; i < SNOW_N; i++) snowBase.set([rainRnd() * BOX, rainRnd() * BOX_H, rainRnd() * BOX], i * 3);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaecbe6, transparent: true, opacity: 0.45, fog: true }));
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SNOW_N * 3), 3));
  const snowfall = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.45, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }));
  rain.frustumCulled = snowfall.frustumCulled = false;
  rain.visible = snowfall.visible = false;
  scene.add(rain, snowfall);
  let precipTime = 0;
  const wrap = (v, size) => ((v % size) + size) % size;

  // ---- Lightning: a jagged bolt, a white flash of light and a brightened sky.
  const boltLight = new THREE.DirectionalLight(0xdde6ff, 0);
  boltLight.position.set(0, 300, 0);
  scene.add(boltLight, boltLight.target);
  const boltLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xeef3ff, fog: false }));
  boltLine.frustumCulled = false;
  boltLine.visible = false;
  scene.add(boltLine);
  let nextBolt = 6, boltCooldown = 0, wxForce = false;
  let onLightning = null;
  function strike(p) {
    const a = Math.random() * Math.PI * 2, d = 150 + Math.random() * 350;
    const bx = p.x + Math.cos(a) * d, bz = p.z + Math.sin(a) * d;
    const pts = [];
    let x = bx, z = bz;
    const top = 260;
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      pts.push(new THREE.Vector3(x, top - (top - heightAt(bx, bz)) * i / segs, z));
      x += (Math.random() - 0.5) * 18;
      z += (Math.random() - 0.5) * 18;
    }
    boltLine.geometry.setFromPoints(pts);
    boltLine.visible = true;
    flash = 1;
    flashing = true;
    boltCooldown = 0.45;
    onLightning?.();
  }
  function updateWeather(dt, p) {
    const k = Math.min(1, dt * 0.35);
    let changed = wxForce;
    wxForce = false;
    for (const key of ['cloud', 'dark', 'rain', 'snow']) {
      const d = wxTarget[key] - wx[key];
      if (Math.abs(d) > 0.002) { wx[key] += d * k; changed = true; }
    }
    for (const key of ['cover', 'puddle', 'wet']) {
      const d = wxTarget[key] - wx[key];
      if (Math.abs(d) > 0.002) { wx[key] += d * Math.min(1, dt * 0.5); changed = true; }
    }
    if (changed) {
      applyTime();
      wxUniforms.uSnow.value = wx.cover;
      wxUniforms.uPuddle.value = wx.puddle;
      wxUniforms.uWet.value = wx.wet;
      treeMaterial.color.copy(treeGreen).lerp(treeSnow, wx.cover * 0.85);
      grassMaterial.color.copy(treeMaterial.color);
      const bright = 0.15 + 0.85 * dayLevel;
      const cloudy = wx.cloud;
      for (const c of clouds) {
        const on = c.userData.thr < cloudy ? Math.min(1, (cloudy - c.userData.thr) * 6) : 0;
        c.material.opacity = on * (0.55 + 0.4 * wx.dark);
        c.visible = on > 0.01;
        c.material.color.copy(white).lerp(new THREE.Color(0x2c3038), wx.dark * 0.9).multiplyScalar(bright);
      }
    }
    for (const c of clouds) {
      const u = c.userData;
      u.x += u.speed * dt;
      c.position.set(p.x + wrap(u.x - p.x + CLOUD_RANGE, CLOUD_RANGE * 2) - CLOUD_RANGE, u.y, p.z + wrap(u.z - p.z + CLOUD_RANGE, CLOUD_RANGE * 2) - CLOUD_RANGE);
    }
    precipTime += dt;
    rain.visible = wx.rain > 0.02;
    snowfall.visible = wx.snow > 0.02;
    if (rain.visible) {
      const pos = rainGeo.attributes.position.array;
      const n = Math.floor(RAIN_N * wx.rain);
      for (let i = 0; i < n; i++) {
        const x = p.x + wrap(rainBase[i * 3] - p.x, BOX) - BOX / 2;
        const y = p.y + wrap(rainBase[i * 3 + 1] - precipTime * 45, BOX_H) - 8;
        const z = p.z + wrap(rainBase[i * 3 + 2] - p.z, BOX) - BOX / 2;
        pos.set([x, y, z, x + 0.15, y + 1.1, z + 0.05], i * 6);
      }
      rainGeo.setDrawRange(0, n * 2);
      rainGeo.attributes.position.needsUpdate = true;
    }
    if (snowfall.visible) {
      const pos = snowGeo.attributes.position.array;
      const n = Math.floor(SNOW_N * wx.snow);
      for (let i = 0; i < n; i++) {
        const sway = Math.sin(precipTime * 0.8 + i) * 0.6;
        const x = p.x + wrap(snowBase[i * 3] - p.x + sway, BOX) - BOX / 2;
        const y = p.y + wrap(snowBase[i * 3 + 1] - precipTime * 2.2, BOX_H) - 8;
        const z = p.z + wrap(snowBase[i * 3 + 2] - p.z + Math.cos(precipTime * 0.6 + i) * 0.6, BOX) - BOX / 2;
        pos.set([x, y, z], i * 3);
      }
      snowGeo.setDrawRange(0, n);
      snowGeo.attributes.position.needsUpdate = true;
    }
    boltCooldown -= dt;
    if (wxTarget.lightning && wx.dark > 0.7) {
      nextBolt -= dt;
      if (nextBolt <= 0) { strike(p); nextBolt = 4 + Math.random() * 14; }
    }
    if (flashing) {
      flash = Math.max(0, flash - dt * 3.5);
      boltLight.intensity = flash * 3;
      boltLine.visible = flash > 0.35;
      if (scene.background?.isColor) scene.background.copy(sky).lerp(white, flash * 0.55);
      if (flash <= 0) { flashing = false; boltLine.visible = false; applyTime(); }
    }
  }
  function setWeather(w, instant = false) {
    wxTarget = { ...w };
    if (instant) { Object.assign(wx, w); wxForce = true; }
  }

  const chunks = new Map();

  function buildChunk(cx, cz) {
    const geo = new THREE.PlaneGeometry(CHUNK, CHUNK, CELLS, CELLS).rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const ox = cx * CHUNK + CHUNK / 2, oz = cz * CHUNK + CHUNK / 2;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + ox, z = pos.getZ(i) + oz;
      const h = heightAt(x, z);
      pos.setY(i, h);
      const slope = Math.abs(heightAt(x + 2, z) - h) / 2 + Math.abs(heightAt(x, z + 2) - h) / 2;
      const c = colorFor(h, moistureAt(x, z), slope);
      // Packed earth inside the walls and beaten grass around the city.
      const cd = Math.hypot(x - CITY.x, z - CITY.z);
      if (Math.max(Math.abs(x - CITY.x), Math.abs(z - CITY.z)) < CITY.wall) c.set(0x8a7f66);
      else if (cd < CITY.flatInner) c.lerp(new THREE.Color(0x6a8a3a), 0.85);
      const hd = halasDist(x, z);
      if (hd < 60) {
        const sheen = 0.97 + 0.03 * Math.sin(x * 0.9) * Math.sin(z * 0.8);
        if (hd < 0) c.set(0xf2f6fc).multiplyScalar(sheen);
        else c.lerp(new THREE.Color(0x7fb0dc), 1 - Math.min(1, Math.max(0, (hd - 12) / 28))).lerp(new THREE.Color(0xf2f6fc), Math.max(0, 1 - hd / 3));
      }
      if (LAKE_COLOR_AT(x, z) && h < WATER_Y + 0.8) c.lerp(new THREE.Color(0xb9a97a), 0.9);
      const es = everfrostSnow(x, z);
      if (es > 0) c.lerp(new THREE.Color(0xf2f6fc), es);
      const ef = everfrostMasks(x, z);
      if (ef.road) c.lerp(new THREE.Color(0xbcc9cf), ef.road * ef.region * 0.8);
      if (ef.river) c.lerp(new THREE.Color(0x7fb7d2), ef.river * ef.region * 0.9);
      if (ef.ridge) c.lerp(new THREE.Color(0xa6b6c3), Math.min(0.65, ef.ridge / 65) * ef.region);
      const qr = qeynosLand(x, z);
      if (qr) {
        c.lerp(new THREE.Color(0x4f8a3a), 0.75 * qr);
        c.lerp(new THREE.Color(0xb59b6a), (1 - Math.min(1, Math.max(0, (qeynosRoadDist(x, z) - 2.5) / 3.5))) * qr);
      }
      const qm = qeynosMountainRise(x, z);
      if (qm > 0) c.lerp(new THREE.Color(qm > 60 ? 0xf2f4f7 : 0x8d8d92), Math.min(1, qm / 20));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    const keep = [];
    const idx = geo.index.array;
    for (let i = 0; i < idx.length; i += 3) {
      const cxm = (pos.getX(idx[i]) + pos.getX(idx[i + 1]) + pos.getX(idx[i + 2])) / 3 + ox, czm = (pos.getZ(idx[i]) + pos.getZ(idx[i + 1]) + pos.getZ(idx[i + 2])) / 3 + oz;
      if (!inPortalCut(cxm, czm)) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    if (keep.length !== idx.length) geo.setIndex(keep);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMaterial);
    mesh.position.set(ox, 0, oz);
    mesh.receiveShadow = true;

    const holder = new THREE.Group();
    holder.add(mesh);

    // Trees scattered by a chunk-seeded generator so they are stable.
    const rnd = mulberry((cx * 73856093) ^ (cz * 19349663) ^ seed);
    const spots = [];
    for (let i = 0; i < 160; i++) {
      const x = ox + (rnd() - 0.5) * CHUNK, z = oz + (rnd() - 0.5) * CHUNK;
      const h = heightAt(x, z);
      const m = moistureAt(x, z);
      if (h < WATER_LEVEL + 1.5 || h > 45) continue;
      if (Math.hypot(x - CITY.x, z - CITY.z) < CITY.flatInner + 10) continue;
      if (onAnyRoad(x, z) || inEastwatchClearing(x, z) || inNorthwatchClearing(x, z)) continue;
      if (halasDist(x, z) < 60 || mountainRise(x, z) > 3 || LAKE_COLOR_AT(x, z) || inExitClearing(x, z) || inBlackburrowClearing(x, z) || inQeynosClearing(x, z) || qeynosMountainRise(x, z) > 3) continue;
      const ef = everfrostMasks(x, z);
      if (ef.region > 0.5 && (ef.road > 0.15 || ef.river > 0.15 || ef.ridge > 10)) continue;
      if (STATIONS.some(s => Math.hypot(x - s.x, z - s.z) < 30)) continue;
      if (Math.hypot(x - clearing.x, z - clearing.z) < clearing.r) continue;
      if (rnd() > (m > 0.58 ? 0.9 : m > 0.42 ? 0.2 : 0.05)) continue;
      spots.push([x, h, z, 0.7 + rnd() * 0.9, m]);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const sc = new THREE.Vector3(), ps = new THREE.Vector3();
    if (spots.length) {
      // Wet lowlands get leafy broadleaf trees, drier or higher ground gets conifers.
      const broad = spots.filter(s => s[4] > 0.5 && s[1] < 22 && rnd() < 0.55);
      const conif = spots.filter(s => !broad.includes(s));
      const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, spots.length);
      let ti = 0;
      const place = (list, geo) => {
        if (!list.length) return;
        const mesh = new THREE.InstancedMesh(geo, treeMaterial, list.length);
        list.forEach(([x, h, z, s], i) => {
          q.setFromAxisAngle(up, rnd() * Math.PI * 2);
          const w = s * (0.85 + rnd() * 0.3);
          m4.compose(ps.set(x, h, z), q, sc.set(w, s * (0.9 + rnd() * 0.25), w));
          mesh.setMatrixAt(i, m4);
          trunks.setMatrixAt(ti++, m4);
        });
        mesh.castShadow = true;
        holder.add(mesh);
      };
      place(conif, coniferGeometry);
      place(broad, broadleafGeometry);
      trunks.castShadow = true;
      holder.add(trunks);
    }

    // Ground cover: bushes and wildflowers on green, flat, dry land. Dense grass is added later, only near the player (see buildGrass).
    const bushes = [], flowers = [];
    for (let i = 0; i < 700; i++) {
      const x = ox + (rnd() - 0.5) * CHUNK, z = oz + (rnd() - 0.5) * CHUNK;
      const h = heightAt(x, z);
      const m = moistureAt(x, z);
      if (h < WATER_LEVEL + 1.2 || h > 38 || m < 0.3) continue;
      if (Math.hypot(x - CITY.x, z - CITY.z) < CITY.flatInner + 4) continue;
      if (onAnyRoad(x, z) || inEastwatchClearing(x, z) || inNorthwatchClearing(x, z)) continue;
      if (halasDist(x, z) < 40 || mountainRise(x, z) > 3 || LAKE_COLOR_AT(x, z) || inExitClearing(x, z) || inBlackburrowClearing(x, z) || qeynosMountainRise(x, z) > 3) continue;
      const ef = everfrostMasks(x, z);
      if (ef.region > 0.5) continue;
      if (Math.abs(heightAt(x + 1.5, z) - h) > 1.1 || Math.abs(heightAt(x, z + 1.5) - h) > 1.1) continue;
      const r = rnd();
      if (r < 0.1) bushes.push([x, h, z, 0.7 + rnd() * 0.6]);
      else if (r < 0.2) flowers.push([x, h, z, 0.8 + rnd() * 0.6]);
    }
    const scatter = (list, geo, mat, shadow, tint, target = holder, rr = rnd) => {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      const col = new THREE.Color();
      list.forEach(([x, h, z, s], i) => {
        q.setFromAxisAngle(up, rr() * Math.PI * 2);
        m4.compose(ps.set(x, h - 0.03, z), q, sc.set(s, s * (0.8 + rr() * 0.5), s));
        mesh.setMatrixAt(i, m4);
        if (tint) { tint(col, rr()); mesh.setColorAt(i, col); }
      });
      mesh.castShadow = shadow;
      target.add(mesh);
    };
    scatter(bushes, bushGeometry, treeMaterial, true, (c, v) => c.setHSL(0.25 + v * 0.07, 0.4, 0.3 + v * 0.15).multiplyScalar(2.0));
    const flowerHues = [0.0, 0.12, 0.15, 0.78, 0.9, 0.58];
    scatter(flowers, flowerGeometry, flowerMaterial, false, (c, v) => c.setHSL(flowerHues[Math.floor(v * flowerHues.length) % flowerHues.length], 0.8, 0.6));
    holder.userData = { cx, cz, ox, oz, grass: null, scatter, m4, q, up, sc, ps };
    group.add(holder);
    return holder;
  }

  // Thick, windblown grass is built lazily for chunks near the player and hidden again when they are far away.
  function buildGrass(holder) {
    const { cx, cz, ox, oz, scatter } = holder.userData;
    const rr = mulberry((cx * 83492791) ^ (cz * 297121507) ^ seed ^ 0x9e37);
    const tufts = [];
    for (let i = 0; i < 2600; i++) {
      const x = ox + (rr() - 0.5) * CHUNK, z = oz + (rr() - 0.5) * CHUNK;
      const h = heightAt(x, z);
      if (h < WATER_LEVEL + 1.0 || h > 36) continue;
      const m = moistureAt(x, z);
      if (m < 0.28 || rr() > 0.4 + m * 0.7) continue;
      if (Math.hypot(x - CITY.x, z - CITY.z) < CITY.flatInner + 2) continue;
      if (onAnyRoad(x, z) || inEastwatchClearing(x, z) || inNorthwatchClearing(x, z)) continue;
      if (halasDist(x, z) < 40 || mountainRise(x, z) > 3 || LAKE_COLOR_AT(x, z) || inExitClearing(x, z) || inBlackburrowClearing(x, z) || qeynosMountainRise(x, z) > 3) continue;
      if (everfrostMasks(x, z).region > 0.5) continue;
      if (Math.abs(heightAt(x + 1.5, z) - h) > 1.3 || Math.abs(heightAt(x, z + 1.5) - h) > 1.3) continue;
      tufts.push([x, h, z, 0.75 + rr() * 0.6]);
    }
    const g = new THREE.Group();
    scatter(tufts, grassGeometry, grassMaterial, false, (c, v) => c.setHSL(0.2 + v * 0.08, 0.4 + v * 0.15, 0.4 + v * 0.18).multiplyScalar(1.3), g, rr);
    holder.add(g);
    holder.userData.grass = g;
  }

  let lastCx = null, lastCz = null;

  function update(dt, p) {
    const cx = Math.floor(p.x / CHUNK), cz = Math.floor(p.z / CHUNK);
    water.position.x = p.x;
    water.position.z = p.z;
    sun.position.set(p.x + sunDir.x * 220, sunDir.y * 220, p.z + sunDir.z * 220);
    sun.target.position.set(p.x, 0, p.z);
    sunDisc.position.set(p.x + sunDir.x * SKY_DIST, sunDir.y * SKY_DIST, p.z + sunDir.z * SKY_DIST);
    moonDisc.position.set(p.x - sunDir.x * SKY_DIST, -sunDir.y * SKY_DIST, p.z - sunDir.z * SKY_DIST);
    moonLight.position.set(p.x - sunDir.x * 100, -sunDir.y * 100 + 20, p.z - sunDir.z * 100);
    moonLight.target.position.set(p.x, 0, p.z);
    stars.position.set(p.x, 0, p.z);
    for (const [o, v] of skyObjs) o.position.set(p.x + v.x * 1400, v.y * 1400, p.z + v.z * 1400);
    updateWeather(dt, p);
    windUniform.value += dt * (1 + wx.cloud * 1.5);
    const gx = Math.floor(p.x / CHUNK), gz = Math.floor(p.z / CHUNK);
    let built = false;
    for (const holder of chunks.values()) {
      const u = holder.userData;
      const near = Math.max(Math.abs(u.cx - gx), Math.abs(u.cz - gz)) <= 2;
      if (near && !u.grass && !built && !indoors) { buildGrass(holder); built = true; }   // one chunk per frame avoids hitches
      if (u.grass) u.grass.visible = near;
    }
    if (cx === lastCx && cz === lastCz) return;
    lastCx = cx; lastCz = cz;

    const wanted = new Set();
    for (let dx = -VIEW_CHUNKS; dx <= VIEW_CHUNKS; dx++) {
      for (let dz = -VIEW_CHUNKS; dz <= VIEW_CHUNKS; dz++) {
        const key = `${cx + dx},${cz + dz}`;
        wanted.add(key);
        if (!chunks.has(key)) chunks.set(key, buildChunk(cx + dx, cz + dz));
      }
    }
    for (const [key, holder] of chunks) {
      if (wanted.has(key)) continue;
      group.remove(holder);
      holder.traverse(o => { if (o.geometry && !sharedGeometries.has(o.geometry)) o.geometry.dispose(); });
      chunks.delete(key);
    }
  }

  // Keeps trees off the spot where the party appears (set before the first chunks are built).
  const setClearing = (x, z, r) => { clearing.x = x; clearing.z = z; clearing.r = r; };

  // Underground: the sky, sun, sea and terrain are switched off, the ground becomes level and the air dark.
  function setIndoors(on) {
    flat = on ? 0 : null;
    indoors = on;
    group.visible = !on;
    water.visible = !on;
    sun.visible = !on;
    for (const o of [sunDisc, moonDisc, stars, saturn, redPlanet, galaxy]) o.visible = !on && o.visible;
    moonLight.visible = !on;
    cloudGroup.visible = !on;
    if (on) { rain.visible = snowfall.visible = boltLine.visible = false; boltLight.intensity = 0; flashing = false; flash = 0; }
    hemi.intensity = on ? 0.7 : 0.9;
    hemi.color.set(0xbcd6ff);
    scene.background = new THREE.Color(on ? 0x050407 : 0x9ec3e6);
    scene.fog = on ? new THREE.Fog(0x050407, 18, 80) : new THREE.Fog(0xb8d2ea, 150, 520);
    if (!on) { sunDisc.visible = moonDisc.visible = stars.visible = true; applyTime(); }
  }

  // Phase 0..1: 0 = new moon (invisible), 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
  function setMoonPhase(p) { moonPhase = ((p % 1) + 1) % 1; drawMoon(); applyTime(); }

  // Everything the world put straight into the scene (not in `group`): a leftover sea plane at y=0 flashes blue over the dungeon floor.
  function dispose() {
    scene.remove(group, sun, sun.target, hemi, sunDisc, moonDisc, stars, saturn, redPlanet, galaxy, moonLight, moonLight.target, water, cloudGroup, rain, snowfall, boltLight, boltLight.target, boltLine);
  }

  return { group, heightAt, biomeAt, terrainAt, moistureAt, update, setClearing, setIndoors, setTimeOfDay, setMoonPhase, setWeather, set onLightning(fn) { onLightning = fn; }, dispose, waterLevel: WATER_LEVEL, surfaceAt: (x, z) => surfaceAt(x, z, WATER_LEVEL), walkHeight: (x, z) => walkHeight(x, z, heightAt), isBlocked, seed };
}
