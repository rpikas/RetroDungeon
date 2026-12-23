import { ensureBody, bodySource, colorFactor, skinBump, SKIN_REF, SKIN_BUMP_SCALE } from './realhead.js';

// Real MakeHuman body: the nude body mesh is split into rigid limb pieces that ride on the figure's
// existing shoulder/elbow/hip/knee pivots, and simple clothing shells are offset copies of those pieces.

const HEAD_TOP = 1.838;       // world height of the top of the real head (see realhead.js)
const HEAD_K = 1.2;           // scale of the real head
const NECK_DROP = 0.22;       // body is cut this far below its top, inside the real head's neck
const SHELL = 0.007;

const RACE_MUSCLE = { Dwarf: 0.5, HalfOrc: 0.7, Halfling: 0, Elf: 0 };

function bakedPositions(mesh, weights) {
  const g = mesh.geometry, pos = g.attributes.position;
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { out[i * 3] = pos.getX(i); out[i * 3 + 1] = pos.getY(i); out[i * 3 + 2] = pos.getZ(i); }
  const morphs = g.morphAttributes.position ?? [];
  for (const [name, wt] of Object.entries(weights)) {
    const m = morphs[mesh.morphTargetDictionary?.[name]];
    if (!m || !wt) continue;
    for (let i = 0; i < pos.count; i++) {
      const dx = m.getX(i), dy = m.getY(i), dz = m.getZ(i);
      if (g.morphTargetsRelative) { out[i * 3] += dx * wt; out[i * 3 + 1] += dy * wt; out[i * 3 + 2] += dz * wt; }
      else { out[i * 3] += (dx - pos.getX(i)) * wt; out[i * 3 + 1] += (dy - pos.getY(i)) * wt; out[i * 3 + 2] += (dz - pos.getZ(i)) * wt; }
    }
  }
  return out;
}

export function attachRealBody(T, rig) {
  const sex = rig.female ? 'female' : 'male';
  ensureBody(sex).then(() => {
    const src = bodySource(sex);
    if (!src) return;
    try { build(T, src, rig); } catch (e) { console.error('realbody', e); }
  });
}

function build(T, src, rig) {
  const { mesh, top } = src;
  const g = mesh.geometry;
  const n = g.attributes.position.count;
  const weights = {};
  const ws = rig.widthScale ?? 1;
  if (ws > 1.04) weights.weight_heavy = Math.min(1, (ws - 1) * 2.5);
  if (ws < 0.96) weights.weight_thin = Math.min(1, (1 - ws) * 2.5);
  const mus = RACE_MUSCLE[rig.raceName] ?? 0.2;
  if (mus) weights.muscle_high = mus;
  const P = bakedPositions(mesh, weights);
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { N[i * 3] = g.attributes.normal.getX(i); N[i * 3 + 1] = g.attributes.normal.getY(i); N[i * 3 + 2] = g.attributes.normal.getZ(i); }
  const UV = g.attributes.uv;
  const IDX = g.index.array;
  const H = top;

  // scale of the figure's width: race.width already includes the build, the female model is narrower by itself
  const sx = (rig.raceWidth ?? 1) * ws;
  const sz = 1 + (sx - 1) * 0.5;

  const cutB = top - NECK_DROP;
  const s = (HEAD_TOP - NECK_DROP * HEAD_K) / cutB;
  const sxs = s * sx, szs = s * sz;

  // ---- landmarks (model space, +x side) -------------------------------------------------------------
  const band = (y0, y1, x0, x1, pick) => {
    let cnt = 0, sum = 0;
    for (let i = 0; i < n; i++) {
      const x = Math.abs(P[i * 3]), y = P[i * 3 + 1];
      if (y < y0 || y > y1 || x < x0 || x > x1) continue;
      sum += pick(i); cnt++;
    }
    return cnt ? sum / cnt : 0;
  };
  const zc = band(cutB - 0.012, cutB + 0.012, 0, 0.1, (i) => P[i * 3 + 2]);
  const yH = 0.93 / s;
  const hipX = band(yH - 0.08, yH - 0.03, 0.01, 0.25 * H, (i) => Math.abs(P[i * 3]));
  const hipZ = band(yH - 0.08, yH - 0.03, 0.01, 0.25 * H, (i) => P[i * 3 + 2]);
  const kY = 0.30 * H, aY = 0.046 * H;
  const kneeX = band(kY - 0.02, kY + 0.02, 0.01, 0.25 * H, (i) => Math.abs(P[i * 3]));
  const kneeZ = band(kY - 0.02, kY + 0.02, 0.01, 0.25 * H, (i) => P[i * 3 + 2]);
  const ankX = band(aY - 0.015, aY + 0.015, 0.01, 0.25 * H, (i) => Math.abs(P[i * 3]));
  const ankZ = band(aY - 0.015, aY + 0.015, 0.01, 0.25 * H, (i) => P[i * 3 + 2]);
  const Hp = new T.Vector3(hipX, yH, hipZ), Kp = new T.Vector3(kneeX, kY, kneeZ), Ap = new T.Vector3(ankX, aY, ankZ);

  let tip = null;
  for (let i = 0; i < n; i++) if (!tip || Math.abs(P[i * 3]) > tip.x) tip = new T.Vector3(Math.abs(P[i * 3]), P[i * 3 + 1], P[i * 3 + 2]);
  const sY = 0.80 * H;
  const chestZ = band(sY - 0.03, sY + 0.03, 0, 0.12 * H, (i) => P[i * 3 + 2]);
  const Sp = new T.Vector3(0.115 * H, sY, chestZ);
  const dArm = tip.clone().sub(Sp);
  const armLen = dArm.length();
  dArm.normalize();
  const Ep = Sp.clone().addScaledVector(dArm, 0.4 * armLen);
  const Wp = Sp.clone().addScaledVector(dArm, 0.8 * armLen);
  const tE = 0.4 * armLen, tW = 0.8 * armLen;
  const radF = 0.052 * H, radU = 0.065 * H, t0 = -0.01 * H;
  const down = new T.Vector3(0, -1, 0);
  const Ra = new T.Quaternion().setFromUnitVectors(dArm, down);
  const Rt = new T.Quaternion().setFromUnitVectors(Kp.clone().sub(Hp).normalize(), down);
  const Rs = new T.Quaternion().setFromUnitVectors(Ap.clone().sub(Kp).normalize(), down);
  const lenT = Kp.distanceTo(Hp) * s, lenS = Ap.distanceTo(Kp) * s;
  const fT = 0.46 / lenT, fS = 0.43 / lenS;
  const upperLen = tE * s, foreLen = (tW - tE) * s;
  const PAD = 0.03;

  // ---- classify triangles ---------------------------------------------------------------------------------
  const seg = {};
  const shell = {};
  const push = (map, key, a, b, c) => { (map[key] ??= []).push(a, b, c); };
  const c = new T.Vector3(), tmp = new T.Vector3();
  for (let i = 0; i < IDX.length; i += 3) {
    const a = IDX[i], b = IDX[i + 1], d = IDX[i + 2];
    c.set((P[a * 3] + P[b * 3] + P[d * 3]) / 3, (P[a * 3 + 1] + P[b * 3 + 1] + P[d * 3 + 1]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[d * 3 + 2]) / 3);
    if (c.y > cutB - 0.01) continue;
    const side = c.x >= 0 ? 1 : -1;
    const cx = Math.abs(c.x);
    tmp.set(cx, c.y, c.z).sub(Sp);
    const t = tmp.dot(dArm);
    const perp = tmp.clone().addScaledVector(dArm, -t).length();
    if (t > t0 && cx > 0.1 * H && c.y > 0.4 * H) {
      const isHand = t > tW - 0.01 * H && perp < radF * 2.8;
      if (isHand) push(seg, 'h' + side, a, b, d);   // real hand, reaching a little under the sleeve
      const radius = t < 0.5 * tE ? (t > 0.2 * tE ? 0.075 * H : radU) : (t < tE + 0.25 * (tW - tE) ? 0.078 * H : 0.062 * H);
      if (perp < radius && t <= tW + 0.08 * armLen) {
        const f = t > tE;
        push(seg, (f ? 'f' : 'u') + side, a, b, d);
        push(shell, (f ? 'f' : 'u') + side, a, b, d);
        continue;
      }
      if (isHand) continue;
      // slivers just outside the sleeve belong to the arm; letting them fall through to the leg or torso pieces
      // leaves them unbent and sticking out beside the hip
      if (t > tE && perp < radius * 1.5) continue;
    }
    if (c.y < yH + PAD && cx < 0.3 * H) {
      if (c.y < aY) continue;                                          // bare feet: under the boots
      const th = c.y > kY;
      push(seg, (th ? 't' : 's') + side, a, b, d);
      push(shell, (th ? 't' : 's') + side, a, b, d);
      if (!th && c.y > kY - 0.03) push(shell, 't' + side, a, b, d);   // overlap at the knee so no skin line shows
    }
    if (c.y >= yH - PAD && (cx < Sp.x + 0.06 * H || (t < 0.6 * tE && cx < 0.3 * H))) {
      push(seg, 'torso', a, b, d);
      if (c.y > yH - PAD) push(shell, 'torso', a, b, d);
    }
  }

  // ---- transforms: model space -> pivot-local space ------------------------------------------------------
  const v = new T.Vector3(), nv = new T.Vector3();
  const finish = (side) => { v.x *= side * sxs; v.y *= s; v.z *= szs; nv.x = nv.x * side / sx; nv.z /= sz; nv.normalize(); };
  const XF = {
    torso: () => { v.x *= sxs; v.y *= s; v.z = (v.z - zc) * szs; nv.x /= sx; nv.z /= sz; nv.normalize(); }
  };
  for (const side of [-1, 1]) {
    const mir = () => { v.x *= side; nv.x *= side; };
    // the upper arm bends from its A-pose at the shoulder into the hanging pose, so no wedge opens at the joint
    XF['u' + side] = () => {
      mir(); v.sub(Sp);
      const w = Math.min(1, Math.max(0, v.dot(dArm) / (0.5 * tE)));
      const k = w * w * (3 - 2 * w);
      const r = v.clone().applyQuaternion(Ra), rn = nv.clone().applyQuaternion(Ra);
      v.lerp(r, k); nv.lerp(rn, k).normalize();
      finish(side);
    };
    XF['f' + side] = () => { mir(); v.sub(Sp).applyQuaternion(Ra); nv.applyQuaternion(Ra); v.y += tE; finish(side); };
    XF['h' + side] = () => { mir(); v.sub(Wp).applyQuaternion(Ra); nv.applyQuaternion(Ra); finish(side); };
    XF['t' + side] = () => { mir(); v.sub(Hp).applyQuaternion(Rt); nv.applyQuaternion(Rt); finish(side); v.y *= fT; };
    XF['s' + side] = () => { mir(); v.sub(Kp).applyQuaternion(Rs); nv.applyQuaternion(Rs); finish(side); v.y *= fS; };
  }

  const skinMat = new T.MeshStandardMaterial({ map: mesh.material.map, color: colorFactor(T, rig.skinColor, SKIN_REF, 1.25), roughness: 0.75, metalness: 0, bumpMap: skinBump(T), bumpScale: SKIN_BUMP_SCALE });
  const DEBUG = { torso: 0xcc4444, u: 0x44cc44, f: 0x4444cc, t: 0xcccc44, s: 0x44cccc, h: 0xcc44cc };
  const makeGeo = (tris, key, offset, from = P) => {
    const map = new Map(), pos = [], nor = [], uv = [], ind = [];
    for (const vi of tris) {
      let k = map.get(vi);
      if (k === undefined) {
        k = pos.length / 3;
        map.set(vi, k);
        v.set(from[vi * 3], from[vi * 3 + 1], from[vi * 3 + 2]);
        nv.set(N[vi * 3], N[vi * 3 + 1], N[vi * 3 + 2]);
        XF[key]();
        if (offset) v.addScaledVector(nv, offset);
        pos.push(v.x, v.y, v.z); nor.push(nv.x, nv.y, nv.z); uv.push(UV.getX(vi), UV.getY(vi));
      }
      ind.push(k);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ind);
    geo.computeBoundingSphere();
    return geo;
  };

  // Light Laplacian smoothing (welded across UV seams) so the tunic doesn't copy small anatomical bumps.
  let smoothP = null;
  const smoothBody = () => {
    if (smoothP) return smoothP;
    const rep = new Int32Array(n), seen = new Map();
    for (let i = 0; i < n; i++) {
      const key = Math.round(P[i * 3] * 2000) + ',' + Math.round(P[i * 3 + 1] * 2000) + ',' + Math.round(P[i * 3 + 2] * 2000);
      const r = seen.get(key);
      if (r === undefined) { seen.set(key, i); rep[i] = i; } else rep[i] = r;
    }
    const nb = new Map();
    const link = (p, q) => { if (p !== q) { (nb.get(p) ?? nb.set(p, new Set()).get(p)).add(q); } };
    for (let i = 0; i < IDX.length; i += 3) {
      const r0 = rep[IDX[i]], r1 = rep[IDX[i + 1]], r2 = rep[IDX[i + 2]];
      link(r0, r1); link(r1, r0); link(r1, r2); link(r2, r1); link(r2, r0); link(r0, r2);
    }
    let cur = Float32Array.from(P);
    for (let it = 0; it < 3; it++) {
      const next = Float32Array.from(cur);
      for (const [r, set] of nb) {
        let x = 0, y = 0, z = 0;
        for (const q of set) { x += cur[q * 3]; y += cur[q * 3 + 1]; z += cur[q * 3 + 2]; }
        const m = set.size;
        next[r * 3] = cur[r * 3] * 0.4 + (x / m) * 0.6; next[r * 3 + 1] = cur[r * 3 + 1] * 0.4 + (y / m) * 0.6; next[r * 3 + 2] = cur[r * 3 + 2] * 0.4 + (z / m) * 0.6;
      }
      for (let i = 0; i < n; i++) { const r = rep[i]; next[i * 3] = next[r * 3]; next[i * 3 + 1] = next[r * 3 + 1]; next[i * 3 + 2] = next[r * 3 + 2]; }
      cur = next;
    }
    for (let i = 0; i < n; i++) {
      const w = T.MathUtils.smoothstep(P[i * 3 + 1] * s, 1.15, 1.29) * (1 - T.MathUtils.smoothstep(Math.abs(P[i * 3]), 0.075 * H, 0.1 * H));
      for (let k = 0; k < 3; k++) cur[i * 3 + k] = P[i * 3 + k] + (cur[i * 3 + k] - P[i * 3 + k]) * w;
    }
    smoothP = cur;
    return cur;
  };

  // Blend adjoining sleeve pieces along their shared vertices as their pivots move.
  const blendJoint = (mesh, key) => {
    const geo = mesh.geometry;
    const targetKey = key[0] === 'u' ? 'torso' : 'u' + key.slice(1);
    const source = shell[key], target = shell[targetKey];
    if (!source || !target) return;
    const pointKey = (i) => [0, 1, 2].map(k => Math.round(P[i * 3 + k] * 100000)).join(',');
    const targetPoints = new Map();
    for (const vi of target) targetPoints.set(pointKey(vi), vi);
    const vertices = [], remap = new Map();
    for (const vi of source) if (!remap.has(vi)) { remap.set(vi, vertices.length); vertices.push(vi); }
    const neighbours = vertices.map(() => new Set());
    const idx = geo.index;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      neighbours[a].add(b); neighbours[a].add(c);
      neighbours[b].add(a); neighbours[b].add(c);
      neighbours[c].add(a); neighbours[c].add(b);
    }
    const fixed = vertices.map(vi => targetPoints.has(pointKey(vi)));
    if (!fixed.some(Boolean)) return;
    let weights = Float32Array.from(fixed, x => x ? 0 : 1);
    for (let pass = 0; pass < 6; pass++) {
      const next = new Float32Array(weights);
      for (let i = 0; i < weights.length; i++) {
        if (fixed[i] || !neighbours[i].size) continue;
        let sum = 0;
        for (const j of neighbours[i]) sum += weights[j];
        next[i] = (weights[i] + sum / neighbours[i].size) / 2;
      }
      weights = next;
    }
    const targetPos = new Float32Array(vertices.length * 3), targetNor = new Float32Array(vertices.length * 3);
    const from = targetKey === 'torso' ? smoothBody() : P;
    vertices.forEach((vi, i) => {
      const ti = targetPoints.get(pointKey(vi)) ?? vi;
      v.set(from[ti * 3], from[ti * 3 + 1], from[ti * 3 + 2]);
      nv.set(N[ti * 3], N[ti * 3 + 1], N[ti * 3 + 2]);
      XF[targetKey]();
      v.addScaledVector(nv, targetKey === 'torso' ? SHELL + 0.005 : SHELL);
      targetPos.set([v.x, v.y, v.z], i * 3);
      targetNor.set([nv.x, nv.y, nv.z], i * 3);
    });
    geo.setAttribute('jointTarget', new T.Float32BufferAttribute(targetPos, 3));
    geo.setAttribute('jointTargetNormal', new T.Float32BufferAttribute(targetNor, 3));
    geo.setAttribute('jointWeight', new T.Float32BufferAttribute(weights, 1));
    const pivot = parent(key), targetPivot = parent(targetKey), inverse = new T.Matrix4(), relative = new T.Matrix4(), normal = new T.Matrix3();
    const uniforms = { jointToPiece: { value: relative }, jointNormalToPiece: { value: normal } };
    const original = mesh.material;
    const install = (material) => {
      material.onBeforeCompile = (sh, renderer) => {
        original.onBeforeCompile.call(material, sh, renderer);
        Object.assign(sh.uniforms, uniforms);
        sh.vertexShader = sh.vertexShader.replace('void main() {',
          'attribute vec3 jointTarget;\nattribute vec3 jointTargetNormal;\nattribute float jointWeight;\nuniform mat4 jointToPiece;\nuniform mat3 jointNormalToPiece;\nvoid main() {')
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(jointNormalToPiece * jointTargetNormal, objectNormal, jointWeight));')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = mix((jointToPiece * vec4(jointTarget, 1.0)).xyz, transformed, jointWeight);');
      };
      material.customProgramCacheKey = () => original.customProgramCacheKey() + '-joint';
    };
    mesh.material = original.clone();
    install(mesh.material);
    mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: original.side });
    mesh.customDistanceMaterial = new T.MeshDistanceMaterial({ side: original.side });
    install(mesh.customDepthMaterial);
    install(mesh.customDistanceMaterial);
    return () => {
      pivot.updateWorldMatrix(true, false);
      relative.multiplyMatrices(inverse.copy(pivot.matrixWorld).invert(), targetPivot.matrixWorld);
      normal.getNormalMatrix(relative);
    };
  };

  const parent = (key) => {
    if (key === 'torso') return rig.body;
    const side = key.endsWith('-1') ? -1 : 1;
    const i = side === -1 ? 0 : 1;
    switch (key[0]) {
      case 'u': return rig.arms[i].shoulder;
      case 'f': return rig.arms[i].elbow;
      case 'h': return rig.arms[i].hand;
      case 't': return rig.legs[i].hip;
      default: return rig.legs[i].knee;
    }
  };
  const pieceClip = (key, mat) => {
    if (key[0] !== 'f' && !(rig.unarmored && (key[0] === 's' || key[0] === 't'))) return mat;
    const m = mat.clone();
    const upper = key[0] === 't';
    const yc = (key[0] === 'f' ? -foreLen : upper ? 0.035 : -0.2).toFixed(4);
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vWr;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWr = position;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vWr;\nvoid main() {')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vWr.y ' + (upper ? '>' : '<') + ' ' + yc + ') discard;');
    };
    m.customProgramCacheKey = () => 'piece' + yc + upper;
    return m;
  };
  const clothMat = (mat) => {
    if (!rig.unarmored) return mat;
    const m = mat.clone();
    m.bumpScale = 0.015;
    return m;
  };
  const shellMat = (key) => {
    if (key !== 'torso') return pieceClip(key, clothMat(key[0] === 'u' || key[0] === 'f' ? rig.mats.sleeve : rig.mats.pants));
    // round neckline cut in the shader, so the edge is smooth instead of following the mesh triangles
    const m = clothMat(rig.mats.torso).clone();
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vNeck;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNeck = position;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vNeck;\nvoid main() {')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vNeck.y > 1.53 - 0.11 * clamp(1.0 - abs(vNeck.x) / 0.11, 0.0, 1.0) + 3.0 * max(abs(vNeck.x) - 0.11, 0.0) || vNeck.y < 0.91) discard;');
    };
    m.customProgramCacheKey = () => 'neckline';
    return m;
  };

  // pivots to the real joint positions
  for (const side of [-1, 1]) {
    const i = side === -1 ? 0 : 1;
    const arm = rig.arms[i];
    arm.shoulder.position.set(side * Sp.x * sxs, Sp.y * s, (Sp.z - zc) * szs);
    arm.elbow.position.set(0, -upperLen, 0);
    arm.hand.position.set(0, -foreLen, 0);
    const leg = rig.legs[i];
    leg.hip.position.set(side * Hp.x * sxs, 0.93, (Hp.z - zc) * szs);
  }

  // torso skin only shows in the neckline; everywhere else it is painted cloth-coloured so a hairline gap between
  // two clothing pieces never flashes bare skin
  const torsoSkin = () => {
    const m = skinMat.clone();
    const cc = rig.mats.torso.color;
    const col = 'vec3(' + [cc.r, cc.g, cc.b].map((x) => x.toFixed(4)).join(',') + ')';
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vSk;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSk = position;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vSk;\nvoid main() {')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (rig.unarmored ? 'if (vSk.y < 0.91) discard;\n' : '') + 'if (abs(vSk.x) > 0.13 || vSk.y < 1.36) diffuseColor.rgb = ' + col + ';');
    };
    m.customProgramCacheKey = () => 'torsoskin' + col + rig.unarmored;
    return m;
  };

  for (const key of Object.keys(seg)) {
    if (rig.longRobe && !rig.debug && key !== 'torso' && (key[0] === 't' || key[0] === 's')) continue;
    const base = key === 'torso' ? DEBUG.torso : DEBUG[key[0]];
    if (!rig.debug && (key[0] === 'u' || key[0] === 'f')) { /* sleeves cover the arms completely */ }
    else if (key[0] === 'h' && parent(key).userData.fist) { /* a gripping hand is built round the weapon handle instead */ }
    else {
    const body = new T.Mesh(makeGeo(seg[key], key, 0), rig.debug ? new T.MeshStandardMaterial({ color: base }) : key === 'torso' ? torsoSkin() : pieceClip(key, skinMat));
    body.name = 'realBody';
    parent(key).add(body);
    }
    if (!rig.debug && shell[key]) {
      const torsoShell = key === 'torso';
      const sh = new T.Mesh(makeGeo(shell[key], key, torsoShell ? SHELL + 0.005 : SHELL, torsoShell ? smoothBody() : P), shellMat(key));
      sh.name = 'realBodyShell';
      if (torsoShell) {
        // Cloth bridges the chest and hangs to the belt instead of tracing the underside of the bust.
        const pos = sh.geometry.attributes.position;
        let front = 0;
        for (let i = 0; i < pos.count; i++) {
          if (pos.getY(i) > 1.26 && pos.getY(i) < 1.43) front = Math.max(front, pos.getZ(i));
        }
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i) / sx, y = pos.getY(i), z = pos.getZ(i);
          if (y < 1.17 || y > 1.46 || z <= 0) continue;
          const weight = T.MathUtils.smoothstep(y, 1.17, 1.31) * (1 - T.MathUtils.smoothstep(y, 1.36, 1.46))
            * (1 - T.MathUtils.smoothstep(Math.abs(x), 0.09, 0.155)) * T.MathUtils.smoothstep(z, 0, 0.06);
          const drape = front + 0.012 - 1.1 * x * x + 0.003 * Math.cos(95 * x + 5 * y);
          pos.setZ(i, z + (drape - z) * weight);
        }
        sh.geometry.computeVertexNormals();
      }
      if (key[0] === 'u' || key[0] === 'f') {
        const update = blendJoint(sh, key);
        if (update) {
          sh.geometry.boundingSphere.radius += upperLen * 2;
          sh.onBeforeRender = update;
          sh.onBeforeShadow = update;
        }
      }
      parent(key).add(sh);
    }
  }

  if (rig.unarmored && !rig.longRobe && !rig.debug) {
    for (const leg of rig.legs) {
      const joint = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), clothMat(rig.mats.pants));
      joint.scale.set(sx, 1, sz);
      leg.knee.add(joint);
    }
  }

  // belt fitted to the real waist
  if (rig.belt) {
    let mx = 0, zmin = 9, zmax = -9;
    for (const vi of seg.torso ?? []) {
      if (Math.abs(P[vi * 3 + 1] * s - 1.15) > 0.025) continue;
      mx = Math.max(mx, Math.abs(P[vi * 3]) * sxs);
      zmin = Math.min(zmin, (P[vi * 3 + 2] - zc) * szs); zmax = Math.max(zmax, (P[vi * 3 + 2] - zc) * szs);
    }
    if (mx > 0) {
      const b = rig.belt, hz = (zmax - zmin) / 2, mz = (zmax + zmin) / 2, r0 = b.waistR + 0.012;
      b.belt.scale.set((mx + 0.026) / r0, 1, (hz + 0.022) / r0);
      b.belt.position.z = mz;
      rig.fitRobe?.(mx + 0.026, hz + 0.022, mz);
      b.buckle.position.z = mz + hz + 0.028;
      b.pouches.forEach((p) => { p.position.x = -(mx + 0.02); p.position.z = mz + 0.03; });
    }
  }

  rig.proc.forEach((m) => { m.visible = false; });
}
