import { makeKit, buildWeapon, buildShield, buildHelm, buildHat } from './gear.js';
import { attachRealHead, request as requestHeadAsset, store as headAssets } from './realhead.js';
import { attachRealBody } from './realbody.js';
import { attachRealArmor } from './realarmor.js';

const CLASS_LOOK = {
  Fighter:     { cloth: 0x7a2a2a, trim: 0x8a8a8a, robe: false },
  Paladin:     { cloth: 0xe8e8f0, trim: 0xd4af37, robe: false },
  Ranger:      { cloth: 0x3d6a32, trim: 0x5a3b21, robe: false, hood: true, quiver: true },
  Cleric:      { cloth: 0xe6e2d6, trim: 0x2e6db0, robe: true, symbol: true },
  Druid:       { cloth: 0x6a5a34, trim: 0x3aa05a, robe: true, leaves: true },
  MagicUser:   { cloth: 0x2a3f9a, trim: 0xd4af37, robe: true, hat: 'wizard', book: true },
  Illusionist: { cloth: 0x6a2a9a, trim: 0xe0c0ff, robe: true, hat: 'wizard', book: true },
  Thief:       { cloth: 0x3a3a40, trim: 0x111111, robe: false, hood: true, sheath: true },
  Assassin:    { cloth: 0x18181a, trim: 0x550000, robe: false, hood: true, mask: true, sheath: true },
  Monk:        { cloth: 0xd9822b, trim: 0x7a4a14, robe: false, band: true },
  Bard:        { cloth: 0x1f7a7a, trim: 0xb03a2e, robe: false, hat: 'feather', lute: true }
};

export const RACE_LOOK = {
  Human:    { skin: 0xe0b894, height: 1.0,  width: 1.0 },
  Elf:      { skin: 0xf0d8c0, height: 1.06, width: 0.88, ears: true },
  HalfElf:  { skin: 0xe6c4a4, height: 1.03, width: 0.95, ears: true },
  Dwarf:    { skin: 0xd09a78, height: 0.8,  width: 1.22, beard: true },
  Gnome:    { skin: 0xd8a888, height: 0.6,  width: 1.0,  beard: true, bigNose: true, beardLength: 1.7 },
  Halfling: { skin: 0xe2b48c, height: 0.66, width: 0.95, ears: true },
  HalfOrc:  { skin: 0x7f9a6a, height: 1.1,  width: 1.2,  tusks: true },
  // Monster races, drawn with the same figure pipeline as the party.
  Orc:       { skin: 0x5a7a40, height: 1.05, width: 1.18, tusks: true, ears: true },
  Goblin:    { skin: 0x6c8a3a, height: 0.74, width: 0.9,  ears: true, bigNose: true, fiend: true, bigHead: 1.3, longArms: 1.25 },
  Hobgoblin: { skin: 0xb0622e, height: 1.0,  width: 1.12, ears: true, tusks: true, fiend: true },
  Bugbear:   { skin: 0x8a5a30, height: 1.15, width: 1.3,  ears: true, tusks: true }
};

const HAIR = [0x2b1b10, 0x6b4a2a, 0xc9a227, 0x9a9a9a, 0x151515, 0x8a3a1a];

export const HAIR_COLORS = {
  'Black': 0x151515, 'Dark brown': 0x2b1b10, 'Brown': 0x6b4a2a, 'Auburn': 0x8a3a1a, 'Red': 0xb02a10,
  'Blond': 0xd2ae3c, 'Silver': 0xc4c8d0, 'Grey': 0x9a9a9a, 'White': 0xeeeeee
};
const EYE_COLORS = { Brown: 0x5a3a1a, Blue: 0x3a6a9a, Green: 0x3a7a4a, Grey: 0x7a8088, Hazel: 0x7a6a2a, Amber: 0xc08a20, Violet: 0x7a4aa8 };
const SKIN_SHIFT = { Pale: 1.14, Light: 1.06, Natural: 1, Tanned: 0.88, Dark: 0.7 };
export const PALETTE = {
  Red: 0xb02a2a, Crimson: 0x7a1530, Orange: 0xd9822b, Gold: 0xd4af37, Green: 0x3a8a3a, Forest: 0x2a5a2e, Teal: 0x1f7a7a,
  Blue: 0x2a4fb0, Navy: 0x1a2a5a, Purple: 0x6a2a9a, Pink: 0xd96a9a, Brown: 0x6a4526, White: 0xe8e8f0, Grey: 0x7a7a82, Black: 0x18181a
};

export function armorKind(name) {
  const n = (name ?? '').toLowerCase();
  if (/plate|full harness|field/.test(n)) return 'plate';
  if (/chain|banded|splint|scale|ring/.test(n)) return 'chain';
  if (/leather|studded|hide|padded/.test(n)) return 'leather';
  return n ? 'cloth' : 'none';
}

export function weaponKind(name) {
  const n = (name ?? '').toLowerCase();
  if (/bow|crossbow|sling/.test(n)) return 'bow';
  if (/dagger|knife|dirk/.test(n)) return 'dagger';
  if (/axe/.test(n)) return 'axe';
  if (/mace|hammer|flail|morning|club|star/.test(n)) return 'mace';
  if (/staff|quarterstaff|rod|wand/.test(n)) return 'staff';
  if (/spear|pike|halberd|polearm|lance|trident|glaive/.test(n)) return 'spear';
  if (/scimitar|sabre|saber|falchion|cutlass|shamshir/.test(n)) return 'scimitar';
  return n ? 'sword' : 'none';
}

const hash = s => [...(s ?? '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function buildHood(T, fabric) {
  // Horizontal sections: height, half-width, depth, face opening angle, rearward offset.
  const profile = [
    [0.155, 0, 0, 0, -0.057], [0.15, 0.049, 0.074, 0, -0.047],
    [0.128, 0.087, 0.119, 0, -0.032], [0.102, 0.107, 0.147, 0, -0.018],
    [0.083, 0.116, 0.156, 0.34, -0.012], [0.05, 0.121, 0.153, 0.6, -0.011],
    [0, 0.127, 0.147, 0.75, -0.014], [-0.061, 0.12, 0.144, 0.72, -0.014],
    [-0.108, 0.111, 0.13, 0.56, -0.008], [-0.14, 0.122, 0.128, 0.26, -0.006],
    [-0.157, 0.14, 0.132, 0, -0.005], [-0.17, 0.153, 0.126, 0, -0.004],
    [-0.185, 0.167, 0.143, 0, -0.003], [-0.202, 0.185, 0.146, 0, 0],
    [-0.222, 0.201, 0.154, 0, 0], [-0.231, 0.198, 0.151, 0, 0]
  ];
  const segments = 48;
  const geo = new T.CylinderGeometry(1, 1, 1, segments, profile.length - 1, true);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [y, x, z, gap, offset] = profile[Math.floor(i / (segments + 1))];
    const a = gap + (Math.PI * 2 - 2 * gap) * (i % (segments + 1)) / segments;
    const fold = 1 + (0.021 + 0.065 * Math.max(0, -5 * y)) * Math.cos(8 * a + 9 * y) + 0.018 * Math.sin(5 * a - 17 * y);
    const drape = Math.max(0, -y - 0.11);
    const drop = drape * 0.65 * Math.pow(Math.cos(a), 4);
    p.setXYZ(i, (x + drape * 0.25) * Math.sin(a) * fold, y - drop, offset + (z + drape * 0.35) * Math.cos(a) * fold);
  }
  geo.computeVertexNormals();
  const hood = new T.Group();
  hood.add(new T.Mesh(geo, fabric));
  const at = (row, col) => new T.Vector3().fromBufferAttribute(p, row * (segments + 1) + col);
  const lip = [];
  for (let row = 3; row <= 10; row++) lip.push(at(row, 0));
  for (let row = 9; row > 3; row--) lip.push(at(row, segments));
  const seam = new T.CatmullRomCurve3(lip, true);
  const binding = fabric.clone();
  binding.color.multiplyScalar(0.58);
  hood.add(new T.Mesh(new T.TubeGeometry(seam, 80, 0.006, 8, true), binding));
  for (const row of [12, 14]) {
    const hem = Array.from({ length: segments }, (_, i) => at(row, i));
    hood.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hem, true), 64, 0.004, 6, true), binding));
  }
  return hood;
}

// A close-up iris: dark limbal ring, fibrous colour, lighter collarette and a soft-edged pupil.
const irisCache = new Map();
function irisTexture(T, hexColor) {
  if (irisCache.has(hexColor)) return irisCache.get(hexColor);
  const size = 128, c = size / 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const base = new T.Color(hexColor);
  const css = (k, a = 1) => `rgba(${Math.min(255, base.r * 255 * k) | 0},${Math.min(255, base.g * 255 * k) | 0},${Math.min(255, base.b * 255 * k) | 0},${a})`;
  const grad = g.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0, css(0.5));
  grad.addColorStop(0.3, css(1.5));
  grad.addColorStop(0.65, css(1.0));
  grad.addColorStop(0.9, css(0.55));
  grad.addColorStop(1, css(0.25));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 140; i++) {                                    // radial fibres
    const a = (i / 140) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.05;
    const r0 = c * (0.3 + 0.1 * Math.abs(Math.sin(i * 3.1)));
    g.strokeStyle = i % 2 ? css(1.7, 0.35) : css(0.4, 0.4);
    g.lineWidth = 1 + (i % 3) * 0.4;
    g.beginPath();
    g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    g.lineTo(c + Math.cos(a) * c * 0.92, c + Math.sin(a) * c * 0.92);
    g.stroke();
  }
  const pg = g.createRadialGradient(c, c, c * 0.12, c, c, c * 0.34);
  pg.addColorStop(0, 'rgba(3,3,3,1)');
  pg.addColorStop(0.8, 'rgba(3,3,3,1)');
  pg.addColorStop(1, 'rgba(3,3,3,0)');
  g.fillStyle = pg;
  g.beginPath();
  g.arc(c, c, c * 0.36, 0, Math.PI * 2);
  g.fill();
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  irisCache.set(hexColor, tex);
  return tex;
}

export function buildFigure(T, info, index) {
  const kit = makeKit(T);
  const { mat, steel, gold, wood, leather, cloth, add } = kit;
  const cls = (info.class || 'Fighter').split('/')[0];
  const look = info.vampire ? { cloth: 0x33111c, trim: 0x967449, robe: true } : CLASS_LOOK[cls] ?? CLASS_LOOK.Fighter;
  const race = RACE_LOOK[info.race] ?? RACE_LOOK.Human;
  const female = info.gender === 'Female';
  const eq = info.equipment ?? {};
  const armor = armorKind(eq.body);
  const wKind = weaponKind(eq.mainHand);
  const ap = info.appearance ?? null;
  const w = race.width * (female ? 0.92 : 1) * (info.widthScale ?? 1);
  const longRobe = look.robe && (armor === 'none' || armor === 'cloth');
  const armorAsset = longRobe ? 'robe' : (armor === 'plate' || armor === 'chain' || armor === 'leather') ? armor : null;
  const useRealArmor = !female && !!armorAsset && info.race === 'Human' && !info.vampire && !globalThis.__noRealArmor;
  const seed = hash(info.name) + index;

  const proc = [];   // procedural body pieces replaced by the real body mesh once it has loaded
  const P = (m) => { proc.push(m); return m; };
  const fig = new T.Group();
  const body = new T.Group();
  fig.add(body);
  const motion = { value: 0 }, secondary = [];
  const animateSecondary = (dt, activity, phase, onFoot = false) => {
    const target = Math.sin(phase - 0.7) * Math.min(1, Math.max(0, activity));
    motion.value += (target - motion.value) * (1 - Math.exp(-8 * dt));
    secondary.forEach(update => update(motion.value, onFoot));
  };

  const skinColor = info.vampire ? 0xd2bdb6 : ap ? new T.Color(race.skin).multiplyScalar(SKIN_SHIFT[ap.skin] ?? 1).getHex() : race.skin;
  const baseSkin = mat('skin', skinColor, { roughness: 0.7, bump: 0.25, repeat: 2 });
  // Physically based skin: soft sheen, a faint clearcoat of oil, and a warm subsurface-style glow on grazing angles and in shadow.
  const skin = new T.MeshPhysicalMaterial({
    color: skinColor, map: baseSkin.map, bumpMap: baseSkin.map, bumpScale: 0.25, roughness: 0.52,
    sheen: 0.6, sheenRoughness: 0.45, sheenColor: new T.Color(0xffd2b8),
    clearcoat: 0.08, clearcoatRoughness: 0.5, specularIntensity: 0.6
  });
  const sssTint = new T.Color(skinColor).multiplyScalar(0.9).lerp(new T.Color(0xc8402a), 0.55);
  skin.onBeforeCompile = shader => {
    shader.uniforms.uSss = { value: sssTint };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSss;')
      .replace('#include <opaque_fragment>', `float sssF = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
outgoingLight += uSss * sssF * 0.22 * (0.35 + 0.65 * (1.0 - dot(outgoingLight, vec3(0.333))));
#include <opaque_fragment>`);
  };
  skin.customProgramCacheKey = () => 'skinSss';
  skin.userData.faceSkin = true;
  const hairColor = (ap && HAIR_COLORS[ap.hairColor]) || HAIR[seed % HAIR.length];
  const hairBase = mat('wood', hairColor, { roughness: 0.6, repeat: 2, bump: 0.8 });
  // Hair gets a soft sheen so strands catch light the way real hair does.
  const hairMat = new T.MeshPhysicalMaterial({
    color: hairColor, map: hairBase.map, bumpMap: hairBase.map, bumpScale: 0.8, roughness: 0.45,
    sheen: 1, sheenRoughness: 0.35, sheenColor: new T.Color(hairColor).lerp(new T.Color(0xffffff), 0.5)
  });
  const clothHex = PALETTE[ap?.clothColor] ?? look.cloth;
  const armorHex = PALETTE[ap?.armorColor];
  const clothMat = cloth(clothHex);
  const clothDouble = cloth(clothHex, true);
  const trimMat = look.trim === 0xd4af37 ? gold() : cloth(look.trim);
  const bootMat = leather(0x35241a);
  const pants = cloth(armor === 'plate' || armor === 'chain' ? 0x3a3a44 : (look.robe ? clothHex : 0x46403a));

  const torsoMat = armor === 'plate' ? steel(armorHex ?? 0xbfc6d0)
    : armor === 'chain' ? mat('mail', armorHex ?? 0xb0b6be, { metalness: 0.8, roughness: 0.45, repeat: 6, bump: 1.2 })
    : armor === 'leather' ? leather(armorHex ?? 0x6a4526)
    : clothMat;
  const sleeveMat = armor === 'plate' || armor === 'chain' ? torsoMat : armor === 'leather' ? leather(armorHex ?? 0x5a3a1e) : clothMat;
  const handMat = armor === 'plate' ? steel(0xa9b0ba) : (armor === 'leather' ? leather(0x3a2616) : skin);

  // ---- legs: thigh, knee, shin, boot --------------------------------------------------------------
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new T.Group();
    hip.position.set(side * 0.095 * w, 0.93, 0);
    P(add(hip, new T.CylinderGeometry(0.082 * w, 0.058 * w, 0.46, 20), pants, 0, -0.23));
    const knee = new T.Group();
    knee.position.y = -0.46;
    hip.add(knee);
    P(add(knee, new T.SphereGeometry(0.056 * w, 14, 10), pants));
    P(add(knee, new T.CylinderGeometry(0.056 * w, 0.04 * w, 0.43, 20), pants, 0, -0.215));
    const boot = new T.Group();
    boot.position.y = -0.38;   // lifted so the sole rests on y = 0
    knee.add(boot);
    add(knee, new T.CylinderGeometry(0.052 * w, 0.06 * w, 0.24, 20), bootMat, 0, -0.31);
    add(knee, new T.TorusGeometry(0.056 * w, 0.01, 8, 20), leather(0x4a3220), 0, -0.19).rotation.x = Math.PI / 2;
    const last = [[0, -0.065], [0.044, -0.058], [0.051, -0.025], [0.048, 0.035],
      [0.055, 0.105], [0.054, 0.143], [0.04, 0.17], [0, 0.182]];
    for (const sole of [false, true]) {
      const shape = new T.LatheGeometry(last.map(([r, z]) => new T.Vector2(r, z)), 24);
      shape.rotateX(Math.PI / 2);
      const pos = shape.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i), h = 1 + pos.getY(i) / 0.055;
        const rise = 0.032 + 0.04 * Math.exp(-180 * z * z);
        pos.setXYZ(i, pos.getX(i) * w * (sole ? 1.09 : 1), sole ? -0.089 + h * 0.014 : -0.074 + h * rise, z);
      }
      shape.computeVertexNormals();
      add(boot, shape, sole ? leather(0x1f140c) : bootMat);
    }

    // muscle masses, seam, and boot detail
    P(add(hip, new T.SphereGeometry(0.075 * w, 16, 12), pants, 0, -0.15)).scale.set(1, 1.7, 1.05);        // quadriceps
    P(add(knee, new T.SphereGeometry(0.052 * w, 14, 10), pants, 0, -0.1, -0.025)).scale.set(1, 1.9, 1);   // calf
    P(add(knee, new T.BoxGeometry(0.006, 0.4, 0.006), leather(0x24170d), side * 0.052 * w, -0.215, 0));     // outer seam
    add(knee, new T.BoxGeometry(0.03 * w, 0.06, 0.012), leather(0x4a3220), 0, -0.26, 0.052 * w);       // tongue
    for (let i = 0; i < 5; i++) {
      const lace = add(knee, new T.CylinderGeometry(0.003, 0.003, 0.046 * w, 6), leather(0xa77b51), 0, -0.21 - i * 0.026, (0.053 + i * 0.001) * w);
      lace.rotation.z = Math.PI / 2 + (i % 2 ? 0.48 : -0.48);
    }
    if (armor === 'plate') {
      add(boot, new T.SphereGeometry(0.05 * w, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel(), 0, -0.02, 0.15).scale.set(1, 0.7, 1.3); // sabaton
      for (let i = 0; i < 3; i++) add(boot, new T.BoxGeometry(0.1 * w, 0.012, 0.03), steel(0x9aa2ad), 0, -0.01, 0.08 + i * 0.035);
      add(knee, new T.ConeGeometry(0.022 * w, 0.05, 8), steel(0x9aa2ad), side * 0.05 * w, 0, 0.0).rotation.z = -side * Math.PI / 2; // poleyn wing
    }
    if (armor === 'plate') {
      add(hip, new T.CylinderGeometry(0.088 * w, 0.064 * w, 0.28, 20), steel(), 0, -0.17);          // cuisse
      add(knee, new T.SphereGeometry(0.06 * w, 16, 12), steel(), 0, 0.0, 0.015);                      // knee cop
      add(knee, new T.CylinderGeometry(0.058 * w, 0.044 * w, 0.28, 20), steel(), 0, -0.2);            // greave
    }
    body.add(hip);
    legs.push({ hip, knee, boot });
  }

  // ---- torso ---------------------------------------------------------------------------------------
  const prof = female
    ? [[0.001, 0], [0.16, 0], [0.205, 0.07], [0.145, 0.22], [0.19, 0.38], [0.2, 0.47], [0.16, 0.56], [0.07, 0.61], [0.001, 0.62]]
    : [[0.001, 0], [0.165, 0], [0.185, 0.06], [0.165, 0.22], [0.195, 0.4], [0.21, 0.5], [0.165, 0.58], [0.07, 0.62], [0.001, 0.63]];
  const lathe = (pr, k = 1) => new T.LatheGeometry(pr.map(([r, y]) => new T.Vector2(r * w * k, y)), 40);
  const torso = P(add(body, lathe(prof), torsoMat, 0, 0.93));
  torso.scale.z = 0.72;
  const waistR = (female ? 0.145 : 0.165) * w;

  if (armor === 'plate') {
    const cuirass = add(body, lathe(prof.slice(3), 1.07), steel(0xc6ccd6), 0, 0.93);
    cuirass.scale.z = 0.76;
    add(body, new T.CylinderGeometry(0.075, 0.09, 0.06, 20), steel(), 0, 1.56);                       // gorget
    for (let i = 0; i < 3; i++) {                                                                   // fauld lames
      const lame = add(body, new T.TorusGeometry((0.19 + i * 0.012) * w, 0.012, 8, 32), steel(0xaab2bd), 0, 1.12 - i * 0.05);
      lame.rotation.x = Math.PI / 2; lame.scale.y = 0.76;
    }
    for (const s of [-1, 1]) {
      add(body, new T.SphereGeometry(0.075 * w, 16, 12), steel(0xd0d6df), s * 0.09 * w, 1.38, 0.1 * w).scale.set(1, 1.1, 0.5); // breast
    }
    add(body, new T.TorusGeometry(0.19 * w, 0.01, 8, 32), gold(), 0, 1.5).rotation.x = Math.PI / 2;
  }
  if (armor === 'chain') {
    const tunic = P(add(body, lathe(prof.slice(1), 1.05), torsoMat, 0, 0.93));
    tunic.scale.z = 0.76;
  }
  let fitRobe, drape;
  if (longRobe) {
      let rest;
      const robeMat = clothDouble.clone();
      const skirtTop = 1.15, skirtBottom = 0.07, skirtH = skirtTop - skirtBottom;
      const bend = sh => {
        sh.uniforms.robeMotion = motion;
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float robeMotion;\nvoid main() {')
          .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.x += 0.03 * robeMotion * pow(clamp((${(skirtH / 2).toFixed(4)} - position.y) / ${skirtH.toFixed(4)}, 0.0, 1.0), 2.0);`);
      };
      robeMat.onBeforeCompile = bend;
      robeMat.customProgramCacheKey = () => 'movingRobe2';
      const segments = 96, rows = 32;
      const hemRows = [0.968, 0.974, 0.991, 0.996, 1];
      const skirtGeo = new T.CylinderGeometry(1, 1, skirtH, segments, rows, true);
      const sp = skirtGeo.attributes.position;
      const colors = new T.BufferAttribute(new Float32Array(sp.count * 3), 3);
      skirtGeo.setAttribute('color', colors);
      robeMat.vertexColors = true;
      robeMat.color.set(0xffffff);
      robeMat.bumpScale = 0.04;
      // Start inside the solid belt, then ease out over the hips. Refit when the body mesh arrives.
      fitRobe = (rx, rz, center) => {
        for (let i = 0; i < sp.count; i++) {
          const a = (i % (segments + 1)) * Math.PI * 2 / segments;
          const row = Math.floor(i / (segments + 1));
          const t = row < rows - 4 ? row / (rows - 3) : hemRows[row - rows + 4];
          skirtGeo.attributes.uv.setY(i, 1 - t);
          const hip = 1 - Math.exp(-12 * t);
          const x = rx * (0.94 + 0.28 * hip) + (0.37 * w - 1.22 * rx) * t;
          const z = rz * (0.94 + 0.32 * hip) + (0.32 - 1.26 * rz) * t;
          const phase = 13 * a + 1.2 * Math.sin(3 * a + t) + 0.55 * Math.cos(5 * a - 2 * t);
          const fold = Math.sin(phase) + 0.28 * Math.sin(phase * 2) + 0.45 * Math.sin(7 * a + t);
          const ripple = fold * (0.007 * hip + 0.016 * t);
          const y = skirtH * (0.5 - t) + t * t * (0.008 * fold + 0.012 * Math.cos(a));
          sp.setXYZ(i, (x + ripple) * Math.sin(a), y, (z + ripple) * Math.cos(a) + center * (1 - t));
          const dye = row === rows - 3 || row === rows - 2 ? trimMat.color : clothMat.color;
          const shade = (0.84 + 0.11 * fold) * (0.65 + 0.35 * hip);
          colors.setXYZ(i, dye.r * shade, dye.g * shade, dye.b * shade);
        }
        sp.needsUpdate = true;
        colors.needsUpdate = true;
        skirtGeo.computeVertexNormals();
        const normal = skirtGeo.attributes.normal;
        const seam = new T.Vector3(), end = new T.Vector3();
        for (let i = 0; i < sp.count; i += segments + 1) {
          seam.fromBufferAttribute(normal, i).add(end.fromBufferAttribute(normal, i + segments)).normalize();
          normal.setXYZ(i, seam.x, seam.y, seam.z);
          normal.setXYZ(i + segments, seam.x, seam.y, seam.z);
        }
        skirtGeo.computeBoundingSphere();
        rest = sp.array.slice();
      };
      fitRobe(waistR + 0.012, (waistR + 0.012) * 0.76, 0);
      const robe = add(body, skirtGeo, robeMat, 0, skirtBottom + skirtH / 2);
      // Let the front of the cloth follow the leading knee and the back trail the other leg.
      const reach = legs.map(() => new T.Vector2());
      let movingHem = false;
      drape = (y, z) => {
        if (!movingHem) return 0;
        const hem = T.MathUtils.smoothstep(0.98 - y, 0, 0.73);
        const shin = T.MathUtils.smoothstep(0.6 - y, 0, 0.54);
        const a = T.MathUtils.lerp(reach[0].x, reach[0].y, shin);
        const b = T.MathUtils.lerp(reach[1].x, reach[1].y, shin);
        const front = T.MathUtils.smoothstep(z, -0.18, 0.18);
        const trailing = Math.min(0, a, b, Math.min(reach[0].y, reach[1].y) * shin);
        const leading = Math.max(0, a, b);
        return hem * T.MathUtils.lerp(trailing * 0.83, leading * (0.91 - shin * 0.32), front);
      };
      secondary.push((_, onFoot) => {
        const active = onFoot && body.rotation.x > 0.0001;
        if (!active && !movingHem) return;
        movingHem = active;
        legs.forEach(({ hip, knee, boot }, i) => {
          const thigh = knee.position.y * Math.sin(hip.rotation.x);
          const shin = hip.rotation.x + knee.rotation.x;
          const ankle = thigh + boot.position.y * Math.sin(shin);
          reach[i].set(thigh, ankle);
        });
        if (!robe.visible) return;
        for (let i = 0; i < sp.count; i++) {
          const y = rest[i * 3 + 1], z = rest[i * 3 + 2];
          const offset = drape(y + robe.position.y, z);
          sp.setXYZ(i, rest[i * 3], y + Math.abs(offset) * 0.55, z + offset);
        }
        sp.needsUpdate = true;
      });
      robe.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      robe.customDistanceMaterial = new T.MeshDistanceMaterial({ side: T.DoubleSide });
      robe.customDepthMaterial.onBeforeCompile = bend;
      robe.customDistanceMaterial.onBeforeCompile = bend;
      robe.customDepthMaterial.customProgramCacheKey = robe.customDistanceMaterial.customProgramCacheKey = () => 'movingRobe2';
  }

  // belt with buckle, pouch
  const belt = add(body, new T.CylinderGeometry(waistR + 0.012, waistR + 0.012, 0.05, 32), leather(0x2a1a0e), 0, 1.15);
  belt.scale.z = 0.76;
  const buckle = add(body, new T.BoxGeometry(0.045, 0.045, 0.014), gold(), 0, 1.15, (waistR + 0.014) * 0.76 + 0.006);
  const pouches = [
    add(body, new T.BoxGeometry(0.08, 0.09, 0.05), leather(0x4a3220), -(waistR + 0.02), 1.06, 0.03),
    add(body, new T.BoxGeometry(0.084, 0.02, 0.054), leather(0x2a1a0e), -(waistR + 0.02), 1.1, 0.03)
  ];

  P(add(body, new T.CylinderGeometry(0.048 * w, 0.056 * w, 0.1, 16), skin, 0, 1.58));

  // ---- arms: upper arm, elbow, forearm, hand ----------------------------------------------------------
  const handBuilder = () => {
    const h = new T.Group();
    P(add(h, new T.BoxGeometry(0.07, 0.08, 0.03), handMat, 0, -0.045));                                // palm
    P(add(h, new T.SphereGeometry(0.02, 10, 8), handMat, 0.012, -0.05, 0.012)).scale.set(1.3, 1, 0.6);   // thenar pad
    for (let i = 0; i < 4; i++) {
      const len = [0.038, 0.044, 0.046, 0.036][i];
      const fx = -0.026 + i * 0.0175;
      const f1 = new T.Group();                                                                        // two phalanges, curled
      f1.position.set(fx, -0.088, 0.006);
      f1.rotation.x = 0.55;
      f1.userData.curl = 1.45;                                                                         // closes round a held handle
      add(f1, new T.SphereGeometry(0.0095, 8, 6), handMat);                                            // knuckle
      add(f1, new T.CylinderGeometry(0.0088, 0.0078, len, 8), handMat, 0, -len / 2);
      const f2 = new T.Group();
      f2.position.y = -len;
      f2.rotation.x = 0.7;
      f2.userData.curl = 1.5;
      f1.add(f2);
      add(f2, new T.SphereGeometry(0.0078, 8, 6), handMat);
      add(f2, new T.CylinderGeometry(0.0078, 0.0068, len * 0.8, 8), handMat, 0, -len * 0.4);
      if (armor !== 'plate') add(f2, new T.SphereGeometry(0.0058, 6, 5), mat(null, 0xf0d8d0, { roughness: 0.3 }), 0, -len * 0.8, 0.003).scale.set(1, 0.7, 0.8); // nail
      h.add(P(f1));
    }
    const th1 = new T.Group();                                                                         // thumb
    th1.position.set(0.04, -0.045, 0.014);
    th1.rotation.z = 0.7;
    add(th1, new T.CylinderGeometry(0.0105, 0.0095, 0.035, 8), handMat, 0, -0.0175);
    const th2 = new T.Group();
    th2.position.y = -0.035;
    th2.rotation.x = 0.4;
    th1.add(th2);
    add(th2, new T.SphereGeometry(0.0095, 8, 6), handMat);
    add(th2, new T.CylinderGeometry(0.0095, 0.0082, 0.03, 8), handMat, 0, -0.015);
    h.add(P(th1));
    if (armor === 'plate') {
      add(h, new T.CylinderGeometry(0.044, 0.04, 0.05, 16), steel(0xa9b0ba), 0, 0.0);                  // gauntlet cuff
      add(h, new T.BoxGeometry(0.074, 0.03, 0.036), steel(0x8a929c), 0, -0.075, 0.003);                // knuckle guard
    } else {
      P(add(h, new T.TorusGeometry(0.034, 0.007, 6, 14), leather(0x3a2616), 0, -0.005)).rotation.x = Math.PI / 2; // wrist strap
    }
    return h;
  };
  const arms = [];
  const trapBits = [];
  // Shoulder girdle: a yoke across the top of the torso, trapezius slopes up to the neck and armpit webbing,
  // so the arms grow out of the body instead of hanging beside it.
  const shoulderX = 0.215 * w + 0.025;
  const yoke = P(add(body, new T.CylinderGeometry(0.058 * w, 0.058 * w, shoulderX * 2, 20), sleeveMat, 0, 1.465));
  yoke.rotation.z = Math.PI / 2;
  yoke.scale.set(1, 1, 0.9);
  for (const side of [-1, 1]) {
    const trap = P(add(body, new T.SphereGeometry(0.075 * w, 16, 12), armor === 'plate' || armor === 'chain' ? torsoMat : (armor === 'leather' ? torsoMat : skin), side * 0.085 * w, 1.53, -0.005));
    trap.scale.set(1.5, 0.6, 0.9);
    trap.rotation.z = side * -0.35;
    if (trap.material === skin) trapBits.push(trap);
    const pit = P(add(body, new T.SphereGeometry(0.07 * w, 14, 10), sleeveMat, side * 0.18 * w, 1.34, 0));
    pit.scale.set(0.8, 1.5, 1.0);                                                                 // chest-to-arm webbing
  }
  for (const side of [-1, 1]) {
    const shoulder = new T.Group();
    shoulder.position.set(side * shoulderX, 1.46, 0);
    P(add(shoulder, new T.SphereGeometry(0.052 * w, 18, 14), sleeveMat));                                                 // deltoid ball joint
    P(add(shoulder, new T.CylinderGeometry(0.056 * w, 0.042 * w, 0.3, 20), sleeveMat, 0, -0.15));
    P(add(shoulder, new T.SphereGeometry(0.048 * w, 14, 10), sleeveMat, 0, -0.1, 0.015)).scale.set(1, 1.6, 1);   // biceps/deltoid mass
    if (!longRobe) P(add(shoulder, new T.TorusGeometry(0.047 * w, 0.006, 6, 18), trimMat, 0, -0.27)).rotation.x = Math.PI / 2; // seam
    const elbow = new T.Group();
    elbow.position.y = -0.3;
    shoulder.add(elbow);
    P(add(elbow, new T.SphereGeometry(0.034 * w, 14, 10), sleeveMat));
    if (longRobe) {
      // Open sleeve over a bare forearm that reaches from the elbow into the hand, so the sleeve never floats free of the arm.
      P(add(elbow, new T.CylinderGeometry(0.034 * w, 0.028 * w, 0.28, 14), skin, 0, -0.14));
      const bell = lathe([[0.07, -0.26], [0.068, -0.24], [0.052, -0.14], [0.05, -0.09], [0.042, -0.06], [0.014, -0.04], [0, -0.04]]);
      add(elbow, bell, clothDouble);
      add(elbow, new T.TorusGeometry(0.07 * w, 0.005, 8, 28), trimMat, 0, -0.26).rotation.x = Math.PI / 2;
    } else {
      P(add(elbow, new T.CylinderGeometry(0.04 * w, 0.032 * w, 0.27, 18), sleeveMat, 0, -0.135));
      P(add(elbow, new T.SphereGeometry(0.038 * w, 12, 10), sleeveMat, 0, -0.06, 0.01)).scale.set(1, 1.7, 1);    // forearm muscle
      P(add(elbow, new T.TorusGeometry(0.034 * w, 0.007, 6, 16), leather(0x3a2616), 0, -0.25)).rotation.x = Math.PI / 2; // cuff
    }
    if (armor === 'plate') {
      add(elbow, new T.SphereGeometry(0.05 * w, 14, 10), steel());
      add(elbow, new T.CylinderGeometry(0.046 * w, 0.037 * w, 0.2, 18), steel(), 0, -0.14);              // vambrace
      add(shoulder, new T.CylinderGeometry(0.066 * w, 0.054 * w, 0.2, 20), steel(0xb4bcc7), 0, -0.14);   // rerebrace: plate over the whole upper arm
      const dome = (r, theta, mat, y, sx, sy) => {
        const m = mat.clone(); m.side = T.DoubleSide;
        const o = add(shoulder, new T.SphereGeometry(r * w, 20, 14, 0, Math.PI * 2, 0, Math.PI * theta), m, 0, y);
        o.scale.set(sx, sy, sx);
        return o;
      };
      dome(0.095, 0.55, steel(0xc6ccd6), 0.02, 1.1, 0.85);                                                // pauldron
    } else if (armor === 'chain') {
      const pm = leather(0x4a3220).clone(); pm.side = T.DoubleSide;
      const pauldron = add(shoulder, new T.SphereGeometry(0.075 * w, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), pm, 0, 0.02);
      pauldron.scale.set(1.1, 0.8, 1.1);
    } else if (armor === 'leather') {
      add(elbow, new T.CylinderGeometry(0.043 * w, 0.036 * w, 0.14, 16), leather(0x3a2616), 0, -0.2);      // bracer
    } else if (!longRobe) {
      P(add(elbow, new T.TorusGeometry(0.036 * w, 0.008, 8, 16), trimMat, 0, -0.27)).rotation.x = Math.PI / 2;
    }
    const hand = handBuilder();
    hand.position.y = -0.27;
    elbow.add(hand);
    shoulder.rotation.z = side * 0.06;
    body.add(shoulder);
    arms.push({ shoulder, elbow, hand });
  }
  const rightArm = arms[0], leftArm = arms[1];
  // everything built so far is the procedural body; a generated armour mesh hides all of it
  const structural = [];
  body.traverse((o) => { if (o.isMesh) structural.push(o); });

  // ---- head ---------------------------------------------------------------------------------------------
  const head = new T.Group();
  head.position.y = 1.72;
  head.position.z = -0.05;
  body.add(head);
  // parts are tagged 'skin' (hidden once the realistic head is attached) or 'hat' (kept)
  let headPart = 'skin';
  const rawHeadAdd = head.add.bind(head);
  head.add = (...objs) => { for (const o of objs) o.userData.part = o.userData.part ?? headPart; return rawHeadAdd(...objs); };
  const faceW = { Narrow: 0.9, Broad: 1.1, Round: 1.06, Angular: 0.96 }[ap?.face] ?? 1;
  const faceH = { Narrow: 1.06, Round: 0.95, Angular: 1.04 }[ap?.face] ?? 1;
  const skull = add(head, new T.SphereGeometry(0.105, 40, 28), skin);
  skull.scale.set(0.92 * faceW * (race.tusks ? 1.1 : 1), 1.12 * faceH, 1.0);
  const jaw = add(head, new T.SphereGeometry(0.075, 28, 20), skin, 0, -0.065, 0.025);
  jaw.scale.set(0.95 * faceW * (ap?.face === 'Angular' ? 0.85 : 1) * (race.tusks ? 1.25 : 1), 0.85, 0.95);
  for (const side of [-1, 1]) {
    add(head, new T.SphereGeometry(0.018, 24, 16), mat(null, 0xf4f1ea, { roughness: 0.15 }), side * 0.04, 0.02, 0.092).scale.set(1, 0.8, 0.6);
    const iris = add(head, new T.CircleGeometry(0.0098, 32), new T.MeshStandardMaterial({ map: irisTexture(T, EYE_COLORS[ap?.eyes] ?? [0x3a6a9a, 0x3a7a4a, 0x5a3a1a, 0x2a2a2a][seed % 4]), roughness: 0.3 }), side * 0.04, 0.02, 0.1032);
    iris.userData.iris = true;
    const cornea = add(head, new T.SphereGeometry(0.0108, 20, 14), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0.1, depthWrite: false }), side * 0.04, 0.02, 0.1005);
    cornea.scale.set(1, 1, 0.42);
    const brow = add(head, new T.BoxGeometry(0.036, race.tusks ? 0.014 : 0.007, 0.012), hairMat, side * 0.042, 0.05, 0.095);
    brow.rotation.z = side * (race.tusks ? -0.25 : -0.1);
    if (race.ears) {
      add(head, new T.ConeGeometry(0.02, 0.1, 8), skin, side * 0.1, 0.03, -0.005).rotation.z = -side * 1.15;
    } else {
      add(head, new T.SphereGeometry(0.02, 10, 8), skin, side * 0.098, 0, 0).scale.set(0.5, 1, 0.8);
    }
    if (race.tusks) add(head, new T.ConeGeometry(0.009, 0.045, 8), mat(null, 0xeeeedd), side * 0.032, -0.085, 0.1);
  }
  if (race.bigNose) add(head, new T.SphereGeometry(0.03, 14, 10), skin, 0, -0.012, 0.11);
  else add(head, new T.ConeGeometry(0.014, 0.04, 10), skin, 0, -0.012, 0.106).rotation.x = Math.PI / 2;
  add(head, new T.BoxGeometry(0.04, 0.006, 0.01), mat(null, 0x8a3a3a), 0, -0.062, 0.1);

  // ---- face detail: lids, lashes, nose, lips, cheeks, chin ---------------------------------------------
  const lipMat = mat(null, female ? 0xb04a55 : 0x9a4a4a, { roughness: 0.4 });
  const shadow = mat(null, new T.Color(race.skin).multiplyScalar(0.8).getHex(), { roughness: 0.8 });
  for (const side of [-1, 1]) {
    const lid = add(head, new T.SphereGeometry(0.02, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), skin, side * 0.04, 0.026, 0.093);   // upper eyelid
    lid.scale.set(1.05, 0.6, 0.7); lid.rotation.x = 0.5;
    add(head, new T.BoxGeometry(0.03, 0.004, 0.006), shadow, side * 0.04, 0.0, 0.096);                                              // lower lid line
    add(head, new T.SphereGeometry(0.0035, 6, 5), mat(null, 0xffffff, { roughness: 0.05 }), side * 0.037, 0.024, 0.1052);             // eye highlight
    add(head, new T.SphereGeometry(0.0016, 6, 5), mat(null, 0xffffff, { roughness: 0.05 }), side * 0.044, 0.016, 0.1052);            // second glint
    if (female) add(head, new T.BoxGeometry(0.034, 0.004, 0.006), hairMat, side * 0.04, 0.034, 0.1).rotation.z = side * -0.1;      // lashes
    add(head, new T.SphereGeometry(0.026, 14, 10), skin, side * 0.056, -0.028, 0.075).scale.set(1, 0.75, 0.6);                      // cheekbone
    add(head, new T.SphereGeometry(0.006, 8, 6), shadow, side * 0.012, -0.024, 0.108);                                               // nostril
    add(head, new T.SphereGeometry(0.014, 10, 8), skin, side * 0.014, -0.02, 0.104).scale.set(1, 0.8, 0.8);                        // nose wing
    add(head, new T.SphereGeometry(0.01, 8, 6), lipMat, side * 0.012, -0.058, 0.101).scale.set(1.3, 0.5, 0.6);                      // upper lip
    if (!race.ears) add(head, new T.TorusGeometry(0.01, 0.003, 6, 10), shadow, side * 0.104, 0, 0.002).rotation.y = Math.PI / 2;     // inner ear
  }
  add(head, new T.BoxGeometry(0.012, 0.045, 0.01), skin, 0, 0.012, 0.1);                                                            // nose bridge
  add(head, new T.SphereGeometry(0.014, 10, 8), lipMat, 0, -0.07, 0.098).scale.set(1.9, 0.5, 0.6);                                  // lower lip
  add(head, new T.SphereGeometry(0.02, 12, 8), skin, 0, -0.1, 0.085).scale.set(1.1, 0.8, 0.8);                                      // chin
  add(head, new T.BoxGeometry(0.03, 0.003, 0.004), shadow, 0, -0.0655, 0.105);                                                      // mouth line

  if (race.fiend) {
    // Angry monster face: heavy scowling brow, flat wide nose, snarling open mouth with fangs, huge ears and a jutting jaw.
    const darkSkin = mat(null, new T.Color(race.skin).multiplyScalar(0.55).getHex(), { roughness: 0.9 });
    const fangMat = mat(null, 0xefe8cc, { roughness: 0.4 });
    const gum = mat(null, 0x5a1218, { roughness: 0.6 });
    const gold = mat(null, 0xd4af37, { metalness: 0.8, roughness: 0.3 });
    for (const side of [-1, 1]) {
      const ridge = add(head, new T.BoxGeometry(0.056, 0.017, 0.022), darkSkin, side * 0.037, 0.046, 0.098);
      ridge.rotation.z = side * 0.5;
      add(head, new T.SphereGeometry(0.03, 14, 10), darkSkin, side * 0.04, 0.028, 0.092).scale.set(1.2, 0.45, 0.5);                  // heavy lid over each eye
      add(head, new T.BoxGeometry(0.004, 0.034, 0.004), darkSkin, side * 0.03, -0.05, 0.104).rotation.z = side * 0.35;                // snarl line
      add(head, new T.SphereGeometry(0.008, 8, 6), mat(null, 0x140606), side * 0.017, -0.031, 0.121);                                // wide nostril
      add(head, new T.ConeGeometry(0.03, 0.15, 8), skin, side * 0.108, 0.05, -0.005).rotation.z = -side * 1.0;                       // huge pointed ear
      add(head, new T.ConeGeometry(0.0065, 0.026, 6), fangMat, side * 0.02, -0.069, 0.108).rotation.x = Math.PI;                     // upper fang
    }
    add(head, new T.SphereGeometry(0.033, 14, 10), skin, 0, -0.027, 0.108).scale.set(1.45, 0.8, 0.85);                                // flat wide nose
    add(head, new T.BoxGeometry(0.05, 0.02, 0.01), gum, 0, -0.07, 0.106);                                                           // open mouth
    add(head, new T.BoxGeometry(0.038, 0.004, 0.004), fangMat, 0, -0.0615, 0.11);                                                    // upper teeth
    add(head, new T.BoxGeometry(0.03, 0.007, 0.004), mat(null, 0xb02a34), 0, -0.076, 0.109);                                         // tongue
    add(head, new T.SphereGeometry(0.03, 12, 8), skin, 0, -0.1, 0.09).scale.set(1.4, 0.9, 1);                                        // jutting chin
    add(head, new T.TorusGeometry(0.013, 0.003, 6, 12), gold, -0.109, -0.012, 0).rotation.y = Math.PI / 2;                           // earring
    if (seed % 3 === 0) add(head, new T.BoxGeometry(0.003, 0.05, 0.003), mat(null, 0x7a2a22), 0.05, -0.012, 0.099).rotation.z = 0.5;  // scar
    if (seed % 2 === 0) add(head, new T.TorusGeometry(0.009, 0.002, 6, 12), gold, 0, -0.04, 0.12);                                   // nose ring
  }
  if (race.bigHead) head.scale.setScalar(race.bigHead);
  if (race.longArms) arms.forEach(a => a.shoulder.scale.y = race.longArms);

  // ---- photographic face pass: socket shading, brow hair, lashes, nose, lips, folds, blush, ear, neck -----
  const shade = (k) => { const m = mat(null, new T.Color(skinColor).multiplyScalar(k).getHex(), { roughness: 0.85 }); m.userData.faceSkin = true; return m; };
  const tint = (hex, opacity) => new T.MeshBasicMaterial({ color: hex, transparent: true, opacity, depthWrite: false });
  const socketMat = shade(0.86), foldMat = shade(0.8), liftMat = shade(1.06);
  const browStrandMat = hairMat;
  for (const side of [-1, 1]) {
    add(head, new T.SphereGeometry(0.027, 18, 12), socketMat, side * 0.04, 0.02, 0.085).scale.set(1.15, 0.95, 0.35);                      // eye socket
    add(head, new T.SphereGeometry(0.03, 16, 10), liftMat, side * 0.045, 0.052, 0.083).scale.set(1.5, 0.4, 0.55);                        // brow ridge
    add(head, new T.SphereGeometry(0.003, 6, 5), mat(null, 0xd98a8a, { roughness: 0.4 }), side * 0.022, 0.019, 0.1);                     // tear duct
    add(head, new T.BoxGeometry(0.03, 0.0028, 0.005), mat(null, 0x1a100c), side * 0.04, 0.0335, 0.1012).rotation.z = side * -0.1;         // upper lash line
    const tuft = race.tusks ? 0.011 : 0.006;
    for (let k = 0; k < 11; k++) {                                                                                                         // individual brow hairs
      const t = k / 10;
      const bx = side * (0.02 + t * 0.048);
      const by = 0.05 + Math.sin(t * Math.PI) * 0.007 - t * 0.003;
      const hairBrow = add(head, new T.BoxGeometry(0.009, 0.0022, 0.004), browStrandMat, bx, by + (k % 2) * 0.002, 0.099 - t * 0.012);
      hairBrow.rotation.z = side * (0.35 - t * 0.9) * (race.tusks ? 1.3 : 1);
      void tuft;
    }
    for (let k = 0; k < 6; k++) {                                                                                                          // lower lashes
      add(head, new T.BoxGeometry(0.0016, 0.004, 0.003), mat(null, 0x2a1a14), side * (0.04 + (k - 2.5) * 0.0055), 0.0045, 0.1);
    }
    add(head, new T.SphereGeometry(0.02, 12, 8), tint(0xd05a55, 0.13), side * 0.058, -0.032, 0.088).scale.set(1.2, 0.9, 0.25);               // cheek blush
    add(head, new T.SphereGeometry(0.014, 10, 8), tint(0x5a3a50, 0.12), side * 0.04, -0.002, 0.097).scale.set(1.5, 0.45, 0.2);              // under-eye shade
    const fold = add(head, new T.BoxGeometry(0.003, 0.034, 0.005), foldMat, side * 0.03, -0.048, 0.101);                                   // nasolabial fold
    fold.rotation.z = side * 0.3;
    add(head, new T.SphereGeometry(0.004, 6, 5), foldMat, side * 0.0185, -0.0655, 0.1);                                                    // mouth corner
    add(head, new T.SphereGeometry(0.0095, 10, 8), skin, side * 0.0075, -0.052, 0.105).scale.set(0.55, 1.2, 0.6);                          // philtrum ridge
    add(head, new T.SphereGeometry(0.011, 10, 8), skin, side * 0.103, -0.026, 0.003).scale.set(0.5, 0.9, 0.7);                              // ear lobe
    add(head, new T.SphereGeometry(0.016, 10, 8), skin, side * 0.05, -0.088, 0.084).scale.set(1.2, 0.8, 0.5);                               // jaw / cheek mass
  }
  add(head, new T.SphereGeometry(0.0115, 14, 10), skin, 0, -0.021, 0.111).scale.set(1, 0.85, 0.85);                                      // nose tip
  add(head, new T.BoxGeometry(0.012, 0.004, 0.006), shade(0.72), 0, -0.0335, 0.108);                                                     // nose underside shadow
  add(head, new T.SphereGeometry(0.009, 10, 8), shade(0.82), 0, -0.058, 0.1).scale.set(1.9, 0.35, 0.6);                                  // lip seam shadow
  add(head, new T.SphereGeometry(0.004, 8, 6), tint(0xffffff, 0.35), 0.0, -0.0705, 0.1015).scale.set(2.4, 0.6, 0.4);                      // lower-lip sheen
  add(head, new T.SphereGeometry(0.01, 10, 8), shade(0.8), 0, -0.083, 0.094).scale.set(1.6, 0.35, 0.5);                                  // mentolabial crease
  add(head, new T.SphereGeometry(0.03, 14, 10), liftMat, 0, 0.082, 0.085).scale.set(1.6, 0.9, 0.35);                                     // forehead plane
  add(head, new T.SphereGeometry(0.008, 8, 6), shade(0.92), 0, 0.048, 0.103).scale.set(1.2, 0.8, 0.4);                                   // glabella
  const neckBits = [];
  if (!female) neckBits.push(add(body, new T.SphereGeometry(0.014, 10, 8), skin, 0, 1.56, 0.046 * w));                                  // Adam's apple
  neckBits[0]?.scale.set(0.8, 1.1, 0.9);
  for (const side of [-1, 1]) { const s = add(body, new T.SphereGeometry(0.022 * w, 12, 8), skin, side * 0.045 * w, 1.54, -0.005); s.scale.set(0.8, 1.6, 1); neckBits.push(s); } // neck sinew

  headPart = 'hat';
  const helmed = !!eq.head && armorKind(eq.head) !== 'none';
  const hatKind = ap?.hat && ap.hat !== 'Auto' ? ap.hat : (look.hat === 'wizard' ? 'Wizard' : look.hat === 'feather' ? 'Feather' : look.hood ? 'Hood' : 'None');
  const hatHex = PALETTE[ap?.hatColor];
  const hatMat = hatHex !== undefined ? cloth(hatHex) : clothMat;
  const hatDouble = hatHex !== undefined ? cloth(hatHex, true) : clothDouble;
  const hatted = !['None', 'Circlet'].includes(hatKind);
  const covered = helmed || hatted;
  const style = ap?.hairStyle || (female ? 'Long' : (seed % 3 === 0 ? 'Ponytail' : 'Short'));
  const bald = style === 'Bald' || style === 'Shaved';
  if (helmed) {
    const helm = buildHelm(T, kit, /leather/i.test(eq.head) ? 'leather' : cls === 'Paladin' ? 'crest' : info.helmStyle);
    helm.userData.helm = true;
    head.add(helm);
  } else if (['Wizard', 'Feather', 'Cap', 'Wide-brim', 'Turban'].includes(hatKind)) {
    head.add(buildHat(T, kit, hatKind, hatDouble));
  } else if (hatKind === 'Hood') {
    const hood = buildHood(T, hatDouble);
    head.add(hood);
    if (look.mask) {
      const mask = new T.CylinderGeometry(0.098, 0.09, 0.135, 28, 10, true, -1.03, 2.06);
      const p = mask.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), x = p.getX(i);
        p.setZ(i, p.getZ(i) + 0.018 + 0.023 * Math.exp(-540 * x * x) + 0.004 * Math.cos(136 * y + 25 * Math.abs(x)));
        p.setY(i, y + 0.018 * Math.exp(-480 * x * x));
      }
      mask.computeVertexNormals();
      add(hood, mask, cloth(0x19181a, true), 0, -0.105);
    }
  } else if (hatKind === 'Beret') {
    const mount = new T.Group();
    head.add(mount);
    const b = add(mount, new T.SphereGeometry(0.127, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), hatMat, 0.019, 0.046);
    b.scale.set(1.05, 0.65, 1); b.rotation.z = -0.2;
    const tip = add(mount, new T.SphereGeometry(0.009, 8, 6), hatMat, 0.03, 0.126, 0);
    const url = './models/hat_mint_beret.glb';
    requestHeadAsset(url).then(() => {
      const source = headAssets.get(url);
      if (!source) return;
      source.traverse((o) => {
        if (!o.isMesh) return;
        const material = new T.MeshStandardMaterial({ map: o.material.map, roughness: 0.9 });
        const tint = new T.Color(hatHex ?? clothHex);
        material.onBeforeCompile = (sh) => {
          sh.uniforms.hatTint = { value: tint };
          sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 hatTint;\nvoid main() {').replace('#include <map_fragment>',
            '#include <map_fragment>\n{ float l = sqrt(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))); diffuseColor.rgb = hatTint * clamp(0.6 + 2.0 * l, 0.6, 1.3); }');
        };
        const beret = new T.Mesh(o.geometry, material);
        beret.scale.set(0.13, 0.12, 0.13);
        beret.position.y = 0.109;
        beret.rotation.z = -0.086;
        mount.add(beret);
      });
      if (mount.children.length) { b.visible = false; tip.visible = false; }
    });
  } else if (!bald) {
    headPart = 'skin';
    const cap = add(head, new T.SphereGeometry(0.113, 32, 20, 0, Math.PI * 2, 0, Math.PI * (female ? 0.62 : 0.52)), hairMat, 0, 0.012);
    cap.scale.set(0.96, 1.15, 1.08);
    cap.rotation.x = -0.22;
    add(head, new T.BoxGeometry(0.15, 0.02, 0.02), hairMat, 0, 0.07, 0.1);                               // fringe
    if (look.band) add(head, new T.TorusGeometry(0.1, 0.01, 8, 28), mat('cloth', 0xb03a2e), 0, 0.05).rotation.x = Math.PI / 2;
  }
  headPart = 'hat';
  if (hatKind === 'Circlet' && !helmed) {
    const circlet = new T.Group();
    head.add(circlet);
    const band = add(circlet, new T.TorusGeometry(0.105, 0.005, 8, 48), hatHex !== undefined ? mat(null, hatHex, { metalness: 0.8, roughness: 0.3 }) : gold(), 0, 0.042);
    band.rotation.x = Math.PI / 2 + 0.11;
    add(circlet, new T.OctahedronGeometry(0.014, 1), mat(null, 0x3a6aff, { roughness: 0.1 }), 0, 0.03, 0.106);
  }
  if (look.leaves) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const leaf = add(head, new T.SphereGeometry(0.022, 8, 6), mat(null, i % 3 ? 0x3aa05a : 0x2a7a3a), Math.cos(a) * 0.112, 0.07, Math.sin(a) * 0.112);
      leaf.scale.set(1, 0.4, 1.8); leaf.rotation.y = -a;
    }
  }
  headPart = 'skin';
  if (!covered && !bald) {
    // individual strands and locks over the cap, plus sideburns
    const lenK = { Cropped: 0.5, Pixie: 0.6, Long: 1.2, Wild: 1.5 }[style] ?? 1;
    const strands = female ? 22 : 16;
    for (let i = 0; i < strands; i++) {
      const a = -Math.PI * 0.85 + (i / (strands - 1)) * Math.PI * 1.7;
      const len = (0.07 + ((seed + i * 7) % 5) * 0.012) * lenK;
      const lock = add(head, new T.ConeGeometry(0.014, len, 6), hairMat, Math.sin(a) * 0.116, 0.07 - (i % 3) * 0.02, Math.cos(a) * 0.112 - 0.01);
      lock.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5);
      lock.rotation.x += Math.PI;
    }
    for (const side of [-1, 1]) add(head, new T.BoxGeometry(0.014, 0.06, 0.02), hairMat, side * 0.095, -0.03, 0.04);                   // sideburn
    add(head, new T.SphereGeometry(0.03, 10, 8), hairMat, 0.03, 0.115, 0.07).scale.set(1.8, 0.6, 1);                                   // swept fringe tuft
    const longHair = ['Long', 'Braided', 'Wild', 'Curly'].includes(style);
    if (longHair && female) {
      for (const side of [-1, 1]) {                                                                                                    // face-framing locks
        const lock = add(head, new T.CylinderGeometry(0.014, 0.006, 0.3, 8), hairMat, side * 0.1, -0.12, 0.03);
        lock.rotation.z = side * 0.06;
      }
    }
    if (longHair) {
      const back = add(head, new T.CylinderGeometry(0.1, 0.05, style === 'Wild' ? 0.5 : 0.42, 20, 1, true), cloth(hairColor, true), 0, -0.16, -0.075);
      back.material = hairMat.clone(); back.material.side = T.DoubleSide;
      for (let i = 0; i < 7; i++) {                                                                                                    // wavy strands down the back
        const a = -0.9 + i * 0.3;
        const st = add(head, new T.TorusGeometry(0.02, 0.006, 6, 10, Math.PI * 1.5), hairMat, Math.sin(a) * 0.09, -0.3 - (i % 2) * 0.04, -0.09 - Math.cos(a) * 0.03);
        st.rotation.y = a;
      }
    }
    if (style === 'Braided') {
      for (let i = 0; i < 7; i++) add(head, new T.SphereGeometry(0.024 - i * 0.001, 8, 6), hairMat, 0, -0.12 - i * 0.045, -0.13).scale.set(1, 1.3, 1);
      add(head, new T.TorusGeometry(0.02, 0.006, 6, 10), mat(null, 0xb03a2e), 0, -0.44, -0.13).rotation.x = Math.PI / 2;
    } else if (style === 'Ponytail') {
      add(head, new T.CylinderGeometry(0.02, 0.012, 0.2, 10), hairMat, 0, -0.09, -0.12).rotation.x = -0.4;
      add(head, new T.TorusGeometry(0.02, 0.008, 6, 12), leather(0x24170d), 0, -0.02, -0.12);                                         // tie
    } else if (style === 'Bun') {
      add(head, new T.SphereGeometry(0.05, 14, 10), hairMat, 0, 0.0, -0.12);
      add(head, new T.TorusGeometry(0.04, 0.008, 6, 14), leather(0x24170d), 0, 0.0, -0.12);
    } else if (style === 'Topknot') {
      add(head, new T.SphereGeometry(0.045, 14, 10), hairMat, 0, 0.14, -0.02);
      add(head, new T.TorusGeometry(0.036, 0.007, 6, 14), cloth(0xb03a2e), 0, 0.11, -0.02).rotation.x = Math.PI / 2;
    } else if (style === 'Mohawk') {
      for (let i = 0; i < 9; i++) add(head, new T.ConeGeometry(0.014, 0.08 - Math.abs(i - 4) * 0.005, 6), hairMat, 0, 0.12 - Math.abs(i - 4) * 0.004, -0.1 + i * 0.026).rotation.x = -0.1 * (i - 4);
    } else if (style === 'Curly') {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        add(head, new T.SphereGeometry(0.03, 8, 6), hairMat, Math.sin(a) * 0.105, 0.07 - (i % 2) * 0.04, Math.cos(a) * 0.1 - 0.015);
      }
    }
  }
  const beardStyle = ap ? ap.beard : (race.beard && !female ? 'Braided' : 'None');
  const mouthPart = (r, y, z, sx, sy, sz) => add(head, new T.SphereGeometry(r, 10, 8), hairMat, 0, y, z).scale.set(sx, sy, sz);
  if (beardStyle && beardStyle !== 'None' && !female) {
    const full = ['Braided', 'Forked', 'Long', 'Full', 'Short'].includes(beardStyle);
    if (beardStyle === 'Stubble') {
      add(head, new T.SphereGeometry(0.082, 20, 14, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.4), mat(null, new T.Color(hairColor).lerp(new T.Color(skinColor), 0.6).getHex(), { roughness: 0.9 }), 0, -0.065, 0.03).scale.set(1.12, 1, 1.0);
    }
    if (beardStyle === 'Sideburns' || full) for (const side of [-1, 1]) add(head, new T.BoxGeometry(0.02, 0.09, 0.03), hairMat, side * 0.092, -0.05, 0.05);
    if (full) {
      const len = { Short: 0.12, Full: 0.2, Long: 0.38, Braided: 0.3, Forked: 0.3 }[beardStyle] * (race.beardLength ?? 1);
      const beard = add(head, new T.ConeGeometry(0.09, len, 20, 1), hairMat, 0, -0.1 - len * 0.4, 0.06);
      beard.rotation.x = Math.PI;
      if (beardStyle === 'Forked') {
        beard.visible = false;
        for (const side of [-1, 1]) add(head, new T.ConeGeometry(0.05, len, 12), hairMat, side * 0.035, -0.1 - len * 0.4, 0.07).rotation.set(Math.PI, 0, side * -0.18);
      }
      if (beardStyle === 'Braided') {
        for (let i = 0; i < 5; i++) {
          const st = add(head, new T.CylinderGeometry(0.008, 0.004, 0.22 - Math.abs(i - 2) * 0.03, 6), hairMat, (i - 2) * 0.025, -0.2, 0.11 - Math.abs(i - 2) * 0.01);
          st.rotation.z = (i - 2) * 0.05;
        }
        add(head, new T.CylinderGeometry(0.012, 0.012, 0.06, 8), gold(), 0, -0.3, 0.06);
        add(head, new T.TorusGeometry(0.04, 0.012, 8, 14), hairMat, 0, -0.065, 0.1).rotation.z = Math.PI / 2;
      }
    }
    if (beardStyle === 'Goatee') {
      const g2 = add(head, new T.ConeGeometry(0.03, 0.09, 12), hairMat, 0, -0.14, 0.09);
      g2.rotation.x = Math.PI;
    }
    if (beardStyle !== 'Stubble' && beardStyle !== 'Sideburns') {
      mouthPart(0.02, -0.045, 0.1, 3, 0.6, 0.8);                                                                                        // moustache
      for (const side of [-1, 1]) add(head, new T.ConeGeometry(0.008, beardStyle === 'Moustache' ? 0.08 : 0.05, 6), hairMat, side * 0.04, -0.05, 0.095).rotation.z = side * 1.3;
    }
  }

  // ---- tattoos and piercings -----------------------------------------------------------------------------
  headPart = 'mark';
  const ink = mat(null, 0x1f3a5a, { roughness: 0.6 });
  const paint = mat(null, 0xa82a2a, { roughness: 0.7 });
  const inkLine = (x, y, z, sx, sy, rz, m = ink) => { const b = add(head, new T.BoxGeometry(sx, sy, 0.004), m, x, y, z); b.rotation.z = rz; return b; };
  const tattoo = ap?.tattoo ?? 'None';
  if (tattoo === 'Tribal stripes') {
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) inkLine(side * 0.07, -0.03 - i * 0.012, 0.082 - i * 0.004, 0.03, 0.005, side * 0.4);
  } else if (tattoo === 'Cheek spiral') {
    const sp = add(head, new T.TorusGeometry(0.014, 0.0028, 6, 16), ink, 0.068, -0.03, 0.087); sp.rotation.y = 0.5;
    add(head, new T.TorusGeometry(0.007, 0.0028, 6, 12), ink, 0.068, -0.03, 0.087).rotation.y = 0.5;
  } else if (tattoo === 'Brow rune') {
    inkLine(0, 0.075, 0.103, 0.03, 0.004, 0); inkLine(0, 0.075, 0.103, 0.004, 0.03, 0); inkLine(0, 0.075, 0.103, 0.02, 0.004, 0.8); inkLine(0, 0.075, 0.103, 0.02, 0.004, -0.8);
  } else if (tattoo === 'Neck vine') {
    for (let i = 0; i < 3; i++) add(body, new T.TorusGeometry(0.052 * w + i * 0.002, 0.004, 5, 18), mat(null, 0x2a6a3a, { roughness: 0.6 }), 0, 1.545 + i * 0.022, 0).rotation.x = Math.PI / 2;
  } else if (tattoo === 'War paint') {
    for (const side of [-1, 1]) inkLine(side * 0.04, -0.005, 0.099, 0.04, 0.012, 0, paint);
    inkLine(0, 0.002, 0.108, 0.012, 0.03, 0, paint);
  } else if (tattoo === 'Arcane rune' || tattoo === 'Holy sign' || tattoo === 'Forehead mark' || tattoo === 'Woad leaves') {
    const col = tattoo === 'Holy sign' ? mat(null, 0xd4af37, { roughness: 0.4 }) : tattoo === 'Woad leaves' ? mat(null, 0x2a6aa0) : ink;
    if (tattoo === 'Forehead mark') add(head, new T.CircleGeometry(0.009, 14), paint, 0, 0.075, 0.104);
    else if (tattoo === 'Holy sign') { inkLine(0, 0.075, 0.103, 0.006, 0.034, 0, col); inkLine(0, 0.08, 0.103, 0.024, 0.006, 0, col); }
    else if (tattoo === 'Woad leaves') for (const side of [-1, 1]) for (let i = 0; i < 3; i++) inkLine(side * (0.066 + i * 0.004), -0.01 - i * 0.015, 0.083, 0.018, 0.007, side * (0.6 + i * 0.3), col);
    else { add(head, new T.TorusGeometry(0.014, 0.0028, 6, 16), col, 0, 0.078, 0.103); inkLine(0, 0.078, 0.104, 0.024, 0.003, 0.8, col); inkLine(0, 0.078, 0.104, 0.024, 0.003, -0.8, col); }
  }
  const pierce = new Set(ap?.piercings ?? []);
  const metal = gold();
  for (const side of [-1, 1]) {
    const ex = race.ears ? side * 0.102 : side * 0.092;
    if (pierce.has('Ear stud')) add(head, new T.SphereGeometry(0.006, 8, 6), metal, ex, -0.012, 0.006);
    if (pierce.has('Ear hoop')) add(head, new T.TorusGeometry(0.014, 0.0026, 6, 14), metal, ex, -0.03, 0.004).rotation.y = Math.PI / 2;
    if (pierce.has('Ear cuff')) { add(head, new T.TorusGeometry(0.012, 0.0028, 6, 14), steel(), ex, 0.04, 0).rotation.y = Math.PI / 2; add(head, new T.SphereGeometry(0.005, 8, 6), metal, ex, 0.052, 0); }
    if (pierce.has('Lip ring') && side === 1) add(head, new T.TorusGeometry(0.007, 0.002, 6, 12), metal, 0.014, -0.082, 0.098);
    if (pierce.has('Eyebrow ring') && side === 1) add(head, new T.TorusGeometry(0.006, 0.002, 6, 12), metal, 0.045, 0.02, 0.1);
    if (pierce.has('Tusk ring') && race.tusks) add(head, new T.TorusGeometry(0.008, 0.002, 6, 12), metal, side * 0.032, -0.078, 0.1).rotation.y = Math.PI / 2;
  }
  if (pierce.has('Nose ring')) add(head, new T.TorusGeometry(0.01, 0.002, 6, 12), metal, 0.014, -0.03, 0.106);

  if (tattoo === 'Skull mark') {
    add(head, new T.SphereGeometry(0.011, 10, 8), mat(null, 0xe8e4d8), 0.066, -0.028, 0.086).scale.set(1, 1.1, 0.4);
    for (const s of [-1, 1]) add(head, new T.CircleGeometry(0.0025, 6), mat(null, 0x050505), 0.066 + s * 0.004, -0.026, 0.0905);
    inkLine(0.066, -0.037, 0.0905, 0.008, 0.002, 0, mat(null, 0x050505));
  } else if (tattoo === 'Scar') {
    inkLine(-0.045, 0.03, 0.1, 0.002, 0.06, 0.25, mat(null, 0xb07070, { roughness: 0.9 }));
    for (let i = 0; i < 3; i++) inkLine(-0.045 + (i - 1) * 0.0045 - 0.004, 0.03 + (i - 1) * 0.018, 0.1005, 0.012, 0.0014, 0.25 + Math.PI / 2, mat(null, 0xc89090, { roughness: 0.9 }));
  } else if (tattoo === 'Mask paint') {
    const black = mat(null, 0x0c0c10, { roughness: 0.8 });
    inkLine(0, 0.022, 0.1, 0.108, 0.026, 0, black);
  }

  headPart = 'skin';

  // ---- demeanor: class temperament made visible (holy, evil, sneaky, smart) ------------------------------
  const demeanor = ap?.demeanor ?? 'Plain';
  const glow = (hex) => new T.MeshBasicMaterial({ color: hex });
  if (demeanor === 'Holy') {
    headPart = 'hat';
    add(head, new T.TorusGeometry(0.11, 0.006, 8, 36), glow(0xffe58a), 0, 0.2, -0.01).rotation.x = Math.PI / 2;
    const halo = add(head, new T.CircleGeometry(0.115, 32), new T.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.25, side: T.DoubleSide }), 0, 0.2, -0.01);
    halo.rotation.x = -Math.PI / 2;
    headPart = 'skin';
    for (const side of [-1, 1]) add(head, new T.BoxGeometry(0.036, 0.005, 0.01), hairMat, side * 0.042, 0.058, 0.095).rotation.z = side * 0.12;   // serene, lifted brows
  } else if (demeanor === 'Evil') {
    for (const side of [-1, 1]) {
      add(head, new T.SphereGeometry(0.0085, 10, 8), glow(0xff2a10), side * 0.04, 0.02, 0.1035).scale.set(1, 0.8, 0.5);
      add(head, new T.BoxGeometry(0.04, 0.009, 0.012), mat(null, 0x0c0808), side * 0.042, 0.05, 0.097).rotation.z = side * 0.5;                    // angry brows
    }
    add(head, new T.BoxGeometry(0.026, 0.0035, 0.005), mat(null, 0x2a0808), 0.0, -0.0655, 0.1055).rotation.z = 0.0;
    add(head, new T.BoxGeometry(0.008, 0.012, 0.006), mat(null, 0xeeeedd), 0.009, -0.07, 0.1035);                                                  // fang
  } else if (demeanor === 'Sneaky') {
    for (const side of [-1, 1]) {
      add(head, new T.BoxGeometry(0.034, 0.012, 0.008), shadow, side * 0.04, 0.03, 0.1005).rotation.z = side * -0.12;                              // heavy half-lids
      add(head, new T.BoxGeometry(0.036, 0.006, 0.012), hairMat, side * 0.042, 0.046, 0.095).rotation.z = side * 0.25;                              // one-sided scheming brows
    }
    add(head, new T.BoxGeometry(0.014, 0.004, 0.006), mat(null, 0x6a2a2a), 0.017, -0.063, 0.103).rotation.z = 0.5;                                  // smirk
  } else if (demeanor === 'Smart') {
    const rim = mat(null, 0x2a2a30, { metalness: 0.7, roughness: 0.3 });
    for (const side of [-1, 1]) {
      add(head, new T.TorusGeometry(0.024, 0.0023, 6, 20), rim, side * 0.04, 0.02, 0.108);
      add(head, new T.CircleGeometry(0.0235, 18), new T.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.18 }), side * 0.04, 0.02, 0.1085);
      add(head, new T.BoxGeometry(0.003, 0.003, 0.1), rim, side * 0.066, 0.02, 0.058);                                                              // temple arm
    }
    add(head, new T.BoxGeometry(0.018, 0.003, 0.003), rim, 0, 0.026, 0.109);                                                                        // bridge
    for (const side of [-1, 1]) add(head, new T.BoxGeometry(0.036, 0.005, 0.01), hairMat, side * 0.042, 0.062, 0.095).rotation.z = side * -0.05;     // high, thoughtful brows
  }

  // ---- back/belt gear and class extras -----------------------------------------------------------------
  const backZ = -0.2;
  if (eq.back) {
    const color = info.villager ? 0x51482d : info.vampire ? 0x480c17 : cls === 'Ranger' ? 0x2f4a2a : (cls === 'Paladin' ? 0xa83232 : [0x4a2a6a, 0x2a4a6a, 0x6a2a2a][seed % 3]);
    const cloakPivot = new T.Group();
    cloakPivot.position.y = 1.505;
    body.add(cloakPivot);
    if (info.vampire) {
      const collar = add(cloakPivot, new T.CylinderGeometry(0.23, 0.145, 0.22, 32, 1, true, Math.PI - 1.74, 3.48), cloth(color, true), 0, 0.085, -0.025);
      collar.rotation.x = -0.23;
    }
    const cloak = add(cloakPivot, new T.CylinderGeometry(0.235 * w, 0.37 * w, 0.95, 28, 6, true, Math.PI - 1.15, 2.3), cloth(color, true), 0, -0.475, -0.03);
    cloak.scale.z = 0.95;
    secondary.push(sway => { cloakPivot.rotation.z = sway * 0.045; });
    add(body, new T.SphereGeometry(0.02, 10, 8), gold(), 0, 1.52, 0.13);
    add(body, new T.TorusGeometry(0.095 * w, 0.02, 8, 20, Math.PI * 1.6), cloth(color, true), 0, 1.55, -0.01).rotation.x = Math.PI / 2;
  }
  const hasPack = !longRobe || cls === 'Cleric';
  if (hasPack) {
    const z = backZ - (eq.back ? 0.05 : 0);
    add(body, new T.BoxGeometry(0.26 * w, 0.3, 0.13), leather(0x5a3a1e), 0, 1.25, z);
    add(body, new T.BoxGeometry(0.27 * w, 0.06, 0.14), leather(0x3a2616), 0, 1.36, z);
    add(body, new T.CylinderGeometry(0.05, 0.05, 0.3 * w, 16), cloth(0x6a5a3a), 0, 1.45, z - 0.01).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) add(body, new T.BoxGeometry(0.035, 0.4, 0.012), leather(0x2a1a0e), side * 0.1 * w, 1.3, z + 0.07);
  }
  const rangeKind = eq.range ? weaponKind(eq.range) : 'none';
  const gearZ = hasPack ? backZ - 0.09 : eq.back ? -0.28 : -0.16;
  if (look.quiver || wKind === 'bow' || rangeKind === 'bow') {
    const q = new T.Group();
    q.position.set(0.1 * w, 1.38, gearZ);
    q.rotation.z = -0.3;
    add(q, new T.CylinderGeometry(0.045, 0.04, 0.46, 16), leather(0x4a3220), 0, 0);
    for (const y of [-0.18, 0.13]) {
      add(q, new T.CylinderGeometry(0.047, 0.047, 0.027, 20), leather(0x29190f), 0, y);
      add(q, new T.BoxGeometry(0.031, 0.026, 0.115), leather(0x392317), 0, y, 0.065);
      add(q, new T.SphereGeometry(0.006, 8, 6), gold(), 0, y, -0.047);
    }
    add(q, new T.TorusGeometry(0.045, 0.008, 8, 16), gold(), 0, 0.22).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(q, new T.CylinderGeometry(0.004, 0.004, 0.3, 5), wood(0xc9a56a), Math.cos(a) * 0.02, 0.32, Math.sin(a) * 0.02);
      add(q, new T.ConeGeometry(0.01, 0.04, 6), mat(null, i % 2 ? 0xb03a2e : 0xe8e0c8), Math.cos(a) * 0.02, 0.5, Math.sin(a) * 0.02);
    }
    body.add(q);
    secondary.push(sway => { q.rotation.z = -0.3 + sway * 0.025; });
  }
  if (look.lute && wKind !== 'bow') {
    const lute = new T.Group();
    lute.position.set(-0.05, 1.2, backZ - 0.12);
    lute.rotation.z = 0.35;
    add(lute, new T.SphereGeometry(0.15, 20, 14), wood(0x9a6a3a), 0, -0.1).scale.set(0.9, 1.1, 0.5);
    add(lute, new T.CylinderGeometry(0.02, 0.02, 0.45, 10), wood(0x4a2a12), 0, 0.28);
    add(lute, new T.BoxGeometry(0.06, 0.1, 0.03), wood(0x4a2a12), 0, 0.54);
    body.add(lute);
  }
  if (look.symbol) {
    const sym = new T.Group();
    sym.position.set(0, 1.38, 0.16);
    add(sym, new T.BoxGeometry(0.014, 0.07, 0.01), gold());
    add(sym, new T.BoxGeometry(0.05, 0.014, 0.01), gold(), 0, 0.012);
    add(sym, new T.CylinderGeometry(0.002, 0.002, 0.12, 4), gold(), 0, 0.07);
    body.add(sym);
  }
  if (look.book) {
    const book = new T.Group();
    book.position.set(waistR + 0.07, 1.04, 0.02);
    add(book, new T.BoxGeometry(0.05, 0.17, 0.12), leather(0x4a2a6a));
    add(book, new T.BoxGeometry(0.052, 0.04, 0.02), gold(), 0, 0, 0.06);
    body.add(book);
  }
  if (look.sheath && wKind !== 'dagger') {
    const sheath = new T.Group();
    sheath.position.set(waistR + 0.05, 1.05, 0.08);
    sheath.rotation.x = 0.2;
    add(sheath, new T.CylinderGeometry(0.02, 0.014, 0.22, 10), leather(0x2a1a0e), 0, -0.05);
    add(sheath, new T.CylinderGeometry(0.014, 0.014, 0.1, 8), leather(0x3a2616), 0, 0.1);
    body.add(sheath);
    secondary.push(sway => { sheath.rotation.z = sway * 0.04; });
  }

  // The ranged weapon (bow, spear, javelin...) is slung across the back, with a quiver when it is a bow.
  if (rangeKind !== 'none' && rangeKind !== 'sword' && rangeKind !== 'scimitar') {
    const slung = buildWeapon(T, kit, rangeKind);
    const long = rangeKind === 'spear' || rangeKind === 'staff';
    slung.position.set(long ? -0.02 : 0, long ? 1.0 : 1.3, gearZ - (hasPack ? 0.07 : 0.01));
    slung.rotation.z = long ? 0.28 : 0.15;
    if (rangeKind === 'bow') slung.rotation.y = Math.PI;            // the grip bulges away from the back
    body.add(slung);
    const angle = slung.rotation.z;
    secondary.push(sway => { slung.rotation.z = angle + sway * 0.02; });
  }

  // ---- held items --------------------------------------------------------------------------------------
  if (wKind !== 'none') {
    const weapon = buildWeapon(T, kit, wKind);
    const bow = wKind === 'bow';
    const tilt = bow ? 0 : wKind === 'sword' || wKind === 'scimitar' || wKind === 'dagger' ? 1.85 : wKind === 'staff' ? 1.1 : wKind === 'spear' ? 1.2 : 1.3;
    const gripY = bow ? 0.2 : wKind === 'sword' || wKind === 'scimitar' ? -0.075 : wKind === 'dagger' ? -0.035 : 0;
    const gripZ = bow ? 0.13 : 0;
    weapon.rotation.z = -tilt;
    weapon.position.set(-gripY * Math.sin(tilt), -0.095 - gripY * Math.cos(tilt), -0.03 - gripZ);
    const generatedPlate = useRealArmor && armorAsset === 'plate';
    const grip = useRealArmor || bow ? new T.Group() : rightArm.hand;
    if (grip !== rightArm.hand) rightArm.hand.add(grip);
    if (!bow) grip.rotation.y = -Math.PI / 2;
    rightArm.hand.userData.fist = true;
    for (const part of rightArm.hand.children) if (proc.includes(part)) part.visible = false;
    const fistMat = generatedPlate
      ? new T.MeshStandardMaterial({ color: 0x777777, metalness: 0.3, roughness: 0.55 })
      : armor === 'plate' ? steel(0xa9b0ba) : skin;
    for (let i = 0; i < 4; i++) {
      const ring = add(weapon, new T.TorusGeometry(0.02, 0.0095, 8, 16), fistMat, 0, gripY - 0.026 + i * 0.0175, gripZ);
      ring.rotation.x = Math.PI / 2;
    }
    add(weapon, new T.CylinderGeometry(0.0115, 0.0105, 0.07, 8), fistMat, 0, gripY + 0.04, gripZ);
    const toGrip = new T.Vector3(0, -0.095, -0.03);
    const block = add(grip, new T.SphereGeometry(1, 18, 12), fistMat);
    block.scale.set(0.035, toGrip.length() * 0.73, 0.027);
    block.position.copy(toGrip).multiplyScalar(0.5);
    block.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), toGrip.clone().normalize());
    const thumb = add(grip, new T.SphereGeometry(0.014, 12, 8), fistMat, -0.021, -0.074, -0.049);
    thumb.scale.y = 2;
    thumb.rotation.z = -0.68;
    if (useRealArmor) add(rightArm.hand, new T.CylinderGeometry(0.042, 0.035, 0.06, 20), fistMat, 0, 0.015);
    grip.add(weapon);
  }
  // A torch, candle or lantern held in the left fist. Lit, it has a flame and a flickering point light that lights up the
  // surroundings (a lantern reaches further than a torch); unlit it is just carried. The host sends `held` updates when it changes.
  let heldGroup = null;
  const setHeld = (name, lit, radius) => {
    if (heldGroup) { leftArm.hand.remove(heldGroup); heldGroup = null; }
    const kind = /lantern/i.test(name || '') ? 'lantern' : /candle/i.test(name || '') ? 'candle' : /torch/i.test(name || '') ? 'torch' : null;
    if (!kind) return;
    const g = new T.Group();
    const flameMat = new T.MeshBasicMaterial({ color: 0xffa030 });
    const coreMat = new T.MeshBasicMaterial({ color: 0xfff0b0 });
    let flame = null, core = null, flameY = 0.46, scaleF = 1;
    if (kind === 'torch') {
      add(g, new T.CylinderGeometry(0.024, 0.03, 0.4, 8), mat(null, 0x9a6a38, { roughness: 0.9 }), 0, 0.12, 0);
      add(g, new T.CylinderGeometry(0.04, 0.026, 0.1, 10), mat(null, lit ? 0x2a1a0e : 0x15100a, { roughness: 0.8 }), 0, 0.34, 0);
      flameY = 0.46;
      g.rotation.set(0.65, 0, -0.45);
      g.position.set(0, -0.06, 0.04);
    } else if (kind === 'candle') {
      add(g, new T.CylinderGeometry(0.02, 0.022, 0.17, 10), mat(null, 0xf2e6c0, { roughness: 0.8 }), 0, 0.06, 0);
      flameY = 0.2; scaleF = 0.4;
      g.rotation.set(0.65, 0, -0.45);
      g.position.set(0, -0.04, 0.04);
    } else {
      const metal = mat(null, 0x3a3a3e, { roughness: 0.5, metalness: 0.7 });
      add(g, new T.TorusGeometry(0.05, 0.007, 6, 14, Math.PI), metal, 0, 0.0, 0);                       // carrying handle
      add(g, new T.CylinderGeometry(0.05, 0.065, 0.02, 10), metal, 0, -0.12, 0);                        // base
      add(g, new T.ConeGeometry(0.07, 0.06, 10), metal, 0, 0.0, 0);                                      // top cap
      const glass = new T.MeshBasicMaterial({ color: lit ? 0xffd890 : 0x70808a, transparent: true, opacity: lit ? 0.75 : 0.35 });
      add(g, new T.CylinderGeometry(0.058, 0.058, 0.11, 10, 1, true), glass, 0, -0.06, 0);
      flameY = -0.08; scaleF = 0.55;
      g.rotation.set(0.1, 0, -0.15);
      g.position.set(0, -0.04, 0.05);
    }
    if (lit) {
      flame = add(g, new T.ConeGeometry(0.05 * scaleF, 0.17 * scaleF, 8), flameMat, 0, flameY, 0);
      core = add(g, new T.ConeGeometry(0.028 * scaleF, 0.1 * scaleF, 8), coreMat, 0, flameY - 0.02, 0);
      const reach = radius > 0 ? radius : kind === 'torch' ? 14 : kind === 'candle' ? 6 : 70;
      const base = reach * (kind === 'lantern' ? 1.1 : 0.43);
      const light = new T.PointLight(0xffa850, base, reach, 1.6);
      light.position.set(0, flameY + 0.04, 0);
      g.add(light);
      const phase = seed % 7;
      flame.onBeforeRender = () => {
        const t = performance.now() / 1000 + phase;
        const amp = kind === 'lantern' ? 0.4 : 1;
        const f = 1 + (Math.sin(t * 9) * 0.16 + Math.sin(t * 17) * 0.1) * amp;
        flame.scale.set(1, f, 1);
        core.scale.set(1, f, 1);
        light.intensity = base * (0.92 + (f - 1) * 0.8);
      };
    }
    leftArm.hand.add(g);
    heldGroup = g;
  };
  setHeld(eq.offHand, !!eq.offHandLit, eq.lightRadius ?? 0);
  if (eq.shield) {
    const shield = buildShield(T, kit, cls === 'Paladin' ? '#f2f2f6' : '#7a2a2a', false);
    shield.position.set(0.1, -0.12, 0.02);
    leftArm.elbow.add(shield);
  }

  fig.scale.setScalar(race.height * (info.heightScale ?? 1));
  attachRealHead(T, head, {
    female, raceName: info.race, face: ap?.face, demeanor: ap?.demeanor, widthScale: info.widthScale ?? 1, seed,
    skinColor, hairColor, eyeColor: EYE_COLORS[ap?.eyes], style, bald, covered, helmed, beard: beardStyle, beardLength: race.beardLength ?? 1,
    neckBits: [...neckBits, ...trapBits], motion
  });
  if (useRealArmor) {
    attachRealArmor(T, armorAsset, { body, legs, arms, proc, structural, skinColor, motion, drape, widthScale: info.widthScale ?? 1, debug: !!globalThis.__bodyDebug });
  } else attachRealBody(T, {
    female, raceName: info.race, raceWidth: race.width, widthScale: info.widthScale ?? 1, skinColor,
    unarmored: armor === 'none' || armor === 'cloth', longRobe, fitRobe,
    body, legs, arms, proc, mats: { torso: torsoMat, sleeve: sleeveMat, pants }, belt: { belt, buckle, pouches, waistR },
    debug: !!globalThis.__bodyDebug
  });
  fig.userData = { legs, arms, body, head, animateSecondary, armed: wKind === 'staff' || wKind === 'spear' || wKind === 'bow', weaponArm: rightArm, weaponKind: wKind, hasShield: !!eq.shield,
    setHeld: h => setHeld(h?.offHand, !!h?.lit, h?.radius ?? 0) };
  return fig;
}
