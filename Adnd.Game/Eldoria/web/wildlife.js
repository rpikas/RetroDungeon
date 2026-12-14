// Harmless decoration: squirrels, rabbits, hedgehogs, frogs, small birds and big birds around the party.
// They cannot be interacted with and have no effect on the game; they only make the countryside feel alive.
import { inLakeArea, mountainRise } from './landmarks.js';
import { CITY } from './citylayout.js';

export function createWildlife(THREE, scene, world) {
  const group = new THREE.Group();
  scene.add(group);

  const mats = new Map();
  const mat = (hex, rough = 0.9) => {
    const key = hex + ':' + rough;
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness: rough, flatShading: true }));
    return mats.get(key);
  };
  const ball = (r, hex, sx = 1, sy = 1, sz = 1, seg = 8) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2)), mat(hex));
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    return m;
  };
  const eyes = (parent, x, y, z, r = 0.012) => {
    for (const s of [-1, 1]) { const e = ball(r, 0x080808, 1, 1, 1, 5); e.position.set(x * s, y, z); e.castShadow = false; parent.add(e); }
  };

  // ---- models; each faces +z with its feet on y = 0 ----
  function squirrel() {
    const g = new THREE.Group();
    const fur = [0x9a5a2a, 0x7a4a2a, 0x8b8b8b][Math.floor(Math.random() * 3)];
    const body = ball(0.07, fur, 0.85, 0.9, 1.5); body.position.set(0, 0.12, 0); body.rotation.x = -0.35;
    const head = ball(0.05, fur); head.position.set(0, 0.2, 0.1);
    const snout = ball(0.025, 0xe8d8c0, 1, 0.9, 1.2, 6); snout.position.set(0, 0.185, 0.145);
    const tail = ball(0.06, fur, 0.7, 2.2, 0.8); tail.position.set(0, 0.26, -0.1); tail.rotation.x = -0.4;
    const tailTip = ball(0.045, 0xd8c4a0, 0.7, 1.6, 0.7); tailTip.position.set(0, 0.17, 0); tail.add(tailTip);
    g.add(body, head, snout, tail, ...[-1, 1].map(s => { const e = ball(0.014, fur, 0.6, 1.6, 0.6, 5); e.position.set(0.03 * s, 0.25, 0.09); return e; }));
    eyes(g, 0.03, 0.21, 0.135);
    const legs = [];
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const l = ball(0.025, fur, 0.7, 1.4, 1.3, 5); l.position.set(0.04 * x, 0.03, 0.06 * z); g.add(l); legs.push(l);
    }
    g.userData = { kind: 'squirrel', body, tail, legs, speed: 4.2, hop: 0.08 };
    return g;
  }
  function rabbit() {
    const g = new THREE.Group();
    const fur = [0x9a8468, 0xb8a888, 0x6e5a46][Math.floor(Math.random() * 3)];
    const body = ball(0.1, fur, 0.9, 0.9, 1.35); body.position.set(0, 0.12, 0);
    const head = ball(0.065, fur); head.position.set(0, 0.21, 0.13);
    const tail = ball(0.03, 0xffffff, 1, 1, 1, 6); tail.position.set(0, 0.15, -0.14);
    g.add(body, head, tail);
    for (const s of [-1, 1]) {
      const ear = ball(0.02, fur, 0.7, 3.4, 0.5, 6); ear.position.set(0.03 * s, 0.31, 0.11); ear.rotation.z = -0.15 * s; g.add(ear);
    }
    eyes(g, 0.04, 0.225, 0.18, 0.012);
    const legs = [];
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const l = ball(0.03, fur, 0.7, 1.2, 1.6, 5); l.position.set(0.06 * x, 0.03, 0.08 * z); g.add(l); legs.push(l);
    }
    g.userData = { kind: 'rabbit', body, tail, legs, speed: 5, hop: 0.16 };
    return g;
  }
  function hedgehog() {
    const g = new THREE.Group();
    const body = ball(0.1, 0x4a3a2a, 1, 0.75, 1.3, 7); body.position.set(0, 0.08, 0);
    const spikes = ball(0.105, 0x2e241a, 1, 0.8, 1.3, 6); spikes.position.set(0, 0.095, -0.01); spikes.scale.multiplyScalar(1.05);
    const head = ball(0.045, 0xc8a878, 0.9, 0.9, 1.3); head.position.set(0, 0.06, 0.14);
    g.add(body, spikes, head);
    eyes(g, 0.02, 0.075, 0.175, 0.008);
    g.userData = { kind: 'hedgehog', body, legs: [], speed: 0.9, hop: 0.012 };
    return g;
  }
  function frog() {
    const g = new THREE.Group();
    const skin = [0x4f8a32, 0x6a9a3a][Math.floor(Math.random() * 2)];
    const body = ball(0.05, skin, 1, 0.75, 1.3, 7); body.position.set(0, 0.04, 0);
    g.add(body);
    for (const s of [-1, 1]) {
      const eye = ball(0.016, 0xe8e060, 1, 1, 1, 5); eye.position.set(0.025 * s, 0.085, 0.04); g.add(eye);
      const leg = ball(0.025, skin, 0.7, 0.8, 1.8, 5); leg.position.set(0.05 * s, 0.025, -0.03); g.add(leg);
    }
    g.userData = { kind: 'frog', body, legs: [], speed: 2.2, hop: 0.12 };
    return g;
  }

  function bird(scale, body, belly, wingHex, tailLen = 1) {
    const g = new THREE.Group();
    const inner = new THREE.Group(); g.add(inner);
    const torso = ball(0.1 * scale, body, 0.8, 0.8, 1.5); torso.position.set(0, 0, 0);
    const chest = ball(0.085 * scale, belly, 0.85, 0.8, 1.2); chest.position.set(0, -0.025 * scale, 0.025 * scale);
    const head = ball(0.065 * scale, body); head.position.set(0, 0.06 * scale, 0.14 * scale);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022 * scale, 0.07 * scale, 5), mat(scale > 3 ? 0xd8a838 : 0xd09030));
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.05 * scale, 0.2 * scale);
    const tail = ball(0.05 * scale, wingHex, 0.6, 0.18, 2.2 * tailLen); tail.position.set(0, 0, -0.17 * scale);
    inner.add(torso, chest, head, beak, tail);
    for (const s of [-1, 1]) {
      const e = ball(0.012 * scale, 0x080808, 1, 1, 1, 5); e.position.set(0.04 * s * scale, 0.075 * scale, 0.185 * scale); e.castShadow = false; inner.add(e);
    }
    const wings = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(0.07 * s * scale, 0.03 * scale, 0.02 * scale);
      const w = ball(0.16 * scale, wingHex, 1, 0.12, 0.55); w.position.x = 0.14 * s * scale;
      pivot.add(w); inner.add(pivot); wings.push({ pivot, s });
    }
    g.userData = { kind: 'bird', inner, wings };
    return g;
  }
  const sparrow = () => bird(1, [0x8a6a48, 0x7a5a3a, 0xa08060][Math.floor(Math.random() * 3)], 0xe8dcc0, 0x6a4a30, 0.9);
  const songbird = () => { const c = [[0x3a6ad0, 0xf0d890], [0xd04a3a, 0xe8a080], [0xe0c030, 0xf0e090]][Math.floor(Math.random() * 3)]; return bird(1.1, c[0], c[1], c[0], 1); };
  const crow = () => bird(2.4, 0x1c1c22, 0x2a2a32, 0x16161c, 1.1);
  const eagle = () => bird(4.2, 0x5a3e24, 0xe8dcc8, 0x4a3220, 0.9);

  // ---- behaviour ----
  const critters = [];
  const player = new THREE.Vector3();
  const rand = (a, b) => a + Math.random() * (b - a);
  const insideCity = (x, z) => (Math.abs(x - CITY.x) < CITY.wall + 4 && Math.abs(z - CITY.z) < CITY.wall + 4) || inLakeArea(x, z) || mountainRise(x, z) > 2;
  const ground = (x, z) => world.heightAt(x, z);
  const dry = (x, z) => ground(x, z) > world.waterLevel + 0.5 && !insideCity(x, z);

  function pickSpot(minD, maxD, accept) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, d = rand(minD, maxD);
      const x = player.x + Math.cos(a) * d, z = player.z + Math.sin(a) * d;
      if (accept(x, z)) return { x, z };
    }
    return null;
  }

  function makeGround() {
    const pick = Math.random();
    const biomeOk = (b) => (x, z) => dry(x, z) && b.includes(world.biomeAt(x, z));
    let obj, accept;
    if (pick < 0.34) { obj = squirrel(); accept = biomeOk(['Forest', 'Meadow']); }
    else if (pick < 0.62) { obj = rabbit(); accept = biomeOk(['Meadow', 'Dry heath', 'Forest']); }
    else if (pick < 0.8) { obj = hedgehog(); accept = biomeOk(['Forest', 'Meadow']); }
    else { obj = frog(); accept = (x, z) => ground(x, z) > world.waterLevel - 0.2 && ground(x, z) < world.waterLevel + 1.6 && !insideCity(x, z); }
    const spot = pickSpot(12, 55, accept);
    if (!spot) return null;
    obj.position.set(spot.x, ground(spot.x, spot.z), spot.z);
    obj.rotation.y = Math.random() * 6.28;
    Object.assign(obj.userData, { mode: 'idle', timer: rand(0.5, 4), phase: Math.random() * 6, accept, vx: 0, vz: 0, hopT: 0 });
    return obj;
  }

  function tickGround(c, dt, time) {
    const u = c.userData;
    const dx = c.position.x - player.x, dz = c.position.z - player.z, d = Math.hypot(dx, dz);
    if (d < 6 && u.mode !== 'flee' && u.kind !== 'hedgehog') {
      u.mode = 'flee'; u.timer = rand(1.2, 2.2);
      const a = Math.atan2(dz, dx) + rand(-0.6, 0.6);
      u.vx = Math.cos(a); u.vz = Math.sin(a);
    }
    u.timer -= dt;
    if (u.mode === 'idle' && u.timer <= 0) {
      u.mode = 'wander'; u.timer = rand(0.8, 2.2);
      const a = Math.random() * 6.28; u.vx = Math.cos(a); u.vz = Math.sin(a);
    } else if (u.mode !== 'idle' && u.timer <= 0) {
      u.mode = 'idle'; u.timer = rand(1.5, 5);
    }
    let hop = 0;
    if (u.mode !== 'idle') {
      const sp = u.speed * (u.mode === 'flee' ? 1.5 : 0.6);
      const nx = c.position.x + u.vx * sp * dt, nz = c.position.z + u.vz * sp * dt;
      if (u.accept(nx, nz) || u.kind === 'frog' && ground(nx, nz) > world.waterLevel - 0.3) {
        c.position.x = nx; c.position.z = nz;
        const target = Math.atan2(u.vx, u.vz);
        let diff = target - c.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        c.rotation.y += diff * Math.min(1, dt * 10);
        u.hopT += dt * sp * 3.2;
        hop = Math.abs(Math.sin(u.hopT)) * u.hop;
      } else { u.timer = 0; u.mode = 'wander'; u.vx = -u.vx; u.vz = -u.vz; }
    } else if (u.kind === 'squirrel' || u.kind === 'rabbit') {
      // Sitting up and twitching.
      if (u.tail) u.tail.rotation.x = -0.4 + Math.sin(time * 3 + u.phase) * 0.12;
      u.body.rotation.x = -0.35 - 0.25 * (0.5 + 0.5 * Math.sin(time * 0.6 + u.phase));
    }
    if (u.mode !== 'idle' && u.body) u.body.rotation.x = u.kind === 'squirrel' ? -0.1 : 0;
    c.position.y = ground(c.position.x, c.position.z) + hop;
  }

  // Birds sit on the ground, flit to a new spot when startled, or circle overhead.
  function makeSmallBird() {
    const obj = Math.random() < 0.4 ? songbird() : sparrow();
    const spot = pickSpot(10, 50, dry);
    if (!spot) return null;
    obj.position.set(spot.x, ground(spot.x, spot.z) + 0.07, spot.z);
    obj.rotation.y = Math.random() * 6.28;
    Object.assign(obj.userData, { mode: 'perch', timer: rand(1, 6), phase: Math.random() * 6, fly: null });
    return obj;
  }
  function makeCrow() {
    const obj = crow();
    const spot = pickSpot(15, 50, () => true);
    obj.userData.mode = 'circle'; obj.userData.alt = rand(9, 16); obj.userData.r = rand(10, 18);
    obj.userData.a = Math.random() * 6.28; obj.userData.cx = spot.x; obj.userData.cz = spot.z;
    obj.userData.dir = Math.random() < 0.5 ? 1 : -1; obj.userData.spd = rand(0.35, 0.5); obj.userData.flap = true;
    obj.userData.phase = Math.random() * 6;
    return obj;
  }
  function makeEagle() {
    const obj = eagle();
    const spot = pickSpot(0, 40, () => true);
    obj.userData.mode = 'circle'; obj.userData.alt = rand(26, 42); obj.userData.r = rand(22, 36);
    obj.userData.a = Math.random() * 6.28; obj.userData.cx = spot.x; obj.userData.cz = spot.z;
    obj.userData.dir = Math.random() < 0.5 ? 1 : -1; obj.userData.spd = rand(0.14, 0.2); obj.userData.flap = false;
    obj.userData.phase = Math.random() * 6;
    return obj;
  }

  const flapWings = (u, amp, speed, time) => {
    const f = Math.sin(time * speed + u.phase) * amp;
    u.wings.forEach(w => { w.pivot.rotation.z = f * w.s * -1; });
  };
  const foldWings = (u) => u.wings.forEach(w => { w.pivot.rotation.z = w.s * -1.1; });

  function tickBird(c, dt, time) {
    const u = c.userData;
    if (u.mode === 'circle') {
      u.a += u.dir * u.spd * dt;
      // The circle drifts slowly after the party so the birds stay around.
      u.cx += (player.x - u.cx) * dt * 0.03; u.cz += (player.z - u.cz) * dt * 0.03;
      const x = u.cx + Math.cos(u.a) * u.r, z = u.cz + Math.sin(u.a) * u.r;
      const y = Math.max(ground(x, z) + 6, u.alt + Math.sin(time * 0.4 + u.phase) * 1.5);
      c.position.set(x, y, z);
      c.rotation.y = Math.atan2(-Math.sin(u.a) * u.dir, Math.cos(u.a) * u.dir);
      u.inner.rotation.z = -0.35 * u.dir;
      if (u.flap) flapWings(u, 0.7, 11, time);
      else flapWings(u, 0.18 + 0.1 * Math.max(0, Math.sin(time * 0.35 + u.phase)), 2.4, time);
      return;
    }
    const dx = c.position.x - player.x, dz = c.position.z - player.z, d = Math.hypot(dx, dz);
    u.timer -= dt;
    if (u.mode === 'perch') {
      foldWings(u);
      u.inner.rotation.z = 0;
      u.inner.position.y = 0;
      c.rotation.y += Math.sin(time * 0.7 + u.phase) * dt * 0.8;
      const hopping = Math.sin(time * 5 + u.phase * 3) > 0.96;
      c.position.y = ground(c.position.x, c.position.z) + 0.07 + (hopping ? 0.05 : 0);
      if (d < 7 || u.timer <= 0) {
        const dist = d < 7 ? rand(12, 22) : rand(4, 10);
        const a = d < 7 ? Math.atan2(dz, dx) + rand(-0.7, 0.7) : Math.random() * 6.28;
        const tx = c.position.x + Math.cos(a) * dist, tz = c.position.z + Math.sin(a) * dist;
        if (dry(tx, tz)) {
          u.mode = 'fly';
          u.fly = { sx: c.position.x, sz: c.position.z, tx, tz, t: 0, dur: dist / 5 + 0.6, peak: d < 7 ? rand(2.5, 5) : rand(0.8, 2) };
          u.timer = 0;
        } else u.timer = rand(1, 3);
      }
    } else if (u.mode === 'fly') {
      const f = u.fly;
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const x = f.sx + (f.tx - f.sx) * k, z = f.sz + (f.tz - f.sz) * k;
      c.position.set(x, ground(x, z) + 0.07 + Math.sin(k * Math.PI) * f.peak, z);
      c.rotation.y = Math.atan2(f.tx - f.sx, f.tz - f.sz);
      u.inner.rotation.z = 0;
      flapWings(u, 0.9, 30, time);
      if (k >= 1) { u.mode = 'perch'; u.timer = rand(2, 8); }
    }
  }

  // ---- population ----
  const GROUND = 12, SMALL = 12, CROWS = 3, EAGLES = 3;
  const wanted = { ground: GROUND, small: SMALL, crow: CROWS, eagle: EAGLES };
  const counts = { ground: 0, small: 0, crow: 0, eagle: 0 };
  const maker = { ground: makeGround, small: makeSmallBird, crow: makeCrow, eagle: makeEagle };

  function spawn(type) {
    const c = maker[type]();
    if (!c) return;
    c.userData.type = type;
    group.add(c);
    critters.push(c);
    counts[type]++;
  }
  function remove(i) {
    const c = critters[i];
    group.remove(c);
    counts[c.userData.type]--;
    critters.splice(i, 1);
  }

  let spawnTimer = 0, primed = false;
  function update(dt, p, time) {
    if (!group.visible) return;
    player.copy(p);
    if (!primed) {
      primed = true;
      for (const type of Object.keys(wanted)) for (let i = 0; i < wanted[type]; i++) spawn(type);
    }
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnTimer = 0.6;
      // Animals that fall too far behind are replaced by new ones near the party.
      for (let i = critters.length - 1; i >= 0; i--) {
        const c = critters[i];
        const far = Math.hypot(c.position.x - p.x, c.position.z - p.z) > (c.userData.type === 'eagle' ? 130 : 80);
        if (far) remove(i);
      }
      for (const type of Object.keys(wanted)) if (counts[type] < wanted[type]) spawn(type);
    }
    for (const c of critters) {
      if (c.userData.type === 'ground') tickGround(c, dt, time);
      else tickBird(c, dt, time);
    }
  }

  return { group, update, setVisible: on => { group.visible = on; }, get count() { return critters.length; } };
}
