import { GLTFLoader } from './lib/GLTFLoader.js';

// Realistic heads: MakeHuman (MPFB) GLB models with morph targets, swapped in for the procedural head.
// Built by tools\build_character_models.py into .\models\.

const loader = new GLTFLoader();
export const store = new Map();      // url -> loaded scene (or null when it failed)
const pending = new Map();    // url -> Promise

export function request(url) {
  if (!pending.has(url)) {
    pending.set(url, new Promise((resolve) => {
      loader.load(url, (g) => { store.set(url, g.scene); resolve(); }, undefined, () => { store.set(url, null); resolve(); });
    }));
  }
  return pending.get(url);
}

const HAIR_FILES = {
  Long: 'long01', Braided: 'braid01', Ponytail: 'ponytail01', Bun: 'ponytail01', Short: 'short02', Pixie: 'short03',
  Curly: 'afro01', Cropped: 'short01', Swept: 'short04', Mohawk: 'short01', Topknot: 'ponytail01', Wild: 'long01'
};
const FEMALE_HAIR = { Short: 'bob01', Pixie: 'short03', Long: 'long01' };
const LONG_FEMALE_HAIR = './models/hair_mint_long_female.glb';
const BEARD_FILES = {
  Moustache: 'rehmanpolanski_moustache_viking', Goatee: 'culturalibre_faun_beard', Short: 'wdg_scruffy_beard',
  Full: 'grinsegold_beard_sigmund_wip', Long: 'rehmanpolanski_beard_viking', Braided: 'rehmanpolanski_beard_viking',
  Forked: 'culturalibre_faun_beard'
};

const RACE_SHAPE = {
  Elf: { ears_pointed: 1, face_oval: 0.6, weight_thin: 0.3 },
  HalfElf: { ears_pointed: 0.5, face_oval: 0.3 },
  Dwarf: { brow_heavy: 1, nose_big: 0.6, face_square: 0.6, chin_strong: 0.5, neck_thick: 0.8 },
  Gnome: { nose_big: 1, ears_pointed: 0.3, cheeks_full: 0.5 },
  Halfling: { face_round: 0.6, cheeks_full: 0.6, ears_pointed: 0.3 },
  HalfOrc: { brow_heavy: 1, chin_strong: 1, face_square: 0.8, mouth_wide: 0.6, neck_thick: 0.6 }
};
const FACE_SHAPE = {
  Narrow: { face_oval: 0.8 }, Broad: { face_square: 0.8 }, Round: { face_round: 1 }, Angular: { face_triangular: 0.7, cheeks_high: 0.7 }
};
const DEMEANOR_SHAPE = {
  Evil: { eyes_narrow: 0.8, cheeks_high: 0.5, nose_hooked: 0.7 }, Sneaky: { eyes_narrow: 0.6, face_triangular: 0.5 },
  Smart: { forehead_high: 0.8, nose_small: 0.3 }, Holy: { eyes_big: 0.5, mouth_full: 0.4, face_oval: 0.5 }
};
const VARIETY = ['nose_big', 'nose_small', 'chin_strong', 'chin_weak', 'mouth_wide', 'mouth_full', 'mouth_thin', 'cheeks_full', 'eyes_big', 'eyes_small', 'forehead_high'];

export const SKIN_REF = [0.88, 0.72, 0.58];     // approximate average tone of the model's skin texture
export const SKIN_BUMP_SCALE = 0.3;

// Fine pore/grain noise shared by the real head and body so the skin isn't plastic-smooth.
let skinBumpTex = null;
export function skinBump(T) {
  if (skinBumpTex) return skinBumpTex;
  const N = 256, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d'), im = g.createImageData(N, N);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const grid = Array.from({ length: 64 * 64 }, rnd);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / 4, fy = y / 4, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const gv = (i, j) => grid[((j + 64) % 64) * 64 + ((i + 64) % 64)];
    const v = (gv(x0, y0) * (1 - tx) + gv(x0 + 1, y0) * tx) * (1 - ty) + (gv(x0, y0 + 1) * (1 - tx) + gv(x0 + 1, y0 + 1) * tx) * ty;
    const n = Math.min(255, Math.max(0, (v * 0.6 + rnd() * 0.4) * 255));
    const k = (y * N + x) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = n; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  skinBumpTex = new T.CanvasTexture(c);
  skinBumpTex.wrapS = skinBumpTex.wrapT = T.RepeatWrapping;
  skinBumpTex.repeat.set(28, 28);
  return skinBumpTex;
}
const HAIR_REF = [0.23, 0.17, 0.11];
const slicedCache = new Map();

function neededUrls(ctx) {
  const sex = ctx.female ? 'female' : 'male';
  const urls = ['./models/body_' + sex + '.glb'];
  const hair = hairFile(ctx);
  if (hair) urls.push('./models/hair_' + hair + '_' + sex + '.glb');
  if (hair && ctx.female && ctx.style === 'Long') urls.push(LONG_FEMALE_HAIR);
  const beard = beardFile(ctx);
  if (beard) urls.push('./models/beard_' + beard + '_male.glb');
  return urls;
}

function hairFile(ctx) {
  if (ctx.bald || ctx.covered) return null;
  return (ctx.female && FEMALE_HAIR[ctx.style]) || HAIR_FILES[ctx.style] || (ctx.female ? 'long01' : 'short02');
}

function beardFile(ctx) {
  if (ctx.female) return null;
  return BEARD_FILES[ctx.beard] ?? null;
}

// Keeps only triangles whose vertices are all above cutY, carrying attributes and morph targets along.
function sliceAbove(T, geo, cutY) {
  const pos = geo.attributes.position, idx = geo.index;
  const remap = new Int32Array(pos.count).fill(-1);
  const verts = [], out = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
    if (pos.getY(a) < cutY || pos.getY(b) < cutY || pos.getY(c) < cutY) continue;
    // the trapezius flare at the base of the neck would stick out of the shoulders: keep the neck only
    if (Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) < cutY + 0.1 && Math.min(Math.abs(pos.getX(a)), Math.abs(pos.getX(b)), Math.abs(pos.getX(c))) > 0.075) continue;
    for (const v of [a, b, c]) {
      if (remap[v] < 0) { remap[v] = verts.length; verts.push(v); }
      out.push(remap[v]);
    }
  }
  const pick = (attr) => {
    const arr = new attr.array.constructor(verts.length * attr.itemSize);
    for (let i = 0; i < verts.length; i++) for (let k = 0; k < attr.itemSize; k++) arr[i * attr.itemSize + k] = attr.array[verts[i] * attr.itemSize + k];
    return new T.BufferAttribute(arr, attr.itemSize, attr.normalized);
  };
  const g = new T.BufferGeometry();
  for (const name of Object.keys(geo.attributes)) g.setAttribute(name, pick(geo.attributes[name]));
  for (const name of Object.keys(geo.morphAttributes)) g.morphAttributes[name] = geo.morphAttributes[name].map(pick);
  g.morphTargetsRelative = geo.morphTargetsRelative;
  g.setIndex(out);
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

// The fitted hair assets carry a flat sheet over the face (hidden by the skin in Blender); drop it here.
const trimCache = new Map();
function trimFringeSheet(T, geo) {
  if (trimCache.has(geo)) return trimCache.get(geo);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const pos = geo.attributes.position, idx = geo.index;
  const keep = [];
  for (let i = 0; i < idx.count; i += 3) {
    let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < 3; k++) { const v = idx.getX(i + k); cx += pos.getX(v); cy += pos.getY(v); cz += pos.getZ(v); }
    cx /= 3; cy /= 3; cz /= 3;
    const onFace = Math.abs(cx) < 0.1 && cy < bb.max.y - 0.075 && cy > bb.max.y - 0.4 && cz > bb.max.z - 0.11;
    if (!onFace) keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
  }
  const g = geo.clone();
  g.setIndex(keep);
  trimCache.set(geo, g);
  return g;
}

function headParts(T, sex) {
  if (slicedCache.has(sex)) return slicedCache.get(sex);
  const scene = store.get('./models/body_' + sex + '.glb');
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const body = meshes.find((m) => m.name === 'body') ?? meshes.reduce((a, b) => (a.geometry.attributes.position.count > b.geometry.attributes.position.count ? a : b));
  let top = -Infinity;
  const p = body.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  const cut = top - 0.31;
  const parts = meshes.map((m) => ({
    name: m.name, mesh: m,
    geometry: m === body ? sliceAbove(T, m.geometry, cut) : m.geometry, isBody: m === body
  }));
  const r = { parts, top };
  slicedCache.set(sex, r);
  return r;
}

// The full nude body mesh (unsliced) for realbody.js.
export function ensureBody(sex) { return request('./models/body_' + sex + '.glb'); }
export function bodySource(sex) {
  const scene = store.get('./models/body_' + sex + '.glb');
  if (!scene) return null;
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const mesh = meshes.find((m) => m.name === 'body') ?? meshes.reduce((a, b) => (a.geometry.attributes.position.count > b.geometry.attributes.position.count ? a : b));
  let top = -Infinity;
  const p = mesh.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  return { mesh, top };
}

export function colorFactor(T, hex, ref, cap) {
  const c = new T.Color(hex);
  return new T.Color(Math.min(cap, c.r / ref[0]), Math.min(cap, c.g / ref[1]), Math.min(cap, c.b / ref[2]));
}

function shapeWeights(ctx) {
  const w = {};
  const add = (map, k = 1) => { for (const key of Object.keys(map)) w[key] = Math.min(1, (w[key] ?? 0) + map[key] * k); };
  add(RACE_SHAPE[ctx.raceName] ?? {});
  add(FACE_SHAPE[ctx.face] ?? {});
  add(DEMEANOR_SHAPE[ctx.demeanor] ?? {});
  if (ctx.female) add({ mouth_full: 0.3, eyes_big: 0.2 });
  const ws = ctx.widthScale ?? 1;
  if (ws > 1.02) add({ weight_heavy: Math.min(1, (ws - 1) * 3) });
  if (ws < 0.98) add({ weight_thin: Math.min(1, (1 - ws) * 3) });
  // small per-character variety so equal settings still give different people
  let s = ctx.seed * 9301 + 49297;
  for (let i = 0; i < 3; i++) {
    s = (s * 9301 + 49297) % 233280;
    const key = VARIETY[Math.floor((s / 233280) * VARIETY.length)];
    s = (s * 9301 + 49297) % 233280;
    add({ [key]: 0.25 + (s / 233280) * 0.35 });
  }
  return w;
}

// Hair assets have no morph targets, so bind their vertices to the unmorphed scalp.
const hairBindings = new WeakMap();
function fitHairToHead(T, hair, skull, base, top) {
  const hp = hair.attributes.position, bp = base.attributes.position;
  let bindings = hairBindings.get(hair);
  if (!bindings) { bindings = new WeakMap(); hairBindings.set(hair, bindings); }
  let nearest = bindings.get(base);
  if (!nearest) {
    const scalp = [];
    for (let i = 0; i < bp.count; i++) if (bp.getY(i) >= top - 0.2) scalp.push(i);
    nearest = new Uint32Array(hp.count);
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
      let distance = Infinity;
      for (const j of scalp) {
        const dx = x - bp.getX(j), dy = y - bp.getY(j), dz = z - bp.getZ(j);
        const d = dx * dx + dy * dy + dz * dz;
        if (d < distance) { distance = d; nearest[i] = j; }
      }
    }
    bindings.set(base, nearest);
  }
  const geometry = hair.clone(), pos = geometry.attributes.position, v = new T.Vector3();
  for (let i = 0; i < hp.count; i++) {
    const j = nearest[i];
    skull.getVertexPosition(j, v);
    pos.setXYZ(i, hp.getX(i) + v.x - bp.getX(j), hp.getY(i) + v.y - bp.getY(j), hp.getZ(i) + v.z - bp.getZ(j));
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

// The hair assets leave bare patches (temples, crown). Paint the scalp skin in the hair colour so nothing shows through.
function paintScalp(T, mesh, top, hairColor, skinFactor, covered) {
  const geo = mesh.geometry.clone();
  const pos = geo.attributes.position;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > top - 0.15) { minZ = Math.min(minZ, pos.getZ(i)); maxZ = Math.max(maxZ, pos.getZ(i)); }
  const zFront = minZ + 0.7 * (maxZ - minZ);
  const hair = new T.Color(hairColor ?? 0x4a3020);
  const tex = [0.72, 0.4, 0.26];
  const target = [hair.r * 0.7 / (tex[0] * skinFactor.r), hair.g * 0.7 / (tex[1] * skinFactor.g), hair.b * 0.7 / (tex[2] * skinFactor.b)].map((v) => Math.min(1, v));
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i);
    const crown = smooth(top - 0.07, top - 0.065, y) * smooth(zFront, zFront - 0.03, z);   // not the forehead
    const sides = covered ? smooth(top - 0.165, top - 0.137, y) * smooth(zFront, zFront - 0.06, z) : 0;
    const t = Math.max(crown, sides);
    for (let k = 0; k < 3; k++) col[i * 3 + k] = 1 + (target[k] - 1) * t;
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  mesh.geometry = geo;
  mesh.material.vertexColors = true;
}

function realize(T, head, ctx) {
  const sex = ctx.female ? 'female' : 'male';
  const { parts, top } = headParts(T, sex);
  const group = new T.Group();
  group.name = 'realHead';
  const weights = shapeWeights(ctx);
  const skinFactor = colorFactor(T, ctx.skinColor, SKIN_REF, 1.25);
  const hairFactor = colorFactor(T, ctx.hairColor, HAIR_REF, 3.2);
  const prep = (mesh, kind) => {
    const src = mesh.material;
    // fresh materials: the exported ones carry blend/transmission settings that render the face patchy
    const opts = { map: src.map, color: 0xffffff, roughness: 0.62, metalness: 0 };
    if (kind === 'skin') { opts.color = skinFactor; opts.bumpMap = skinBump(T); opts.bumpScale = SKIN_BUMP_SCALE; opts.roughness = 0.75; }
    else if (kind === 'eyes') { opts.roughness = 0.25; opts.alphaTest = 0.5; } // the cornea shell is transparent in the texture
    else if (kind === 'hair') { opts.color = hairFactor; opts.alphaTest = 0.4; opts.side = T.DoubleSide; opts.roughness = 0.75; }
    if (kind === 'eyes') opts.color = 0xffffff;
    mesh.material = new T.MeshStandardMaterial(opts);
    if (kind === 'eyes') {
      // tint only the saturated iris pixels so the whites and pupil stay untouched
      const tint = ctx.eyeColor === undefined ? new T.Color(0x6b4a2a) : new T.Color(ctx.eyeColor);
      mesh.material.onBeforeCompile = (sh) => {
        sh.uniforms.eyeTint = { value: tint };
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 eyeTint;\nvoid main() {').replace('#include <map_fragment>',
          '#include <map_fragment>\n{ float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); float mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); float sat = mx > 0.03 ? smoothstep(0.5, 0.75, (mx - mn) / mx) : 0.0; float l = clamp(sqrt(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * 2.8, 0.08, 1.3); diffuseColor.rgb = mix(diffuseColor.rgb, eyeTint * l, sat); }');
      };
    }
  };
  const apply = (mesh) => {
    if (!mesh.morphTargetDictionary) return;
    for (const [name, v] of Object.entries(weights)) {
      const i = mesh.morphTargetDictionary[name];
      if (i !== undefined) mesh.morphTargetInfluences[i] = v;
    }
  };
  let skull;
  for (const p of parts) {
    const m = new T.Mesh(p.geometry, p.mesh.material);
    if (p.isBody) skull = m;
    m.name = p.name;
    m.morphTargetDictionary = p.mesh.morphTargetDictionary;
    m.morphTargetInfluences = p.mesh.morphTargetInfluences ? p.mesh.morphTargetInfluences.map(() => 0) : undefined;
    const kind = p.isBody ? 'skin' : p.name === 'eyes' ? 'eyes' : (p.name === 'brows' || p.name === 'lashes') ? 'hair' : 'plain';
    prep(m, kind);
    if (p.isBody && !ctx.bald) paintScalp(T, m, top, ctx.hairColor, skinFactor, ctx.covered);
    if (p.name === 'brows' || p.name === 'lashes') { m.material.alphaTest = 0.3; }
    apply(m);
    group.add(m);
  }
  const extra = [];
  const bodyPart = parts.find((q) => q.isBody);
  const bbox = bodyPart.geometry.boundingBox;
  const hair = hairFile(ctx);
  if (hair) {
    const url = ctx.female && ctx.style === 'Long' && store.get(LONG_FEMALE_HAIR)
      ? LONG_FEMALE_HAIR : './models/hair_' + hair + '_' + sex + '.glb';
    extra.push([url, url === LONG_FEMALE_HAIR ? 'mintHair' : 'hair']);
  }
  const beard = beardFile(ctx);
  if (beard) extra.push(['./models/beard_' + beard + '_male.glb', 'hair']);
  for (const [url, kind] of extra) {
    const scene = store.get(url);
    if (!scene) continue;
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = kind === 'hair' && url.includes('/hair_')
        ? fitHairToHead(T, trimFringeSheet(T, o.geometry), skull, bodyPart.geometry, top) : o.geometry;
      const m = new T.Mesh(geo, o.material);
      if (kind === 'mintHair') {
        m.scale.set(0.235, 0.235, 0.215);
        m.position.set(0, top + 0.025 - 0.950565 * 0.235, 0.022);
        m.material = new T.MeshStandardMaterial({ map: o.material.map, roughness: 0.8 });
        const tint = new T.Color(ctx.hairColor ?? 0x4a3020);
        m.material.onBeforeCompile = (sh) => {
          sh.uniforms.hairTint = { value: tint };
          sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 hairTint;\nvoid main() {').replace('#include <map_fragment>',
            '#include <map_fragment>\n{ float l = sqrt(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))); diffuseColor.rgb = hairTint * clamp(0.15 + 1.6 * l, 0.2, 1.05); }');
        };
      } else if (url.includes('/hair_')) { m.scale.setScalar(1.03); m.position.y = -(top - 0.1) * 0.03; }
      if (url.includes('/beard_') && (ctx.beardLength ?? 1) !== 1) {
        // stretch the beard downwards from just below the mouth
        geo.computeBoundingBox();
        const bb = geo.boundingBox, pivot = bb.max.y - (bb.max.y - bb.min.y) * 0.25;
        m.scale.y = ctx.beardLength;
        m.position.y = pivot * (1 - ctx.beardLength);
      }
      if (kind !== 'mintHair') prep(m, kind);
      if (ctx.motion && url.includes('/hair_') && ['Long', 'Braided', 'Wild', 'Curly', 'Ponytail'].includes(ctx.style)) {
        geo.computeBoundingBox();
        const bb = geo.boundingBox, height = bb.max.y - bb.min.y;
        if (height > 0.0001) {
          const shaderKey = [kind, bb.max.y.toFixed(6), height.toFixed(6), (0.018 / m.scale.x).toFixed(6)].join(':');
          const bend = sh => {
            sh.uniforms.hairMotion = ctx.motion;
            sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float hairMotion;\nvoid main() {')
              .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.x += ${(0.018 / m.scale.x).toFixed(6)} * hairMotion * pow(clamp((${bb.max.y.toFixed(6)} - position.y) / ${height.toFixed(6)}, 0.0, 1.0), 2.0);`);
          };
          const previous = m.material.onBeforeCompile;
          m.material.onBeforeCompile = (sh, renderer) => { previous.call(m.material, sh, renderer); bend(sh); };
          m.material.customProgramCacheKey = () => 'movingHair' + shaderKey;
          const shadow = material => {
            material.onBeforeCompile = bend;
            material.customProgramCacheKey = () => 'movingHair' + shaderKey;
            return material;
          };
          const opts = { map: m.material.map, alphaTest: m.material.alphaTest, side: m.material.side };
          m.customDepthMaterial = shadow(new T.MeshDepthMaterial({ ...opts, depthPacking: T.RGBADepthPacking }));
          m.customDistanceMaterial = shadow(new T.MeshDistanceMaterial(opts));
        }
      }
      group.add(m);
    });
  }
  // match the procedural head: skull top at local y 0.118, a little larger than life so hats and helmets still fit
  const k = 1.2;
  group.scale.setScalar(k);
  group.position.y = 0.118 - top * k;
  group.userData.real = true;
  head.add(group);
  group.userData.part = 'real';
  // the real neck sits forward of the figure's neck cylinder; slide the head back onto it
  const bp = bodyPart.geometry.attributes.position;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < bp.count; i++) { minY = Math.min(minY, bp.getY(i)); maxY = Math.max(maxY, bp.getY(i)); }
  let neckZ = 0, neckN = 0, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < bp.count; i++) {
    if (bp.getY(i) < minY + 0.03) { neckZ += bp.getZ(i); neckN++; }
    if (bp.getY(i) > maxY - 0.15) { minZ = Math.min(minZ, bp.getZ(i)); maxZ = Math.max(maxZ, bp.getZ(i)); }
  }
  neckZ = neckN ? neckZ / neckN : 0;
  group.position.z = -neckZ * k;
  // hats are built around the procedural skull centre; move them onto the real skull (the nose is left out of its depth)
  const skullZ = (minZ + (maxZ - minZ - 0.025) / 2 - neckZ) * k;
  const markZ = (minZ + 0.75 * (maxZ - minZ) - neckZ) * k - 0.06;
  // Race and face morphs can raise the crown or push the back of the skull out past the base mesh.
  const crown = new T.Box3(), v = new T.Vector3();
  if (head.children.some(c => c.userData.part === 'hat' && c.isGroup)) {
    for (let i = 0; i < bp.count; i++) {
      if (bp.getY(i) < top - 0.15) continue;
      skull.getVertexPosition(i, v).multiplyScalar(k).add(group.position);
      if (v.y > 0.017) crown.expandByPoint(v);
    }
  }
  head.children.forEach(c => {
    if (c.userData.part === 'skin') c.visible = false;
    else if (c.userData.part === 'mark') { c.position.z += markZ; c.position.y -= 0.025; }
    else if (c.userData.part === 'hat' && c.isGroup && !crown.isEmpty()) {
      const helm = c.userData.helm;
      c.position.y -= 0.01;
      c.position.z += (crown.min.z + crown.max.z) / 2;
      c.scale.x *= Math.max(0.085, crown.max.x, -crown.min.x) / (helm ? 0.093 : 0.088);
      c.scale.z *= (crown.max.z - crown.min.z) / (helm ? 0.213 : 0.204);
      c.scale.y *= (crown.max.y + 0.01) / (helm ? 0.122 : 0.119);
    } else if (c.userData.part === 'hat') {
      c.position.y -= 0.01;
      c.position.z += skullZ;
      c.scale.x *= 1.1;
      c.scale.z *= 1.25;
      c.scale.y *= 1.15;
    }
  });
  (ctx.neckBits ?? []).forEach((c) => { c.visible = false; });
}

export function attachRealHead(T, head, ctx) {
  const urls = neededUrls(ctx);
  const settled = () => store.get(urls[0]) && urls.every((u) => store.get(u) !== undefined);
  if (settled()) {
    realize(T, head, ctx);
    return;
  }
  Promise.all(urls.map(request)).then(() => { if (settled()) realize(T, head, ctx); });
}

export function preloadHeads() {
  request('./models/body_male.glb');
  request('./models/body_female.glb');
}
