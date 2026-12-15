import { buildFigure } from './figure.js';
import { createCreature } from './creatures.js';
import { CITY } from './citylayout.js';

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

  // Rotation about x: negative swings a hanging limb forward, positive swings it back.
  function pose(fig, phase, amount, run, dt) {
    const { legs, arms, body, armed } = fig.userData;
    const armSwing = armed ? 0.25 + 0.12 * run : 0.55 + 0.35 * run;
    const blend = dt === undefined ? 1 : 1 - Math.exp(-12 * dt);
    const toward = (current, target) => current + (target - current) * blend;
    const scale = fig.scale.y, forwardX = Math.sin(heading), forwardZ = Math.cos(heading);
    const footPoint = (leg, hip, knee) => {
      const side = leg.hip.position.x * scale;
      const reach = (-Math.sin(hip) * 0.46 - Math.sin(hip + knee) * 0.47) * scale;
      return { x: fig.position.x + Math.cos(heading) * side + forwardX * reach,
        z: fig.position.z - Math.sin(heading) * side + forwardZ * reach };
    };
    legs.forEach((leg, i) => {
      const p = phase + i * Math.PI;
      let hip = -Math.sin(p) * (0.55 + 0.3 * run) * amount;
      let knee = Math.max(0, Math.cos(p)) * (0.85 + 0.4 * run) * amount;
      const foot = footPoint(leg, hip, knee);
      const planted = 1 - amount * Math.max(0, Math.cos(p));
      const rise = Math.max(-0.12, Math.min(0.12, (ground(foot.x, foot.z) - ground(fig.position.x, fig.position.z)) / scale)) * planted;
      if (Math.abs(rise) > 0.0001) {
        const down = Math.cos(hip) * 0.46 + Math.cos(hip + knee) * 0.47 - rise;
        const ahead = -Math.sin(hip) * 0.46 - Math.sin(hip + knee) * 0.47;
        const length = Math.max(0.011, Math.min(0.93, Math.hypot(down, ahead)));
        knee = Math.acos(Math.max(-1, Math.min(1, (length * length - 0.46 ** 2 - 0.47 ** 2) / (2 * 0.46 * 0.47))));
        hip = Math.atan2(-ahead, down) - Math.atan2(0.47 * Math.sin(knee), 0.46 + 0.47 * Math.cos(knee));
      }
      leg.hip.rotation.x = toward(leg.hip.rotation.x, hip);
      leg.knee.rotation.x = toward(leg.knee.rotation.x, knee);
    });
    arms.forEach((arm, i) => {
      const p = phase + (1 - i) * Math.PI;   // arm opposes the leg on its own side
      arm.shoulder.rotation.x = toward(arm.shoulder.rotation.x, -Math.sin(p) * armSwing * amount);
      arm.elbow.rotation.x = toward(arm.elbow.rotation.x, -0.15 - run * 0.5 * amount - Math.max(0, Math.sin(p)) * 0.5 * amount);
    });
    fig.rotation.x = 0.14 * run * amount;
    body.position.y = toward(body.position.y, Math.abs(Math.cos(phase)) * (0.035 + 0.055 * run) * amount);
    body.rotation.y = toward(body.rotation.y, Math.sin(phase) * 0.05 * amount);
    const sample = 0.12 * scale;
    legs.forEach((leg, i) => {
      const foot = footPoint(leg, leg.hip.rotation.x, leg.knee.rotation.x);
      const slope = -Math.atan2(ground(foot.x + forwardX * sample, foot.z + forwardZ * sample) - ground(foot.x - forwardX * sample, foot.z - forwardZ * sample), 2 * sample);
      const planted = 1 - amount * Math.max(0, Math.cos(phase + i * Math.PI));
      const angle = Math.max(-0.65, Math.min(0.65, slope - leg.hip.rotation.x - leg.knee.rotation.x)) * planted;
      leg.boot.rotation.x = toward(leg.boot.rotation.x, angle);
    });
  }

  const mounted = figures.map(() => false);
  const mounts = figures.map(() => null);
  const parked = figures.map(() => false);
  let parkedShown = true;
  let riding = true;
  const SEAT_Y = 1.45;   // where a rider's pelvis sits over the ground when on a horse (horse scale 1)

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
    fig.position.y += SEAT_Y - 0.93 * fig.scale.y + bob;
    fig.position.x -= Math.sin(heading) * 0.1;   // seated just behind the withers
    fig.position.z -= Math.cos(heading) * 0.1;
    const { legs, arms } = fig.userData;
    legs.forEach((leg, j) => {
      // astride: thighs splay out over the horse's flanks, shins hang straight down with the boots (feet) beside the belly
      const out = j === 0 ? -1 : 1;
      leg.hip.rotation.x = -0.7;
      leg.hip.rotation.z = out * 0.15;
      leg.knee.rotation.x = 1.9;
      leg.knee.rotation.z = -out * 0.15;
      leg.boot.rotation.x = 0;
    });
    arms.forEach(arm => { arm.shoulder.rotation.x = -0.5; arm.elbow.rotation.x = -0.7; });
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
        pose(fig, walk + k * 0.9, walkAmount, runAmount, dt);
      }
      fig.userData.animateSecondary(dt ?? 0, alt > 0.05 || isRiding(fi) ? (moving ? 1 : 0) : walkAmount, walk + k * 0.9);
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
