// Procedural Eldoria: seeded fBm terrain, rivers/lakes at a water level, biomes by height and moisture.
import { CITY, STATIONS } from './citylayout.js';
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
    return h;
  }

  // Each dragonfly station sits on a level, dry pad that blends back into the wilderness.
  const STATION_FLAT = 22, STATION_BLEND = 55;
  // While the party is underground the ground is level at this height (null outdoors).
  let flat = null;
  const stationHeight = new Map(STATIONS.map(s => [s.id, Math.max(8, Math.min(30, baseHeight(s.x, s.z)))]));

  function heightAt(x, z) {
    if (flat !== null) return flat;
    let h = baseHeight(x, z);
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

  function applyTime() {
    const a = (hour - 6) / 12 * Math.PI;
    sunDir.set(-Math.cos(a), Math.sin(a), 0.35).normalize();
    if (indoors) return;
    const el = sunDir.y;
    const day = smooth(-0.08, 0.3, el);
    const dusk = Math.exp(-Math.pow((el - 0.02) / 0.16, 2));
    sky.copy(skyNight).lerp(skyDay, day).lerp(skyDusk, dusk * 0.55);
    sun.color.copy(sunWhite).lerp(sunOrange, dusk);
    sun.intensity = 2.4 * Math.min(1, Math.max(0, (el + 0.02) * 4));
    sunDisc.material.color.copy(sunWhite).lerp(sunOrange, dusk);
    sunDisc.visible = el > -0.12;
    moonDisc.visible = el < 0.12 && moonIllum > 0.01;
    moonLight.intensity = 0.4 * (1 - day) * moonIllum;
    for (const [o] of skyObjs) { o.material.opacity = (1 - day) * (1 - day); o.visible = o.material.opacity > 0.02; }
    hemi.intensity = 0.14 + 0.76 * day;
    hemi.color.set(0x4a5a9a).lerp(new THREE.Color(0xbcd6ff), day);
    scene.environmentIntensity = 0.08 + 0.67 * day;
    stars.material.opacity = (1 - day) * (1 - day);
    stars.visible = stars.material.opacity > 0.02;
    if (scene.background?.isColor) scene.background.copy(sky);
    if (scene.fog) scene.fog.color.copy(sky);
  }
  function setTimeOfDay(h) { hour = ((h % 24) + 24) % 24; applyTime(); }
  applyTime();

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x2a6f9e, transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.2 }));
  water.position.y = WATER_LEVEL;
  scene.add(water);

  const terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false });
  const treeGeometry = new THREE.ConeGeometry(1.6, 6, 7).translate(0, 4.5, 0);
  const trunkGeometry = new THREE.CylinderGeometry(0.25, 0.35, 2, 6).translate(0, 1, 0);
  const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x1f4a22, roughness: 1 });
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x5a3b21, roughness: 1 });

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
      colors.set([c.r, c.g, c.b], i * 3);
    }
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
      if (STATIONS.some(s => Math.hypot(x - s.x, z - s.z) < 30)) continue;
      if (Math.hypot(x - clearing.x, z - clearing.z) < clearing.r) continue;
      if (rnd() > (m > 0.58 ? 0.9 : m > 0.42 ? 0.2 : 0.05)) continue;
      spots.push([x, h, z, 0.7 + rnd() * 0.9]);
    }
    if (spots.length) {
      const crowns = new THREE.InstancedMesh(treeGeometry, treeMaterial, spots.length);
      const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, spots.length);
      const m4 = new THREE.Matrix4();
      spots.forEach(([x, h, z, s], i) => {
        m4.makeScale(s, s, s).setPosition(x, h, z);
        crowns.setMatrixAt(i, m4);
        trunks.setMatrixAt(i, m4);
      });
      crowns.castShadow = true;
      holder.add(crowns, trunks);
    }
    group.add(holder);
    return holder;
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
      holder.traverse(o => { if (o.geometry && o.geometry !== treeGeometry && o.geometry !== trunkGeometry) o.geometry.dispose(); });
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
    scene.remove(group, sun, sun.target, hemi, sunDisc, moonDisc, stars, saturn, redPlanet, galaxy, moonLight, moonLight.target, water);
  }

  return { group, heightAt, biomeAt, terrainAt, moistureAt, update, setClearing, setIndoors, setTimeOfDay, setMoonPhase, dispose, waterLevel: WATER_LEVEL, seed };
}
