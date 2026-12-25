import { GLTFLoader } from './lib/GLTFLoader.js';
import { addGhastFeatures } from './beasts.js';

// Real animated animal and monster models (Quaternius, CC0) that replace the procedural creatures built in creatures.js.
// The procedural body is shown until the model has loaded, and stays if a model is missing or fails to load.

const DIR = './models/creatures/';
const loader = new GLTFLoader();
const cache = new Map();   // file -> Promise<ArrayBuffer | null>; every instance is parsed afresh (cloned skinned meshes rendered invisible)

function load(file) {
  if (!cache.has(file)) {
    cache.set(file, new Promise(resolve => {
      fetch(DIR + file).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))).then(resolve).catch(e => { console.error('creature model', file, e); resolve(null); });
    }));
  }
  return cache.get(file);
}

const has = (n, ...words) => words.some(w => n.includes(w));

// file: the model; h: its standing height in metres at creature size 1; shade: multiplies the colours (darker or warmer coat);
// idle/walk/run: clip name endings (the clips of every pack are named Armature|Something).
export function modelFor(rawName, spec) {
  const n = (rawName ?? '').toLowerCase();
  // Armed EverQuest gnolls keep their procedural equipment.
  if (n.includes('burly gnoll') || /scrawny gnoll|blackburrow gnoll|elite gnoll|gnoll (pup|commander|high shaman|brewer|scout|watcher|hunter)/.test(n)) return null;
  const animal = { idle: 'Idle', walk: 'Walk', run: 'Gallop' };
  switch (spec.kind) {
    case 'horse':
      if (spec.unicorn) return { file: 'moonlight_unicorn.glb', h: 1.9, idle: '', walk: '', run: '' };
      return { file: spec.color === 0xeeeae0 ? 'Horse_White.glb' : 'Horse.glb', h: 2.05, shade: spec.color === 0x1c1814 ? 0x3c3a3a : spec.color === 0x4a3020 ? 0x9a7a6a : null, ...animal };
    case 'bird':
      if (has(n, 'pegasus')) return { file: 'pegasus.glb', h: 2.0, idle: 'Fly', walk: 'HorseWalk', run: 'Fly' };
      if (has(n, 'griffon', 'gryphon', 'hippogriff', 'griffawn', 'griffenne')) return { file: 'majestic_griffon.glb', h: 1.9, idle: '', walk: '', run: '' };
      return null;
    case 'dragon':
      return null;
    case 'beholder':
      // TKesse, "Beholder (Dungeons & Dragons)", Sketchfab; its only clip serves as idle.
      return { file: 'Beholder.glb', h: 1.8, idle: '', walk: '', run: '' };
    case 'otyugh':
      // Ziggertron, "Baldur's Gate: DA2 - Otyugh", Sketchfab, CC-BY 4.0.
      return { file: 'Otyugh.glb', h: 1.7, idle: 'otyugh_idle1', walk: 'otyugh_walk1', run: 'otyugh_run1' };
    case 'pitfiend':
      // XRProfXR, "Rotmaw the Chained", Sketchfab, CC-BY 4.0. Static (no clips).
      return { file: 'DevilPitFiend.glb', h: 2.6, idle: '', walk: '', run: '' };
    case 'modeled':
      if (has(n, 'owlbear')) return { file: 'owlbear.glb', h: 1.9, idle: 'Take 001', walk: 'Take 001', run: 'Take 001' };
      if (/\bimps?\b/.test(n)) return { file: 'imp.glb', h: 0.9, idle: '', walk: '', run: '' };
      if (has(n, 'yellow mold', 'mold, yellow')) return { file: 'stump_now_with_bigger_mushrooms.glb', h: 0.45, idle: '', walk: '', run: '' };
      if (has(n, 'toad')) {
        const size = has(n, 'giant') ? 1.1 : has(n, 'ice') ? 1.0 : 0.9;
        const wash = has(n, 'ice') ? { color: 0xa8c8e8, emissive: 0x6a98d0, strength: 0.55 }
          : has(n, 'poison') ? { color: 0xb8a0c8, emissive: 0x55207a, strength: 0.35 } : undefined;
        return { file: 'toad_2.glb', h: size, wash, idle: '', walk: '', run: '' };
      }
      if (has(n, 'hell hound', 'hellhound')) return { file: 'nightmare_creatures_1_-_hell_hound.glb', h: 1.1, idle: '', walk: '', run: '' };
      if (has(n, 'carnivorous ape', 'ape, carni')) return { file: 'great_ape_dbsz.glb', h: 1.9, pose: 'ape', idle: '', walk: '', run: '' };
      if (has(n, 'wererat')) return { file: 'bipedal_rat_creature.glb', h: 1.7, idle: '', walk: '', run: '' };
      if (has(n, 'golem')) return { file: 'metal_golem__maplestory.glb', h: 2.6, idle: '', walk: '', run: '' };
      if (has(n, 'centaur')) return { file: 'centaur.glb', h: 2.3, drop: ['All_plantes_plant3_0', 'All_plantes_plant1_0', 'Dust_Dust_0', 'Plane001_Ground_0'], idle: '', walk: '', run: '' };
      if (has(n, 'manticore')) return { file: 'manticore.glb', h: 1.9, pose: 'manticore', idle: '', walk: '', run: '' };
      if (has(n, 'treant')) return { file: 'treant_-_week_2.glb', h: 3.2, idle: 'ArmatureAction', walk: 'ArmatureAction', run: 'ArmatureAction' };
      return null;
    case 'undead':
      if (/\bghasts?\b/.test(n)) return { file: 'ghoul.glb', h: 1.75, arms: 'ghast', shade: 0xbcd8c8, idle: '', walk: '', run: '' };
      if (/\bghouls?\b/.test(n)) return { file: 'ghoul.glb', h: 1.7, arms: 'ghoul', idle: '', walk: '', run: '' };
      if (/\bzombies?\b/.test(n)) return { file: 'zombie_monster_slasher_necromorph.glb', h: 1.8, idle: 'anim', walk: 'anim', run: 'anim' };
      if (has(n, 'skeleton', 'skeletal')) return { file: 'skeleton_animated.glb', h: 1.8, idle: 'Take 001', walk: 'Take 001', run: 'Take 001' };
      if (has(n, 'lich')) return { file: 'lich.glb', h: 1.8, idle: 'Take 001', walk: 'Take 001', run: 'Take 001' };
      if (has(n, 'wraith')) return { file: 'stylized__wraith_knight__death_warrior.glb', h: 2.0, idle: '', walk: '', run: '' };
      if (has(n, 'mummy')) return { file: 'pubg_mobile_mummy_character.glb', h: 1.8, arms: 'mummy', drop: ['Object_10'], idle: '', walk: '', run: '' };
      return null;
    case 'piercer':
      return { file: 'stalactite_with_a_touch_of_moss.glb', h: 1.2, idle: '', walk: '', run: '' };
    case 'blob':
      if (has(n, 'ear seeker')) return { file: 'larva_attack_01.glb', h: 0.5, idle: 'GltfAnimation 0', walk: 'GltfAnimation 0', run: 'GltfAnimation 0' };
      if (has(n, 'rot grub')) return { file: 'larva_monster_low_poly.glb', h: 0.5, idle: '', walk: '', run: '' };
      return null;
    case 'gargoyle':
      return { file: 'stone_gargoyle.glb', h: 1.9, idle: '', walk: '', run: '' };
    case 'humanoid':
      if (has(n, 'cyclops')) return { file: 'cyclops_rig.glb', h: 3.0, idle: 'Idle', walk: 'Idle', run: 'Idle' };
      if (has(n, 'ettin')) return { file: 'baldurs_gate_da2_-_ettin.glb', h: 3.0, idle: 'ettinclb_idle1', walk: 'ettinclb_walk1', run: 'ettinclb_run1' };
      if (has(n, 'giant')) return { file: 'baldurs_gate_da2_-_hill_giant.glb', h: 3.0, idle: 'hgiant_idle1', walk: 'hgiant_walk1', run: 'hgiant_run1' };
      if (has(n, 'hobgoblin')) return { file: 'dd_heroes_2003_-_hobgoblin.glb', h: 1.8, idle: 'hobgoblin_idle', walk: 'hobgoblin_walk', run: 'hobgoblin_run' };
      if (has(n, 'goblin')) return { file: 'goblin.glb', h: 1.3, idle: 'Full|Idle', walk: 'Full|Walk', run: 'Full|Run' };
      if (has(n, 'gnoll')) return { file: 'gnoll_final.glb', h: 1.9, arms: 'gnoll', idle: '', walk: '', run: '' };
      if (/\bkobolds?\b/.test(n)) return { file: 'kobold_trap_setter-male.glb', h: 1.2, idle: 'sneakwalk', walk: 'sneakwalk', run: 'sneakwalk' };
      if (has(n, 'troll', 'ogre')) return { file: 'lotr_cave_troll_-_for_animatingrigging.glb', h: 2.4, arms: has(n, 'troll') ? 'troll' : has(n, 'mage', 'magi') ? 'mage' : 'ogre', idle: '', walk: '', run: '' };
      if (has(n, 'troglodyte')) return { file: 'baldurs_gate_da2_-_troglodyte.glb', h: 1.6, idle: 'trogspearman_idle1', walk: 'trogspearman_walk1', run: 'trogspearman_run1' };
      if (has(n, 'lizard man', 'lizardman', 'lizard folk')) return { file: 'lizardman.glb', h: 1.5, idle: 'idleloop', walk: 'idleloop', run: 'idleloop' };
      if (/\borcs?\b/.test(n) || has(n, 'orcish')) return { file: 'orc_warrior.glb', h: 1.8, idle: '', walk: '', run: '' };
      return null;
    case 'spider':
      return { file: 'Spider.glb', h: 0.8, idle: 'Spider_Idle', walk: 'Spider_Walk', run: 'Spider_Walk' };
    case 'wasp':
      return { file: 'Wasp.glb', h: 0.7, idle: 'Wasp_Flying', walk: 'Wasp_Flying', run: 'Wasp_Flying' };
    case 'serpent':
      return { file: has(n, 'asp', 'viper', 'cobra', 'naga') ? 'Snake_angry.glb' : 'Snake.glb', h: 0.7, idle: 'Snake_Idle', walk: 'Snake_Walk', run: 'Snake_Walk' };
    case 'quad': {
      if (has(n, 'werewolf')) return { file: 'awil_werewolf.glb', h: 2.0, idle: '', walk: '', run: '' };
      if (has(n, 'crocodile', 'alligator')) return { file: 'nile_crocodile_swimming.glb', h: 0.6, idle: 'Swim', walk: 'Swim', run: 'Swim' };
      if (has(n, 'basilisk')) return { file: 'basilisk.glb', h: 1.1, idle: '', walk: '', run: '' };
      if (has(n, 'worg')) return { file: 'Wolf.glb', h: 1.05, shade: 0x6a6460, ...animal };
      if (has(n, 'wolf', 'jackal', 'hyena', 'hound')) return { file: 'Wolf.glb', h: 0.9, shade: has(n, 'dire') ? 0x7a7470 : null, ...animal };
      if (/\bfoxe?s?\b/.test(n)) return { file: 'Fox.glb', h: 0.55, ...animal };
      if (has(n, 'blink dog')) return { file: 'ShibaInu.glb', h: 0.65, ...animal };
      if (/\bdogs?\b/.test(n)) return { file: 'Husky.glb', h: 0.7, ...animal };
      if (has(n, 'stag', 'elk', 'moose')) return { file: 'Stag.glb', h: 1.9, ...animal };
      if (has(n, 'deer', 'antelope')) return { file: 'Deer.glb', h: 1.45, ...animal };
      if (has(n, 'bull', 'ox', 'buffalo', 'bison')) return { file: 'Bull.glb', h: 1.7, ...animal };
      if (has(n, 'cow', 'herd')) return { file: 'Cow.glb', h: 1.5, ...animal };
      if (has(n, 'mule', 'donkey')) return { file: 'Donkey.glb', h: 1.4, ...animal };
      if (has(n, 'goat', 'sheep', 'camel')) return { file: 'Alpaca.glb', h: 1.6, ...animal };
      if (has(n, 'weasel')) return { file: 'Rat.glb', h: 0.5, badger: 'weasel', idle: 'Rat_Idle', walk: 'Rat_Walk', run: 'Rat_Run' };
      if (has(n, 'badger')) return { file: 'Rat.glb', h: 0.5, badger: true, idle: 'Rat_Idle', walk: 'Rat_Walk', run: 'Rat_Run' };
      if (/\brats?\b/.test(n) || has(n, 'rodent', 'rabbit', 'hare', 'beaver', 'weasel', 'ferret', 'otter', 'wolverine')) {
        return { file: 'Rat.glb', h: 0.5, idle: 'Rat_Idle', walk: 'Rat_Walk', run: 'Rat_Run' };
      }
      if (has(n, 'rex')) return { file: 'Trex.glb', h: 3.2, idle: 'TRex_Idle', walk: 'TRex_Walk', run: 'TRex_Run' };
      if (has(n, 'saurus', 'dinosaur')) {
        const d = has(n, 'tricer') ? ['Triceratops.glb', 1.9, 'Triceratops'] : has(n, 'stego') ? ['Stegosaurus.glb', 2, 'Stegosaurus'] : ['Velociraptor.glb', 1.5, 'Velociraptor'];
        return { file: d[0], h: d[1], idle: `${d[2]}_Idle`, walk: `${d[2]}_Walk`, run: `${d[2]}_Run` };
      }
      if (has(n, 'lizard', 'basilisk', 'salamander')) return { file: 'Velociraptor.glb', h: 1.2, shade: 0x8a9a6a, idle: 'Velociraptor_Idle', walk: 'Velociraptor_Walk', run: 'Velociraptor_Run' };
      return null;
    }
    default:
      return null;
  }
}

// Badger: the rat's pink parts turn black, the head gets a white centre stripe with black stripes through the eyes,
// and layered "shell" copies of the skinned meshes give it fur.
function badgerize(THREE, model, weasel = false) {
  const grey = new THREE.Color(weasel ? 0x4a3524 : 0x7c7c80), black = new THREE.Color(0x0e0e10), white = new THREE.Color(0xf2f0ea);
  const skinned = [];
  model.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  for (const mesh of skinned) {
    const geo = mesh.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const isPink = mats.some(m => /pink/i.test(m.name));
    const headW = new Float32Array(pos.count);
    let cx = 0, cy = 0, cn = 0, hw = 1e-6;
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) {
        const bone = mesh.skeleton.bones[si.getComponent(i, k)];
        if (bone && /^head/i.test(bone.name)) w += sw.getComponent(i, k);
      }
      headW[i] = w;
      if (w > 0.5) { cx += pos.getX(i); cy += pos.getY(i); cn++; hw = Math.max(hw, Math.abs(pos.getX(i))); }
    }
    cy = cn ? cy / cn : 0; cx = cn ? cx / cn : 0;
    const colors = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      c.copy(isPink ? black : grey);
      if (!weasel && !isPink && headW[i] > 0.3) {
        const u = Math.abs(pos.getX(i) - cx) / hw;
        const stripe = u < 0.2 ? white : u < 0.7 ? black : white;
        c.lerp(stripe, Math.min(1, (headW[i] - 0.3) / 0.4));
      }
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    for (const m of mats) { m.vertexColors = true; m.color.set(0xffffff); m.needsUpdate = true; }

    const layers = 8, length = 0.0022;
    for (let l = 1; l <= layers; l++) {
      const t = l / layers;
      const fur = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).clone();
      fur.vertexColors = true;
      fur.roughness = 0.9; fur.metalness = 0;
      fur.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader
          .replace('void main() {', 'varying vec3 vFurP;\nvoid main() {\n vFurP = position;')
          .replace('#include <skinning_vertex>', `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${(length * t).toFixed(6)};`);
        shader.fragmentShader = shader.fragmentShader
          .replace('void main() {', 'varying vec3 vFurP;\nfloat furHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nvoid main() {')
          .replace('#include <alphatest_fragment>', `if (furHash(floor(vFurP * 1600.0)) < ${(t * 0.85).toFixed(3)}) discard;\n#include <alphatest_fragment>`)
          .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= ${(0.5 + 0.5 * t).toFixed(3)} * (0.65 + 0.7 * furHash(floor(vFurP * 1600.0) + 7.0));`);
      };
      const shell = new THREE.SkinnedMesh(geo, fur);
      shell.bind(mesh.skeleton, mesh.bindMatrix);
      shell.frustumCulled = false;
      shell.castShadow = false;
      shell.receiveShadow = true;
      mesh.parent.add(shell);
    }
  }
}

// Two long white fangs hanging from the front of the head bone (the weasel's saber-like canines).
function addFangs(THREE, model) {
  let head = null;
  model.traverse(o => { if (!head && o.isBone && /^head/i.test(o.name)) head = o; });
  if (!head) return;
  model.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const hp = new THREE.Vector3().setFromMatrixPosition(head.matrixWorld).applyMatrix4(inv);
  const box = new THREE.Box3();
  model.traverse(o => {
    if (!o.isSkinnedMesh) return;
    o.geometry.computeBoundingBox();
    box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv));
  });
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const dir = new THREE.Vector3(hp.x - c.x, 0, hp.z - c.z);
  if (dir.lengthSq() < 1e-9) return;
  dir.normalize();
  const len = Math.max(s.x, s.z);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf4efe0, roughness: 0.4 });
  const tipBase = hp.clone().addScaledVector(dir, len * 0.08);
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  for (const sgn of [-1, 1]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(len * 0.014, len * 0.075, 8), mat);
    fang.position.copy(tipBase).addScaledVector(side, sgn * len * 0.03);
    fang.position.y -= len * 0.04;
    fang.rotation.x = Math.PI;
    fang.castShadow = true;
    model.add(fang);
  }
}

// Aim joints in model space; the imports use different bone axes and parent rotations.
function poseRig(T, model, pose) {
  const ape = pose === 'ape';
  const bones = new Map();
  model.traverse(o => { if (o.isBone) bones.set(o.name.toLowerCase().replace(/^e_|_\d+$/g, ''), o); });
  const turn = (joint, rotation) => {
    const parent = joint.parent.getWorldQuaternion(new T.Quaternion());
    joint.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
  };
  const aim = (joint, child, target) => {
    if (!joint || !child) return;
    const dir = child.getWorldPosition(new T.Vector3()).sub(joint.getWorldPosition(new T.Vector3())).normalize();
    turn(joint, new T.Quaternion().setFromUnitVectors(dir, new T.Vector3(...target).normalize()));
  };
  if (ape) {
    const spine = bones.get('spine2');
    if (spine) turn(spine, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.26));
    bones.get('tail1')?.scale.setScalar(0.48);
    for (let i = 1; i <= 18; i++) {
      const tail = bones.get('tail' + i);
      if (tail) turn(tail, new T.Quaternion().setFromEuler(new T.Euler(i < 7 ? -0.14 : 0.095, 0.125, 0)));
    }
  } else {
    // The loose sword is a separate prop parked alongside the wings in the bind pose.
    const prop = bones.get('prop_knife');
    if (prop) { prop.position.set(0, 0, 0); prop.scale.setScalar(0); }
  }
  for (const side of [-1, 1]) {
    const suffix = side === 1 ? '_l' : '_r';
    const shoulder = bones.get('shoulder' + suffix), elbow = bones.get('elbow' + suffix), wrist = bones.get('wrist' + suffix);
    aim(shoulder, elbow, ape ? [side * 0.45, -0.78, 0.48] : [side * 0.34, -0.85, 0.4]);
    aim(elbow, wrist, ape ? [-side * 0.58, 0.05 + side * 0.43, 0.84] : [-side * 0.22, side * 0.58, 1]);
    if (ape) {
      for (const finger of ['fore', 'middle', 'medicinal', 'little']) {
        for (let i = 1; i <= 3; i++) bones.get(`f_${finger}${i}${suffix}`)?.rotateX(0.78);
      }
    }
  }
  model.updateMatrixWorld(true);
}

// Unrigged meshes: shoulder and elbow centres in fractions of standing height,
// upper-arm drop, then left/right forearm lift (radians).
const armPoses = {
  gnoll: [0.125, 0.79, 0.285, 0.70, 0.79, 1.65, 1.12],
  mummy: [0.106, 0.81, 0.19, 0.68, 0.4, 1.28, 0.73],
  ghoul: [0.108, 0.82, 0.25, 0.71, 0.49, 1.33, 0.51],
  ghast: [0.108, 0.82, 0.25, 0.71, 0.38, 1.64, 1.24],
  ogre: [0.205, 0.79, 0.41, 0.67, 0.68, 0.55, 1.85],
  mage: [0.205, 0.79, 0.41, 0.67, 0.62, 1.9, 0.92],
  troll: [0.205, 0.79, 0.41, 0.67, 0.78, 0.33, 0.64]
};

function poseStaticArms(T, model, kind) {
  if (kind === 'gnoll' || kind === 'mummy') model.rotation.y = Math.PI;
  const box = new T.Box3().setFromObject(model);
  const origin = box.getCenter(new T.Vector3());
  origin.y = box.min.y;
  const height = box.max.y - box.min.y;
  const [sx, sy, ex, ey, drop, left, right] = armPoses[kind];
  const shoulder = new T.Vector3(sx, sy, 0), elbow = new T.Vector3(ex, ey, 0);
  const down = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -drop);
  const hinge = elbow.clone().sub(shoulder).applyQuaternion(down).add(shoulder);
  const undead = kind === 'ghoul' || kind === 'ghast';
  const inward = undead ? -0.16 : kind === 'gnoll' ? 0.27 : 0.12;
  const bend = lift => new T.Quaternion().setFromEuler(new T.Euler(-lift, 0, -Math.atan2(hinge.x - sx, sy - hinge.y) - inward));
  const lifts = [bend(left), bend(right)];
  const waist = new T.Vector3(0, 0.49, 0);
  const hunch = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), kind === 'ghast' ? 0.48 : 0.31);
  const p = new T.Vector3(), q = new T.Vector3();
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geo = mesh.geometry, pos = geo.attributes.position;
    const inverse = mesh.matrixWorld.clone().invert();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).sub(origin).divideScalar(height);
      const side = Math.sign(p.x);
      p.x = Math.abs(p.x);
      const weight = T.MathUtils.smoothstep(p.x + (p.y - sy) * 0.22, sx * 0.72, sx * 1.34)
        * T.MathUtils.smoothstep(Math.max(p.y - ey, p.x - ex), -0.15, -0.06);
      if (!weight && !undead) continue;
      const flex = T.MathUtils.smoothstep(p.x, ex * 0.84, ex * 1.16);
      q.copy(p).sub(shoulder).applyQuaternion(down).add(shoulder);
      p.lerp(q, weight);
      if (flex) p.lerp(q.sub(hinge).applyQuaternion(lifts[side > 0 ? 0 : 1]).add(hinge), flex * weight);
      p.x *= side;
      if (kind === 'ghast') {
        const knee = Math.exp(-(((p.y - 0.25) / 0.14) ** 2));
        p.x *= 1 + 0.21 * knee;
        p.z += 0.061 * knee - 0.064 * T.MathUtils.smoothstep(p.y, 0.24, 0.49);
        p.y -= 0.042 * T.MathUtils.smoothstep(p.y, 0.1, 0.48);
      }
      if (undead) {
        p.lerp(q.copy(p).sub(waist).applyQuaternion(hunch).add(waist), Math.max(weight, T.MathUtils.smoothstep(p.y, 0.42, 0.58)));
      }
      p.multiplyScalar(height).add(origin).applyMatrix4(inverse);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  });
}

// The animal pack splits every face, including across coat colours. Match exact
// positions in bind space (the entire horse is only 0.05 source units long).
function smoothAnimal(T, model, subdivide) {
  const seams = new Map(), meshes = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    const hard = /eye|hoof|hooves|teeth|claw|horn/i.test(o.material.name);
    const geo = o.geometry, { position, normal } = geo.attributes;
    if (!position || !normal) return;
    const groups = [];
    for (let i = 0; i < position.count; i++) {
      const key = `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
      if (!seams.has(key)) seams.set(key, { normals: [], surface: new T.Vector3() });
      const group = seams.get(key);
      const face = new T.Vector3().fromBufferAttribute(normal, i);
      group.normals.push(face);
      group.surface.add(face);
      if (hard) group.hard = true;
      groups.push(group);
    }
    if (!hard) meshes.push({ o, groups });
  });
  for (const group of seams.values()) group.surface.normalize();
  const n = new T.Vector3(), sum = new T.Vector3();
  for (const { o, groups } of meshes) {
    const geo = o.geometry, normal = geo.attributes.normal;
    for (let i = 0; i < normal.count; i++) {
      n.fromBufferAttribute(normal, i);
      sum.set(0, 0, 0);
      for (const other of groups[i].normals) if (n.dot(other) > 0.24) sum.add(other);
      sum.normalize();
      normal.setXYZ(i, sum.x, sum.y, sum.z);
    }
    o.material.metalness = 0;
    o.material.roughness = 0.82;
    if (subdivide && geo.index && geo.attributes.skinWeight && !geo.attributes.color) o.geometry = roundAnimal(T, geo, groups);
  }
}

// Split each triangle once. Project the midpoint onto both tangent planes
// for a rounded silhouette, blending the two endpoints' joint influences.
function roundAnimal(T, geo, groups) {
  const { position, normal, skinIndex, skinWeight } = geo.attributes;
  const points = Array.from(position.array), normals = Array.from(normal.array);
  const joints = Array.from(skinIndex.array), weights = Array.from(skinWeight.array);
  const edges = new Map(), triangles = [];
  const a = new T.Vector3(), b = new T.Vector3(), na = new T.Vector3(), nb = new T.Vector3();
  function midpoint(i, j) {
    const key = Math.min(i, j) * position.count + Math.max(i, j);
    if (edges.has(key)) return edges.get(key);
    const index = points.length / 3;
    edges.set(key, index);
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, j).sub(a);
    na.fromBufferAttribute(normal, i);
    nb.fromBufferAttribute(normal, j);
    a.addScaledVector(b, 0.5);
    // Split faces share one geometric midpoint even when shading differs.
    // Keep the edges bordering unsubdivided hooves and eyes straight.
    if (!groups[i].hard && !groups[j].hard) {
      const u = groups[i].surface, v = groups[j].surface;
      a.addScaledVector(u, -0.125 * u.dot(b)).addScaledVector(v, 0.125 * v.dot(b));
    }
    points.push(a.x, a.y, a.z);
    na.add(nb).normalize();
    normals.push(na.x, na.y, na.z);
    const influences = new Map();
    for (const v of [i, j]) for (let k = 0; k < 4; k++) {
      const id = skinIndex.getComponent(v, k), w = skinWeight.getComponent(v, k);
      if (w) influences.set(id, (influences.get(id) ?? 0) + w);
    }
    const top = [...influences].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const total = top.reduce((s, entry) => s + entry[1], 0) || 1;
    for (let k = 0; k < 4; k++) {
      joints.push(top[k]?.[0] ?? 0);
      weights.push((top[k]?.[1] ?? 0) / total);
    }
    return index;
  }
  for (let i = 0; i < geo.index.count; i += 3) {
    const x = geo.index.getX(i), y = geo.index.getX(i + 1), z = geo.index.getX(i + 2);
    const xy = midpoint(x, y), yz = midpoint(y, z), zx = midpoint(z, x);
    triangles.push(x, xy, zx, xy, y, yz, zx, yz, z, xy, yz, zx);
  }
  const rounded = new T.BufferGeometry();
  rounded.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  rounded.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  rounded.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  rounded.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  rounded.setIndex(triangles);
  return rounded;
}

// A few vertices of the wasp have NaN weights, which invalidate its animated bounds.
function repairWaspWeights(T, model) {
  const p = new T.Vector3(), q = new T.Vector3();
  model.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const { position, skinIndex, skinWeight } = o.geometry.attributes;
    const valid = i => Number.isFinite(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i));
    for (let i = 0; i < position.count; i++) {
      if (valid(i)) continue;
      p.fromBufferAttribute(position, i);
      let best = Infinity, nearest = -1;
      for (let j = 0; j < position.count; j++) {
        if (!valid(j)) continue;
        const d = p.distanceToSquared(q.fromBufferAttribute(position, j));
        if (d < best) { best = d; nearest = j; }
      }
      if (nearest >= 0) {
        skinIndex.copyAt(i, skinIndex, nearest);
        skinWeight.copyAt(i, skinWeight, nearest);
      }
    }
  });
}

export function attachModel(THREE, group, rawName, spec, onReady) {
  const def = modelFor(rawName, spec);
  if (!def) return;
  load(def.file).then(buf => buf && new Promise(res => loader.parse(buf.slice(0), DIR, res, e => { console.error('creature model', def.file, e); res(null); }))).then(gltf => {
    if (!gltf) return;
    const model = gltf.scene;
    const holder = new THREE.Group();
    holder.add(model);

    if (def.file === 'Wasp.glb') repairWaspWeights(THREE, model);
    if (gltf.asset.generator?.startsWith('FBX2glTF')) {
      // Keep the layered fur, wings and fine spider legs at their original density.
      smoothAnimal(THREE, model, !def.badger && ['horse', 'quad', 'serpent'].includes(spec.kind));
    }

    // Stray meshes (e.g. a mis-skinned disc) are removed before measuring.
    for (const name of def.drop ?? []) { const o = model.getObjectByName(name); o?.parent?.remove(o); }
    if (def.pose) poseRig(THREE, model, def.pose);
    if (def.arms) poseStaticArms(THREE, model, def.arms);
    const ghastIdle = def.arms === 'ghast' ? addGhastFeatures(THREE, model) : null;

    // A model whose skin does not hold together without its animation is shown in its bind pose as plain meshes.
    if (def.static) {
      const skinned = [];
      model.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
      for (const s of skinned) {
        const m = new THREE.Mesh(s.geometry, s.material);
        s.parent.add(m);
        s.parent.remove(s);
      }
    }

    // Normalise the size: stand it on the ground at the wanted height, centred on its feet.
    const box = new THREE.Box3().setFromObject(model);
    if (!Number.isFinite(box.min.y + box.max.y + box.min.x + box.max.x + box.min.z + box.max.z)) {
      // Skinned meshes can report a non-finite box before they are posed; use the unposed geometry instead.
      model.updateMatrixWorld(true);
      box.makeEmpty();
      model.traverse(o => {
        if (!o.isMesh) return;
        o.geometry.computeBoundingBox();
        box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      });
    }
    const height = Math.max(1e-6, box.max.y - box.min.y);
    const k = def.h / height;
    holder.scale.setScalar(k);
    model.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);

    const shade = def.shade !== null && def.shade !== undefined ? new THREE.Color(def.shade) : null;
    model.traverse(o => {
      if (!o.isMesh && !o.isSkinnedMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (shade) {
        o.material = o.material.clone();
        o.material.color.multiply(shade);
      }
    });
    if (def.badger) badgerize(THREE, model, def.badger === 'weasel');
    if (def.wash) {
      // Washes the texture out towards a bare, pale skin tone while keeping its detail.
      model.traverse(o => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        o.material.color.set(def.wash.color);
        o.material.emissive = new THREE.Color(def.wash.emissive);
        o.material.emissiveIntensity = def.wash.strength ?? 0.6;
      });
    }
    if (def.badger === 'weasel') {
      holder.scale.z *= 1.45; holder.scale.y *= 0.85; holder.scale.x *= 0.9;
      addFangs(THREE, model);
    }

    // The procedural body goes; the model takes over the group, whose scale and pose the game keeps driving.
    const procedural = group.userData.tick;
    for (const c of [...group.children]) group.remove(c);
    group.add(holder);
    group.userData.model = holder;
    group.userData.proceduralTick = procedural;

    const mixer = new THREE.AnimationMixer(model);
    const find = ending => gltf.animations.find(a => a.name.toLowerCase().endsWith(ending.toLowerCase()));
    const actions = {};
    for (const key of ['idle', 'walk', 'run']) {
      const clip = find(def[key]);
      if (clip && !actions[clip.name]) actions[clip.name] = mixer.clipAction(clip);
      actions[key] = clip ? actions[clip.name] : null;
    }
    let current = null;
    const play = (action, speed) => {
      if (!action) return;
      action.timeScale = speed;
      if (current === action) return;
      action.reset().fadeIn(0.25).play();
      current?.fadeOut(0.25);
      current = action;
    };

    // Which clip plays follows how fast the creature is moving through the world, so fighters closing in walk and
    // idle ones stand, and a mount gallops when its rider runs.
    const here = new THREE.Vector3(), last = new THREE.Vector3();
    let lastTime = performance.now() / 1000, haveLast = false, smooth = 0;
    play(actions.idle ?? actions.walk, 1);
    mixer.update(Math.random() * 3);
    group.userData.tick = () => {
      const now = performance.now() / 1000;
      ghastIdle?.(now);
      const gap = now - lastTime;
      const dt = Math.min(0.1, Math.max(0, gap));
      lastTime = now;
      group.getWorldPosition(here);
      // A long gap (hidden, or the first frame) says nothing about speed.
      if (gap > 0.2 || !haveLast) smooth = 0;
      else if (dt > 0) smooth += (Math.hypot(here.x - last.x, here.z - last.z) / gap - smooth) * Math.min(1, gap * 8);
      last.copy(here);
      haveLast = true;
      const wscale = Math.max(0.2, group.getWorldScale(new THREE.Vector3()).y);
      const sp = smooth / wscale;
      if (sp > 7 && actions.run) play(actions.run, Math.min(1.8, 0.7 + sp / 14));
      else if (sp > 0.4 && (actions.walk ?? actions.run)) play(actions.walk ?? actions.run, Math.min(1.8, 0.6 + sp / 4));
      else play(actions.idle ?? actions.walk, 1);
      mixer.update(dt);
    };
    onReady?.();
  });
}
