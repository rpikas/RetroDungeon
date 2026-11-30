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
  const animal = { idle: 'Idle', walk: 'Walk', run: 'Gallop' };
  switch (spec.kind) {
    case 'horse':
      return { file: spec.color === 0xeeeae0 ? 'Horse_White.glb' : 'Horse.glb', h: 2.05, shade: spec.color === 0x1c1814 ? 0x3c3a3a : spec.color === 0x4a3020 ? 0x9a7a6a : null, ...animal };
    case 'spider':
      return { file: 'Spider.glb', h: 0.8, idle: 'Spider_Idle', walk: 'Spider_Walk', run: 'Spider_Walk' };
    case 'wasp':
      return { file: 'Wasp.glb', h: 0.7, idle: 'Wasp_Flying', walk: 'Wasp_Flying', run: 'Wasp_Flying' };
    case 'serpent':
      if (has(n, 'hydra')) return null;
      return { file: has(n, 'asp', 'viper', 'cobra', 'naga') ? 'Snake_angry.glb' : 'Snake.glb', h: 0.7, idle: 'Snake_Idle', walk: 'Snake_Walk', run: 'Snake_Walk' };
    case 'quad': {
      if (has(n, 'worg')) return { file: 'Wolf.glb', h: 1.05, shade: 0x6a6460, ...animal };
      if (has(n, 'wolf', 'jackal', 'hyena')) return { file: 'Wolf.glb', h: 0.9, shade: has(n, 'dire') ? 0x7a7470 : null, ...animal };
      if (/\bfoxe?s?\b/.test(n)) return { file: 'Fox.glb', h: 0.55, ...animal };
      if (has(n, 'blink dog')) return { file: 'ShibaInu.glb', h: 0.65, ...animal };
      if (/\bdogs?\b/.test(n)) return { file: 'Husky.glb', h: 0.7, ...animal };
      if (has(n, 'stag', 'elk', 'moose')) return { file: 'Stag.glb', h: 1.9, ...animal };
      if (has(n, 'deer', 'antelope')) return { file: 'Deer.glb', h: 1.45, ...animal };
      if (has(n, 'bull', 'ox', 'buffalo', 'bison')) return { file: 'Bull.glb', h: 1.7, ...animal };
      if (has(n, 'cow', 'herd')) return { file: 'Cow.glb', h: 1.5, ...animal };
      if (has(n, 'mule', 'donkey')) return { file: 'Donkey.glb', h: 1.4, ...animal };
      if (has(n, 'goat', 'sheep', 'camel')) return { file: 'Alpaca.glb', h: 1.6, ...animal };
      if (/\brats?\b/.test(n) || has(n, 'rodent', 'rabbit', 'hare', 'beaver', 'weasel', 'ferret', 'otter', 'badger', 'wolverine')) {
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

export function attachModel(THREE, group, rawName, spec, onReady) {
  const def = modelFor(rawName, spec);
  if (!def) return;
  load(def.file).then(buf => buf && new Promise(res => loader.parse(buf.slice(0), DIR, res, e => { console.error('creature model', def.file, e); res(null); }))).then(gltf => {
    if (!gltf) return;
    const model = gltf.scene;
    const holder = new THREE.Group();
    holder.add(model);

    // Normalise the size: stand it on the ground at the wanted height, centred on its feet.
    const box = new THREE.Box3().setFromObject(model);
    const height = Math.max(0.01, box.max.y - box.min.y);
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
