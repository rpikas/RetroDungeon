import { buildFigure } from './figure.js';
import { createCreature } from './creatures.js';
import { CITY } from './citylayout.js';

function buildReins(T, horse, head, arms) {
  const tack = new T.Group();
  horse.add(tack);
  const leather = new T.MeshStandardMaterial({ color: 0x61361e, roughness: 0.66 });
  const brass = new T.MeshStandardMaterial({ color: 0xe4ae56, metalness: 0.45, roughness: 0.32 });
  const ring = new T.TorusGeometry(0.032, 0.006, 8, 20);
  const mouthpiece = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 1, 8), brass);
  const up = new T.Vector3(0, 1, 0);
  const axis = new T.Vector3();
  tack.add(mouthpiece);
  const segments = 16;
  const grip = new T.Vector3();
  const sides = arms.map(({ hand }, i) => {
    const side = i === 0 ? -1 : 1;
    const bit = new T.Mesh(ring, brass);
    bit.rotation.y = Math.PI / 2;
    const geo = new T.CylinderGeometry(1, 1, 1, 8, segments, true);
    const strap = new T.Mesh(geo, leather);
    tack.add(bit, strap);
    const pos = geo.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    return () => {
      // Both horse coats share the same Head bone, with +Y pointing down the muzzle.
      horse.worldToLocal(head.localToWorld(bit.position.set(-side * 0.00186, 0.0089, -0.0013)));
      horse.worldToLocal(hand.localToWorld(grip.set(0, -0.075, 0)));
      const end = bit.position;
      for (let j = 0; j <= segments; j++) {
        const t = j / segments, bend = 4 * t * (1 - t);
        const x = T.MathUtils.lerp(grip.x, end.x, t) + side * 0.093 * bend;
        const y = T.MathUtils.lerp(grip.y, end.y, t) - 0.115 * bend;
        const z = T.MathUtils.lerp(grip.z, end.z - 0.026, t);
        for (let k = 0; k <= 8; k++) {
          const angle = k * Math.PI / 4;
          pos.setXYZ(j * 9 + k, x + 0.006 * Math.sin(angle), y + 0.014 * Math.cos(angle), z);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return end;
    };
  });
  function update() {
    tack.visible = true;
    const left = sides[0](), right = sides[1]();
    mouthpiece.position.lerpVectors(left, right, 0.5);
    mouthpiece.position.z += 0.031;
    axis.subVectors(right, left);
    mouthpiece.scale.y = axis.length();
    mouthpiece.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  return { tack, update };
}

// The party in formation: three in the front row, up to three in a second row behind. The dead are dragged along.
export function createParty(THREE, world, members, opts = {}) {
  const group = new THREE.Group();
  const infos = (members.length ? members : [{ name: 'Hero', class: 'Fighter' }]).slice(0, 6);
  const figures = infos.map((m, i) => {
    const fig = buildFigure(THREE, m, i);
    group.add(fig);
    return fig;
  });

  // A small name tag floating above each character.
  const nameTags = figures.map((fig, i) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 56;
    const cx = cv.getContext('2d');
    cx.font = 'bold 30px Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.lineWidth = 6; cx.strokeStyle = '#000'; cx.strokeText(infos[i].name ?? '', 128, 28);
    cx.fillStyle = '#f4e8c0'; cx.fillText(infos[i].name ?? '', 128, 28);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
    const k = 1 / Math.max(0.1, fig.scale.y);
    sp.scale.set(1.1 * k, 0.24 * k, 1);
    sp.position.y = 2.25;
    sp.renderOrder = 15;
    sp.visible = false;
    fig.add(sp);
    return sp;
  });
  const setNameTags = on => nameTags.forEach(t => { t.visible = !!on; });

  // A golden ring on the ground marks the character picked by a click.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.8, 40),
    new THREE.MeshBasicMaterial({ color: 0xe8c66a, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 14;
  ring.visible = false;
  const setSelected = i => {
    ring.visible = false;
    const fig = figures[i];
    if (!fig) return;
    fig.add(ring);
    ring.scale.set(1 / Math.max(0.1, fig.scale.x), 1 / Math.max(0.1, fig.scale.z), 1);
    ring.position.set(0, 0.04, 0);
    ring.visible = true;
  };

  // The anchor is the centre of the front row; the camera follows it.
  const leader = new THREE.Object3D();
  group.add(leader);
  let heading = 0;
  let walk = 0, walkAmount = 0, runAmount = 0;
  const strides = figures.map((_, i) => i * 0.147);
  const dead = figures.map(() => false);
  figures.forEach(f => { f.rotation.order = 'YXZ'; });

  const ground = (x, z) => Math.max(world.walkHeight(x, z), world.surfaceAt(x, z) - 0.4);
  const SWIM_DEPTH = 0.9;
  const waterDepth = (x, z) => world.surfaceAt(x, z) - world.walkHeight(x, z);

  // Spawn on open, gently sloping dry land: every spot of the formation (and a margin) must be dry and level.
  const goodSpot = (x, z) => {
    const h0 = world.heightAt(x, z);
    if (h0 < world.waterLevel + 2.5 || world.moistureAt(x, z) > 0.5) return false;
    for (let a = 0; a < 8; a++) {
      const px = x + Math.cos(a * 0.785) * 7, pz = z + Math.sin(a * 0.785) * 7;
      const h = world.heightAt(px, pz);
      if (h < world.waterLevel + 1.8 || Math.abs(h - h0) > 2.2) return false;
    }
    return true;
  };
  let sx = 0, sz = 0;
  for (let i = 0; i < 4000 && !goodSpot(sx, sz); i++) {
    const a = i * 2.399963, r = 6 * Math.sqrt(i);
    sx = Math.cos(a) * r;
    sz = Math.sin(a) * r;
  }
  if (opts.start) {
    sx = opts.start.x;
    sz = opts.start.z;
    heading = opts.start.heading ?? heading;
  } else world.setClearing(sx, sz, 12);
  leader.position.set(sx, ground(sx, sz), sz);

  // One cycle runs from heel strike to the next strike of the same foot.
  function strideLength(scale, run) {
    return (1.76 + 1.42 * run) * Math.max(0.71 + 0.13 * run, scale);
  }

  function pose(fig, cycle, amount, run) {
    const { legs, arms, body, armed } = fig.userData;
    const { clamp, smoothstep, lerp } = THREE.MathUtils;
    const scale = fig.scale.y, sin = Math.sin(heading), cos = Math.cos(heading);
    const stride = strideLength(scale, run) / scale;
    const travel = 0.953 - 0.026 * run;
    const stance = Math.max(travel / stride, 0.5 * (1 - run));
    const phase = cycle * Math.PI * 2;
    const lean = (0.035 + 0.13 * run) * amount;
    const base = ground(fig.position.x, fig.position.z);
    const sample = 0.12 * scale;
    const compression = Math.cos(2 * (phase - Math.PI * stance));
    let pelvis = amount * lerp(-0.068 + 0.044 * compression, -0.068 - 0.045 * compression, run);
    const targets = legs.map(({ hip, knee, boot }, i) => {
      const p = (cycle + i * 0.5) % 1;
      const support = Math.min(1, p / stance);
      const swing = Math.max(0, (p - stance) / (1 - stance));
      const arc = Math.sin(Math.PI * swing);
      const heel = -0.19 + 0.14 * run, toe = 0.62 + 0.34 * run;
      // During support the sole moves back by exactly the distance travelled.
      // Roll around the heel on landing and around the toe at push-off.
      let reach = 0.427 - 0.074 * run - travel * support;
      let roll = heel * (1 - smoothstep(support, 0, 0.2)) + toe * smoothstep(support, 0.59, 1);
      if (p > stance) {
        reach += travel * smoothstep(swing, 0.08, 0.93);
        roll = lerp(toe, heel, smoothstep(swing, 0.22, 0.82)) + 0.18 * run * arc;
      }
      reach *= amount;
      roll *= amount;
      const side = hip.position.x * scale, ahead = (hip.position.z + reach) * scale;
      const x = fig.position.x + cos * side + sin * ahead;
      const z = fig.position.z - sin * side + cos * ahead;
      const rise = clamp((ground(x, z) - base) / scale, -0.14, 0.14);
      const slope = clamp(-Math.atan2(ground(x + sin * sample, z + cos * sample)
        - ground(x - sin * sample, z - cos * sample), 2 * sample), -0.55, 0.55) * (1 - arc);
      const thigh = -knee.position.y, shin = -boot.position.y, length = thigh + shin;
      const sole = hip.position.y - length, pivot = roll < 0 ? -0.06 : 0.166;
      const pitch = roll + slope;
      const forward = reach + pivot * (Math.cos(slope) - Math.cos(pitch)) + sole * Math.sin(pitch);
      const lift = rise + pivot * (Math.sin(pitch) - Math.sin(slope)) + sole * (Math.cos(pitch) - 1)
        + amount * arc * (0.087 + 0.16 * run) * (1.25 - 0.5 * swing);
      // Lower the hips rather than letting the extended leg lose contact.
      const limit = lift + Math.sqrt(Math.max(0, length * length - forward * forward)) - length;
      const ease = 0.036 * amount;
      if (ease > 0 && pelvis > limit - ease) {
        const overlap = Math.max(0, ease - Math.abs(limit - pelvis));
        pelvis = Math.min(pelvis, limit) - overlap * overlap / (4 * ease);
      } else pelvis = Math.min(pelvis, limit);
      return { thigh, shin, forward, lift, pitch };
    });
    legs.forEach(({ hip, knee, boot }, i) => {
      const { thigh, shin, forward, lift, pitch } = targets[i];
      const down = thigh + shin + pelvis - lift;
      const bend = Math.acos(clamp((down * down + forward * forward - thigh * thigh - shin * shin) / (2 * thigh * shin), -1, 1));
      const angle = Math.atan2(-forward, down) - Math.atan2(shin * Math.sin(bend), thigh + shin * Math.cos(bend));
      hip.rotation.x = angle - lean;
      knee.rotation.x = bend;
      boot.rotation.x = pitch - angle - bend;
    });
    const hipY = legs[0].hip.position.y;
    body.rotation.x = lean;
    body.position.z = -hipY * Math.sin(lean);
    body.position.y = pelvis + hipY * (1 - Math.cos(lean));
    const swing = Math.cos(phase + 0.12) * amount;
    body.rotation.y = -0.048 * swing;
    arms.forEach((arm, i) => {
      const pump = i ? -swing : swing;
      arm.shoulder.rotation.x = pump * (armed ? 0.22 : 0.41 + 0.24 * run);
      arm.elbow.rotation.x = -0.15 - (0.15 + 0.78 * run) * amount + 0.15 * pump;
    });
  }

  const mounted = figures.map(() => false);
  const mounts = figures.map(() => null);
  const reins = figures.map(() => null);
  const parked = figures.map(() => false);
  let parkedShown = true;
  let riding = true;
  const BACK_Y = 1.385;
  const SEATED_HIP = 0.105;
  const FLANK_X = 0.25;  // half-width of the horse at the saddle, before adding leg clearance

  function ensureMount(i) {
    if (mounts[i]) return mounts[i];
    const h = createCreature(THREE, ['Brown Horse', 'Black Horse', 'White Horse', 'Horse'][i % 4]);
    h.scale.setScalar(1);
    h.rotation.order = 'YXZ';
    group.add(h);
    return (mounts[i] = h);
  }

  // A rider sits on a horse of their own: the horse stands where the figure would, the figure is lifted onto its back.
  function rideSeat(fig, i, moving, k) {
    const h = ensureMount(i);
    h.visible = true;
    h.position.set(fig.position.x, fig.position.y, fig.position.z);
    h.rotation.y = heading;
    h.userData.tick?.(performance.now() / 1000 + i);
    const bob = moving ? Math.abs(Math.sin(walk * 0.9 + k)) * 0.07 : 0;
    h.position.y += bob;
    const { legs, arms, body } = fig.userData;
    fig.position.y += BACK_Y - (legs[0].hip.position.y - SEATED_HIP) * fig.scale.y + bob;
    fig.position.x -= Math.sin(heading) * 0.1;   // seated just behind the withers
    fig.position.z -= Math.cos(heading) * 0.1;
    body.position.y = 0;
    body.rotation.y = 0;
    legs.forEach(({ hip, knee, boot }) => {
      // Use the fitted rig: both hip spacing and thigh reach vary with race and armor.
      const reach = FLANK_X / fig.scale.x + 0.054 - Math.abs(hip.position.x);
      const spread = Math.sign(hip.position.x) * Math.asin(THREE.MathUtils.clamp(reach / -knee.position.y, 0.1, 0.92));
      hip.rotation.set(-0.89, 0, spread);
      // Undo the spread before bending the knee so the boots stay outside the belly.
      knee.rotation.set(1.13, 0, -spread, 'ZXY');
      boot.rotation.x = -0.24;
    });
    arms.forEach(arm => { arm.shoulder.rotation.x = -0.5; arm.elbow.rotation.x = -0.7; });
    if (!reins[i] && h.userData.model) {
      const head = h.userData.model.getObjectByName('Head');
      if (head) reins[i] = buildReins(THREE, h, head, arms);
    }
    reins[i]?.update();
  }
  const isRiding = i => riding && mounted[i] && !dead[i];

  // Fly spell: the whole party hangs in the air (alt above the ground), leaning forward like a diver when moving.
  let alt = 0, diving = 0;
  const WALL_CLEAR = 6;   // above this height the party flies over city walls
  function flyPose(fig, k, moving) {
    const t = performance.now() / 1000 + k * 0.8;
    const { legs, arms, body } = fig.userData;
    const lean = moving ? 0.55 + diving * 0.5 : 0.08;
    fig.rotation.set(lean, heading, 0);
    fig.position.y += moving ? 0.3 : 0;
    legs.forEach((leg, i) => {
      leg.hip.rotation.x = 0.25 + Math.sin(t * 2 + i) * 0.06;
      leg.hip.rotation.z = (i === 0 ? 1 : -1) * 0.06;
      leg.knee.rotation.x = 0.2 + Math.sin(t * 2.4 + i) * 0.08;
      leg.boot.rotation.x = 0;
    });
    arms.forEach((arm, i) => {
      arm.shoulder.rotation.x = moving ? -2.9 : -0.5 + Math.sin(t * 1.5) * 0.08;
      arm.shoulder.rotation.z = (i === 0 ? 1 : -1) * (moving ? 0.12 : 0.55);
      arm.elbow.rotation.x = moving ? -0.05 : -0.35;
    });
    body.position.y = Math.sin(t * 2) * 0.05;
    body.rotation.y = 0;
  }
  function setAltitude(a, dive = 0) { alt = Math.max(0, a); diving = dive; }

  // Formation offsets in the party's own frame: x across the row, z rows behind the front.
  // Only the living stand in formation.
  const rowSpacing = 1.7;
  const BODY_LENGTH = 1.8;
  const formation = new Map();   // smoothed slot offsets per member
  let resolver = opts.city ? (x, z) => opts.city.resolve(x, z) : null;

  function layout(moving, dt) {
    for (const fig of figures) {
      fig.userData.body.rotation.x = 0;
      fig.userData.body.position.z = 0;
    }
    const sin = Math.sin(heading), cos = Math.cos(heading);
    const alive = figures.map((_, i) => i).filter(i => !dead[i]);
    const rowGap = alive.some(isRiding) ? 3.4 : 2.3;
    const spacing = alive.some(isRiding) ? 2.2 : rowSpacing;
    const slot = new Map();
    const t = performance.now() / 1000;
    alive.forEach((fi, k) => {
      const row = Math.floor(k / 3);
      const inRow = row === 0 ? Math.min(3, alive.length) : alive.length - 3;
      let ox = ((k % 3) - (inRow - 1) / 2) * spacing, oz = row * rowGap;
      if (moving) {
        // the distances drift a little so the party does not march like a grid
        ox += Math.sin(t * 0.7 + fi * 2.1) * 0.22 * spacing;
        oz += Math.sin(t * 0.5 + fi * 1.3) * 0.25;
      }
      // squeeze toward the leader when a wall or obstacle blocks the slot, also while standing still
      let squeezed = false;
      if (resolver && alt < WALL_CLEAR) {
        const minK = alive.some(isRiding) ? 0.55 : 0;
        let f = 1;
        for (; f > minK; f -= 0.15) {
          const px = leader.position.x + cos * ox * f - sin * oz * f, pz = leader.position.z - sin * ox * f - cos * oz * f;
          const r = resolver(px, pz, leader.position.x, leader.position.z);
          if (Math.hypot(r.x - px, r.z - pz) < 0.05) break;
        }
        f = Math.max(f, minK);
        if (f < 1) { ox *= f; oz *= f; squeezed = true; }
      }
      const c = formation.get(fi);
      if (!c) formation.set(fi, { x: ox, z: oz });
      else {
        // closing up is immediate so nobody clips a wall; spreading out again is gradual
        c.x = squeezed || Math.abs(ox) < Math.abs(c.x) ? ox : c.x + (ox - c.x) * 0.1;
        c.z = squeezed || oz < c.z ? oz : c.z + (oz - c.z) * 0.1;
      }
      slot.set(fi, { x: formation.get(fi).x, z: formation.get(fi).z });
    });
    const world3 = o => ({
      x: leader.position.x + cos * o.x - sin * o.z,
      z: leader.position.z - sin * o.x - cos * o.z
    });

    alive.forEach((fi, k) => {
      const fig = figures[fi];
      if (rest) { restPose(fig, fi, k, alive.length); return; }
      const w = world3(slot.get(fi));
      // paving and road ribbons lie slightly above the terrain, so walkers are lifted to stand on them
      const lift = isRiding(fi) ? 0 : (Math.hypot(w.x - CITY.x, w.z - CITY.z) < CITY.flatInner ? 0.2 : 0.12);
      if (alt <= 0.05 && waterDepth(w.x, w.z) > SWIM_DEPTH) { swimPose(fig, fi, k, w, moving); return; }
      fig.position.set(w.x, ground(w.x, w.z) + alt + lift, w.z);
      fig.rotation.set(0, heading, 0);
      fig.userData.arms.forEach(arm => { arm.shoulder.rotation.z = 0; });
      fig.userData.legs.forEach(l => { l.hip.rotation.z = 0; l.knee.rotation.z = 0; });
      if (alt > 0.05) {
        flyPose(fig, k, moving);
        if (mounts[fi]) mounts[fi].visible = false;
      }
      else if (isRiding(fi)) rideSeat(fig, fi, moving, k);
      else {
        if (mounts[fi]) {
          mounts[fi].visible = parked[fi] && parkedShown;
          if (mounts[fi].visible) mounts[fi].userData.tick?.(performance.now() / 1000 + fi);
        }
        pose(fig, strides[fi], walkAmount, runAmount);
      }
      const traveling = alt > 0.05 || isRiding(fi);
      fig.userData.animateSecondary(dt ?? 0, traveling ? (moving ? 1 : 0) : walkAmount,
        traveling ? walk + k * 0.9 : strides[fi] * Math.PI * 2, !traveling);
    });

    // The dead lie on their backs, head first, dragged by the living from the rear.
    const taken = new Map();
    let n = 0;
    figures.forEach((fig, i) => {
      if (!dead[i]) return;
      let wx, wz, side = 0;
      if (alive.length) {
        const puller = alive[alive.length - 1 - (n % alive.length)];
        const times = taken.get(puller) ?? 0;
        taken.set(puller, times + 1);
        side = times === 0 ? 0 : (times % 2 ? 1 : -1) * 0.55 * Math.ceil(times / 2);
        const o = slot.get(puller);
        const w = world3({ x: o.x + side, z: o.z + BODY_LENGTH + 0.5 + Math.abs(side) * 0.3 });
        wx = w.x;
        wz = w.z;
        const pf = figures[puller];
        pf.userData.arms.forEach(arm => {
          arm.shoulder.rotation.x = 0.7;
          arm.elbow.rotation.x = -0.3;
        });
      } else {
        const w = world3({ x: (n - (figures.length - 1) / 2) * 0.9, z: 0 });
        wx = w.x;
        wz = w.z;
      }
      n++;
      fig.position.set(wx, ground(wx, wz) + 0.18, wz);
      fig.rotation.set(-Math.PI / 2, heading + Math.PI, 0);
      const { legs, arms, body } = fig.userData;
      if (mounts[i]) mounts[i].visible = false;
      legs.forEach(l => { l.hip.rotation.x = 0; l.hip.rotation.z = 0; l.knee.rotation.x = 0; l.knee.rotation.z = 0; l.boot.rotation.x = 0; });
      arms.forEach((arm, j) => { arm.shoulder.rotation.x = 0; arm.shoulder.rotation.z = (j === 0 ? 1 : -1) * 0.25; arm.elbow.rotation.x = 0; });
      body.position.y = 0;
      body.rotation.y = 0;
    });
  }
  // In deep water the party swims face down, crawling along the surface.
  function swimPose(fig, fi, k, w, moving) {
    const { legs, arms, body } = fig.userData;
    const t = performance.now() / 1000;
    const p = (moving ? walk * 0.55 : t * 2.2) + k * 1.1;
    const bob = Math.sin(t * 2 + fi) * 0.05;
    if (mounts[fi]) mounts[fi].visible = false;
    fig.position.set(w.x, world.surfaceAt(w.x, w.z) - 0.2 + bob, w.z);
    fig.rotation.set(1.4, heading, 0);
    body.position.y = 0;
    body.rotation.y = 0;
    legs.forEach((l, j) => { l.hip.rotation.x = Math.sin(p * 2 + j * Math.PI) * 0.4; l.hip.rotation.z = 0; l.knee.rotation.x = 0.1; l.knee.rotation.z = 0; l.boot.rotation.x = 0; });
    arms.forEach((arm, j) => {
      arm.shoulder.rotation.x = -1.55 + 1.25 * Math.sin(p + j * Math.PI);
      arm.shoulder.rotation.z = (j === 0 ? 1 : -1) * 0.15;
      arm.elbow.rotation.x = -0.3;
    });
  }
  // Camping: everyone is off their horse and rests around a small fire; every other member sits, the rest lie down.
  let rest = null;
  const sleepers = [];
  function restPose(fig, fi, k, n) {
    const a = (k / Math.max(1, n)) * Math.PI * 2 + 0.6 + heading;
    const x = rest.x + Math.sin(a) * 2.5, z = rest.z + Math.cos(a) * 2.5;
    const gy = ground(x, z);
    const { legs, arms, body } = fig.userData;
    const t = performance.now() / 1000;
    if (mounts[fi]) mounts[fi].visible = false;
    body.rotation.y = 0;
    legs.forEach(l => { l.hip.rotation.z = 0; l.knee.rotation.z = 0; l.boot.rotation.x = 0; });
    if (k % 2) {
      fig.position.set(x, gy + 0.18, z);
      fig.rotation.set(-Math.PI / 2, a + Math.PI, 0);
      legs.forEach(l => { l.hip.rotation.x = 0; l.knee.rotation.x = 0; });
      arms.forEach((arm, j) => { arm.shoulder.rotation.x = 0; arm.shoulder.rotation.z = (j === 0 ? 1 : -1) * 0.25; arm.elbow.rotation.x = -0.2; });
      body.position.y = Math.sin(t * 1.6 + fi) * 0.012;
      sleepers.push(fig);
    } else {
      fig.position.set(x, gy + 0.12 - 0.93 * fig.scale.y, z);
      fig.rotation.set(0, a + Math.PI, 0);
      legs.forEach((l, j) => { l.hip.rotation.x = -1.5; l.hip.rotation.z = (j === 0 ? 1 : -1) * 0.12; l.knee.rotation.x = 0.3; });
      arms.forEach(arm => { arm.shoulder.rotation.x = -0.9 + Math.sin(t * 0.8 + fi) * 0.04; arm.shoulder.rotation.z = 0; arm.elbow.rotation.x = -0.7; });
      body.position.y = 0;
    }
  }
  function setRest(at) {
    rest = at ? { x: at.x, z: at.z } : null;
    sleepers.length = 0;
    if (!rest) figures.forEach(f => { f.userData.body.position.y = 0; });
    layout(false);
  }
  function restTick() {
    sleepers.length = 0;
    layout(false);
  }

  function move(dx, dz, dt, running = false) {
    const oldX = leader.position.x, oldZ = leader.position.z;
    const length = Math.hypot(dx, dz);
    const distanceLimit = Math.min(length, 512);
    const steps = Math.max(1, Math.ceil(distanceLimit));
    const sx = length ? dx / length * distanceLimit / steps : 0;
    const sz = length ? dz / length * distanceLimit / steps : 0;
    for (let i = 0; i < steps; i++) {
      let nx = leader.position.x + sx, nz = leader.position.z + sz;
      if (resolver && alt < WALL_CLEAR) ({ x: nx, z: nz } = resolver(nx, nz, leader.position.x, leader.position.z));
      // The mountain cannot be climbed and the open sea is too deep to swim far; lakes and shallows can be crossed.
      if (alt <= 1 && (world.isBlocked(nx, nz) || world.heightAt(nx, nz) <= world.waterLevel - 12)) break;
      if (nx === leader.position.x && nz === leader.position.z) break;
      leader.position.x = nx;
      leader.position.z = nz;
    }
    leader.position.y = ground(leader.position.x, leader.position.z) + alt;

    // Turn smoothly toward the direction of travel so the rows swing round like a column.
    let diff = Math.atan2(dx, dz) - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    heading += diff * Math.min(1, dt * 6);

    const distance = Math.hypot(leader.position.x - oldX, leader.position.z - oldZ);
    const moving = distance > 1e-6;
    runAmount += ((moving && running ? 1 : 0) - runAmount) * (1 - Math.exp(-8 * dt));
    walk += distance * (Math.PI * 2 / (2.4 + 0.8 * runAmount));
    figures.forEach((fig, i) => {
      strides[i] = (strides[i] + distance / strideLength(fig.scale.y, runAmount)) % 1;
    });
    walkAmount += ((moving ? 1 : 0) - walkAmount) * (1 - Math.exp(-8 * dt));
    layout(moving, dt);
  }

  function idle(dt) {
    leader.position.y = ground(leader.position.x, leader.position.z) + alt;
    walkAmount *= Math.exp(-8 * (dt ?? 0));
    runAmount *= Math.exp(-8 * (dt ?? 0));
    layout(false, dt);
  }

  layout(false);
  function setDead(flags) {
    figures.forEach((_, i) => { dead[i] = !!flags[i]; });
  }

  // Who owns a horse. Riding is switched off while fighting, in dungeons and at chests, where the party is on foot.
  function setMounted(flags) {
    figures.forEach((_, i) => { mounted[i] = !!flags[i]; });
    layout(false);
  }
  function setRiding(on, park = false) {
    if (riding === on) return;
    riding = on;
    figures.forEach((fig, i) => {
      // a dismounted horse waits where it was left
      parked[i] = !on && park && !dead[i] && (parked[i] || !!mounts[i]?.visible);
      if (reins[i]) reins[i].tack.visible = false;
      if (mounts[i]) mounts[i].visible = parked[i] && parkedShown;
      fig.userData.legs.forEach(l => { l.hip.rotation.z = 0; l.knee.rotation.z = 0; });
    });
    layout(false, 0);
  }
  const riders = () => figures.map((_, i) => riding && mounted[i] && !dead[i]);

  function setParkedShown(on) {
    if (parkedShown === on) return;
    parkedShown = on;
    figures.forEach((_, i) => { if (mounts[i] && !riding) mounts[i].visible = parked[i] && on; });
  }
  // Leave the horses waiting at a spot (outside the dungeon entrance).
  function parkAt(x, z) {
    let n = 0;
    figures.forEach((_, i) => {
      if (!mounted[i] || dead[i]) return;
      const h = ensureMount(i);
      const a = n++ * 1.1;
      const hx = x + Math.cos(a) * 2.2, hz = z + Math.sin(a) * 2.2;
      h.position.set(hx, ground(hx, hz), hz);
      h.rotation.y = a;
      parked[i] = true;
      h.visible = !riding && parkedShown;
    });
  }
  const horsesNear = maxDist => figures.every((_, i) => !parked[i] || !mounts[i]
    || Math.hypot(mounts[i].position.x - leader.position.x, mounts[i].position.z - leader.position.z) <= maxDist);
  const hasHorses = () => figures.some((_, i) => mounted[i] && !dead[i]);

  function teleport(x, z, h) {
    leader.position.set(x, ground(x, z), z);
    heading = h;
    layout(false);
  }

  // Collision: the city walls outdoors, replaced by the dungeon walls underground.
  const setResolver = fn => { resolver = fn ?? (opts.city ? (x, z) => opts.city.resolve(x, z) : null); };

  return { group, leader, figures, setNameTags, setSelected, move, idle, setDead, setMounted, setRiding, riders, teleport, setResolver, dead, setParkedShown, parkAt, setAltitude, horsesNear, hasHorses, setRest, restTick, sleepers };
}
