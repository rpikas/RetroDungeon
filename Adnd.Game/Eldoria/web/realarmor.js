import { request, store } from './realhead.js';

// Hunyuan3D-generated armour (models/armor_*_male.glb, vertex coloured, cut below the collar so the real head stays).
// One mesh is skinned on the figure's own pivots (torso, upper arm, forearm, hand, thigh, shin, boot) with weights that are
// smoothed over the mesh, so the joints bend instead of tearing. Landmarks are fractions of the mesh height H (feet at y = 0).

const NECK_BASE = 1.574;        // figure-space height where the collar is cut (same neck base realbody.js uses)
const HIP_Y = 0.93;             // figure-space hip pivot height
const THIGH = 0.46, SHIN = 0.47;
const SMOOTH_PASSES = 4;        // weight smoothing passes: the blend width at a joint is about this many mesh rings

// Per-asset landmarks as fractions of the mesh height H: collar cut, shoulder/elbow/wrist (+x side), hip split, knee split.
// `skirt` keeps everything below the hips in the torso (robes have no separate legs); `sleeve` is the forearm radius.
const ASSETS = {
  plate:   { url: './models/armor_plate_male.glb',   cut: 0.865, S: [0.122, 0.775], E: [0.170, 0.635], W: [0.195, 0.500], split: 0.5, knee: 0.30, bright: 2.2 },
  chain:   { url: './models/armor_chain_male.glb',   cut: 0.87,  S: [0.125, 0.78],  E: [0.175, 0.64],  W: [0.215, 0.50],  split: 0.5, knee: 0.30, bright: 1.7, bare: true },
  leather: { url: './models/armor_leather_male.glb', cut: 0.87,  S: [0.130, 0.78],  E: [0.172, 0.64],  W: [0.215, 0.50],  split: 0.5, knee: 0.31, bright: 1.7, bare: true },
  robe:    { url: './models/armor_robe_male.glb',    cut: 0.87,  S: [0.120, 0.78],  E: [0.180, 0.65],  W: [0.225, 0.52],  split: 0.5, knee: 0.30, skirt: true, sleeve: 0.11, bright: 1.5, bare: true }
};

export function ensureArmor(kind = 'plate') { return request(ASSETS[kind].url); }

export function armorMesh(kind = 'plate') {
  const scene = store.get(ASSETS[kind].url);
  if (!scene) return null;
  let mesh = null;
  scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
  return mesh;
}

export function attachRealArmor(T, kind, rig) {
  ensureArmor(kind).then(() => {
    const mesh = armorMesh(kind);
    if (!mesh) return;
    try { build(T, mesh, rig, ASSETS[kind]); } catch (e) { console.error('realarmor', e); }
  });
}

function build(T, mesh, rig, A) {
  const CUT = A.cut, Sf = A.S, Ef = A.E, Wf = A.W, SPLIT_Y = A.split, KNEE_Y = A.knee;
  const g = mesh.geometry;
  const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color, idx = g.index;
  const n = pos.count;
  let top = -Infinity, bottom = Infinity;
  for (let i = 0; i < n; i++) { top = Math.max(top, pos.getY(i)); bottom = Math.min(bottom, pos.getY(i)); }
  const H = top - bottom;
  const P = [], N = [], C = [];
  for (let i = 0; i < n; i++) {
    P.push(pos.getX(i), pos.getY(i) - bottom, pos.getZ(i));
    N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
    C.push(col.getX(i), col.getY(i), col.getZ(i));
  }
  const s = NECK_BASE / (CUT * H);
  const sx = rig.widthScale ?? 1, sz = 1 + (sx - 1) * 0.5;
  const band = (y0, y1, x0, x1, pick) => {
    let c = 0, sum = 0;
    for (let i = 0; i < n; i++) {
      const x = Math.abs(P[i * 3]), y = P[i * 3 + 1];
      if (y < y0 * H || y > y1 * H || x < x0 * H || x > x1 * H) continue;
      sum += pick(i); c++;
    }
    return c ? sum / c : 0;
  };
  const zc = band(CUT - 0.03, CUT, 0, 0.12, (i) => P[i * 3 + 2]);          // collar centre: sits under the real head
  const Sz = band(0.70, 0.80, 0.12, 0.19, (i) => P[i * 3 + 2]);
  const hipX = band(SPLIT_Y - 0.08, SPLIT_Y, 0.02, 0.14, (i) => Math.abs(P[i * 3]));
  const hipZ = band(SPLIT_Y - 0.08, SPLIT_Y, 0.02, 0.14, (i) => P[i * 3 + 2]);
  const kneeX = band(KNEE_Y - 0.02, KNEE_Y + 0.02, 0.02, 0.15, (i) => Math.abs(P[i * 3]));
  const kneeZ = band(KNEE_Y - 0.02, KNEE_Y + 0.02, 0.02, 0.15, (i) => P[i * 3 + 2]);

  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const Sp = V3(Sf[0] * H, Sf[1] * H, Sz), Ep = V3(Ef[0] * H, Ef[1] * H, Sz), Wp = V3(Wf[0] * H, Wf[1] * H, Sz);
  const dArm = Wp.clone().sub(Sp).normalize();
  const tE = Ep.clone().sub(Sp).dot(dArm), tW = Wp.clone().sub(Sp).dot(dArm);
  const Hp = V3(hipX, SPLIT_Y * H, hipZ), Kp = V3(kneeX, KNEE_Y * H, kneeZ);
  const Ra = new T.Quaternion().setFromUnitVectors(dArm, V3(0, -1, 0));
  const lenT = (Hp.y - Kp.y) * s, lenS = Kp.y * s;
  const fT = THIGH / lenT, fS = SHIN / lenS;
  const upperLen = tE * s, foreLen = (tW - tE) * s;

  // ---- model space -> pivot-local space (rest pose, per bone) -----------------------------------------
  const v = V3(0, 0, 0), nv = V3(0, 0, 0);
  const XF = { torso: () => { v.x *= s * sx; v.y *= s; v.z = (v.z - zc) * s * sz; nv.x /= sx; nv.z /= sz; nv.normalize(); } };
  for (const side of [-1, 1]) {
    const can = () => { v.x *= side; nv.x *= side; };               // canonical +x space
    const out = () => { v.x *= side; nv.x *= side; v.multiplyScalar(s); v.x *= sx; v.z *= sz; nv.x /= sx; nv.z /= sz; nv.normalize(); };
    XF['u' + side] = () => {
      can(); v.sub(Sp);
      const w = Math.min(1, Math.max(0, v.dot(dArm) / (0.5 * tE)));
      const k = w * w * (3 - 2 * w);
      const r = v.clone().applyQuaternion(Ra), rn = nv.clone().applyQuaternion(Ra);
      v.lerp(r, k); nv.lerp(rn, k).normalize();
      out();
    };
    XF['f' + side] = () => { can(); v.sub(Sp).applyQuaternion(Ra); nv.applyQuaternion(Ra); v.y += tE; out(); };
    XF['h' + side] = () => { can(); v.sub(Wp).applyQuaternion(Ra); nv.applyQuaternion(Ra); out(); };
    // stretch the leg pieces to the figure's leg length, easing in below the joint so the blend with the neighbour stays flush
    const ease = () => Math.min(1, Math.max(0, -v.y / (0.06 * s * H)));
    XF['t' + side] = () => { can(); v.sub(Hp); out(); v.y *= 1 + (fT - 1) * ease(); };
    XF['s' + side] = () => { can(); v.sub(Kp); out(); v.y *= 1 + (fS - 1) * ease(); v.z += (Kp.z - Hp.z) * s * sz; };
    const ankleY = rig.legs[side < 0 ? 0 : 1].boot.position.y;
    XF['b' + side] = () => { XF['s' + side](); v.y -= ankleY; };
  }

  // ---- bones and the dominant bone of every vertex ----------------------------------------------------
  const KEYS = ['torso'];
  for (const side of [-1, 1]) for (const p of ['u', 'f', 'h', 't', 's', 'b']) KEYS.push(p + side);
  const B = KEYS.length;
  const pivot = (key) => {
    if (key === 'torso') return rig.body;
    const i = key.endsWith('-1') ? 0 : 1;
    switch (key[0]) {
      case 'u': return rig.arms[i].shoulder;
      case 'f': return rig.arms[i].elbow;
      case 'h': return rig.arms[i].hand;
      case 't': return rig.legs[i].hip;
      case 'b': return rig.legs[i].boot;
      default: return rig.legs[i].knee;
    }
  };
  const radius = (t) => (t < 0.5 * tE ? 0.095 * H : t < tW ? (A.sleeve ?? 0.11) * H : 0.14 * H);
  const tmp = V3(0, 0, 0);
  const keyOf = (i) => {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    const side = x >= 0 ? 1 : -1, cx = Math.abs(x);
    tmp.set(cx, y, z).sub(Sp);
    const t = tmp.dot(dArm);
    const perp = Math.sqrt(Math.max(0, tmp.lengthSq() - t * t));
    // horizontal offset from the arm axis: keeps the flank of the torso out of the upper arm
    const axisX = Sp.x + (Sp.y - y) * (dArm.x / -dArm.y);
    const inside = cx > axisX - 0.05 * H;
    const shoulderCap = t < 0 && y > (Sf[1] - 0.02) * H && cx > 0.125 * H && perp < 0.1 * H;
    if ((t >= -0.01 * H && perp < radius(t) && inside && y > 0.30 * H) || shoulderCap) return (t > tW ? 'h' : t > tE ? 'f' : 'u') + side;
    if (!A.skirt && y < SPLIT_Y * H && cx < 0.2 * H) {
      const ankle = SHIN + rig.legs[side < 0 ? 0 : 1].boot.position.y;
      return (y > KNEE_Y * H ? 't' : y * s * fS < ankle + 0.025 ? 'b' : 's') + side;
    }
    return 'torso';
  };

  // Clip the open weapon hand at the wrist; the separate gripping fist replaces it.
  const wrist = tW - 0.006 * H;
  const wristDistance = i => tmp.set(-P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(Sp).dot(dArm) - wrist;
  const edges = new Map();
  const intersect = (a, b, da, db) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (edges.has(key)) return edges.get(key);
    const t = da / (da - db), vi = P.length / 3;
    for (const array of [P, N, C])
      for (let k = 0; k < 3; k++) array.push(array[a * 3 + k] + t * (array[b * 3 + k] - array[a * 3 + k]));
    edges.set(key, vi);
    return vi;
  };

  // ---- keep the triangles below the collar, compact the vertices ---------------------------------------
  const remap = [];
  const used = [], ind = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i), b = idx.getX(i + 1), d = idx.getX(i + 2);
    const height = (P[a * 3 + 1] + P[b * 3 + 1] + P[d * 3 + 1]) / (3 * H);
    // The robe's baked-in shoes are part of the same rigid mesh as its hem.
    if (height > CUT || (A.skirt && height < 0.052)) continue;
    let polygon = [a, b, d];
    if (rig.arms[0].hand.userData.fist &&
        polygon.some(vi => ['h-1', 'f-1'].includes(keyOf(vi)) && wristDistance(vi) > 0)) {
      const clipped = [];
      for (let j = 0; j < polygon.length; j++) {
        const from = polygon[j], to = polygon[(j + 1) % polygon.length];
        const df = wristDistance(from), dt = wristDistance(to);
        if (df <= 0) clipped.push(from);
        if ((df <= 0) !== (dt <= 0)) clipped.push(intersect(from, to, df, dt));
      }
      polygon = clipped;
    }
    for (let j = 1; j + 1 < polygon.length; j++)
      for (const vi of [polygon[0], polygon[j], polygon[j + 1]]) {
        if (remap[vi] === undefined) { remap[vi] = used.length; used.push(vi); }
        ind.push(remap[vi]);
      }
  }
  const m = used.length;

  // ---- weights: one-hot per vertex, then smoothed over the mesh so the joints blend --------------------
  const deg = new Uint32Array(m + 1);
  for (let i = 0; i < ind.length; i += 3) for (let k = 0; k < 3; k++) deg[ind[i + k] + 1] += 2;
  for (let i = 0; i < m; i++) deg[i + 1] += deg[i];
  const adj = new Uint32Array(deg[m]), fill = new Uint32Array(m);
  for (let i = 0; i < ind.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = ind[i + k], b = ind[i + (k + 1) % 3];
      adj[deg[a] + fill[a]++] = b; adj[deg[b] + fill[b]++] = a;
    }
  }
  let W = new Float32Array(m * B), W2 = new Float32Array(m * B);
  for (let i = 0; i < m; i++) W[i * B + KEYS.indexOf(keyOf(used[i]))] = 1;
  for (let pass = 0; pass < SMOOTH_PASSES; pass++) {
    for (let i = 0; i < m; i++) {
      const c = fill[i];
      for (let k = 0; k < B; k++) {
        let sum = 0;
        for (let j = 0; j < c; j++) sum += W[adj[deg[i] + j] * B + k];
        W2[i * B + k] = c ? 0.5 * W[i * B + k] + 0.5 * sum / c : W[i * B + k];
      }
    }
    [W, W2] = [W2, W];
  }

  // top three influences per vertex, with their rest positions/normals in pivot-local space
  const bi = new Uint8Array(m * 3), bw = new Float32Array(m * 3), rp = new Float32Array(m * 9), rn = new Float32Array(m * 9);
  const rgb = new Float32Array(m * 3), DEBUG = { torso: 0xcc4444, u: 0x44cc44, f: 0x4444cc, t: 0xcccc44, s: 0x44cccc, b: 0x5577dd, h: 0xcc44cc };
  const dc = new T.Color(), skinCol = new T.Color(rig.skinColor ?? 0xe0b894);
  for (let i = 0; i < m; i++) {
    const order = Array.from({ length: B }, (_, k) => k).sort((a, b) => W[i * B + b] - W[i * B + a]).slice(0, 3);
    let tot = 0;
    for (const k of order) tot += W[i * B + k];
    const vi = used[i];
    let hand = 0;
    order.forEach((k, j) => {
      const w = W[i * B + k] / tot;
      bi[i * 3 + j] = k; bw[i * 3 + j] = w < 0.02 ? 0 : w;
      v.set(P[vi * 3], P[vi * 3 + 1], P[vi * 3 + 2]); nv.set(N[vi * 3], N[vi * 3 + 1], N[vi * 3 + 2]);
      XF[KEYS[k]]();
      rp.set([v.x, v.y, v.z], i * 9 + j * 3); rn.set([nv.x, nv.y, nv.z], i * 9 + j * 3);
      if (KEYS[k][0] === 'h') hand += w;
    });
    const lin = (c) => Math.pow(c, 2.2);   // vertex colours were sampled from an sRGB image
    const dim = A.bare ? 1 : 1 - 0.43 * hand;   // the plate gauntlets sampled brighter than the rest of the armour
    const tint = A.bare ? Math.min(1, hand * 1.4) : 0;   // bare hands take the character's skin colour
    const r0 = lin(C[vi * 3]) * dim, g0 = lin(C[vi * 3 + 1]) * dim, b0 = lin(C[vi * 3 + 2]) * dim;
    if (rig.debug) { const pk = KEYS[order[0]]; dc.setHex(DEBUG[pk === 'torso' ? 'torso' : pk[0]]); rgb.set([dc.r, dc.g, dc.b], i * 3); }
    else rgb.set([r0 + (skinCol.r / A.bright - r0) * tint, g0 + (skinCol.g / A.bright - g0) * tint, b0 + (skinCol.b / A.bright - b0) * tint], i * 3);
  }

  const geo = new T.BufferGeometry();
  const posAttr = new T.Float32BufferAttribute(new Float32Array(m * 3), 3).setUsage(T.DynamicDrawUsage);
  const norAttr = new T.Float32BufferAttribute(new Float32Array(m * 3), 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('normal', norAttr);
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(ind);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, color: new T.Color(A.bright, A.bright, A.bright), metalness: 0.3, roughness: 0.55, side: T.DoubleSide });
  const skin = new T.Mesh(geo, mat);
  skin.name = 'realArmor';
  skin.frustumCulled = false;

  let gripWrist = null;
  if (edges.size) {
    gripWrist = V3(0, 0, 0);
    for (const vi of edges.values()) {
      v.set(P[vi * 3], P[vi * 3 + 1], P[vi * 3 + 2]);
      nv.set(0, 1, 0);
      XF['f-1']();
      gripWrist.add(v);
    }
    gripWrist.divideScalar(edges.size);
  }

  // pivots to the armour's joints
  for (const side of [-1, 1]) {
    const i = side === -1 ? 0 : 1;
    const arm = rig.arms[i];
    arm.shoulder.position.set(side * Sp.x * s * sx, Sp.y * s, (Sp.z - zc) * s * sz);
    arm.elbow.position.set(0, -upperLen, 0);
    arm.hand.position.set(0, -foreLen, 0);
    if (i === 0 && gripWrist) arm.hand.position.copy(gripWrist);
    const leg = rig.legs[i];
    leg.hip.position.set(side * Hp.x * s * sx, HIP_Y, (Hp.z - zc) * s * sz);
    leg.knee.position.set(0, -THIGH, 0);
  }

  // Skin before geometry uploads so the armour and held weapon use the same pose.
  const inv = new T.Matrix4(), rel = new T.Matrix4(), M = new Float32Array(B * 16);
  const pivots = KEYS.map(pivot);
  const updateSkin = () => {
    rig.body.updateWorldMatrix(true, false);
    inv.copy(rig.body.matrixWorld).invert();
    pivots.forEach((p, k) => { p.updateWorldMatrix(true, false); rel.multiplyMatrices(inv, p.matrixWorld); rel.toArray(M, k * 16); });
    const po = posAttr.array, no = norAttr.array;
    for (let i = 0; i < m; i++) {
      let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0;
      for (let j = 0; j < 3; j++) {
        const w = bw[i * 3 + j];
        if (!w) continue;
        const o = bi[i * 3 + j] * 16, q = i * 9 + j * 3;
        const px = rp[q], py = rp[q + 1], pz = rp[q + 2], qx = rn[q], qy = rn[q + 1], qz = rn[q + 2];
        x += w * (M[o] * px + M[o + 4] * py + M[o + 8] * pz + M[o + 12]);
        y += w * (M[o + 1] * px + M[o + 5] * py + M[o + 9] * pz + M[o + 13]);
        z += w * (M[o + 2] * px + M[o + 6] * py + M[o + 10] * pz + M[o + 14]);
        nx += w * (M[o] * qx + M[o + 4] * qy + M[o + 8] * qz);
        ny += w * (M[o + 1] * qx + M[o + 5] * qy + M[o + 9] * qz);
        nz += w * (M[o + 2] * qx + M[o + 6] * qy + M[o + 10] * qz);
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      if (A.skirt && KEYS[bi[i * 3]] === 'torso') {
        const hem = Math.max(0, Math.min(1, (HIP_Y - y) / HIP_Y));
        x += 0.03 * (rig.motion?.value ?? 0) * hem * hem;
        if (hem > 0) {
          const offset = rig.drape(y, z);
          z += offset;
          y += Math.abs(offset) * 0.55;
        }
      }
      po[i * 3] = x; po[i * 3 + 1] = y; po[i * 3 + 2] = z;
      no[i * 3] = nx / l; no[i * 3 + 1] = ny / l; no[i * 3 + 2] = nz / l;
    }
    posAttr.needsUpdate = true; norAttr.needsUpdate = true;
  };
  skin.updateMatrixWorld = function (force) {
    T.Mesh.prototype.updateMatrixWorld.call(this, force);
    updateSkin();
  };
  rig.body.add(skin);
  rig.structural.forEach((o) => { o.visible = false; });
  rig.proc.forEach((o) => { o.visible = false; });
  if (A.skirt) for (const leg of rig.legs) {
    leg.knee.traverse(o => { if (!rig.proc.includes(o)) o.visible = true; });
  }
}
