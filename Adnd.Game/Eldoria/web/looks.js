import * as THREE from './lib/three.module.js';
import { buildFigure, PALETTE, HAIR_COLORS, RACE_LOOK } from './figure.js';
import { preloadHeads } from './realhead.js';
preloadHeads();
import { bridge } from './bridge.js';

const VIEW_ONLY = new URLSearchParams(location.search).has('view');
if (VIEW_ONLY) document.body.classList.add('viewonly');
const PANEL = VIEW_ONLY ? 0 : 400;
const stageW = () => Math.max(200, window.innerWidth - PANEL);

// ---- 3D stage: the same figure Eldoria draws, close up, on a turntable ------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.5), 2));
renderer.setSize(stageW(), window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1d1810);
scene.fog = new THREE.Fog(0x1d1810, 8, 18);
const camera = new THREE.PerspectiveCamera(35, stageW() / window.innerHeight, 0.05, 100);

scene.add(new THREE.HemisphereLight(0xfff4dc, 0x3a3020, 0.9));
const sun = new THREE.DirectionalLight(0xffefd0, 2.2);
sun.position.set(3, 5, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 });
scene.add(sun);
const rim = new THREE.DirectionalLight(0x8fb0ff, 0.8);
rim.position.set(-4, 3, -4);
scene.add(rim);

const floor = new THREE.Mesh(new THREE.CircleGeometry(1.3, 48), new THREE.MeshStandardMaterial({ color: 0x4a3c26, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.36, 64), new THREE.MeshBasicMaterial({ color: 0xc9a24a }));
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.005;
scene.add(ring);

const view = { yaw: 0.35, pitch: 0.1, distance: 4.6, target: 0.95, wantTarget: 0.95, wantDistance: 4.6 };
let figure = null;
let height = 1.8;
let focusFace = false;
let spin = true;
let idle = 0;

function setFocus(face) {
  focusFace = face;
  view.wantTarget = face ? height * 0.93 : height * 0.52;
  view.wantDistance = face ? 1.25 : Math.max(3.4, height * 2.5);
  zoomBtn.classList.toggle('on', face);
}

function show(info) {
  if (figure) scene.remove(figure);
  figure = buildFigure(THREE, info, 0);
  figure.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(figure);
  height = 1.8 * (RACE_LOOK[info.race] ?? RACE_LOOK.Human).height * (info.heightScale ?? 1);
  setFocus(focusFace);
}

let dragging = false;
let last = { x: 0, y: 0 };
const el = renderer.domElement;
el.addEventListener('pointerdown', e => { dragging = true; last = { x: e.clientX, y: e.clientY }; idle = 0; el.setPointerCapture(e.pointerId); });
el.addEventListener('pointerup', () => { dragging = false; });
el.addEventListener('pointermove', e => {
  if (!dragging) return;
  view.yaw -= (e.clientX - last.x) * 0.01;
  view.pitch = Math.min(1.2, Math.max(-0.3, view.pitch + (e.clientY - last.y) * 0.006));
  last = { x: e.clientX, y: e.clientY };
});
el.addEventListener('wheel', e => {
  view.wantDistance = Math.min(9, Math.max(0.7, view.wantDistance * (e.deltaY > 0 ? 1.1 : 0.9)));
  e.preventDefault();
}, { passive: false });
el.addEventListener('dblclick', () => setFocus(!focusFace));

window.addEventListener('resize', () => {
  renderer.setSize(stageW(), window.innerHeight);
  camera.aspect = stageW() / window.innerHeight;
  camera.updateProjectionMatrix();
});

const $ = id => document.getElementById(id);
const zoomBtn = $('zoom');
const spinBtn = $('spin');
spinBtn.classList.add('on');
$('turnL').onclick = () => { view.yaw += 0.6; spin = false; spinBtn.classList.remove('on'); };
$('turnR').onclick = () => { view.yaw -= 0.6; spin = false; spinBtn.classList.remove('on'); };
zoomBtn.onclick = () => setFocus(!focusFace);
spinBtn.onclick = () => { spin = !spin; spinBtn.classList.toggle('on', spin); };

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  idle += dt;
  if (spin && !dragging && idle > 3) view.yaw += dt * 0.35;
  view.target += (view.wantTarget - view.target) * Math.min(1, dt * 5);
  view.distance += (view.wantDistance - view.distance) * Math.min(1, dt * 5);
  const cp = Math.cos(view.pitch);
  camera.position.set(Math.sin(view.yaw) * cp * view.distance, view.target + Math.sin(view.pitch) * view.distance, Math.cos(view.yaw) * cp * view.distance);
  camera.lookAt(0, view.target, 0);
  renderer.render(scene, camera);
});

// ---- panel: tabs, arrow pickers, swatches, chips --------------------------------------------------------
let state = null;
let activeTab = 'face';

const hex = n => '#' + n.toString(16).padStart(6, '0');
const el$ = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const set = (key, value) => bridge.post({ type: 'set', key, value: String(value) });

function swatch(f, name) {
  const b = el$('button', 'sw');
  b.title = name;
  if (name === 'Auto') { b.classList.add('auto'); b.textContent = 'A'; }
  else b.style.background = hex(f.kind === 'hair' ? HAIR_COLORS[name] ?? 0x888888 : PALETTE[name] ?? 0x888888);
  if (name === f.value) b.classList.add('on');
  b.onclick = () => set(f.key, name);
  return b;
}

function arrows(f, labelText, onStep) {
  const row = el$('div', 'picker');
  const l = el$('button', 'arrow', '\u25C0');
  const r = el$('button', 'arrow', '\u25B6');
  l.onclick = () => onStep(-1);
  r.onclick = () => onStep(1);
  row.append(l, el$('div', 'val', labelText), r);
  return row;
}

function renderField(f) {
  const box = el$('div', 'field');
  box.append(el$('div', 'label', f.label));
  if (f.kind === 'note') {
    box.append(el$('div', 'note', f.value));
  } else if (f.kind === 'name') {
    const input = el$('input', 'nameinput');
    input.type = 'text';
    input.maxLength = 15;
    input.value = f.value;
    input.placeholder = 'Enter a name';
    input.oninput = () => bridge.post({ type: 'name', value: input.value });
    const gen = el$('button', 'btn plain genname', 'Generate fantasy name');
    gen.onclick = () => bridge.post({ type: 'genName' });
    box.append(input, gen);
  } else if (f.kind === 'steps') {
    const v = Number(f.value);
    box.append(arrows(f, v === 0 ? 'Normal' : v > 0 ? `+${v}` : `${v}`, d => { const n = Math.max(f.min, Math.min(f.max, v + d)); if (n !== v) set(f.key, n); }));
    const pips = el$('div', 'pips');
    for (let i = f.min; i <= f.max; i++) pips.append(el$('div', i === v ? 'pip on' : 'pip'));
    box.append(pips);
  } else if (f.kind === 'multi') {
    const chips = el$('div', 'chips');
    const on = new Set(f.value ? f.value.split('|') : []);
    for (const o of f.options) {
      const c = el$('button', on.has(o) ? 'chip on' : 'chip', o);
      c.onclick = () => set(f.key, o);
      chips.append(c);
    }
    box.append(chips);
  } else {
    const i = Math.max(0, f.options.indexOf(f.value));
    const shown = f.key === 'hat' ? ({ None: 'No hat', Auto: 'Auto (class hat)' }[f.value] ?? f.value) : f.value;
    box.append(arrows(f, shown, d => set(f.key, f.options[(i + d + f.options.length) % f.options.length])));
    if (f.kind === 'hair' || f.kind === 'palette') {
      const sw = el$('div', 'swatches');
      f.options.forEach(o => sw.append(swatch(f, o)));
      box.append(sw);
    }
  }
  return box;
}

function renderPanel() {
  if (!state) return;
  $('title').textContent = state.title;
  $('subtitle').textContent = state.subtitle;
  const tabs = $('tabs');
  tabs.replaceChildren();
  for (const s of state.sections) {
    const t = el$('button', s.id === activeTab ? 'tab on' : 'tab', s.title);
    t.onclick = () => { activeTab = s.id; setFocus(s.focus === 'face'); renderPanel(); };
    tabs.append(t);
  }
  const section = state.sections.find(s => s.id === activeTab) ?? state.sections[0];
  const fields = $('fields');
  const scroll = fields.scrollTop;
  fields.replaceChildren(...section.fields.map(renderField));
  fields.scrollTop = scroll;
}

$('random').onclick = () => bridge.post({ type: 'random' });
$('save').onclick = () => bridge.post({ type: 'save' });
$('cancel').onclick = () => bridge.post({ type: 'cancel' });
window.addEventListener('keydown', e => { if (e.key === 'Escape') bridge.post({ type: 'cancel' }); });

bridge.onMessage(m => {
  if (m.type !== 'state') return;
  if (VIEW_ONLY) {
    const first = !figure;
    show(m.info);
    if (first) setFocus(false);
    return;
  }
  const first = !state;
  state = m;
  renderPanel();
  show(m.info);
  if (first) { activeTab = m.sections[0].id; setFocus(true); renderPanel(); }
});

bridge.post({ type: 'ready' });
