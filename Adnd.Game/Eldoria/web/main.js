import * as THREE from './lib/three.module.js';
import { createWorld } from './world.js';
import { createParty } from './party.js';
import { preloadHeads } from './realhead.js';
preloadHeads();
import { bridge } from './bridge.js';
import { createCreature } from './creatures.js';
import { createCombatFx } from './combatfx.js';
import { createMinimap } from './minimap.js';
import { createCity } from './city.js';
import { CITY_START, STATIONS, STABLES, FLY_COST_GP, HORSE_COST_GP, DUNGEON_ENTRANCE } from './citylayout.js';
import { createDungeon, createEntrance } from './dungeon.js';
import { createDungeonMap } from './dungeonmap.js';
import { createStations, makeDragonfly } from './station.js';
import { createStables } from './stable.js';
import { createWildlife } from './wildlife.js';
import { createNpcs } from './npcs.js';
import { createCampUi } from './camp.js';
import { createRestCamp } from './rest.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.5), 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2500);

let world = null;
let party = null;
let minimap = null;
let wildlife = null;
let npcs = null;

// Camera orbit around the party leader.
const view = { yaw: 0, pitch: 0.45, distance: 9 };
const keys = new Map();
// NumLock toggles walking forward on its own; it lasts through encounters until another key is pressed or 10 minutes pass.
let autoWalk = false;
let autoWalkSince = 0;
const AUTOWALK_MS = 10 * 60 * 1000;

// Simple stand-in creatures shown in front of the party when an encounter starts.
let monsterGroup = null;
let fx = null;
// Game clock: one real second is `timeScale` game seconds (the EldoriaTimeScale setting). The world starts at 08:00.
let gameHour = 8;
let timeScale = 100;
const clockLabel = document.getElementById('clock');
let restCamp = null;
const campUi = createCampUi({ post: m => bridge.post(m), hour: () => gameHour, onLeave: () => { paused = false; keys.clear(); } });
function showClock(announce = []) {
  const h = Math.floor(gameHour), m = Math.floor((gameHour - h) * 60);
  const text = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${gameHour >= 6 && gameHour < 18 ? '☀ day' : '☾ night'}`;
  if (clockLabel.textContent !== text) clockLabel.textContent = text;
  for (const a of announce) addLog(a === 'sunrise' ? 'The sun rises.' : 'The sun sets.');
}
function advanceClock(hours) {
  const before = gameHour;
  gameHour = (gameHour + hours) % 24;
  world?.setTimeOfDay(gameHour);
  const crossed = h => hours >= 24 || (before <= gameHour ? before < h && gameHour >= h : before < h || gameHour >= h);
  const events = [];
  if (hours > 0 && crossed(6)) events.push('sunrise');
  if (hours > 0 && crossed(18)) events.push('sunset');
  if (events.length === 2 && before >= 6 && before < 18) events.reverse();
  showClock(events);
}
function tickClock(dt) { advanceClock(dt * timeScale / 3600); }
let showSim = localStorage.getItem('eldoria.showSim') !== '0';
const fxBar = document.getElementById('fxbar');
const fxSpeedLabel = document.getElementById('fxSpeed');
const fxToggle = document.getElementById('fxToggle');
function refreshFxBar() {
  fxSpeedLabel.textContent = (fx ? fx.speed : 1) + 'x';
  fxToggle.textContent = 'Show: ' + (showSim ? 'on' : 'off');
}
function changeSpeed(factor) { if (fx) { fx.setSpeed(fx.speed * factor); refreshFxBar(); } }
function toggleSim() { showSim = !showSim; localStorage.setItem('eldoria.showSim', showSim ? '1' : '0'); if (!showSim) fx?.skip(); refreshFxBar(); }
function hideDeadMonsters(alive) {
  alive?.forEach((a, i) => { if (!a && monsterGroup?.children.length) fx?.fall(monsterGroup.children[i % monsterGroup.children.length], false); });
}
document.getElementById('fxSlow').onclick = () => changeSpeed(0.5);
document.getElementById('fxFast').onclick = () => changeSpeed(2);
document.getElementById('fxSkip').onclick = () => fx?.skip();
fxToggle.onclick = toggleSim;
let chestObj = null;
function hideChest() { if (chestObj) { scene.remove(chestObj); chestObj = null; } }
function showChest() {
  hideChest();
  if (!party) return;
  const origin = party.leader.position;
  let x, z;
  if (monsterGroup?.children.length) {
    const mid = new THREE.Vector3();
    monsterGroup.children.forEach(c => mid.add(c.position));
    mid.divideScalar(monsterGroup.children.length);
    x = mid.x; z = mid.z;
  } else {
    x = origin.x - Math.sin(view.yaw) * 3.5; z = origin.z - Math.cos(view.yaw) * 3.5;
  }
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.7, roughness: 0.4 });
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.75), wood); base.position.y = 0.3; g.add(base);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.6, -0.375);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 1.2, 16, 1, false, 0, Math.PI), wood);
  lid.rotation.z = Math.PI / 2; lid.position.set(0, 0, 0.375); lidPivot.add(lid);
  g.add(lidPivot);
  for (const bx of [-0.4, 0.4]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.78), iron); band.position.set(bx, 0.3, 0); g.add(band);
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.1, 16, 1, false, 0, Math.PI), iron);
    arch.rotation.z = Math.PI / 2; arch.position.set(bx, 0, 0.375); lidPivot.add(arch);
  }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.06), iron); lock.position.set(0, -0.05, 0.765); lidPivot.add(lock);
  const glow = new THREE.PointLight(0xffd060, 1.2, 5); glow.position.set(0, 1, 0.5); g.add(glow);
  g.userData.lid = lidPivot; g.userData.glow = glow;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, world.heightAt(x, z), z);
  g.rotation.y = Math.atan2(origin.x - x, origin.z - z);
  chestObj = g;
  scene.add(g);
}
// A party member steps up to the chest to look for traps or to disarm one.
let work = null;
function endChestWork() {
  if (!work) return;
  const { fig, from, rot, props } = work;
  fig.position.copy(from);
  fig.rotation.copy(rot);
  const { arms, legs } = fig.userData;
  legs.forEach(l => { l.hip.rotation.x = 0; l.knee.rotation.x = 0; });
  arms.forEach(a => { a.shoulder.rotation.set(0, 0, 0); a.elbow.rotation.set(0, 0, 0); });
  scene.remove(props);
  props.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  work = null;
}
function startChestWork(msg) {
  endChestWork();
  const fig = party?.figures[msg.member];
  if (!fig || !chestObj) return;
  const c = chestObj.position;
  let dx = fig.position.x - c.x, dz = fig.position.z - c.z;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len; dz /= len;
  const stand = new THREE.Vector3(c.x + dx * 1.25, 0, c.z + dz * 1.25);
  stand.y = world.heightAt(stand.x, stand.z);
  const props = new THREE.Group();
  const disarm = msg.phase === 'disarm';
  const mat = new THREE.MeshBasicMaterial({ color: disarm ? 0xffd34a : 0xcfe9ff, transparent: true, opacity: 0.9 });
  let tool;
  if (disarm) {
    tool = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.4), new THREE.MeshStandardMaterial({ color: 0xb8c4cc, metalness: 0.8, roughness: 0.3 }));
  } else {
    tool = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.7, roughness: 0.4 }));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a1a }));
    handle.position.set(0.2, -0.2, 0); handle.rotation.z = -0.8;
    tool.add(ring, lens, handle);
  }
  props.add(tool);
  const sparks = [];
  if (disarm) for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), mat.clone());
    s.visible = false; props.add(s); sparks.push({ m: s, age: i * 0.13, v: new THREE.Vector3() });
  }
  const barBack = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.7, depthTest: false }));
  const barFill = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.08), new THREE.MeshBasicMaterial({ color: disarm ? 0xffd34a : 0x7fd0ff, depthTest: false }));
  barBack.renderOrder = 10; barFill.renderOrder = 11;
  const bar = new THREE.Group(); bar.add(barBack, barFill); bar.position.set(c.x, c.y + 2.0, c.z);
  props.add(bar);
  scene.add(props);
  work = { fig, t: 0, dur: msg.seconds, disarm, from: fig.position.clone(), rot: fig.rotation.clone(), stand, tool, sparks, bar, barFill, props, face: Math.atan2(-dx, -dz) };
}
function tickChestWork(dt) {
  if (!work) return;
  const w = work;
  w.t += dt;
  const WALK = 0.6;
  const k = Math.min(1, w.t / WALK), back = Math.min(1, Math.max(0, (w.t - (w.dur - 0.4)) / 0.4));
  const e = k * k * (3 - 2 * k) * (1 - back * back * (3 - 2 * back));
  w.fig.position.lerpVectors(w.from, w.stand, e);
  w.fig.position.y -= 0.42 * e;
  let diff = w.face - w.rot.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  w.fig.rotation.y = w.rot.y + diff * e;
  const { arms, body, legs } = w.fig.userData;
  // Down on one knee: the front leg bent forward, the back knee near the ground.
  legs.forEach((l, j) => {
    l.hip.rotation.x = (j === 0 ? -1.25 : 0.15) * e;
    l.knee.rotation.x = (j === 0 ? 1.3 : 1.6) * e;
  });
  const lean = 0.3 * e;
  w.fig.rotation.x = lean;
  const s = w.t;
  const c = chestObj.position;
  const reach = -1.05 * e;
  if (w.disarm) {
    arms.forEach((a, j) => {
      a.shoulder.rotation.x = reach + Math.sin(s * 14 + j * 2) * 0.1 * e;
      a.shoulder.rotation.z = (j === 0 ? 0.25 : -0.25) * e;
      a.elbow.rotation.x = -0.5 * e + Math.sin(s * 11 + j) * 0.18 * e;
    });
    w.tool.position.set(c.x + Math.sin(s * 9) * 0.05, c.y + 0.75, c.z + 0.05);
    w.tool.rotation.set(0.3, w.face, 0);
    for (const sp of w.sparks) {
      sp.age += dt;
      if (sp.age > 0.7) {
        sp.age = 0;
        sp.m.position.set(c.x + (Math.random() - 0.5) * 0.3, c.y + 0.72, c.z + (Math.random() - 0.5) * 0.3);
        sp.v.set((Math.random() - 0.5) * 1.2, 1.2 + Math.random(), (Math.random() - 0.5) * 1.2);
      }
      sp.v.y -= 4 * dt;
      sp.m.position.addScaledVector(sp.v, dt);
      sp.m.visible = e > 0.9;
      sp.m.material.opacity = Math.max(0, 1 - sp.age / 0.7);
    }
  } else {
    arms.forEach((a, j) => {
      a.shoulder.rotation.x = reach * (j === 0 ? 1 : 0.8);
      a.shoulder.rotation.z = (j === 0 ? 0.15 : -0.15) * e;
      a.elbow.rotation.x = -0.4 * e;
    });
    // The magnifier sweeps over the lid and then along the lock and hinges.
    w.tool.position.set(c.x + Math.sin(s * 2.2) * 0.45 * e, c.y + 0.95 + Math.sin(s * 4.4) * 0.05, c.z + Math.cos(s * 1.5) * 0.2 * e);
    w.tool.rotation.set(-Math.PI / 2 + 0.3, 0, 0);
  }
  w.tool.visible = e > 0.5;
  body.rotation.y = Math.sin(s * 1.7) * 0.12 * e;
  const p = Math.min(1, Math.max(0, (w.t - WALK) / Math.max(0.1, w.dur - WALK - 0.4)));
  w.barFill.scale.x = Math.max(0.001, p);
  w.barFill.position.x = -0.53 * (1 - p);
  w.bar.visible = e > 0.9 && back === 0;
  w.bar.quaternion.copy(camera.quaternion);
  if (w.t >= w.dur + 0.3) endChestWork();
}
// The opener walks up, kneels and lifts the lid; items fly to whoever got them and gold streams to every member.
let loot = null;
const LOOT_OPEN = 2.4, LOOT_COINS = 2.2, LOOT_ITEM = 1.1;
function lootLabel(text, color) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const cx = cv.getContext('2d');
  cx.font = 'bold 44px Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.lineWidth = 8; cx.strokeStyle = '#000'; cx.strokeText(text, 256, 48);
  cx.fillStyle = color; cx.fillText(text, 256, 48);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
  sp.scale.set(3.4, 0.64, 1); sp.renderOrder = 20;
  return sp;
}
function lootItemMesh(name) {
  const n = name.toLowerCase();
  const glowy = (hex, e = 0.6) => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: e, metalness: 0.4, roughness: 0.35 });
  const g = new THREE.Group();
  if (/potion|elixir|oil|philter|draught/.test(n)) {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), glowy(0x6aa8ff)));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 8), glowy(0xcfe8ff, 0.3)); neck.position.y = 0.18; g.add(neck);
  } else if (/scroll|book|tome|map/.test(n)) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 10), glowy(0xf0e2b0, 0.3)); r.rotation.z = Math.PI / 2; g.add(r);
  } else if (/ring|amulet|necklace|periapt|brooch/.test(n)) {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 18), glowy(0xffd34a, 0.8)));
  } else if (/sword|dagger|blade|axe|mace|hammer|spear|bow|staff|wand|rod|flail|lance|club|trident|scimitar/.test(n)) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.02), glowy(0xd8e4ee, 0.5)); g.add(b);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.04), glowy(0xc9a227, 0.4)); h.position.y = -0.24; g.add(h);
  } else if (/armor|armour|mail|plate|shield|helm|boots|gloves|gauntlet|cloak|robe|bracer|belt|girdle|cap|hat/.test(n)) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.05, 6), glowy(0xb9c4d0, 0.4)); s.rotation.x = Math.PI / 2; g.add(s);
  } else {
    g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.17), glowy(0xff7ad8, 0.9)));
  }
  const light = new THREE.PointLight(0xfff0b0, 1.5, 4); g.add(light);
  return g;
}
function endChestLoot() {
  if (!loot) return;
  const { fig, from, rot, props } = loot;
  fig.position.copy(from); fig.rotation.copy(rot);
  const { arms, legs } = fig.userData;
  legs.forEach(l => { l.hip.rotation.x = 0; l.knee.rotation.x = 0; });
  arms.forEach(a => { a.shoulder.rotation.set(0, 0, 0); a.elbow.rotation.set(0, 0, 0); });
  loot.touched.forEach(f => f.userData.arms.forEach(a => a.shoulder.rotation.set(0, 0, 0)));
  scene.remove(props);
  props.traverse(o => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
  loot = null;
}
function startChestLoot(msg) {
  endChestLoot();
  const fig = party?.figures[msg.opener];
  if (!fig || !chestObj) return;
  const c = chestObj.position;
  let dx = fig.position.x - c.x, dz = fig.position.z - c.z;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len; dz /= len;
  const stand = new THREE.Vector3(c.x + dx * 1.25, 0, c.z + dz * 1.25);
  stand.y = world.heightAt(stand.x, stand.z);
  const props = new THREE.Group();
  scene.add(props);
  const coinGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 10);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xc08a10, emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.3 });
  const pile = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(coinGeo, coinMat);
    const a = Math.random() * 6.28, r = Math.random() * 0.3;
    m.position.set(Math.cos(a) * r, 0.62 + Math.random() * 0.06, Math.sin(a) * r * 0.6);
    m.rotation.set(Math.random() * 0.6, Math.random() * 3, Math.random() * 0.6);
    pile.add(m);
  }
  pile.position.copy(c); pile.rotation.y = chestObj.rotation.y; pile.visible = false;
  props.add(pile);
  const coins = (msg.coins || []).filter(s => party.figures[s.member]).map((s, k) => ({ ...s, k, flyers: [], texted: false }));
  const items = (msg.items || []).filter(s => party.figures[s.member]).map((s, k) => ({ ...s, k, mesh: lootItemMesh(s.name), done: false }));
  items.forEach(it => { it.mesh.visible = false; props.add(it.mesh); });
  coins.forEach(s => {
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(coinGeo, coinMat); m.visible = false; props.add(m); s.flyers.push(m); }
  });
  const itemStart = LOOT_OPEN + (coins.length ? LOOT_COINS : 0);
  loot = { fig, t: 0, from: fig.position.clone(), rot: fig.rotation.clone(), stand, face: Math.atan2(-dx, -dz), props, pile, coins, items, itemStart, total: msg.seconds - 0.3, touched: new Set(), labels: [] };
}
function lootLabelAt(pos, text, color) {
  const sp = lootLabel(text, color);
  sp.position.copy(pos);
  loot.props.add(sp);
  loot.labels.push({ sp, age: 0, y0: pos.y });
}
function tickChestLoot(dt) {
  if (!loot) return;
  const L = loot;
  if (!chestObj) { endChestLoot(); return; }
  L.t += dt;
  const c = chestObj.position;
  const WALK = 0.7, out = L.total - 0.8;
  const k = Math.min(1, L.t / WALK), back = Math.min(1, Math.max(0, (L.t - out) / 0.5));
  const e = k * k * (3 - 2 * k) * (1 - back * back * (3 - 2 * back));
  L.fig.position.lerpVectors(L.from, L.stand, e);
  L.fig.position.y -= 0.42 * e;
  let diff = L.face - L.rot.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  L.fig.rotation.y = L.rot.y + diff * e;
  L.fig.rotation.x = 0.3 * e;
  const { arms, legs } = L.fig.userData;
  legs.forEach((l, j) => { l.hip.rotation.x = (j === 0 ? -1.25 : 0.15) * e; l.knee.rotation.x = (j === 0 ? 1.3 : 1.6) * e; });
  // The hands grip the lid while it swings up, then rest on the chest rim.
  const open = Math.min(1, Math.max(0, (L.t - WALK) / 0.7)) * (1 - back * back * (3 - 2 * back));
  const lift = Math.sin(open * Math.PI);
  arms.forEach((a, j) => {
    a.shoulder.rotation.x = (-1.05 - 0.35 * lift) * e;
    a.shoulder.rotation.z = (j === 0 ? 0.15 : -0.15) * e;
    a.elbow.rotation.x = (-0.4 - 0.4 * lift) * e;
  });
  const lid = chestObj.userData.lid;
  if (lid) lid.rotation.x = -1.95 * open * open * (3 - 2 * open);
  const glow = chestObj.userData.glow;
  if (glow) glow.intensity = 1.2 + 5 * open * (0.8 + 0.2 * Math.sin(L.t * 18));
  L.pile.visible = open > 0.3 && L.t < L.itemStart + 0.2 && L.coins.length > 0;
  L.pile.position.y = c.y + 0.05 * Math.sin(L.t * 3);

  // Gold: coins arc out of the chest to every member, who each get a label with their share.
  L.coins.forEach(s => {
    const t0 = LOOT_OPEN + s.k * 0.28;
    const target = party.figures[s.member];
    const to = target.getWorldPosition(new THREE.Vector3()); to.y += 1.1 * (target.scale?.y ?? 1);
    s.flyers.forEach((m, i) => {
      const f = (L.t - t0 - i * 0.07) / 0.8;
      m.visible = f > 0 && f < 1;
      if (!m.visible) return;
      const from = new THREE.Vector3(c.x, c.y + 0.8, c.z);
      m.position.lerpVectors(from, to, f);
      m.position.y += Math.sin(f * Math.PI) * 1.6;
      m.rotation.x += dt * 12; m.rotation.z += dt * 7;
    });
    if (!s.texted && L.t > t0 + 0.8 + 8 * 0.07) {
      s.texted = true;
      lootLabelAt(new THREE.Vector3(to.x, to.y + 0.9, to.z), '+' + s.text, '#ffe27a');
      sparks3(to, 0xffd34a);
    }
  });

  // Items: lifted out of the chest, shown for a moment, then carried over to the new owner who grabs it.
  L.items.forEach(it => {
    const t0 = L.itemStart + it.k * LOOT_ITEM;
    const target = party.figures[it.member];
    const to = target.getWorldPosition(new THREE.Vector3()); to.y += 1.2 * (target.scale?.y ?? 1);
    const f = (L.t - t0) / LOOT_ITEM;
    it.mesh.visible = f > 0 && f < 1;
    if (!it.mesh.visible) {
      if (f >= 1 && !it.done) {
        it.done = true;
        lootLabelAt(new THREE.Vector3(to.x, to.y + 0.9, to.z), it.name, '#9fe8ff');
        sparks3(to, 0xfff0b0);
        L.touched.add(target);
      }
      return;
    }
    const rise = Math.min(1, f / 0.4), fly = Math.min(1, Math.max(0, (f - 0.45) / 0.55));
    const hover = new THREE.Vector3(c.x, c.y + 0.7 + rise * 1.1 + Math.sin(L.t * 6) * 0.04, c.z);
    it.mesh.position.lerpVectors(hover, to, fly * fly * (3 - 2 * fly));
    it.mesh.position.y += Math.sin(fly * Math.PI) * 0.5;
    it.mesh.rotation.y += dt * 5;
    const sc = 0.4 + 0.6 * rise;
    it.mesh.scale.setScalar(sc * (1 - 0.3 * fly));
    // The receiver reaches out for the item as it arrives.
    if (fly > 0.5) target.userData.arms.forEach((a, j) => { a.shoulder.rotation.x = -1.5 * Math.sin((fly - 0.5) * Math.PI); });
  });
  L.touched.forEach(f => { if (f !== L.fig && L.items.every(it => it.done || f !== party.figures[it.member])) f.userData.arms.forEach(a => { a.shoulder.rotation.x = 0; }); });

  for (let i = L.labels.length - 1; i >= 0; i--) {
    const lb = L.labels[i];
    lb.age += dt;
    lb.sp.position.y = lb.y0 + lb.age * 0.5;
    lb.sp.material.opacity = lb.age < 1.2 ? 1 : Math.max(0, 1 - (lb.age - 1.2) / 0.5);
  }
  if (L.t >= L.total) endChestLoot();
}
function sparks3(pos, hex) {
  if (!loot) return;
  const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true });
  const geo = new THREE.SphereGeometry(0.05, 6, 6);
  const grp = new THREE.Group();
  const vel = [];
  for (let i = 0; i < 10; i++) { grp.add(new THREE.Mesh(geo, mat)); vel.push(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2)); }
  grp.position.copy(pos);
  loot.props.add(grp);
  let age = 0;
  const step = () => {
    age += 0.016;
    grp.children.forEach((m, i) => m.position.set(vel[i].x * age, vel[i].y * age - 3 * age * age, vel[i].z * age));
    mat.opacity = Math.max(0, 1 - age / 0.7);
    if (age < 0.7 && loot) requestAnimationFrame(step);
  };
  step();
}
// Dead monsters lie where they fell until the party has walked a long way from the battlefield.
const CORPSE_FAR = 45;
const corpses = [];
function tickCorpses(dt) {
  if (!party) return;
  const p = party.leader.position;
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i];
    if (Math.hypot(c.o.position.x - p.x, c.o.position.z - p.z) > CORPSE_FAR) { scene.remove(c.o); corpses.splice(i, 1); }
  }
}
function clearCorpses() { for (const c of corpses) scene.remove(c.o); corpses.length = 0; }
function clearMonsters() {
  if (monsterGroup) {
    for (const m of [...monsterGroup.children]) {
      if (!m.userData.fxDead) continue;
      m.userData.tick = null;
      scene.add(m);
      corpses.push({ o: m, y: m.position.y, age: 0 });
    }
    scene.remove(monsterGroup);
    monsterGroup = null;
  }
}
function showMonsters(name, count) {
  clearMonsters();
  if (!party) return;
  monsterGroup = new THREE.Group();
  const origin = party.leader.position;
  let fx = -Math.sin(view.yaw), fz = -Math.cos(view.yaw);
  const shown = Math.min(count, 8);
  const proto = createCreature(THREE, name);
  const big = proto.scale.x > 1.4;
  const ahead = dungeon ? 4.5 : 9;
  let free = Infinity;
  if (dungeon) {
    // Underground the group must stand in the same space as the party: face the way with the most room.
    const clearAt = (x, z) => { const r = dungeon.resolve(x, z, 1e6, 1e6); return r.x === x && r.z === z; };
    const reach = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az);
      let lx = ax, lz = az;
      for (let t = 0.4; t <= len; t += 0.4) {
        const x = ax + (bx - ax) * t / len, z = az + (bz - az) * t / len;
        if (!clearAt(x, z)) break;
        lx = x; lz = z;
      }
      return { x: lx, z: lz };
    };
    const base = Math.atan2(fx, fz);
    let best = null;
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
      const a = base + turn, dx = Math.sin(a), dz = Math.cos(a);
      const end = reach(origin.x, origin.z, origin.x + dx * 12, origin.z + dz * 12);
      const room = Math.hypot(end.x - origin.x, end.z - origin.z);
      if (!best || room > best.room + 0.01) best = { dx, dz, room };
      if (room >= 8) { best = { dx, dz, room }; break; }
    }
    fx = best.dx; fz = best.dz; free = best.room;
    showMonsters.reach = reach;
  }
  for (let i = 0; i < shown; i++) {
    const side = (i % 4) - (Math.min(shown, 4) - 1) / 2;
    const row = Math.floor(i / 4);
    const spread = dungeon ? 1.8 : big ? 5 : 2.8;
    const dist = Math.min(ahead + row * 3.5, Math.max(2.5, free - 0.8));
    let x = origin.x + fx * dist - fz * side * spread;
    let z = origin.z + fz * dist + fx * side * spread;
    if (dungeon) {
      const cx = origin.x + fx * dist, cz = origin.z + fz * dist;
      const p = showMonsters.reach(cx, cz, x, z);
      x = p.x; z = p.z;
    }
    const m = i === 0 ? proto : createCreature(THREE, name);
    m.position.set(x, world.heightAt(x, z) + (m.userData.flyHeight ?? 0), z);
    m.rotation.y = Math.atan2(origin.x - x, origin.z - z);
    m.userData.phase = i * 0.9;
    monsterGroup.add(m);
  }
  scene.add(monsterGroup);
  addLog(`${count} x ${name} blocks the way!`);
}

function start(info) {
  if (world) {
    restState = null;
    restCamp?.stop();
    restCamp = null;
    campUi.endProgress();
    resetDungeons();
    scene.remove(world.group);
    if (entrance) scene.remove(entrance.group);
    scene.remove(party.group);
    if (city) scene.remove(city.group);
    if (stations) scene.remove(stations.group);
    if (stables) scene.remove(stables.group);
    if (wildlife) scene.remove(wildlife.group);
    if (npcs) scene.remove(npcs.group);
  }
  hidePrompt();
  hideFly();
  hideStable();
  flight = null;
  flySeconds = info.flySeconds ?? 0;
  alt = 0; vy = 0; falling = false;

  world = createWorld(THREE, scene, info.seed ?? 1, renderer);
  timeScale = info.timeScale ?? 100;
  world.setTimeOfDay(gameHour);
  showClock();
  city = createCity(THREE, scene, world);
  npcs = createNpcs(THREE, scene, city);
  stations = createStations(THREE, scene, world);
  stables = createStables(THREE, scene, world);
  wildlife = createWildlife(THREE, scene, world);
  entrance = createEntrance(THREE, scene, world, DUNGEON_ENTRANCE);
  worldSeed = info.seed ?? 1;
  members = info.members ?? [];
  useDungeonMap = !!info.minimap;
  ignoreStation = null;
  travelers = (info.members ?? []).length || 1;
  ignorePlace = info.ignore ?? null;
  minimap?.remove();
  minimap = info.minimap ? createMinimap(world) : null;
  document.getElementById('help').classList.toggle('withMap', !!minimap);
  const from = info.start ?? { ...CITY_START, heading: Math.PI };
  party = createParty(THREE, world, info.members ?? [], { start: from, city });
  party.setDead((info.members ?? []).map(m => !!m.dead));
  party.setMounted((info.members ?? []).map(m => !!m.horse));
  scene.add(party.group);
  fx = createCombatFx(THREE, scene, {
    party: i => party.figures[i] ?? null,
    partyCount: () => party.figures.length,
    partyDead: i => !!party.dead[i],
    monster: i => (monsterGroup && monsterGroup.children.length ? monsterGroup.children[i % monsterGroup.children.length] : null),
    monsterCount: () => (monsterGroup ? monsterGroup.children.length : 0),
    ground: (x, z) => world.heightAt(x, z)
  });

  refreshFxBar();
  renderParty(info.rows, info.members);
}

// The party table as in the maze: #, name, class, level, AC, HP and status.
function renderParty(rows, members) {
  const list = document.getElementById('party');
  if (!rows?.length) {
    list.innerHTML = (members ?? []).map(m => `${m.dead ? '&#10013; ' : ''}${m.name} <span style="opacity:.7">${m.class ?? ''}</span>`).join('<br>');
    return;
  }
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const body = rows.map(r => {
    const bad = r.status !== '-';
    const hpColor = r.hp <= 0 ? '#ff8a7a' : r.hp < r.maxHp / 3 ? '#ffc070' : 'inherit';
    return `<tr${bad ? ' style="color:#ffb0a0"' : ''}><td>${r.n}</td><td>${esc(r.name)}</td><td>${esc(r.cls)}</td><td>${esc(r.level)}</td>`
      + `<td>${r.ac}</td><td style="color:${hpColor}">${r.hp}/${r.maxHp}</td><td>${esc(r.status)}</td></tr>`;
  }).join('');
  list.innerHTML = `<table class="ptable"><thead><tr><th>#</th><th>Name</th><th>Class</th><th>Lv</th><th>AC</th><th>HP</th><th>Status</th></tr></thead><tbody>${body}</tbody></table>`;
}

bridge.onMessage(msg => {
  if (msg.type === 'party') start(msg);
  else if (msg.type === 'status') { party?.setDead(msg.dead ?? []); fx?.setPoisoned(msg.poisoned ?? []); if (msg.rows) renderParty(msg.rows); }
  else if (msg.type === 'trap') {
    const base = chestObj ? chestObj.position : party?.leader.position;
    if (base) fx?.trapFx(msg.kind, msg.targets ?? [], { x: base.x, y: base.y + 0.7, z: base.z });
  }
  else if (msg.type === 'log') addLog(msg.text);
  else if (msg.type === 'round') {
    const done = () => bridge.post({ type: 'roundDone' });
    if (fx && showSim) fx.play(msg.steps, msg.monstersAlive, done); else { fx?.skip(); hideDeadMonsters(msg.monstersAlive); done(); }
  }
  else if (msg.type === 'linger') fx?.setLingering(msg.list, msg.party || [], msg.marks || []);
  else if (msg.type === 'flyApproved') { addLog(msg.text); beginFlight(msg.from, msg.to); }
  else if (msg.type === 'flyDenied') { addLog(msg.text); cancelFly(); }
  else if (msg.type === 'horses') { applyHorses(msg.mounted ?? [], msg.text); }
  else if (msg.type === 'flyspell') { flySeconds = msg.seconds ?? 0; flyReport = 0; if (msg.text) addLog(msg.text); }
  else if (msg.type === 'monsters') { fx?.reset(); showMonsters(msg.name, msg.count); }
  else if (msg.type === 'chest') { if (msg.show) showChest(); else { endChestWork(); endChestLoot(); hideChest(); } }
  else if (msg.type === 'chestwork') startChestWork(msg);
  else if (msg.type === 'chestloot') startChestLoot(msg);
  else if (msg.type === 'campmenu') { paused = true; keys.clear(); autoWalk = false; campUi.show(msg.rows); }
  else if (msg.type === 'rest') beginRest(msg);
  else if (msg.type === 'resume') { endChestWork(); endChestLoot(); hideChest(); fx?.reset(); fx?.clearLingering(); clearMonsters(); paused = false; keys.clear(); }
});

// Resting at camp: the party gets off its horses and sits or lies by a small fire while the clock runs on; the host
// has already healed them (1 HP per hour) and sends the new party table.
let restState = null;
function beginRest(msg) {
  if (!party || !world) return;
  campUi.hide();
  const p = party.leader.position;
  restCamp ??= createRestCamp(THREE, scene, world);
  restCamp.start(p.x, p.z);
  party.setRest({ x: p.x, z: p.z });
  paused = true;
  keys.clear();
  const hours = msg.hours ?? 1;
  advanceClock(hours);
  restState = { hours, elapsed: 0, seconds: 3, msg };
}
function tickRest(dt, t) {
  if (!restState) return;
  const r = restState;
  r.elapsed += dt;
  party.restTick();
  restCamp.tick(t, party.sleepers);
  campUi.progress(`Resting by the fire... ${r.hours} hour${r.hours === 1 ? '' : 's'}`, Math.min(1, r.elapsed / r.seconds), endRest);
  if (r.elapsed >= r.seconds) endRest();
}
function endRest() {
  const r = restState;
  if (!r) return;
  restState = null;
  campUi.endProgress();
  restCamp?.stop();
  party.setRest(null);
  renderParty(r.msg.rows ?? []);
  const healed = r.msg.healed ?? [];
  addLog(`The party rests for ${r.hours} hour${r.hours === 1 ? '' : 's'}.`);
  if (healed.length) addLog(healed.map(h => `${h.name} recovers ${h.amount} HP`).join(', ') + '.');
  else addLog('Nobody needed healing.');
  bridge.post({ type: 'campAction', action: 'menu' });
}

// Held keys are remembered with the time of their last keydown. Auto-repeat refreshes it, so a key whose
// release was never delivered (focus changes inside WebView2) stops counting after a short while.
const HELD_MS = 700;
const normalize = e => (e.code?.startsWith('Key') ? e.code.slice(3) : e.code?.replace('Shift', 'shift')).toLowerCase();
const isHeld = k => keys.has(k) && performance.now() - keys.get(k) < HELD_MS;

// Asking whether to enter a house when the party walks up to its door.
let city = null;
let ignorePlace = null;
let prompted = null;
const promptBox = document.getElementById('enterPrompt');
function showPrompt(place) {
  prompted = place;
  paused = true;
  keys.clear();
  autoWalk = false;
  document.getElementById('enterName').textContent = place.question ?? `Enter ${place.name}?`;
  promptBox.style.display = 'block';
}
function hidePrompt() {
  prompted = null;
  if (promptBox) promptBox.style.display = 'none';
}
function answerPrompt(yes) {
  const place = prompted;
  if (!place) return;
  hidePrompt();
  if (place.onAnswer) { place.onAnswer(yes); return; }
  if (yes && bridge.attached) {
    bridge.post({ type: 'enterPlace', id: place.id, x: place.x, z: place.z });
    return;
  }
  if (yes) addLog(`(Demo) You would enter ${place.name}.`);
  ignorePlace = place.id;
  paused = false;
  keys.clear();
}
document.getElementById('enterYes')?.addEventListener('click', () => answerPrompt(true));
document.getElementById('enterNo')?.addEventListener('click', () => answerPrompt(false));

// ---- The Dungeon of Mythgar -----------------------------------------------------------------------------------
const DUNGEON_LEVELS = 1;   // levels built so far; raise as more are added
let entrance = null;
let worldSeed = 1;
let members = [];
let useDungeonMap = false;
let dungeon = null;
let dmap = null;
let ignoreStair = null;
let saved = null;
const dungeons = new Map();
const dungeonPlace = {
  ...DUNGEON_ENTRANCE,
  question: 'Enter the Dungeon of Mythgar?',
  onAnswer: yes => { if (yes) enterDungeon(1); else leavePrompt(DUNGEON_ENTRANCE.id); }
};
function leavePrompt(id) {
  if (id) ignorePlace = id;
  paused = false;
  keys.clear();
}
function setOutdoorVisible(on) {
  if (city) city.group.visible = on;
  if (stations) stations.group.visible = on;
  if (stables) stables.setVisible(on);
  if (entrance) entrance.group.visible = on;
  if (wildlife) wildlife.setVisible(on);
  if (npcs) npcs.setVisible(on);
}
let rideWanted = true;
function toggleMount() {
  if (dungeon || monsterGroup || chestObj || flight) { addLog('You cannot mount or dismount here.'); return; }
  if (!party.hasHorses()) { addLog('Nobody in the party has a horse.'); return; }
  if (rideWanted) { rideWanted = false; addLog('The party dismounts. The horses wait here.'); return; }
  if (!party.horsesNear(8)) { addLog('The horses are too far away.'); return; }
  rideWanted = true;
  addLog('The party mounts up.');
}
function enterDungeon(levelNo) {
  party.parkAt(DUNGEON_ENTRANCE.x, DUNGEON_ENTRANCE.z - 4);
  if (!dungeons.has(levelNo)) dungeons.set(levelNo, createDungeon(THREE, scene, levelNo, worldSeed));
  dungeon = dungeons.get(levelNo);
  clearCorpses();
  dungeon.group.visible = true;
  if (!saved) saved = { pitch: view.pitch, distance: view.distance };
  setOutdoorVisible(false);
  world.setIndoors(true);
  party.setResolver(dungeon.resolve);
  const up = dungeon.level.stairs.up;
  party.teleport(up.ax, up.az, Math.atan2(-up.dir.dx, -up.dir.dz));
  view.yaw = Math.atan2(up.dir.dx, up.dir.dz);
  view.pitch = 0.75;
  view.distance = 12;
  minimap?.setVisible(false);
  dmap = useDungeonMap ? createDungeonMap(dungeon, `Dungeon of Mythgar - level ${levelNo}`) : null;
  document.getElementById('help').classList.toggle('withMap', !!dmap);
  ignoreStair = up;
  walked = 0;
  dungeon.reveal(party.leader.position);
  addLog(`You enter the Dungeon of Mythgar, level ${levelNo}. Press F to search for secret doors.`);
  leavePrompt();
}
function exitDungeon() {
  dungeon.group.visible = false;
  dungeon = null;
  clearCorpses();
  dmap?.remove();
  dmap = null;
  world.setIndoors(false);
  party.setResolver(null);
  setOutdoorVisible(true);
  if (saved) { view.pitch = saved.pitch; view.distance = saved.distance; saved = null; }
  minimap?.setVisible(true);
  document.getElementById('help').classList.toggle('withMap', !!minimap);
  party.teleport(DUNGEON_ENTRANCE.x, DUNGEON_ENTRANCE.z - 3, Math.PI);
  view.yaw = 0;
  addLog('You climb back into the daylight.');
  leavePrompt(DUNGEON_ENTRANCE.id);
}
function stairPlace(st) {
  if (st.kind === 'up') {
    return { id: 'stairUp', question: 'Climb the stairs up to the surface?', onAnswer: yes => { if (yes) exitDungeon(); else leavePrompt(); } };
  }
  const next = dungeon.level.level + 1;
  return {
    id: 'stairDown',
    question: `Descend the stairs to level ${next}?`,
    onAnswer: yes => {
      if (yes && next > DUNGEON_LEVELS) addLog('Rubble blocks the stairs. The way down is sealed for now.');
      else if (yes) { dungeon.group.visible = false; dmap?.remove(); enterDungeon(next); return; }
      leavePrompt();
    }
  };
}
function resetDungeons() {
  if (dungeon && world) world.setIndoors(false);
  dungeon = null;
  dmap?.remove();
  dmap = null;
  saved = null;
  for (const d of dungeons.values()) d.dispose();
  dungeons.clear();
}
function searchDungeon() {
  const chance = members.some(m => /elf/i.test(m.race ?? '')) ? 2 / 6 : 1 / 6;
  const hits = dungeon.search(party.leader.position, chance);
  const trapHits = dungeon.searchTraps(party.leader.position, chance);
  addLog([hits.length ? 'You find a secret door!' : '', ...trapHits.map(t => `You spot a ${trapName(t.kind)} and mark it.`)].filter(Boolean).join(' ')
    || 'You search the walls and floor but find nothing.');
}
function trapName(kind) { return { pit: 'pit trap', spikes: 'spiked pit trap', block: 'falling stone block trap', dart: 'poison dart trap', fire: 'flame jet trap', gas: 'poison gas trap' }[kind]; }

// ---- Dragonfly stations -------------------------------------------------------------------------------------
let stations = null;
let ignoreStation = null;
let travelers = 1;
let flyFrom = null;
let flight = null;
const flyBox = document.getElementById('flyBox');
function showFly(station) {
  flyFrom = station;
  paused = true;
  keys.clear();
  autoWalk = false;
  document.getElementById('flyTitle').textContent = station.name;
  document.getElementById('flyInfo').textContent =
    `Fly somewhere? ${FLY_COST_GP} gp per traveler (${travelers} traveler${travelers === 1 ? '' : 's'} = ${FLY_COST_GP * travelers} gp)`;
  const list = document.getElementById('flyDest');
  list.innerHTML = '';
  STATIONS.filter(s => s.id !== station.id).forEach((s, i) => {
    const b = document.createElement('button');
    b.textContent = `${i + 1}) ${s.name}`;
    b.onclick = () => chooseFly(s);
    list.appendChild(b);
  });
  flyBox.style.display = 'block';
}
function hideFly() {
  flyFrom = null;
  if (flyBox) flyBox.style.display = 'none';
}
// Stand down without flying; the party can walk off the pad before being asked again.
function cancelFly() {
  if (flyFrom) ignoreStation = flyFrom.id;
  else if (ignoreStation === null && stations) ignoreStation = stations.stations.find(s => Math.hypot(s.x - party.leader.position.x, s.z - party.leader.position.z) < 12)?.id ?? null;
  hideFly();
  paused = false;
  keys.clear();
}
function chooseFly(dest) {
  const from = flyFrom;
  if (!from) return;
  hideFly();
  flyFrom = from;   // kept so a refusal can stand the party down at this station
  if (bridge.attached) bridge.post({ type: 'fly', from: from.id, to: dest.id });
  else beginFlight(from.id, dest.id);
}
document.getElementById('flyNo')?.addEventListener('click', cancelFly);

// ---- Stables ------------------------------------------------------------------------------------------------
let stables = null;
let ignoreStable = null;
let stableAt = null;
const stableBox = document.getElementById('stableBox');
function renderStable() {
  const bank = party ? members.map((m, i) => ({ m, i })) : [];
  const need = bank.filter(x => !x.m.horse && !x.m.dead);
  document.getElementById('stableTitle').textContent = stableAt.name;
  document.getElementById('stableInfo').textContent =
    `A horse costs ${HORSE_COST_GP} gp. The party pays; a horse lets its owner ride.`;
  const list = document.getElementById('stableList');
  list.innerHTML = '';
  bank.forEach(({ m, i }) => {
    const b = document.createElement('button');
    b.textContent = m.horse ? `${m.name} has a horse` : `${i + 1}) Buy a horse for ${m.name} (${HORSE_COST_GP} gp)`;
    b.disabled = !!m.horse || !!m.dead;
    b.onclick = () => buyHorse(i);
    list.appendChild(b);
  });
  if (need.length > 1) {
    const all = document.createElement('button');
    all.textContent = `A) Buy horses for everyone without one (${need.length} x ${HORSE_COST_GP} = ${need.length * HORSE_COST_GP} gp)`;
    all.onclick = () => buyHorse(-1);
    list.appendChild(all);
  }
}
function showStable(st) {
  stableAt = st;
  paused = true;
  keys.clear();
  autoWalk = false;
  renderStable();
  stableBox.style.display = 'block';
}
function hideStable() {
  stableAt = null;
  if (stableBox) stableBox.style.display = 'none';
}
function leaveStable() {
  if (stableAt) ignoreStable = stableAt.id;
  hideStable();
  paused = false;
  keys.clear();
}
function buyHorse(index) {
  if (bridge.attached) { bridge.post({ type: 'buyHorse', index }); return; }
  // Standalone preview: everything is free.
  applyHorses(members.map((m, i) => !!m.horse || index < 0 || i === index), `Bought ${HORSE_COST_GP} gp horse(s) (demo).`);
}
function applyHorses(flags, text) {
  members.forEach((m, i) => { m.horse = !!flags[i]; });
  party?.setMounted(members.map(m => !!m.horse));
  if (text) addLog(text);
  if (stableAt) renderStable();
}
document.getElementById('stableNo')?.addEventListener('click', leaveStable);
window.addEventListener('keydown', e => {
  if (!stableBox || stableBox.style.display !== 'block') return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const n = Number(e.key);
  if (n >= 1 && n <= members.length) { if (!members[n - 1].horse && !members[n - 1].dead) buyHorse(n - 1); }
  else if (e.code === 'KeyA') buyHorse(-1);
  else if (e.code === 'KeyN' || e.code === 'Escape') leaveStable();
}, true);

window.addEventListener('keydown', e => {
  if (!flyBox || flyBox.style.display !== 'block') return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const others = STATIONS.filter(s => s.id !== flyFrom?.id);
  const n = Number(e.key);
  if (n >= 1 && n <= others.length) chooseFly(others[n - 1]);
  else if (e.code === 'KeyN' || e.code === 'Escape') cancelFly();
}, true);

const FLY_SPEED = 140;   // world units per second
const FLY_TEAM = [[0, 0], [-3.2, 3], [3.2, 3], [-6.4, 6], [6.4, 6], [0, 6]];
function beginFlight(fromId, toId) {
  const to = STATIONS.find(s => s.id === toId);
  if (!to || !party) return;
  hideFly();
  paused = true;
  keys.clear();
  autoWalk = false;
  clearMonsters();
  const start = party.leader.position.clone();
  const land = { x: to.x, z: to.z + 10 };
  const dist = Math.hypot(land.x - start.x, land.z - start.z);
  const hd = Math.atan2(land.x - start.x, land.z - start.z);
  const group = new THREE.Group();
  const flies = party.figures.map((_, i) => {
    const f = makeDragonfly(THREE, 1.6);
    group.add(f);
    return f;
  });
  scene.add(group);
  flight = {
    t: 0, dur: Math.min(22, Math.max(6, dist / FLY_SPEED)), start, land, hd, group, flies,
    y: start.y, groundA: start.y, groundB: world.heightAt(land.x, land.z), toId, time: 0
  };
  addLog(`The dragonflies take off for ${to.name}!`);
}

function tickFlight(dt) {
  const f = flight;
  f.time += dt;
  f.t = Math.min(1, f.t + dt / f.dur);
  const s = f.t * f.t * (3 - 2 * f.t);
  const x = f.start.x + (f.land.x - f.start.x) * s;
  const z = f.start.z + (f.land.z - f.start.z) * s;
  const bump = Math.pow(Math.sin(Math.PI * f.t), 0.7);
  const base = f.groundA + (f.groundB - f.groundA) * s;
  const lift = 45 * bump;
  const clear = Math.max(0, world.heightAt(x, z) + 16 - base - lift) * bump;
  f.y += (base + lift + clear - f.y) * Math.min(1, dt * 3);

  const sin = Math.sin(f.hd), cos = Math.cos(f.hd);
  party.leader.position.set(x, f.y, z);
  f.flies.forEach((df, i) => {
    const [ox, oz] = FLY_TEAM[i % FLY_TEAM.length];
    const dx = x + cos * ox - sin * oz, dz = z - sin * ox - cos * oz;
    const dy = f.y + Math.sin(f.time * 2.2 + i * 1.3) * 0.4;
    df.position.set(dx, dy, dz);
    df.rotation.set(0, f.hd + Math.PI, Math.sin(f.time * 1.3 + i) * 0.08);
    df.userData.flap(f.time + i * 0.3, 1);
    const fig = party.figures[i];
    fig.position.set(dx, dy + 0.75, dz);
    if (!party.dead[i]) fig.rotation.set(0, f.hd, 0);
  });
  world.update(dt, party.leader.position);
  posLabel.textContent = `Flying · ${x.toFixed(0)}, ${z.toFixed(0)}`;
  sinceReport += dt;
  if (sinceReport > 1) { sinceReport = 0; bridge.post({ type: 'position', x, z }); }

  if (f.t >= 1) {
    scene.remove(f.group);
    party.teleport(f.land.x, f.land.z, f.hd);
    world.update(0, party.leader.position);
    bridge.post({ type: 'position', x: f.land.x, z: f.land.z });
    ignoreStation = f.toId;
    flight = null;
    paused = false;
    keys.clear();
    addLog('The dragonflies land.');
  }
}

window.addEventListener('keydown', e => {
  if (!prompted) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.code === 'KeyY' || e.code === 'Enter') answerPrompt(true);
  else if (e.code === 'KeyN' || e.code === 'Escape') answerPrompt(false);
}, true);

window.addEventListener('keydown', e => {
  if (e.code === 'NumLock') {
    e.preventDefault();
    if (!e.repeat) { autoWalk = !autoWalk; autoWalkSince = performance.now(); }
    return;
  }
  if (paused && fx?.busy) {
    if (e.key === '[' || e.key === '-') { changeSpeed(0.5); e.preventDefault(); return; }
    if (e.key === ']' || e.key === '+' || e.key === '=') { changeSpeed(2); e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'Enter') { fx.skip(); e.preventDefault(); return; }
  }
  if (e.code === 'KeyV' && paused) { toggleSim(); e.preventDefault(); return; }
  if (e.code === 'KeyM' && (dmap || minimap) && !prompted) {
    e.preventDefault();
    if (!e.repeat) { if (dungeon) dmap?.toggleBig(); else minimap.toggleWorld(); }
    return;
  }
  if (e.code === 'KeyF' && dungeon && !paused && !prompted) {
    e.preventDefault();
    if (!e.repeat) searchDungeon();
    return;
  }
  if ((dmap || minimap) && !prompted && !(paused && fx?.busy) && (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_')) {
    e.preventDefault();
    const f = e.key === '-' || e.key === '_' ? 0.8 : 1.25;
    if (dungeon) dmap?.zoom(f); else if (minimap.worldOpen) minimap.zoomWorld(f); else minimap.zoomMap(f);
    return;
  }
  if (e.key === 'Escape' && dmap?.bigOpen) { dmap.toggleBig(false); e.preventDefault(); return; }
  if (e.key === 'Escape' && minimap?.worldOpen) { minimap.toggleWorld(false); e.preventDefault(); return; }
  if (e.code === 'KeyH' && !paused && !prompted && party) {
    e.preventDefault();
    if (!e.repeat) toggleMount();
    return;
  }
  if (e.code === 'KeyC' && !paused && !prompted) {
    e.preventDefault();
    if (!e.repeat) { keys.clear(); autoWalk = false; bridge.post({ type: 'camp' }); }
    return;
  }
  if (!/^(Shift|Control|Alt|Meta|CapsLock|ScrollLock)/.test(e.code)) autoWalk = false;
  if (e.key === 'Escape') {
    bridge.post({ type: 'exit' });
    return;
  }
  e.preventDefault();
  // Only the last-pressed key auto-repeats, so a repeat of it keeps the other held keys alive too.
  const now = performance.now();
  for (const k of keys.keys()) keys.set(k, now);
  keys.set(normalize(e), now);
}, true);
window.addEventListener('keyup', e => { keys.delete(normalize(e)); }, true);
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => keys.clear());
let dragging = false;
let downAt = null;
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; downAt = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointerup', e => {
  dragging = false;
  // A click (not a drag) on a house, the dungeon entrance or a dragonfly roost asks whether to go in.
  if (!downAt || !city || dungeon || flight || paused || alt > 0.5 || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
  const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects([city.group, stations?.group, stables?.group, entrance?.group].filter(Boolean), true)[0];
  for (let o = hit?.object; o; o = o.parent) {
    const place = o.userData?.placeId && city.places.find(p => p.id === o.userData.placeId);
    if (place) { showPrompt(place); break; }
    if (o.userData?.stationId) { showFly(stations.stations.find(s => s.id === o.userData.stationId)); break; }
    if (o.userData?.stableId) { showStable(stables.stables.find(s => s.id === o.userData.stableId)); break; }
    if (o === entrance?.group) { showPrompt(dungeonPlace); break; }
  }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (!dragging) return;
  view.yaw -= e.movementX * 0.005;
  view.pitch = Math.min(1.35, Math.max(0.08, view.pitch + e.movementY * 0.005));
});
renderer.domElement.addEventListener('wheel', e => {
  view.distance = Math.min(40, Math.max(3, view.distance * (1 + Math.sign(e.deltaY) * 0.1)));
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let sinceReport = 0;
// An encounter check is made every CHECK_DISTANCE world units walked; the game decides if one happens.
const CHECK_DISTANCE = 20;
let walked = 0;
let paused = false;
const logBox = document.getElementById('log');
function addLog(text) {
  const line = document.createElement('div');
  line.textContent = text;
  logBox.appendChild(line);
  while (logBox.childElementCount > 80) logBox.firstChild.remove();
  logBox.scrollTop = logBox.scrollHeight;
}
const posLabel = document.getElementById('pos');

// ---- Fly spell: the whole party flies for a while; when it ends in mid-air the party falls --------------------
let flySeconds = 0;            // time the spell has left (the game keeps the figure between visits)
let alt = 0, vy = 0;           // height above the ground and vertical speed
let falling = false, fallFrom = 0, flyReport = 0;
const FLY_SPEED_SPELL = 12;    // 12" movement: faster than running
const FLY_MAX_ALT = 60;
function tickSpellFlight(dt) {
  const active = flySeconds > 0;
  if (active) {
    flySeconds = Math.max(0, flySeconds - dt);
    flyReport += dt;
    if (flySeconds === 0) {
      flyReport = 0;
      bridge.post({ type: 'flyTime', seconds: 0 });
      addLog(alt > 0.05 ? 'The Fly spell ends!' : 'The Fly spell ends.');
    } else if (flyReport > 2) { flyReport = 0; bridge.post({ type: 'flyTime', seconds: flySeconds }); }
  }
  const up = active && isHeld('space');
  const down = isHeld('x') || isHeld('controlleft');
  if (!active && alt > 0.05 && !falling) { falling = true; vy = 0; fallFrom = alt; addLog('The party plummets to the ground!'); }
  if (falling) {
    vy = Math.min(40, vy + 22 * dt);
    alt -= vy * dt;
    if (alt <= 0) {
      alt = 0; vy = 0; falling = false;
      const meters = Math.round(fallFrom);
      addLog(`The party crashes down after falling ${meters} m.`);
      if (meters >= 3 && bridge.attached) { paused = true; keys.clear(); bridge.post({ type: 'fall', meters }); }
    }
  } else if (alt > 0 || up) {
    const goal = up ? 6 : down ? -9 : 0;
    vy += (goal - vy) * Math.min(1, dt * 4);
    alt = Math.min(FLY_MAX_ALT, Math.max(0, alt + vy * dt));
    if (alt === 0) vy = 0;
  }
  party.setAltitude(alt, !falling && down && alt > 0.5 ? 1 : 0);
}

function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (world && party) tickClock(dt);
  if (world && party && !paused) {
    if (!dungeon && !flight) tickSpellFlight(dt);
    // Movement is relative to the camera heading.
    if (autoWalk && performance.now() - autoWalkSince > AUTOWALK_MS) autoWalk = false;
    let forward = autoWalk ? 1 : 0;
    let strafe = 0;
    if (isHeld('w') || isHeld('arrowup')) forward = 1;
    if (isHeld('s') || isHeld('arrowdown')) forward -= 1;
    if (isHeld('d') || isHeld('arrowright')) strafe += 1;
    if (isHeld('a') || isHeld('arrowleft')) strafe -= 1;
    if (falling) { forward = 0; strafe = 0; }

    if (forward !== 0 || strafe !== 0) {
      const riders = party.riders();
      const living = riders.length ? party.dead.map((d, i) => !d) : [];
      const allMounted = living.some(Boolean) && living.every((l, i) => !l || riders[i]);
      const running = isHeld('shiftleft') || isHeld('shiftright');
      let speed = (running ? 9 : 4.5) * (allMounted ? (running ? 2 : 1.6) : 1);
      // Climbing costs speed, diving adds it.
      if (alt > 0.05) speed = FLY_SPEED_SPELL * (vy > 1 ? 0.65 : vy < -1 ? 1.35 : 1);
      const length = Math.hypot(forward, strafe);
      const sin = Math.sin(view.yaw);
      const cos = Math.cos(view.yaw);
      const dx = (-sin * forward + cos * strafe) / length;
      const dz = (-cos * forward - sin * strafe) / length;
      const before = party.leader.position.clone();
      party.move(dx * speed * dt, dz * speed * dt, dt);
      walked += before.distanceTo(party.leader.position);
      if (alt >= 2) walked = 0;
      if (walked >= CHECK_DISTANCE) {
        walked = 0;
        const p = party.leader.position;
        const terrain = dungeon ? 'Dungeon' : world.terrainAt(p.x, p.z);
        if (dungeon) {
          if (bridge.attached) {
            paused = true;
            bridge.post({ type: 'encounterCheck', terrain, dungeon: dungeon.level.level, lair: false });
          }
        } else if (terrain !== 'Water' && bridge.attached && !city?.isSafe(p.x, p.z)) {
          paused = true;
          bridge.post({ type: 'encounterCheck', terrain, x: p.x, z: p.z });
        }
      }
    } else {
      party.idle(dt);
    }

    if (dungeon && !paused) {
      const p = party.leader.position;
      dungeon.reveal(p);
      const trap = dungeon.trapAt(p);
      if (trap) {
        dungeon.markTrap(trap, 'sprung');
        addLog(`You trigger a ${trapName(trap.kind)}!`);
        if (bridge.attached) {
          paused = true;
          keys.clear();
          bridge.post({ type: 'trap', kind: trap.kind, level: dungeon.level.level });
        }
      }
      const room = paused ? null : dungeon.roomAt(p.x, p.z);
      if (room && room.lair && !room.cleared) {
        room.cleared = true;
        addLog('You burst into a lair!');
        if (bridge.attached) {
          paused = true;
          bridge.post({ type: 'encounterCheck', terrain: 'Dungeon', dungeon: dungeon.level.level, lair: true });
        }
      }
      const st = paused ? null : dungeon.stairNear(p);
      if (st) { if (ignoreStair !== st) { ignoreStair = st; showPrompt(stairPlace(st)); } }
      else if (!paused) ignoreStair = null;
    }
    if (city && !dungeon && !paused && alt < 1) {
      const p = party.leader.position;
      let near = null;
      for (const pl of [...city.places, dungeonPlace]) {
        const d = Math.hypot(p.x - pl.x, p.z - pl.z);
        if (d < pl.r) near = pl;
        else if (ignorePlace === pl.id && d > pl.r + 2) ignorePlace = null;
      }
      if (near && near.id !== ignorePlace) showPrompt(near);
    }
    if (stations && !dungeon && !paused && alt < 1) {
      const p = party.leader.position;
      for (const st of stations.stations) {
        const d = Math.hypot(p.x - st.x, p.z - st.z);
        if (d < st.r) { if (ignoreStation !== st.id) { showFly(st); break; } }
        else if (ignoreStation === st.id && d > st.r + 3) ignoreStation = null;
      }
    }
    if (stables && !dungeon && !paused && alt < 1) {
      const p = party.leader.position;
      for (const st of stables.stables) {
        const d = Math.hypot(p.x - st.x, p.z - st.z);
        if (d < st.r) { if (ignoreStable !== st.id) { showStable(st); break; } }
        else if (ignoreStable === st.id && d > st.r + 3) ignoreStable = null;
      }
    }
    if (monsterGroup) for (const m of monsterGroup.children) if (!m.userData.fxDead) m.userData.tick?.(performance.now() / 1000 + m.userData.phase);
    tickCorpses(dt);
    if (dungeon) {
      const t = party.leader.position;
      posLabel.textContent = `Dungeon of Mythgar, level ${dungeon.level.level} · ${dungeon.roomAt(t.x, t.z) ? 'room' : 'corridor'}`;
    } else {
    world.update(dt, party.leader.position);

    const target = party.leader.position;
    sinceReport += dt;
    posLabel.textContent = `Position ${target.x.toFixed(0)}, ${target.z.toFixed(0)} · ${world.biomeAt(target.x, target.z)} · ${world.terrainAt(target.x, target.z)}`;
    if (sinceReport > 1) {
      sinceReport = 0;
      bridge.post({ type: 'position', x: target.x, z: target.z });
    }
    }
  }

  if (dungeon && party) {
    dungeon.setBattle(!!monsterGroup);
    dungeon.update(dt, party.leader.position);
    dmap?.draw(party.leader.position, view.yaw);
  }
  if (world && party && flight) tickFlight(dt);
  stations?.tick(performance.now() / 1000);
  if (stables && !dungeon) stables.tick(performance.now() / 1000);
  if (party) {
    party.setParkedShown(!dungeon);
    party.setRiding(rideWanted && !dungeon && !monsterGroup && !chestObj && !flight && alt === 0, !monsterGroup && !chestObj && !flight && alt === 0);
  }
  if (wildlife && party && !dungeon) wildlife.update(dt, party.leader.position, performance.now() / 1000);
  if (restState) tickRest(dt, performance.now() / 1000);
  if (npcs && party && !dungeon) npcs.update(dt, party.leader.position, performance.now() / 1000);
  fx?.tick(dt);
  tickChestWork(dt);
  tickChestLoot(dt);
  if (minimap && party && !dungeon) minimap.draw(party.leader.position, view.yaw);
  fxBar.classList.toggle('idle', !(fx && fx.busy));
  // The camera works during battle too, so the fight can be spun around with the mouse or Q / E.
  if (world && party) {
    if (isHeld('q')) view.yaw += dt * 1.6;
    if (isHeld('e')) view.yaw -= dt * 1.6;
    const target = party.leader.position.clone();
    if (paused && monsterGroup?.children.length) {
      const mid = new THREE.Vector3();
      monsterGroup.children.forEach(c => mid.add(c.position));
      mid.divideScalar(monsterGroup.children.length);
      target.lerp(mid, 0.5);
    }
    const horizontal = Math.cos(view.pitch) * view.distance;
    camera.position.set(
      target.x + Math.sin(view.yaw) * horizontal,
      target.y + 1.6 + Math.sin(view.pitch) * view.distance,
      target.z + Math.cos(view.yaw) * horizontal);
    const minHeight = world.heightAt(camera.position.x, camera.position.z) + 0.8;
    if (camera.position.y < minHeight) camera.position.y = minHeight;
    camera.lookAt(target.x, target.y + 1.4, target.z);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

bridge.post({ type: 'ready' });
// Opened in a plain browser (no game attached): a demo party so the world can still be looked at.
if (!bridge.attached) {
  start({ seed: 1, minimap: true, flySeconds: 90, members: [{ name: 'Aragorn', class: 'Ranger' }, { name: 'Gandalf', class: 'Magic-User' }, { name: 'Gimli', class: 'Fighter' }] });
}
requestAnimationFrame(frame);
