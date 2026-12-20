import { GLTFLoader } from './lib/GLTFLoader.js';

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
  // The EverQuest burly gnoll keeps its own armed procedural body (the generic gnoll model has no weapon and poses with arms out).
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
      if (has(n, 'baby', 'young', 'small')) return { file: 'baby_dragon.glb', h: 1.3, idle: '', walk: '', run: '' };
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
      if (has(n, 'lemure')) return { file: 'mud_worm.glb', h: 1.0, drop: ['Object_9'], static: true, idle: '', walk: '', run: '' };
      if (has(n, 'yellow mold', 'mold, yellow')) return { file: 'stump_now_with_bigger_mushrooms.glb', h: 0.45, idle: '', walk: '', run: '' };
      if (has(n, 'su-monster', 'su monster')) return { file: 'low_poly_curious_monkey_3d_model_free.glb', h: 1.3, wash: { color: 0x9a8a84, emissive: 0xb08a7e, strength: 0.55 }, idle: '', walk: '', run: '' };
      if (has(n, 'toad')) {
        const size = has(n, 'giant') ? 1.1 : has(n, 'ice') ? 1.0 : 0.9;
        const wash = has(n, 'ice') ? { color: 0xa8c8e8, emissive: 0x6a98d0, strength: 0.55 }
          : has(n, 'poison') ? { color: 0xb8a0c8, emissive: 0x55207a, strength: 0.35 } : undefined;
        return { file: 'toad_2.glb', h: size, wash, idle: '', walk: '', run: '' };
      }
      if (has(n, 'hell hound', 'hellhound')) return { file: 'nightmare_creatures_1_-_hell_hound.glb', h: 1.1, idle: '', walk: '', run: '' };
      if (has(n, 'carnivorous ape', 'ape, carni')) return { file: 'great_ape_dbsz.glb', h: 1.9, idle: '', walk: '', run: '' };
      if (has(n, 'violet fung')) return { file: 'mushroom.glb', h: 1.2, idle: '', walk: '', run: '' };
      if (has(n, 'wererat')) return { file: 'bipedal_rat_creature.glb', h: 1.7, idle: '', walk: '', run: '' };
      if (has(n, 'golem')) return { file: 'metal_golem__maplestory.glb', h: 2.6, idle: '', walk: '', run: '' };
      if (has(n, 'centaur')) return { file: 'centaur.glb', h: 2.3, drop: ['All_plantes_plant3_0', 'All_plantes_plant1_0', 'Dust_Dust_0', 'Plane001_Ground_0'], idle: '', walk: '', run: '' };
      if (has(n, 'manticore')) return { file: 'manticore.glb', h: 1.9, idle: '', walk: '', run: '' };
      if (has(n, 'treant')) return { file: 'treant_-_week_2.glb', h: 3.2, idle: 'ArmatureAction', walk: 'ArmatureAction', run: 'ArmatureAction' };
      return null;
    case 'undead':
      if (/\bghouls?\b/.test(n)) return { file: 'ghoul.glb', h: 1.7, idle: '', walk: '', run: '' };
      if (/\bzombies?\b/.test(n)) return { file: 'zombie_monster_slasher_necromorph.glb', h: 1.8, idle: 'anim', walk: 'anim', run: 'anim' };
      if (has(n, 'skeleton', 'skeletal')) return { file: 'skeleton_animated.glb', h: 1.8, idle: 'Take 001', walk: 'Take 001', run: 'Take 001' };
      if (has(n, 'lich')) return { file: 'lich.glb', h: 1.8, idle: 'Take 001', walk: 'Take 001', run: 'Take 001' };
      if (has(n, 'wraith')) return { file: 'stylized__wraith_knight__death_warrior.glb', h: 2.0, idle: '', walk: '', run: '' };
      if (has(n, 'vampire')) return { file: 'victorian_vampire.glb', h: 1.8, idle: '', walk: '', run: '' };
      if (has(n, 'mummy')) return { file: 'pubg_mobile_mummy_character.glb', h: 1.8, idle: '', walk: '', run: '' };
      return null;
    case 'piercer':
      return { file: 'stalactite_with_a_touch_of_moss.glb', h: 1.2, idle: '', walk: '', run: '' };
    case 'blob':
      if (has(n, 'ear seeker')) return { file: 'larva_attack_01.glb', h: 0.5, idle: 'GltfAnimation 0', walk: 'GltfAnimation 0', run: 'GltfAnimation 0' };
      if (has(n, 'rot grub')) return { file: 'larva_monster_low_poly.glb', h: 0.5, idle: '', walk: '', run: '' };
      return null;
    case 'shrieker':
      return { file: 'mushroom__tree.glb', h: 1.6, idle: '', walk: '', run: '' };
    case 'gargoyle':
      return { file: 'stone_gargoyle.glb', h: 1.9, idle: '', walk: '', run: '' };
    case 'humanoid':
      if (has(n, 'cyclops')) return { file: 'cyclops_rig.glb', h: 3.0, idle: 'Idle', walk: 'Idle', run: 'Idle' };
      if (has(n, 'ettin')) return { file: 'baldurs_gate_da2_-_ettin.glb', h: 3.0, idle: 'ettinclb_idle1', walk: 'ettinclb_walk1', run: 'ettinclb_run1' };
      if (has(n, 'giant')) return { file: 'baldurs_gate_da2_-_hill_giant.glb', h: 3.0, idle: 'hgiant_idle1', walk: 'hgiant_walk1', run: 'hgiant_run1' };
      if (has(n, 'hobgoblin')) return { file: 'dd_heroes_2003_-_hobgoblin.glb', h: 1.8, idle: 'hobgoblin_idle', walk: 'hobgoblin_walk', run: 'hobgoblin_run' };
      if (has(n, 'goblin')) return { file: 'goblin.glb', h: 1.3, idle: 'Full|Idle', walk: 'Full|Walk', run: 'Full|Run' };
      if (has(n, 'gnoll')) return { file: 'gnoll_final.glb', h: 1.9, idle: '', walk: '', run: '' };
      if (/\bkobolds?\b/.test(n)) return { file: 'kobold_trap_setter-male.glb', h: 1.2, idle: 'sneakwalk', walk: 'sneakwalk', run: 'sneakwalk' };
      if (has(n, 'troll', 'ogre')) return { file: 'lotr_cave_troll_-_for_animatingrigging.glb', h: 2.4, idle: '', walk: '', run: '' };
      if (has(n, 'troglodyte')) return { file: 'baldurs_gate_da2_-_troglodyte.glb', h: 1.6, idle: 'trogspearman_idle1', walk: 'trogspearman_walk1', run: 'trogspearman_run1' };
      if (has(n, 'lizard man', 'lizardman', 'lizard folk')) return { file: 'lizardman.glb', h: 1.5, idle: 'idleloop', walk: 'idleloop', run: 'idleloop' };
      if (/\borcs?\b/.test(n) || has(n, 'orcish')) return { file: 'orc_warrior.glb', h: 1.8, idle: '', walk: '', run: '' };
      return null;
    case 'spider':
      return { file: 'Spider.glb', h: 0.8, idle: 'Spider_Idle', walk: 'Spider_Walk', run: 'Spider_Walk' };
    case 'wasp':
      return { file: 'Wasp.glb', h: 0.7, idle: 'Wasp_Flying', walk: 'Wasp_Flying', run: 'Wasp_Flying' };
    case 'serpent':
      if (has(n, 'hydra')) return { file: 'leonine_hydra.glb', h: 2.2, idle: '', walk: '', run: '' };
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

export function attachModel(THREE, group, rawName, spec, onReady) {
  const def = modelFor(rawName, spec);
  if (!def) return;
  load(def.file).then(buf => buf && new Promise(res => loader.parse(buf.slice(0), DIR, res, e => { console.error('creature model', def.file, e); res(null); }))).then(gltf => {
    if (!gltf) return;
    const model = gltf.scene;
    const holder = new THREE.Group();
    holder.add(model);

    // Stray meshes (e.g. a mis-skinned disc) are removed before measuring.
    for (const name of def.drop ?? []) { const o = model.getObjectByName(name); o?.parent?.remove(o); }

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
