// Eldoria models: people and humanoids. Each builder gets the creature context from creatures.js (see beasts.js) and returns a group
// that faces +z and stands on y = 0. classify(n) gets the lower-case monster name and returns a spec or null.
import { buildFigure, RACE_LOOK } from './figure.js';
import { smooth, spike, tapered } from './beasts.js';

export const builders = {};

// Extra figure races: the party figure pipeline reads skin, build and the ears/fiend/bigNose/longArms/tusks flags from here.
const RACES = {
  Medusa: { skin: 0x86a56c, height: 1.0, width: 0.95 },
  NightHag: { skin: 0x6c7a8e, height: 0.92, width: 0.9, ears: true, bigNose: true, fiend: true, bigHead: 1.25, longArms: 1.3 },
  Djinni: { skin: 0x7ea2c6, height: 1.12, width: 1.18 },
  Efreeti: { skin: 0xb8402a, height: 1.2, width: 1.32, ears: true, tusks: true, fiend: true },
  Rakshasa: { skin: 0xd8b088, height: 1.05, width: 1.05 }
};
for (const [k, v] of Object.entries(RACES)) RACE_LOOK[k] ??= v;

// Cloth over the real body mesh is turned into bare skin once the body has loaded (it arrives asynchronously).
function stripCloth(T, fig) {
  const { body } = fig.userData;
  let torso = null;
  const shells = [], joints = [];
  fig.traverse(o => {
    if (!o.isMesh) return;
    if (o.name === 'realBody' && o.material.customProgramCacheKey?.().startsWith('torsoskin')) torso = o;
    else if (o.name === 'realBodyShell') shells.push(o);
    else if (o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius === 0.06 && o.parent?.parent?.parent === body.parent) joints.push(o);
  });
  if (!torso) return false;
  const src = torso.material;
  torso.material = new T.MeshStandardMaterial({ map: src.map, color: src.color, roughness: 0.75, bumpMap: src.bumpMap, bumpScale: src.bumpScale });
  for (const sh of shells) {
    if (sh.parent === body) { sh.visible = false; continue; }
    Object.assign(sh.material, { map: src.map, bumpMap: src.bumpMap, bumpScale: src.bumpScale, roughness: 0.75, needsUpdate: true });
    sh.material.color.copy(src.color);
  }
  for (const j of joints) j.material = torso.material;
  return true;
}

// opts: bare (cloth becomes skin), noPack, hideLegs, hideHead, setup(fig), tick(t, s, fig)
function person(ctx, info, opts = {}) {
  const T = ctx.THREE;
  const fig = buildFigure(T, { name: opts.name ?? 'p', gender: 'Male', ...info }, 0);
  const g = new T.Group();
  g.add(fig);
  const { arms, legs, body, head } = fig.userData;
  if (opts.noPack) body.children.filter(c => c.position.z < -0.15 && c.position.y > 1.1 && c.position.y < 1.5).forEach(c => { c.visible = false; });
  if (opts.hideLegs) legs.forEach(l => { l.hip.visible = false; });
  opts.setup?.(fig, g);
  let stripped = !opts.bare;
  g.userData.tick = t => {
    const s = Math.sin(t * 1.8 + 1.3);
    if (!stripped) stripped = stripCloth(T, fig);
    if (opts.hideHead) head.children.forEach(c => { if (!c.userData.keep) c.visible = false; });
    body.position.y = s * 0.006;
    body.rotation.y = Math.sin(t * 0.7) * 0.04;
    body.rotation.x = opts.lean ?? 0;
    arms.forEach((arm, i) => {
      const p = opts.pose?.[i];
      arm.shoulder.rotation.x = (p?.x ?? 0) + Math.sin(t * 1.3 + i * 2) * 0.05;
      arm.shoulder.rotation.z = p?.z ?? 0;
      arm.elbow.rotation.x = (p?.e ?? -0.2) + s * 0.03;
    });
    legs.forEach(leg => { leg.hip.rotation.x = 0; leg.knee.rotation.x = 0; });
    opts.tick?.(t, s, fig);
  };
  return g;
}

// Children added after the figure is built are tagged so the real head mesh does not hide them when it loads.
const onHead = (head, ...objs) => { objs.forEach(o => { o.userData.part = 'mine'; o.userData.keep = true; }); head.add(...objs); };

const solid = (T, color, extra) => new T.MeshStandardMaterial({ color, roughness: 0.8, side: T.DoubleSide, ...extra });

function loincloth(ctx, body, color, r = 0.2, len = 0.32, y = 0.99) {
  const T = ctx.THREE;
  const cloth = new T.Mesh(new T.CylinderGeometry(r, r * 1.25, len, 28, 1, true), solid(T, color));
  cloth.position.y = y - len / 2;
  cloth.scale.z = 0.78;
  body.add(cloth);
  return cloth;
}

// A slanted ring that wraps the chest like a baldric.
function baldric(T, body, color, rx = 0.225, rz = 0.17) {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const a = i / 24 * Math.PI * 2, x = rx * Math.cos(a);
    return new T.Vector3(x, 1.28 - 1.05 * x, rz * Math.sin(a) * (a > Math.PI ? 0.9 : 1));
  });
  const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 48, 0.017, 6, true), solid(T, color));
  m.scale.set(1, 1, 1);
  body.add(m);
}

function headBand(T, head, color, y = 0.055) {
  const band = new T.Mesh(new T.TorusGeometry(0.121, 0.017, 8, 32), solid(T, color));
  band.position.set(0, y + 0.01, -0.012);
  band.rotation.x = Math.PI / 2 - 0.12;
  band.scale.x = 0.76;
  onHead(head, band);
}

function greaves(ctx, legs, color) {
  const T = ctx.THREE;
  for (const l of legs) {
    const m = new T.Mesh(new T.CylinderGeometry(0.056, 0.047, 0.32, 18), ctx.flat(color, { metalness: 0.6, roughness: 0.4 }));
    m.position.y = -0.22;
    l.knee.add(m);
  }
}

const SPECS = {
  noble: { kind: 'x_noble', size: 1.02 },
  buccaneer: { kind: 'x_buccaneer', size: 1 },
  tribesmen: { kind: 'x_tribesman', size: 1 },
  brownie: { kind: 'x_brownie', size: 0.78 },
  leprechaun: { kind: 'x_leprechaun', size: 0.8 },
  'titan (elder)': { kind: 'x_titan', size: 3.3, titan: 'elder' },
  'titan, lesser': { kind: 'x_titan', size: 2.9, titan: 'lesser' },
  'titan, minor': { kind: 'x_titan', size: 2.5, titan: 'minor' },
  werdna: { kind: 'x_werdna', size: 1.1 },
  medusa: { kind: 'x_medusa', size: 1.02 },
  'night hag': { kind: 'x_nighthag', size: 1.05 },
  'lycanthrope, werebear': { kind: 'x_werebear', size: 1.1 },
  rakshasa: { kind: 'x_rakshasa', size: 1.08 },
  djinni: { kind: 'x_djinni', size: 1.1, hover: 0.5 },
  efreeti: { kind: 'x_efreeti', size: 1.35, hover: 0.4 }
};

export function classify(n) {
  const s = SPECS[n.trim()];
  return s ? { ...s, color: 0xd8a888, tex: 'skin' } : null;
}

builders.x_noble = ctx => person(ctx, {
  class: 'Fighter', race: 'Human', helmStyle: 'crest',
  equipment: { body: 'Plate Mail', mainHand: 'Sword', head: 'Helm', shield: false, back: 'Cloak' },
  appearance: { skin: 'Light', hairColor: 'Brown', hairStyle: 'Short', beard: 'None', face: 'Angular', demeanor: 'Plain', eyes: 'Blue', clothColor: 'Crimson' }
}, {
  name: 'noble', noPack: true,
  setup(fig) {
    const T = ctx.THREE, plume = ctx.mat(0xf2eddc, 'fur');
    const p = tapered(T, [new T.Vector3(0, 0.15, 0.02), new T.Vector3(0, 0.3, 0), new T.Vector3(0, 0.37, -0.12), new T.Vector3(0, 0.27, -0.27), new T.Vector3(0, 0.1, -0.33)], [0.018, 0.04, 0.05, 0.035, 0.005], plume, 10);
    p.userData.keep = true;
    onHead(fig.userData.head, p);
  }
});

builders.x_buccaneer = ctx => person(ctx, {
  class: 'Fighter', race: 'Human',
  equipment: { body: 'Leather Armor', mainHand: 'Scimitar', head: '', shield: false },
  appearance: { skin: 'Tanned', hairColor: 'Black', hairStyle: 'Long', beard: 'Full', face: 'Broad', demeanor: 'Evil', eyes: 'Brown', clothColor: 'Navy', armorColor: 'Black', piercings: ['Ear hoop'] }
}, {
  name: 'buccaneer', noPack: true,
  setup(fig) {
    const T = ctx.THREE, black = solid(T, 0x17161a);
    const hat = new T.Group();
    hat.position.set(0, -0.015, -0.01);
    hat.rotation.x = -0.12;
    const crown = new T.Mesh(new T.CylinderGeometry(0.115, 0.125, 0.1, 28), black);
    crown.position.y = 0.075;
    hat.add(crown);
    for (const a of [0, 2.1, -2.1]) {
      const wing = new T.Group();
      wing.rotation.y = a;
      const flap = new T.Mesh(new T.BoxGeometry(0.26, 0.012, 0.13), black);
      flap.position.set(0, 0.04, 0.15);
      flap.rotation.x = -0.45;
      wing.add(flap);
      hat.add(wing);
    }
    const ring = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.012, 32), black);
    ring.position.y = 0.025;
    hat.add(ring);
    const skull = new T.Mesh(new T.CircleGeometry(0.022, 14), solid(T, 0xe8e4d4));
    skull.position.set(0, 0.1, 0.128);
    hat.add(skull);
    const band = new T.Mesh(new T.TorusGeometry(0.118, 0.012, 8, 28), solid(T, 0x8a1e1e));
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.03;
    hat.add(band);
    hat.children.forEach(c => { c.userData.keep = true; });
    onHead(fig.userData.head, hat);
  }
});

builders.x_tribesman = ctx => person(ctx, {
  class: 'Fighter', race: 'Human',
  equipment: { body: '', mainHand: 'Spear', head: '', shield: true },
  appearance: { skin: 'Tanned', hairColor: 'Black', hairStyle: 'Wild', beard: 'None', face: 'Angular', demeanor: 'Plain', eyes: 'Brown', clothColor: 'Brown' }
}, {
  name: 'tribesman', noPack: true, bare: true,
  setup(fig) {
    const T = ctx.THREE, { body, head } = fig.userData;
    loincloth(ctx, body, 0x4a3a28, 0.2, 0.34);
    headBand(T, head, 0x2a2a2e);
    const belt = new T.Mesh(new T.CylinderGeometry(0.205, 0.205, 0.05, 28, 1, true), solid(T, 0x2a1c12));
    belt.position.y = 1.0;
    belt.scale.z = 0.78;
    body.add(belt);
    for (let i = 0; i < 7; i++) {
      const fang = new T.Mesh(new T.ConeGeometry(0.014, 0.05, 6), solid(T, 0xe8e0c8));
      fang.position.set(Math.sin((i - 3) * 0.28) * 0.1, 1.47 - Math.abs(i - 3) * 0.004, 0.13);
      fang.rotation.x = Math.PI;
      body.add(fang);
    }
  }
});

builders.x_titan = ctx => {
  const kind = ctx.spec.titan;
  return person(ctx, {
    class: 'Fighter', race: 'Human',
    equipment: { body: '', mainHand: kind === 'minor' ? 'Spear' : 'Sword', head: '', shield: kind === 'minor' },
    appearance: { skin: 'Natural', hairColor: kind === 'elder' ? 'Grey' : 'Black', hairStyle: 'Short', beard: kind === 'elder' ? 'Full' : 'None', face: 'Broad', demeanor: 'Plain', eyes: 'Blue', clothColor: 'Black' }
  }, {
    name: 'titan' + kind, noPack: true, bare: true,
    setup(fig) {
      const T = ctx.THREE, { body, head, legs } = fig.userData;
      loincloth(ctx, body, 0x16161a, 0.2, 0.34);
      baldric(T, body, 0x2a1c14);
      headBand(T, head, kind === 'elder' ? 0xd4af37 : 0x7a1530);
      greaves(ctx, legs, 0xb08d4a);
    }
  });
};

// Small figures: the gnome frame has the big nose; pointed ears and a floppy cap are added.
function elfin(ctx, fig, capColor, floppy) {
  const T = ctx.THREE, head = fig.userData.head, skin = ctx.mat(0xd8a888, 'skin');
  for (const s of [-1, 1]) {
    const ear = spike(T, new T.Vector3(s * 0.1, 0.0, 0), new T.Vector3(s * 0.24, 0.11, -0.03), 0.032, skin);
    ear.userData.keep = true;
    onHead(head, ear);
  }
  if (!floppy) return;
  const cap = tapered(T, [new T.Vector3(0, 0.04, 0), new T.Vector3(0, 0.16, 0), new T.Vector3(0.03, 0.27, 0), new T.Vector3(0.14, 0.31, 0.02), new T.Vector3(0.25, 0.21, 0.05)], [0.125, 0.105, 0.075, 0.05, 0.008], ctx.mat(capColor), 14);
  cap.userData.keep = true;
  onHead(head, cap);
}

builders.x_brownie = ctx => person(ctx, {
  class: 'Bard', race: 'Gnome',
  equipment: { body: '', mainHand: 'Dagger', head: '', shield: false },
  appearance: { skin: 'Natural', hairColor: 'Brown', hairStyle: 'Bald', beard: 'None', face: 'Angular', demeanor: 'Sneaky', eyes: 'Green', clothColor: 'Brown', hat: 'None' }
}, { name: 'brownie', noPack: true, lean: 0.15, setup: fig => elfin(ctx, fig, 0x8a6a30, true) });

builders.x_leprechaun = ctx => person(ctx, {
  class: 'Bard', race: 'Gnome',
  equipment: { body: '', mainHand: 'Mace', head: '', shield: false },
  appearance: { skin: 'Light', hairColor: 'Red', hairStyle: 'Short', beard: 'Full', face: 'Round', demeanor: 'Sneaky', eyes: 'Green', clothColor: 'Forest', hat: 'Wide-brim', hatColor: 'Forest' }
}, {
  name: 'leprechaun', noPack: true,
  setup(fig, g) {
    const T = ctx.THREE;
    elfin(ctx, fig, 0, false);
    const pot = new T.Group();
    pot.position.set(-0.55, 0, 0.45);
    pot.scale.setScalar(1.3);
    pot.add(smooth(T, 0.2, 0.17, 0.2, ctx.flat(0x1a1a1c, { metalness: 0.4, roughness: 0.5 }), new T.Vector3(0, 0.17, 0)));
    const gold = ctx.flat(0xe6b830, { metalness: 0.8, roughness: 0.3 });
    pot.add(smooth(T, 0.19, 0.06, 0.19, gold, new T.Vector3(0, 0.3, 0)));
    for (let i = 0; i < 7; i++) pot.add(smooth(T, 0.04, 0.012, 0.04, gold, new T.Vector3(Math.sin(i * 1.9) * 0.1, 0.35 + (i % 3) * 0.01, Math.cos(i * 1.9) * 0.1)));
    g.add(pot);
  }
});

builders.x_werdna = ctx => person(ctx, {
  class: 'MagicUser', race: 'Human',
  equipment: { body: '', mainHand: 'Staff', head: '', shield: false },
  appearance: { skin: 'Pale', hairColor: 'White', hairStyle: 'Long', beard: 'Long', face: 'Angular', demeanor: 'Evil', eyes: 'Amber', clothColor: 'Black', hat: 'Hood', hatColor: 'Black' }
}, { name: 'werdna', noPack: true });

builders.x_medusa = ctx => {
  const T = ctx.THREE, snakes = [];
  return person(ctx, {
    class: 'Cleric', race: 'Medusa', gender: 'Female',
    equipment: { body: '', mainHand: '', head: '', shield: false },
    appearance: { skin: 'Natural', hairColor: 'Black', hairStyle: 'Bald', beard: 'None', face: 'Angular', demeanor: 'Evil', eyes: 'Amber', clothColor: 'Forest', hat: 'None' }
  }, {
    name: 'medusa', noPack: true,
    setup(fig) {
      const head = fig.userData.head, skin = ctx.mat(0x4f7a3a, 'skin'), belly = ctx.mat(0xb8c070, 'skin');
      const eye = ctx.flat(0xffd830);
      const n = 24;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, el = 0.95 - (i % 8) * 0.17, len = 0.36 + (i % 5) * 0.05, wob = 0.045 + (i % 3) * 0.015;
        const d = new T.Vector3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el) * 0.9 - 0.15).normalize();
        const side = new T.Vector3(Math.cos(a), 0, -Math.sin(a));
        const droop = Math.max(0, 1.0 - el) * 0.4 + 0.05;
        const pts = Array.from({ length: 6 }, (_, k) => {
          const u = k / 5;
          return d.clone().multiplyScalar(0.095 + len * u).addScaledVector(side, Math.sin(u * 7 + i) * wob * u)
            .add(new T.Vector3(0, 0.005 - droop * u * u + Math.sin(u * 5 + i * 2) * 0.03 * u, 0));
        });
        const sn = new T.Group();
        sn.add(tapered(T, pts, [0.03, 0.028, 0.024, 0.02, 0.016, 0.013], skin, 8));
        const tip = pts[5], hd = smooth(T, 0.026, 0.02, 0.036, skin, tip.clone());
        sn.add(hd, smooth(T, 0.007, 0.007, 0.007, eye, tip.clone().add(new T.Vector3(0.016, 0.014, 0.022))), smooth(T, 0.007, 0.007, 0.007, eye, tip.clone().add(new T.Vector3(-0.016, 0.014, 0.022))));
        sn.add(smooth(T, 0.018, 0.004, 0.02, belly, pts[2].clone().add(new T.Vector3(0, 0.012, 0.01))));
        snakes.push(sn);
        onHead(head, sn);
      }
    },
    tick(t) { snakes.forEach((s, i) => { s.rotation.z = Math.sin(t * 2 + i) * 0.1; s.rotation.x = Math.sin(t * 1.6 + i * 1.7) * 0.08; }); }
  });
};

builders.x_nighthag = ctx => person(ctx, {
  class: 'Illusionist', race: 'NightHag', gender: 'Female',
  equipment: { body: '', mainHand: '', head: '', shield: false },
  appearance: { skin: 'Natural', hairColor: 'Silver', hairStyle: 'Wild', beard: 'None', face: 'Angular', demeanor: 'Evil', eyes: 'Amber', clothColor: 'Black', hat: 'None' }
}, {
  name: 'nighthag', noPack: true, lean: 0.22,
  pose: [{ x: -0.5, e: -0.9 }, { x: -0.7, e: -1.0 }],
  setup(fig) {
    const T = ctx.THREE, head = fig.userData.head, bone = ctx.mat(0xe8e0c8, 'bone');
    for (const s of [-1, 1]) {
      const horn = spike(T, new T.Vector3(s * 0.07, 0.1, 0.03), new T.Vector3(s * 0.12, 0.26, -0.02), 0.026, bone);
      onHead(head, horn);
      onHead(head, smooth(T, 0.03, 0.028, 0.022, ctx.flat(0xf2e66a), new T.Vector3(s * 0.05, 0.02, 0.1)), smooth(T, 0.007, 0.02, 0.01, ctx.flat(0x101010), new T.Vector3(s * 0.05, 0.02, 0.118)),
        spike(T, new T.Vector3(s * 0.024, -0.07, 0.105), new T.Vector3(s * 0.026, -0.125, 0.105), 0.009, bone));
    }
  }
});

builders.x_rakshasa = ctx => {
  const T = ctx.THREE;
  return person(ctx, {
    class: 'MagicUser', race: 'Rakshasa',
    equipment: { body: '', mainHand: '', head: '', shield: false },
    appearance: { skin: 'Natural', hairColor: 'Black', hairStyle: 'Bald', beard: 'None', face: 'Natural', demeanor: 'Evil', eyes: 'Amber', clothColor: 'Navy', hat: 'None' }
  }, {
    name: 'rakshasa', noPack: true, hideHead: true,
    pose: [{ x: -0.15, e: -0.4 }, { x: -0.5, e: -1.7 }],
    setup(fig) {
      const head = fig.userData.head, fur = ctx.mat(0xd0762a, 'fur'), white = ctx.mat(0xf0ead8, 'fur'), black = ctx.flat(0x15100c);
      const tiger = new T.Group();
      tiger.userData.keep = true;
      tiger.scale.setScalar(1.4);
      tiger.position.set(0, -0.01, -0.02);
      onHead(head, tiger);
      tiger.add(smooth(T, 0.125, 0.115, 0.135, fur, new T.Vector3(0, 0.0, -0.005)));
      tiger.add(smooth(T, 0.075, 0.06, 0.095, white, new T.Vector3(0, -0.05, 0.12)));
      tiger.add(smooth(T, 0.05, 0.03, 0.07, fur, new T.Vector3(0, -0.02, 0.15)));
      tiger.add(smooth(T, 0.034, 0.024, 0.022, ctx.flat(0xd88a8a), new T.Vector3(0, -0.01, 0.215)));
      tiger.add(smooth(T, 0.055, 0.028, 0.07, white, new T.Vector3(0, -0.1, 0.115)));
      for (const s of [-1, 1]) {
        tiger.add(smooth(T, 0.04, 0.046, 0.02, fur, new T.Vector3(s * 0.09, 0.11, -0.04)));
        tiger.add(smooth(T, 0.026, 0.03, 0.014, black, new T.Vector3(s * 0.09, 0.11, -0.055)));
        tiger.add(smooth(T, 0.024, 0.016, 0.014, ctx.flat(0xf0d040), new T.Vector3(s * 0.05, 0.035, 0.11)));
        tiger.add(smooth(T, 0.004, 0.012, 0.005, black, new T.Vector3(s * 0.05, 0.035, 0.123)));
        tiger.add(spike(T, new T.Vector3(s * 0.1, -0.03, 0.04), new T.Vector3(s * 0.19, -0.1, 0.0), 0.035, white));
        tiger.add(spike(T, new T.Vector3(s * 0.025, -0.115, 0.18), new T.Vector3(s * 0.025, -0.15, 0.175), 0.008, white));
        for (let i = 0; i < 3; i++) {
          tiger.add(smooth(T, 0.004, 0.02, 0.004, black, new T.Vector3(s * (0.03 + i * 0.03), 0.095 - i * 0.012, 0.1 - i * 0.015), { z: s * (0.5 + i * 0.2) }));
          tiger.add(smooth(T, 0.004, 0.022, 0.004, black, new T.Vector3(s * (0.11 + i * 0.004), 0.03 - i * 0.04, 0.04 - i * 0.01), { z: s * 1.3 }));
          tiger.add(spike(T, new T.Vector3(s * 0.05, -0.05 - i * 0.012, 0.17), new T.Vector3(s * 0.18, -0.04 - i * 0.03, 0.2), 0.0025, white));
        }
      }
    }
  });
};

builders.x_djinni = ctx => {
  const T = ctx.THREE, V = ctx.V;
  const smoke = new T.MeshStandardMaterial({ color: 0xaac4e0, emissive: 0x3a5a86, roughness: 0.9, transparent: true, opacity: 0.85 });
  let tail;
  return person(ctx, {
    class: 'Monk', race: 'Djinni',
    equipment: { body: '', mainHand: '', head: '', shield: false },
    appearance: { skin: 'Natural', hairColor: 'Black', hairStyle: 'Bald', beard: 'Goatee', face: 'Broad', demeanor: 'Smart', eyes: 'Brown', clothColor: 'Blue', piercings: ['Ear hoop'] }
  }, {
    name: 'djinni', noPack: true, bare: true, hideLegs: true,
    pose: [{ x: -0.5, z: 0.5, e: -1.8 }, { x: -0.5, z: -0.5, e: -1.8 }],
    setup(fig, g) {
      const { body, arms } = fig.userData;
      tail = new T.Group();
      tail.add(tapered(T, [V(0, 1.06, 0), V(0.1, 0.8, 0.04), V(-0.12, 0.58, 0), V(0.12, 0.36, -0.04), V(-0.05, 0.16, 0.05), V(0.04, 0.0, 0.0)], [0.2, 0.19, 0.15, 0.11, 0.06, 0.0], smoke, 20));
      for (let i = 0; i < 4; i++) tail.add(smooth(T, 0.11 - i * 0.015, 0.07, 0.11 - i * 0.015, smoke, V(Math.sin(i * 2) * 0.14, 0.22 + i * 0.2, Math.cos(i * 2) * 0.1)));
      fig.add(tail);
      const gold = ctx.flat(0xd4af37, { metalness: 0.8, roughness: 0.3 });
      arms.forEach(a => {
        const band = new T.Mesh(new T.TorusGeometry(0.063, 0.014, 8, 20), gold);
        band.position.y = -0.1;
        band.rotation.x = Math.PI / 2;
        a.shoulder.add(band);
      });
      const sash = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.09, 28, 1, true), solid(T, 0x3a58a0));
      sash.position.y = 1.0;
      sash.scale.z = 0.78;
      body.add(sash);
    },
    tick(t) { tail.rotation.y = Math.sin(t * 1.2) * 0.25; tail.scale.set(1 + Math.sin(t * 2) * 0.03, 1, 1 + Math.sin(t * 2) * 0.03); }
  });
};

builders.x_efreeti = ctx => {
  const T = ctx.THREE, V = ctx.V, flames = [];
  const fire = (c, o = 0.9) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o });
  return person(ctx, {
    class: 'Monk', race: 'Efreeti',
    equipment: { body: '', mainHand: '', head: '', shield: false },
    appearance: { skin: 'Natural', hairColor: 'Black', hairStyle: 'Bald', beard: 'None', face: 'Broad', demeanor: 'Evil', eyes: 'Amber', clothColor: 'Red' }
  }, {
    name: 'efreeti', noPack: true, bare: true, hideLegs: true,
    pose: [{ x: -0.5, z: 0.5, e: -1.8 }, { x: -0.5, z: -0.5, e: -1.8 }],
    setup(fig, g) {
      const head = fig.userData.head, horn = ctx.mat(0x2a1a14, 'bone');
      for (const s of [-1, 1]) {
        const h = tapered(T, [V(s * 0.08, 0.08, 0.0), V(s * 0.15, 0.17, -0.02), V(s * 0.16, 0.3, 0.03), V(s * 0.1, 0.4, 0.09)], [0.03, 0.026, 0.018, 0.0], horn, 10);
        h.userData.keep = true;
        onHead(head, h);
        onHead(head, smooth(T, 0.03, 0.017, 0.012, ctx.flat(0xffe040), V(s * 0.045, 0.025, 0.1)), spike(T, V(s * 0.03, -0.07, 0.1), V(s * 0.036, -0.01, 0.118), 0.011, ctx.mat(0xeadcb4, 'bone')),
          smooth(T, 0.055, 0.012, 0.02, ctx.flat(0x2a0e08), V(s * 0.045, 0.05, 0.105), { z: -s * 0.4 }));
      }
      const core = tapered(T, [V(0, 1.06, 0), V(0.05, 0.7, 0.03), V(-0.05, 0.4, 0), V(0, 0.0, 0)], [0.24, 0.26, 0.28, 0.3], new T.MeshBasicMaterial({ color: 0xd8401a }), 20);
      fig.add(core);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, r = 0.2 + (i % 3) * 0.06, hgt = 0.55 + (i % 4) * 0.18;
        const f = new T.Mesh(new T.ConeGeometry(0.1, hgt, 8), fire(i % 2 ? 0xff8a1a : 0xffd23a));
        f.position.set(Math.cos(a) * r, hgt / 2, Math.sin(a) * r);
        f.userData.h = hgt;
        flames.push(f);
        fig.add(f);
      }
    },
    tick(t) { flames.forEach((f, i) => { const k = 1 + Math.sin(t * 7 + i * 1.3) * 0.14; f.scale.set(1, k, 1); f.position.y = f.userData.h * k / 2; }); }
  });
};

builders.x_werebear = ctx => {
  const { THREE: T, V } = ctx;
  const g = new T.Group(), upper = new T.Group(), head = new T.Group();
  const fur = ctx.mat(0x6e4b2c, 'fur'), light = ctx.mat(0x8c653a, 'fur'), dark = ctx.mat(0x4a3220, 'fur');
  const black = ctx.flat(0x120c08), ivory = ctx.mat(0xeadcb4, 'bone'), eye = ctx.flat(0xe0a020);
  g.add(upper);
  upper.add(smooth(T, 0.44, 0.52, 0.34, fur, V(0, 1.35, 0)));
  upper.add(smooth(T, 0.5, 0.27, 0.32, dark, V(0, 1.72, -0.12)));
  upper.add(smooth(T, 0.34, 0.3, 0.3, light, V(0, 1.2, 0.1)));
  g.add(smooth(T, 0.4, 0.3, 0.32, fur, V(0, 0.88, 0)));
  upper.add(head);
  head.position.set(0, 1.98, 0.22);
  head.rotation.x = 0.18;
  head.scale.setScalar(1.3);
  head.add(smooth(T, 0.23, 0.22, 0.25, fur));
  head.add(smooth(T, 0.13, 0.11, 0.2, light, V(0, -0.07, 0.22)));
  head.add(smooth(T, 0.1, 0.045, 0.16, dark, V(0, -0.22, 0.19), { x: 0.3 }));
  head.add(smooth(T, 0.085, 0.03, 0.14, black, V(0, -0.15, 0.22)));
  head.add(smooth(T, 0.05, 0.035, 0.03, black, V(0, -0.02, 0.41)));
  for (let i = -2; i <= 2; i++) {
    const z = 0.3 - Math.abs(i) * 0.03;
    head.add(spike(T, V(i * 0.04, -0.12, z), V(i * 0.04, -0.2, z), 0.013, ivory), spike(T, V(i * 0.04, -0.19, z - 0.02), V(i * 0.04, -0.13, z - 0.02), 0.011, ivory));
  }
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.075, 0.075, 0.035, fur, V(s * 0.16, 0.2, -0.04)));
    head.add(smooth(T, 0.045, 0.045, 0.03, dark, V(s * 0.16, 0.2, -0.02)));
    head.add(smooth(T, 0.035, 0.028, 0.02, eye, V(s * 0.1, 0.06, 0.2)));
    head.add(smooth(T, 0.016, 0.016, 0.012, black, V(s * 0.1, 0.06, 0.218)));
    head.add(smooth(T, 0.06, 0.02, 0.03, dark, V(s * 0.1, 0.11, 0.2), { z: s * 0.4 }));
    g.add(tapered(T, [V(s * 0.2, 0.9, 0), V(s * 0.25, 0.5, 0.1), V(s * 0.26, 0.12, 0)], [0.17, 0.14, 0.1], fur, 14));
    g.add(smooth(T, 0.11, 0.06, 0.2, dark, V(s * 0.26, 0.06, 0.1)));
    for (const c of [-1, 0, 1]) g.add(spike(T, V(s * 0.26 + c * 0.05, 0.05, 0.28), V(s * 0.26 + c * 0.05, 0.02, 0.37), 0.015, ivory));
    const sh = V(s * 0.52, 1.7, 0), el = V(s * 0.66, 1.25, 0.15), wr = V(s * 0.6, 0.85, 0.42);
    upper.add(smooth(T, 0.2, 0.19, 0.2, fur, sh));
    upper.add(tapered(T, [sh, el, wr], [0.17, 0.14, 0.1], fur, 14));
    upper.add(smooth(T, 0.11, 0.1, 0.13, dark, wr.clone().add(V(0, -0.06, 0.03))));
    for (const c of [-1, 0, 1]) upper.add(spike(T, wr.clone().add(V(c * 0.05, -0.1, 0.1)), wr.clone().add(V(c * 0.06, -0.22, 0.2)), 0.017, ivory));
  }
  g.userData.tick = t => {
    upper.rotation.x = 0.22 + Math.sin(t * 1.6) * 0.015;
    head.rotation.y = Math.sin(t * 0.9) * 0.15;
  };
  return g;
};







