// The people of Mythgar: guards at the gate and patrolling the city wall (led by a guard captain), and villagers who
// wander the streets, stand around talking, or sit outside the tavern drinking beer. They are decoration only.
import { buildFigure } from './figure.js';
import { makeKit } from './gear.js';
import { CITY } from './citylayout.js';

const GROUND = CITY.height + 0.1;
const SEAT = 0.5;   // height of a bench seat

export function createNpcs(T, scene, city) {
  const group = new T.Group();
  scene.add(group);
  const kit = makeKit(T);
  const { wood, steel, add } = kit;
  const npcs = [];
  let seq = 0;

  const make = (info) => {
    const fig = buildFigure(T, info, seq++);
    fig.userData.npcInfo = info;
    fig.rotation.order = 'YXZ';
    group.add(fig);
    return fig;
  };

  const mugMesh = () => {
    const g = new T.Group();
    add(g, new T.CylinderGeometry(0.055, 0.05, 0.13, 10), wood(0x8a5a2a), 0, 0, 0);
    add(g, new T.CylinderGeometry(0.052, 0.052, 0.02, 10), new T.MeshStandardMaterial({ color: 0xf4f0e0 }), 0, 0.07, 0);
    const h = add(g, new T.TorusGeometry(0.04, 0.01, 6, 10, Math.PI), steel(0x777777), 0.06, 0, 0);
    h.rotation.z = -Math.PI / 2;
    return g;
  };
  const holdMug = (fig) => {
    const hand = fig.userData.weaponArm?.hand;
    if (!hand) return;
    const m = mugMesh();
    m.position.set(0, -0.05, 0.07);
    hand.add(m);
  };

  const label = (fig, text) => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(20,10,10,0.7)';
    c.fillRect(0, 8, 256, 48);
    c.fillStyle = '#f0d060';
    c.font = 'bold 28px sans-serif';
    c.textAlign = 'center';
    c.fillText(text, 128, 43);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true }));
    s.scale.set(1.6, 0.4, 1);
    s.position.y = 2.35;
    fig.add(s);
  };

  const guardInfo = (name, extra = {}) => ({
    name, class: 'Fighter', race: 'Human', gender: 'Male',
    equipment: { body: 'Chain Mail', head: 'Plate Helm', mainHand: 'Spear', shield: true }, ...extra
  });
  const folk = (name, cls, race, gender, body = 'Tunic') => ({ name, class: cls, race, gender, equipment: { body } });

  const place = (n, x, z, y = GROUND) => { n.x = x; n.z = z; n.y = y; n.fig.position.set(x, y, z); };
  const add_ = (n) => { n.amt = 0; n.phase = Math.random() * 6; n.wait = 0; n.heading = n.heading ?? 0; n.seed = Math.random() * 100; n.fig.userData.npc = n; npcs.push(n); return n; };

  // ---- guards at the gate: two inside, two outside, spears grounded, facing the road -----------------------------
  const gz = CITY.wall - 2;
  for (const [x, z, heading, name] of [
    [-4.8, gz - 5, Math.PI, 'Gate Guard'], [4.8, gz - 5, Math.PI, 'Gate Guard'],
    [-4.8, gz + 5, 0, 'Gate Guard'], [4.8, gz + 5, 0, 'Gate Guard']
  ]) {
    const n = add_({ kind: 'stand', fig: make(guardInfo(name + ' ' + seq)), heading, sway: 0.03 });
    place(n, x, z);
    city.addBlocker(x, z, 0.5);
  }

  // ---- patrolling the wall: pacing a stretch of the walkway, with a captain on the longest one -------------------
  const walk = city.walkway;
  const inset = 5;
  const patrol = (seg, name, boss, fromEnd) => {
    const len = Math.hypot(seg.x1 - seg.x0, seg.z1 - seg.z0) || 1;
    const ux = (seg.x1 - seg.x0) / len, uz = (seg.z1 - seg.z0) / len;
    const a = [seg.x0 + ux * inset, seg.z0 + uz * inset], b = [seg.x1 - ux * inset, seg.z1 - uz * inset];
    const info = boss
      ? { name, class: 'Paladin', race: 'Human', gender: 'Male', heightScale: 1.1, widthScale: 1.1,
          equipment: { body: 'Plate Mail', head: 'Plate Helm', mainHand: 'Long Sword', shield: true } }
      : guardInfo(name);
    const n = add_({ kind: 'patrol', fig: make(info), pts: fromEnd ? [b, a] : [a, b], idx: 1, speed: boss ? 1.0 : 1.3, boss, onWall: true });
    place(n, n.pts[0][0], n.pts[0][1], city.walkY);
    if (boss) label(n.fig, 'Guard Captain');
    return n;
  };
  walk.forEach((seg, i) => patrol(seg, 'Wall Guard ' + (i + 1), i === walk.length - 1, false));
  patrol(walk[0], 'Wall Guard N2', false, true);
  patrol(walk[2], 'Wall Guard E2', false, true);

  // ---- outside the tavern: tables, benches, drinkers and a barmaid ----------------------------------------------
  const tableAt = (cx, cz) => {
    const g = new T.Group();
    g.position.set(cx, GROUND, cz);
    group.add(g);
    add(g, new T.BoxGeometry(3.2, 0.12, 1.3), wood(0x6a4526), 0, 0.85, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new T.BoxGeometry(0.12, 0.85, 0.12), wood(0x4a3220), sx * 1.4, 0.42, sz * 0.5);
    for (const sz of [-1, 1]) {
      add(g, new T.BoxGeometry(3.0, 0.1, 0.45), wood(0x5a3a1e), 0, SEAT - 0.05, sz * 1.25);
      for (const sx of [-1, 1]) add(g, new T.BoxGeometry(0.1, SEAT - 0.1, 0.4), wood(0x4a3220), sx * 1.3, (SEAT - 0.1) / 2, sz * 1.25);
    }
    for (const x of [-0.9, 0.2, 1.0]) {
      const m = mugMesh();
      m.position.set(x, 0.98, (x * 7) % 0.4);
      g.add(m);
    }
    city.addBlocker(cx, cz, 1.9);
  };
  tableAt(17, -6.5);
  tableAt(17, 6.5);
  {
    const barrel = (x, z) => {
      add(group, new T.CylinderGeometry(0.55, 0.5, 1.1, 14), wood(0x6a4526), x, GROUND + 0.55, z);
      for (const y of [0.25, 0.85]) add(group, new T.TorusGeometry(0.54, 0.04, 6, 16), steel(0x555555), x, GROUND + y, z).rotation.x = Math.PI / 2;
      city.addBlocker(x, z, 0.7);
    };
    barrel(20.8, -3.2); barrel(20.8, 3.2);
  }
  const drinkers = [
    ['Old Bram', 'Fighter', 'Human', 'Male', 15.8, -7.75, 0],
    ['Dwalin', 'Monk', 'Dwarf', 'Male', 18.2, -5.25, Math.PI],
    ['Tilda', 'Bard', 'Human', 'Female', 15.8, 5.25, 0],
    ['Pip', 'Thief', 'Halfling', 'Male', 18.2, 7.75, Math.PI]
  ];
  drinkers.forEach(([name, cls, race, gender, x, z, heading]) => {
    const fig = make(folk(name, cls, race, gender));
    holdMug(fig);
    const n = add_({ kind: 'sit', fig, heading, drink: 3 + Math.random() * 4 });
    place(n, x, z, GROUND + SEAT - 0.93 * fig.scale.y);
    fig.rotation.y = heading;
  });
  {
    const fig = make(folk('Marta the Barmaid', 'Cleric', 'Human', 'Female'));
    holdMug(fig);
    const pts = [[20.4, 0], [17, -4.2], [20.4, 0], [17, 4.2]];
    const n = add_({ kind: 'serve', fig, pts, idx: 1, speed: 1.1 });
    place(n, pts[0][0], pts[0][1]);
  }

  // ---- villagers standing around chatting -------------------------------------------------------------------------
  const chat = (name, cls, race, gender, x, z, face) => {
    const n = add_({ kind: 'stand', fig: make(folk(name, cls, race, gender)), heading: face, sway: 0.08, talk: true });
    place(n, x, z);
    city.addBlocker(x, z, 0.5);
  };
  chat('Gerta', 'Cleric', 'Human', 'Female', 4.2, -9, Math.PI / 2 + 0.5);
  chat('Hob', 'Fighter', 'Human', 'Male', 2.9, -9.4, -Math.PI / 2 - 0.5);
  chat('Edda', 'Bard', 'Elf', 'Female', -3.6, 22, Math.PI / 2 - 0.3);
  chat('Rolf', 'Monk', 'Human', 'Male', -2.2, 22.4, -Math.PI / 2 + 0.3);

  // ---- villagers wandering the two main streets ---------------------------------------------------------------------
  const wander = (name, cls, race, gender, axis, lane, at) => {
    const n = add_({ kind: 'wander', fig: make(folk(name, cls, race, gender)), axis, lane, speed: 0.9 + Math.random() * 0.4 });
    const p = axis === 'z' ? [lane, at] : [at, lane];
    place(n, p[0], p[1]);
    n.tx = p[0]; n.tz = p[1];
    n.wait = Math.random() * 3;
  };
  wander('Anselm', 'Fighter', 'Human', 'Male', 'z', 3.3, 30);
  wander('Wenna', 'Cleric', 'Human', 'Female', 'z', -3.3, 10);
  wander('Torvin', 'Monk', 'Dwarf', 'Male', 'x', 3.2, -30);
  wander('Lysa', 'Bard', 'HalfElf', 'Female', 'x', -3.2, -10);

  const nextWander = (n) => {
    const t = n.axis === 'z' ? -14 + Math.random() * 62 : -48 + Math.random() * 64;
    n.tx = n.axis === 'z' ? n.lane : t;
    n.tz = n.axis === 'z' ? t : n.lane;
  };

  const lerpAngle = (a, b, k) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
    return a + d * Math.min(1, k);
  };

  // Rotation about x: negative swings a hanging limb forward, positive swings it back.
  function pose(fig, phase, amt) {
    const { legs, arms, body, armed } = fig.userData;
    const swing = armed ? 0.2 : 0.5;
    legs.forEach((leg, i) => {
      const p = phase + i * Math.PI;
      leg.hip.rotation.x = -Math.sin(p) * 0.55 * amt;
      leg.knee.rotation.x = Math.max(0, Math.cos(p)) * 0.85 * amt;
    });
    arms.forEach((arm, i) => {
      const p = phase + (1 - i) * Math.PI;
      arm.shoulder.rotation.x = -Math.sin(p) * swing * amt;
      arm.elbow.rotation.x = -0.15 - Math.max(0, Math.sin(p)) * 0.5 * amt;
    });
    body.position.y = Math.abs(Math.cos(phase)) * 0.035 * amt;
  }

  // Walks toward (tx, tz); returns true on arrival.
  function walkTo(n, tx, tz, dt) {
    const dx = tx - n.x, dz = tz - n.z, dist = Math.hypot(dx, dz);
    if (dist < 0.15) return true;
    const s = Math.min(dist, n.speed * dt);
    n.x += (dx / dist) * s; n.z += (dz / dist) * s;
    n.heading = lerpAngle(n.heading, Math.atan2(dx, dz), dt * 6);
    n.phase += dt * 7 * n.speed;
    n.amt = Math.min(1, n.amt + dt * 5);
    return false;
  }

  function sitPose(fig, n, t) {
    const { legs, arms, body } = fig.userData;
    legs.forEach(l => { l.hip.rotation.x = -1.5; l.knee.rotation.x = 1.5; });
    body.position.y = 0;
    const drinking = n.drink > 0 && n.drink < 1.4;
    arms.forEach((arm, i) => {
      if (i === 0) {
        arm.shoulder.rotation.x = drinking ? -1.1 : -0.55;
        arm.elbow.rotation.x = drinking ? -1.9 : -1.0;
      } else {
        arm.shoulder.rotation.x = -0.5;
        arm.elbow.rotation.x = -0.9;
      }
    });
    body.rotation.y = Math.sin(t * 0.6 + n.seed) * 0.06;
  }

  function update(dt, partyPos, t) {
    for (const n of npcs) {
      const fig = n.fig;
      if (Math.hypot(n.x - partyPos.x, n.z - partyPos.z) > 160) { fig.visible = false; continue; }
      fig.visible = true;
      const { arms, legs, body } = fig.userData;
      if (n.kind === 'sit') {
        n.drink -= dt;
        if (n.drink < 0) n.drink = 4 + Math.random() * 5;
        sitPose(fig, n, t);
        fig.userData.animateSecondary(dt, 0, n.phase);
        continue;
      }
      if (n.wait > 0) {
        n.wait -= dt;
        n.amt = Math.max(0, n.amt - dt * 5);
      } else if (n.kind === 'patrol' || n.kind === 'serve') {
        const p = n.pts[n.idx];
        if (walkTo(n, p[0], p[1], dt)) {
          n.idx = (n.idx + 1) % n.pts.length;
          n.wait = n.kind === 'serve' ? 3 : n.boss ? 3 : 1.2;
        }
      } else if (n.kind === 'wander') {
        if (walkTo(n, n.tx, n.tz, dt)) { n.wait = 2 + Math.random() * 5; nextWander(n); }
      }
      if (n.kind === 'stand') n.amt = 0;
      pose(fig, n.phase, n.amt);
      fig.userData.animateSecondary(dt, n.amt, n.phase);
      if (n.amt < 0.05) {
        // standing still: a slight sway, and chatting villagers gesture now and then
        body.rotation.y = Math.sin(t * 0.5 + n.seed) * (n.sway ?? 0.05);
        if (n.talk && Math.sin(t * 0.9 + n.seed) > 0.55) {
          arms[0].shoulder.rotation.x = -0.7 + Math.sin(t * 6) * 0.15;
          arms[0].elbow.rotation.x = -1.2;
        }
        if (n.kind === 'serve') { arms[0].shoulder.rotation.x = -0.8; arms[0].elbow.rotation.x = -0.9; }
      } else body.rotation.y = 0;
      if (n.kind === 'serve' && n.amt >= 0.05) { arms[0].shoulder.rotation.x = -0.8; arms[0].elbow.rotation.x = -0.9; }
      legs.forEach(l => { l.hip.rotation.z = 0; });
      fig.position.set(n.x, n.y ?? GROUND, n.z);
      fig.rotation.y = n.heading;
    }
  }

  // ---- talking: clicking an NPC opens a dialog with a few lines that fit who they are ---------------------------------
  const LINES = {
    guard: ['Halt, traveller. Mythgar is under the watch of the Crown. Mind your manners and you will have no trouble.',
      'Bandits and worse lurk beyond the wall at night. Do not stray far from the road after dark.',
      'The dungeon to the north has swallowed many brave souls. Few return with their purses full.',
      'If you need healing or supplies, the temple and the shops are inside the walls. Look for the signs.'],
    captain: ['I am Captain of the Guard. Nothing passes these walls without my knowing.',
      'We have doubled the patrols since the strange lights over the hills. Keep your blade sharp.',
      'Brave adventurers are welcome here, but trouble-makers will meet my sword.'],
    drinker: ['Pull up a bench! The ale here is the best this side of the mountains.',
      'I once saw a dragon over the northern ridge. Or maybe it was my fifth mug talking.',
      'Careful in the dungeon. The deeper you go, the less friendly it gets.'],
    barmaid: ['Welcome! Can I bring you a mug? Only a copper.', 'Mind the tables, I am carrying a full tray!'],
    Cleric: ['The gods watch over Mythgar, but they also help those who help themselves.', 'The temple can mend your wounds, for a donation.'],
    Fighter: ['A good sword and a better shield: that is all a person needs.', 'I hear the guards are looking for able hands.'],
    Monk: ['Calm mind, steady hand. That is how I walk these streets in peace.', 'Discipline is the finest weapon.'],
    Bard: ['I know a song about every hero who ever entered the dungeon. Most of them are sad ones.', 'Look up at night: the sky here is full of wonders.'],
    Thief: ['Keep a hand on your purse. Not that I would ever... you know.', 'Shh. Not so loud.'],
    folk: ['Good day to you, traveller.', 'Fine weather, if the clouds hold.', 'Mythgar is a safe city. Mostly.']
  };
  function talk(fig) {
    const n = fig.userData.npc;
    if (!n) return null;
    const info = fig.userData.npcInfo ?? {};
    const name = (info.name ?? 'Villager').replace(/ \d+$/, '');
    let pool, title;
    if (n.boss) { pool = LINES.captain; title = 'Guard Captain'; }
    else if (/Guard/.test(name)) { pool = LINES.guard; title = 'City Guard'; }
    else if (n.kind === 'serve') { pool = LINES.barmaid; title = 'Barmaid'; }
    else if (n.kind === 'sit') { pool = LINES.drinker; title = 'Patron'; }
    else { pool = LINES[info.class] ?? LINES.folk; title = `${info.race ?? 'Human'} ${info.class ?? 'Villager'}`; }
    n.wait = Math.max(n.wait, 8);
    return { name, title, line: pool[Math.floor(Math.random() * pool.length)], lines: pool };
  }
  function pick(raycaster) {
    const hit = raycaster.intersectObject(group, true).find(h => h.object.isMesh);
    if (!hit) return null;
    for (let o = hit.object; o; o = o.parent) if (o.userData?.npc) return { fig: o, distance: hit.distance };
    return null;
  }

  return { group, update, pick, talk, setVisible: on => { group.visible = on; } };
}
