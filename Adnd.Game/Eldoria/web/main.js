import * as THREE from './lib/three.module.js';
import { createWorld } from './world.js';
import { createWeather } from './weather.js';
import { createParty } from './party.js';
import { preloadHeads } from './realhead.js';
preloadHeads();
import { bridge } from './bridge.js';
import { layout } from './layout.js';
import { createCreature, encounterClass } from './creatures.js';
import { createCombatFx } from './combatfx.js';
import { createMinimap } from './minimap.js';
import { createCity } from './city.js';
import { createEastwatch } from './eastwatch.js';
import { createNorthwatch } from './northwatch.js';
import { inNorthwatchClearing } from './castlelayout.js';
import { createHalas } from './halas.js';
import { createMountain } from './mountain.js';
import { CITY_START, STATIONS, STABLES, FLY_COST_GP, HORSE_COST_GP, DUNGEON_ENTRANCE, northwatchRoadDistance, northeastOfMythgar } from './citylayout.js';
import { createDungeon, createEntrance } from './dungeon.js';
import { BLACKBURROW_ENTRANCE, blackburrowLevel, createBlackburrowEntrance } from './blackburrow.js';
import { zoneAt } from './zones.js';
import { QEYNOS_BLACKBURROW, QEYNOS_BOOK, NORTH_QEYNOS, KARANA_SITES, createQeynos, qeynosLand, qeynosZone } from './qeynos.js';
import { everfrostSnow } from './landmarks.js';
import { createDungeonMap } from './dungeonmap.js';
import { createStations, makeDragonfly } from './station.js';
import { createStables } from './stable.js';
import { createWildlife } from './wildlife.js';
import { createNpcs } from './npcs.js';
import { createCampUi } from './camp.js';
import { createCharUi } from './charsheet.js';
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
let teleporting = false;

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
// Game clock: one real second is `timeScale` game seconds (the EldoriaTimeScale setting). A new game starts at 08:00 on
// 15 Flocktime 576 CY (Greyhawk calendar: 12 months of 28 days); the date and time are kept between visits.
const MONTHS = ['Fireseek', 'Readying', 'Coldeven', 'Planting', 'Flocktime', 'Wealsun', 'Reaping', 'Goodmonth', 'Harvester', 'Patchwall', "Ready'reat", 'Sunsebb'];
const START_YEAR = 576, START_DAY = 4 * 28 + 14;
let gameHour = 8;
let gameDay = START_DAY;
try {
  const saved = JSON.parse(localStorage.getItem('eldoria.clock') ?? 'null');
  if (saved && Number.isFinite(saved.day) && Number.isFinite(saved.hour)) { gameDay = Math.max(0, Math.floor(saved.day)); gameHour = ((saved.hour % 24) + 24) % 24; }
} catch { /* keep the default start */ }
let savedQuarter = -1;
const weather = createWeather(gameDay * 24 + Math.floor(gameHour));
let lastThunderLog = 0;
const settings = { showYear: true, showMonth: true, showDate: true, nameTags: false, wildlife: true, autoRun: false, timeScale: null, combatDialogs: true, combatLog: false, spellTip: 'both' };
try { Object.assign(settings, JSON.parse(localStorage.getItem('eldoria.settings') ?? '{}')); } catch { /* keep defaults */ }
const dateText = () => {
  const doy = gameDay % 336;
  const parts = [];
  if (settings.showYear) parts.push(`Year ${START_YEAR + Math.floor(gameDay / 336)} CY`);
  if (settings.showMonth) parts.push(`Month ${MONTHS[Math.floor(doy / 28)]}`);
  if (settings.showDate) parts.push(`Date ${doy % 28 + 1}`);
  return parts.join(' \u00B7 ');
};
let timeScale = 100;
const CALENDAR_TIP = [
  'The Greyhawk calendar',
  'Created by Gary Gygax for his World of Greyhawk campaign setting, the home world of Advanced Dungeons & Dragons (first published in 1975 as a folio, expanded in 1980).',
  '',
  'Year: counted in CY, "Common Year", starting from the founding of the Great Kingdom of Aerdy. The default game year is 576 CY.',
  'Month: the year has 12 months of 28 days (4 weeks of 7), 336 days in all. Greyhawk also has 4 week-long festivals between the seasons, which Eldoria leaves out.',
  'Months: Fireseek, Readying, Coldeven (winter/spring), Planting, Flocktime, Wealsun (spring/summer), Reaping, Goodmonth, Harvester (summer/autumn), Patchwall, Ready\'reat, Sunsebb (autumn/winter).',
  'Date: the day of the month, 1-28.',
  '',
  'Game time passes faster than real time (see the EldoriaTimeScale setting); resting at camp skips hours.'
].join('\n');
const clockLabel = document.getElementById('clock');
// Spells cast at camp that last a while (Shield, Protection from Evil, Resist Cold): the effect is shown on the member and
// the time left counts down in game time. They are kept between visits; `end` is an absolute game time in seconds.
let campBuffs = [];
try { campBuffs = JSON.parse(localStorage.getItem('eldoria.buffs') ?? '[]').filter(b => b && b.name && b.kind && Number.isFinite(b.end)); } catch { /* none */ }
let memberNames = [];
const gameAbs = () => gameDay * 86400 + gameHour * 3600;
const escHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const saveBuffs = () => { try { localStorage.setItem('eldoria.buffs', JSON.stringify(campBuffs)); } catch { /* storage unavailable */ } };
const fmtLeft = s => {
  s = Math.max(0, Math.ceil(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(s % 60).padStart(2, '0')}`;
};
function applyCampBuffs() {
  const byKind = new Map();
  for (const b of campBuffs) {
    const i = memberNames.indexOf(b.name);
    if (i >= 0) { if (!byKind.has(b.kind)) byKind.set(b.kind, []); byKind.get(b.kind).push(i); }
  }
  fx?.setCampBuffs([...byKind].map(([kind, members]) => ({ kind, members })));
}
function addCampBuff(msg) {
  const prev = campBuffs.find(b => b.name === msg.name && b.kind === msg.kind);
  campBuffs = campBuffs.filter(b => b !== prev);
  campBuffs.push({ name: msg.name, kind: msg.kind, label: msg.label, end: gameAbs() + msg.seconds, restoreAc: msg.kind === 'shield' ? (prev?.restoreAc ?? msg.restoreAc) : msg.restoreAc });
  saveBuffs(); applyCampBuffs();
  addLog(`${msg.label} on ${msg.name} lasts ${fmtLeft(msg.seconds)} (game time).`);
  tickBuffs();
}
// Counts the camp spells down; when one ends the host removes its effect and sends the new party table (AC).
// Lit lights in the party (from the host's `held` message) with the game time at which each burns out.
let heldLights = [];
function tickBuffs() {
  const box = document.getElementById('buffs');
  if (!box) return;
  const now = gameAbs();
  if (memberNames.length) {
    const gone = campBuffs.filter(b => b.end <= now);
    if (gone.length) {
      campBuffs = campBuffs.filter(b => b.end > now);
      saveBuffs(); applyCampBuffs();
      for (const b of gone) {
        addLog(`${b.label} on ${b.name} ends.`);
        bridge.post({ type: 'buffEnd', name: b.name, kind: b.kind, restoreAc: b.restoreAc });
      }
    }
  }
  const lights = heldLights.map(l => `<div class="buff buff-light">${escHtml(l.offHand)} &middot; ${escHtml(l.name)} <b>${fmtLeft(Math.max(0, l.end - now))}</b></div>`).join('');
  const html = campBuffs.map(b => `<div class="buff buff-${escHtml(b.kind)}">${escHtml(b.label)} &middot; ${escHtml(b.name)} <b>${fmtLeft(b.end - now)}</b></div>`).join('') + lights;
  if (box.innerHTML !== html) box.innerHTML = html;
}
let restCamp = null;
const campUi = createCampUi({ post: m => {
  const p = party?.leader.position;
  bridge.post({ ...m, x: p?.x, z: p?.z, outdoors: !!p && !dungeon && !flight && alt < 1 });
}, hour: () => gameHour, onLeave: () => { paused = false; keys.clear(); } });
const withBuffs = m => (m.type === 'charOpen' || m.type === 'charAction')
  ? { ...m, buffs: campBuffs.map(b => ({ name: b.name, kind: b.kind, label: b.label, left: Math.max(0, b.end - gameAbs()), restoreAc: b.restoreAc })) }
  : m;
const charUi = createCharUi({ post: m => bridge.post(withBuffs(m)), onClose: () => { party?.setSelected(-1); paused = false; keys.clear(); } });
function openCharacter(i) {
  party.setSelected(i);
  paused = true; keys.clear(); autoWalk = false;
  bridge.post(withBuffs({ type: 'charOpen', who: i }));
}
function showClock(announce = []) {
  const h = Math.floor(gameHour), m = Math.floor((gameHour - h) * 60);
  const text = `${dateText() ? dateText() + ' \u00B7 ' : ''}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${gameHour >= 6 && gameHour < 18 ? '☀ day' : '☾ night'}`;
  if (clockLabel.textContent !== text) clockLabel.textContent = text;
  const calTip = settings.showYear || settings.showMonth || settings.showDate ? CALENDAR_TIP : '';
  if (clockLabel.title !== calTip) clockLabel.title = calTip;
  const quarter = Math.floor(gameDay * 96 + gameHour * 4);
  if (quarter !== savedQuarter) {
    savedQuarter = quarter;
    try { localStorage.setItem('eldoria.clock', JSON.stringify({ day: gameDay, hour: gameHour })); } catch { /* storage unavailable */ }
  }
  for (const a of announce) addLog(a === 'sunrise' ? 'The sun rises.' : 'The sun sets.');
  tickBuffs();
}
function advanceClock(hours) {
  const before = gameHour;
  tickLights(hours);
  const total = gameHour + hours;
  gameDay += Math.floor(total / 24);
  gameHour = total % 24;
  world?.setTimeOfDay(gameHour);
  for (const line of weather.advanceTo(gameDay * 24 + Math.floor(gameHour))) if (!dungeon) addLog(line);
  world?.setWeather(weather.render);
  const crossed = h => hours >= 24 || (before <= gameHour ? before < h && gameHour >= h : before < h || gameHour >= h);
  const events = [];
  if (hours > 0 && crossed(6)) events.push('sunrise');
  if (hours > 0 && crossed(18)) events.push('sunset');
  if (events.length === 2 && before >= 6 && before < 18) events.reverse();
  showClock(events);
}
function tickClock(dt) { advanceClock(dt * (settings.timeScale ?? timeScale) / 3600); }
// Lit torches, candles and lanterns burn down in game time; the host is told every few game minutes.
let lightMinutes = 0;
function tickLights(hours) {
  lightMinutes += hours * 60;
  if (lightMinutes < 5) return;
  bridge.post({ type: 'lightTick', minutes: lightMinutes });
  lightMinutes = 0;
}
let showSim = localStorage.getItem('eldoria.showSim') !== '0';
// Settings panel (gear button, top right): which parts of the date show, and the name tags above the characters.
{
  const btn = document.getElementById('settingsBtn'), panel = document.getElementById('settingsPanel');
  btn.addEventListener('click', () => { panel.style.display = panel.style.display === 'block' ? 'none' : 'block'; });
  document.getElementById('settingsClose').addEventListener('click', () => { panel.style.display = 'none'; });
  panel.querySelectorAll('input[data-setting]').forEach(box => {
    box.checked = !!settings[box.dataset.setting];
    box.addEventListener('change', () => {
      settings[box.dataset.setting] = box.checked;
      try { localStorage.setItem('eldoria.settings', JSON.stringify(settings)); } catch { /* storage unavailable */ }
      party?.setNameTags(settings.nameTags);
      if (wildlife && !dungeon) wildlife.setVisible(settings.wildlife);
      sendCombatSettings();
      showClock();
    });
  });
  // The AD&D Rule and Dice Info window is owned by the game; its state comes with the party message.
  document.getElementById('ruleInfoBox').addEventListener('change', e => bridge.post({ type: 'ruleinfo', show: e.target.checked }));
  document.getElementById('oldStyleBox').addEventListener('change', e => bridge.post({ type: 'oldstyleui', value: e.target.checked }));
  document.getElementById('minimapBox').addEventListener('change', e => {
    setMinimapOn(e.target.checked);
    bridge.post({ type: 'minimapui', value: e.target.checked });
  });
  // Time speed: game seconds per real second; empty means the game's default.
  const tsInput = document.getElementById('timeScaleInput');
  const showScale = () => { tsInput.value = settings.timeScale ?? ''; tsInput.placeholder = String(timeScale); };
  const saveSettings = () => { try { localStorage.setItem('eldoria.settings', JSON.stringify(settings)); } catch { /* storage unavailable */ } };
  tsInput.addEventListener('change', () => {
    const v = Math.round(Number(tsInput.value));
    settings.timeScale = Number.isFinite(v) && v >= 1 ? Math.min(5000, v) : null;
    saveSettings(); showScale();
  });
  document.getElementById('timeScaleReset').addEventListener('click', () => { settings.timeScale = null; saveSettings(); showScale(); });
  btn.addEventListener('click', showScale);
}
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
// Small monsters are drawn smaller and Large ones bigger than the medium-sized default.
const SIZE_FACTOR = { Small: 0.7, Large: 1.35 };
function sizedCreature(name, art, sizes) {
  const m = createCreature(THREE, name, art?.[name]);
  const f = SIZE_FACTOR[sizes?.[name]];
  if (f) {
    m.scale.multiplyScalar(f);
    if (m.userData.flyHeight) m.userData.flyHeight *= f;
  }
  return m;
}
function encounterRanks(names) {
  const fighters = [], others = [], casters = [];
  names.forEach((name, i) => {
    const cls = encounterClass(name);
    if (['Fighter', 'Paladin', 'Ranger'].includes(cls)) fighters.push(i);
    else if (['MagicUser', 'Illusionist', 'Cleric', 'Druid', 'Bard'].includes(cls)) casters.push(i);
    else others.push(i);
  });
  if (!fighters.length || !casters.length) return null;

  // Assign positions by combat index, never reorder the targets used by combat effects.
  const slots = [];
  let row = 0;
  for (const rank of [fighters.concat(others), casters]) {
    for (let start = 0; start < rank.length; start += 4) {
      const width = Math.min(4, rank.length - start);
      for (let j = 0; j < width; j++) slots[rank[start + j]] = { row, side: j - (width - 1) / 2 };
      row++;
    }
  }
  return { slots, rows: row };
}

function showMonsters(name, count, groups, art, sizes, peaceful = false) {
  clearMonsters();
  if (!party) return;
  monsterGroup = new THREE.Group();
  // A mixed party (several classes) lists one name per monster in group order, matching the session's monster order.
  const names = groups?.length ? groups.flatMap(g => Array(g.count).fill(g.name)) : Array(count).fill(name);
  const origin = party.leader.position;
  let fx = -Math.sin(view.yaw), fz = -Math.cos(view.yaw);
  const shown = Math.min(count, peaceful && name === 'Barovian Villager' ? 10 : 8);
  const proto = sizedCreature(names[0], art, sizes);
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
  const ranks = groups?.length ? encounterRanks(names.slice(0, shown)) : null;
  const far = Math.max(2.5, free - 0.8);
  // In short rooms bring the first rank closer instead of stacking casters on top of it.
  const front = ranks ? Math.max(1.5, Math.min(ahead, far - 1.8 * (ranks.rows - 1))) : ahead;
  const gap = ranks ? Math.min(3.5, (far - front) / (ranks.rows - 1)) : 3.5;
  for (let i = 0; i < shown; i++) {
    const side = ranks ? ranks.slots[i].side : (i % 4) - (Math.min(shown, 4) - 1) / 2;
    const row = ranks ? ranks.slots[i].row : Math.floor(i / 4);
    const spread = dungeon ? 1.8 : big ? 5 : 2.8;
    const dist = Math.min(front + row * gap, far);
    let x = origin.x + fx * dist - fz * side * spread;
    let z = origin.z + fz * dist + fx * side * spread;
    if (dungeon) {
      const cx = origin.x + fx * dist, cz = origin.z + fz * dist;
      const p = showMonsters.reach(cx, cz, x, z);
      x = p.x; z = p.z;
    }
    const m = i === 0 ? proto : sizedCreature(names[i], art, sizes);
    m.position.set(x, world.heightAt(x, z) + (m.userData.flyHeight ?? 0), z);
    m.rotation.y = Math.atan2(origin.x - x, origin.z - z);
    m.userData.phase = i * 0.9;
    monsterGroup.add(m);
  }
  scene.add(monsterGroup);
  addLog(peaceful ? `${count} ${name === 'Gypsy' ? 'Gypsies' : name + 's'} approach peacefully.` : groups?.length ? `${groups.map(g => `${g.count} x ${g.name}`).join(', ')} block the way!` : `${count} x ${name} blocks the way!`);
}

function start(info) {
  if (world) {
    restState = null;
    restCamp?.stop();
    restCamp = null;
    campUi.endProgress();
    resetDungeons();
    world.dispose();
    if (entrance) scene.remove(entrance.group);
    if (blackburrowEntrance) scene.remove(blackburrowEntrance.group);
    if (qeynos) scene.remove(qeynos.group);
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
  runSpeedFactor = Number.isFinite(info.runSpeedFactor) && info.runSpeedFactor > 0 ? info.runSpeedFactor : 1;
  document.getElementById('ruleInfoBox').checked = info.ruleInfo !== false;
  document.getElementById('oldStyleBox').checked = info.oldStyleUi !== false;
  document.getElementById('minimapBox').checked = !!info.minimap;
  world.setTimeOfDay(gameHour);
  world.setWeather(weather.render, true);
  world.onLightning = () => { if (Date.now() - lastThunderLog > 60000) { lastThunderLog = Date.now(); addLog('Lightning flashes across the sky.'); } };
  showClock();
  city = createCity(THREE, scene, world, { books: info.teleportBooks !== false });
  eastwatch = createEastwatch(THREE, city);
  eastwatch.setGateOpen(!!info.eastwatchGateOpen);
  createNorthwatch(THREE, city);
  createHalas(THREE, scene, world, city);
  createMountain(THREE, scene);
  npcs = createNpcs(THREE, scene, city);
  stations = createStations(THREE, scene, world);
  stables = createStables(THREE, scene, world);
  wildlife = createWildlife(THREE, scene, world);
  wildlife.setVisible(settings.wildlife);
  entrance = createEntrance(THREE, scene, world, DUNGEON_ENTRANCE);
  entrance.blockers.forEach(b => city.addBlocker(b.x, b.z, b.r));
  blackburrowEntrance = createBlackburrowEntrance(THREE, scene, world);
  blackburrowEntrance.blockers.forEach(b => city.addBlocker(b.x, b.z, b.r));
  qeynos = createQeynos(THREE, scene, world, { books: info.teleportBooks !== false });
  qeynos.blockers.forEach(b => city.addBlocker(b.x, b.z, b.r));
  // Two burly gnolls stand outside each Blackburrow entrance, facing away from the mouth.
  gateGnolls = [];
  for (const [ex, ez, side, face] of [
    [BLACKBURROW_ENTRANCE.x, BLACKBURROW_ENTRANCE.z, [[-4, -8], [4, -8]], Math.PI],
    [QEYNOS_BLACKBURROW.x, QEYNOS_BLACKBURROW.z, [[-8, -4], [-8, 4]], -Math.PI / 2]
  ]) {
    for (const [dx, dz] of side) {
      try {
        const gx = ex + dx, gz = ez + dz;
        const m = createCreature(THREE, 'Burly Gnoll Guard');
        m.position.set(gx, world.heightAt(gx, gz), gz);
        m.rotation.y = face;
        const phase = Math.random() * 6;
        m.userData.phase = phase;
        const baseTick = m.userData.tick;
        const ud = m.userData;
        // Guard stance: spear held upright, weight shifting, now and then a glance to the side.
        ud.guardTick = t => {
          baseTick?.(t + phase);
          const s = t + phase;
          if (ud.torso) ud.torso.rotation.y = Math.sin(s * 0.45) * 0.14 + Math.sin(s * 1.3) * 0.03;
          if (ud.armR) ud.armR.rotation.x = -0.12 + Math.sin(s * 1.1) * 0.03;
          if (ud.armL) ud.armL.rotation.x = 0.05 + Math.sin(s * 0.9) * 0.04;
          ud.legs?.forEach((l, i) => { l.hip.rotation.x = Math.sin(s * 0.6 + i * Math.PI) * 0.035; });
        };
        // Charge: legs and arms pumping, leaning into the run.
        ud.runTick = t => {
          const s = t * 11;
          if (ud.torso) { ud.torso.rotation.x = 0.35; ud.torso.rotation.y = 0; }
          if (ud.armR) ud.armR.rotation.x = -0.5 + Math.sin(s) * 0.2;
          if (ud.armL) ud.armL.rotation.x = Math.sin(s + Math.PI) * 0.6;
          ud.legs?.forEach((l, i) => {
            const a = Math.sin(s + i * Math.PI);
            l.hip.rotation.x = a * 0.9;
            if (l.knee) l.knee.rotation.x = Math.max(0, -a) * 1.1;
          });
        };
        scene.add(m);
        city.addBlocker(gx, gz, 0.8);
        gateGnolls.push({ m, gate: ex, state: 'guard' });
      } catch (err) { console.error('gate gnoll failed', err); }
    }
  }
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
  party.setNameTags(settings.nameTags);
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
  memberNames = (info.members ?? []).map(m => m.name);
  applyCampBuffs();
  tickBuffs();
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
  else if (msg.type === 'status') { party?.setDead(msg.dead ?? []); fx?.setPoisoned(msg.poisoned ?? []); fx?.setInvisible(msg.invisible ?? []); if (msg.rows) renderParty(msg.rows); }
  else if (msg.type === 'held') {
    heldLights = (msg.members ?? []).filter(h => h.lit).map(h => ({ name: h.name, offHand: h.offHand, end: gameAbs() + h.left * 60 }));
    tickBuffs();
    (msg.members ?? []).forEach((h, i) => party?.figures[i]?.userData.setHeld?.(h));
  }
  else if (msg.type === 'trap') {
    const base = chestObj ? chestObj.position : party?.leader.position;
    if (base) fx?.trapFx(msg.kind, msg.targets ?? [], { x: base.x, y: base.y + 0.7, z: base.z });
  }
  else if (msg.type === 'log') addLog(msg.text);
  else if (msg.type === 'combatlog') addCombatLog(msg.title, msg.text);
  else if (msg.type === 'spells') setSpellTips(msg.spells);
  else if (msg.type === 'round') {
    const done = () => bridge.post({ type: 'roundDone' });
    if (fx && showSim) fx.play(msg.steps, msg.monstersAlive, done); else { fx?.skip(); hideDeadMonsters(msg.monstersAlive); done(); }
  }
  else if (msg.type === 'linger') fx?.setLingering(msg.list, msg.party || [], msg.marks || []);
  else if (msg.type === 'buff') addCampBuff(msg);
  else if (msg.type === 'flyApproved') { addLog(msg.text); beginFlight(msg.from, msg.to); }
  else if (msg.type === 'flyDenied') { addLog(msg.text); cancelFly(); }
  else if (msg.type === 'horses') { applyHorses(msg.mounted ?? [], msg.text); }
  else if (msg.type === 'flyspell') { flySeconds = msg.seconds ?? 0; flyReport = 0; if (msg.text) addLog(msg.text); }
  else if (msg.type === 'monsters') { fx?.reset(); showMonsters(msg.name, msg.count, msg.groups, msg.art, msg.sizes, msg.peaceful); }
  else if (msg.type === 'chest') { if (msg.show) showChest(); else { endChestWork(); endChestLoot(); hideChest(); } }
  else if (msg.type === 'chestwork') startChestWork(msg);
  else if (msg.type === 'chestloot') startChestLoot(msg);
  else if (msg.type === 'campmenu') { paused = true; keys.clear(); autoWalk = false; campUi.show(msg.rows, msg.notice); }
  else if (msg.type === 'eastwatchGate') eastwatch?.setGateOpen(!!msg.open);
  else if (msg.type === 'charsheet') { paused = true; charUi.show(msg); }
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
let eastwatch = null;
let ignorePlace = null;
let prompted = null;
const promptBox = document.getElementById('enterPrompt');
function showPrompt(place) {
  prompted = place;
  paused = true;
  keys.clear();
  autoWalk = false;
  document.getElementById('enterName').textContent = place.question ?? `Enter ${place.name}?`;
  const alt = document.getElementById('enterAlt');
  if (alt) { alt.style.display = place.altLabel ? '' : 'none'; alt.textContent = place.altLabel ?? ''; }
  const lv = document.getElementById('enterLevels');
  if (lv) {
    lv.innerHTML = '';
    lv.style.display = place.levels ? 'block' : 'none';
    for (const n of place.levels ?? []) {
      const b = document.createElement('button');
      b.textContent = n;
      b.style.cssText = 'width:44px;margin:3px;padding:6px 0';
      if (n === place.current) { b.disabled = true; b.style.opacity = '0.5'; }
      b.addEventListener('click', () => { hidePrompt(); place.onPick(n); });
      lv.appendChild(b);
    }
  }
  document.getElementById('enterYes').style.display = place.levels ? 'none' : '';
  promptBox.style.display = 'block';
}
function hidePrompt() {
  prompted = null;
  if (promptBox) promptBox.style.display = 'none';
}
function answerPrompt(yes, alt = false) {
  const place = prompted;
  if (!place) return;
  hidePrompt();
  if (alt) { place.onAlt?.(); return; }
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
document.getElementById('enterAlt')?.addEventListener('click', () => answerPrompt(false, true));

// ---- The Dungeon of Mythgar -----------------------------------------------------------------------------------
const DUNGEON_LEVELS = 16;   // level 1 plus fifteen deeper levels
let entrance = null;
let blackburrowEntrance = null;
let gateGnolls = [];
// Gnolls guarding a Blackburrow entrance stand watch until the party comes near, then charge it and start a battle.
function updateGateGnolls(dt) {
  const now = performance.now() / 1000;
  const lp = party?.leader?.position;
  const canCharge = lp && !dungeon && !paused && bridge.attached;
  for (const g of gateGnolls) {
    const m = g.m;
    if (g.state === 'guard') {
      m.userData.guardTick(now);
      if (canCharge && Math.hypot(lp.x - m.position.x, lp.z - m.position.z) < 16) {
        for (const o of gateGnolls) if (o.gate === g.gate && o.state === 'guard') o.state = 'charge';
      }
    } else if (g.state === 'charge') {
      if (!lp) continue;
      const dx = lp.x - m.position.x, dz = lp.z - m.position.z, d = Math.hypot(dx, dz);
      m.rotation.y = Math.atan2(dx, dz);
      m.userData.runTick(now);
      if (d > 4) {
        const step = Math.min(8 * dt, d - 4);
        m.position.x += dx / d * step; m.position.z += dz / d * step;
        m.position.y = world.heightAt(m.position.x, m.position.z);
      }
    }
  }
  const charging = gateGnolls.filter(g => g.state === 'charge');
  if (charging.length && canCharge && charging.every(g => Math.hypot(lp.x - g.m.position.x, lp.z - g.m.position.z) < 4.6)) {
    paused = true;
    keys.clear();
    bridge.post({ type: 'encounterCheck', terrain: 'Plain', zone: '', forceName: 'Burly Gnoll', forceCount: charging.length });
    for (const g of charging) scene.remove(g.m);
    gateGnolls = gateGnolls.filter(g => g.state !== 'charge');
  }
}
let qeynos = null;
let worldSeed = 1;
let runSpeedFactor = 1;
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
const blackburrowPlace = {
  ...BLACKBURROW_ENTRANCE,
  question: 'Enter Blackburrow?',
  onAnswer: yes => { if (yes) enterBlackburrow(1, 'everfrost'); else leavePrompt(BLACKBURROW_ENTRANCE.id); }
};
const qeynosGatePlace = {
  ...QEYNOS_BLACKBURROW,
  question: 'Enter Blackburrow?',
  onAnswer: yes => { if (yes) enterBlackburrow(1, 'qeynos', QEYNOS_BLACKBURROW); else leavePrompt(QEYNOS_BLACKBURROW.id); }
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
  if (blackburrowEntrance) blackburrowEntrance.group.visible = on;
  if (qeynos) qeynos.group.visible = on;
  if (wildlife) wildlife.setVisible(on && settings.wildlife);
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
function setMinimapOn(on) {
  useDungeonMap = on;
  if (!on) {
    minimap?.remove(); minimap = null;
    dmap?.remove(); dmap = null;
  } else if (dungeon) {
    if (!dmap) dmap = createDungeonMap(dungeon, dungeonTitle());
    if (!minimap) { minimap = createMinimap(world); minimap.setVisible(false); }
  } else if (!minimap) {
    minimap = createMinimap(world);
  }
  document.getElementById('help').classList.toggle('withMap', !!(dungeon ? dmap : minimap));
}
function dungeonTitle() {
  return `${dungeon.level.name ?? 'Dungeon of Mythgar'} - level ${dungeon.level.level}`;
}

function enterBlackburrow(levelNo, arrival, from = BLACKBURROW_ENTRANCE) {
  if (!dungeon) party.parkAt(from.x, from.z - 4);
  const key = `blackburrow-${levelNo}`;
  if (!dungeons.has(key)) dungeons.set(key, createDungeon(THREE, scene, levelNo, worldSeed, blackburrowLevel(levelNo)));
  dungeon = dungeons.get(key);
  clearCorpses();
  dungeon.group.visible = true;
  if (!saved) saved = { pitch: view.pitch, distance: view.distance };
  setOutdoorVisible(false);
  world.setIndoors(true);
  party.setResolver(dungeon.resolve);
  const portal = dungeon.level.portals.find(p => p.id === arrival);
  party.teleport(portal.ax, portal.az, portal.heading);
  view.yaw = portal.heading; view.pitch = 0.75; view.distance = 12;
  minimap?.setVisible(false);
  dmap = useDungeonMap ? createDungeonMap(dungeon, dungeonTitle()) : null;
  document.getElementById('help').classList.toggle('withMap', !!dmap);
  ignoreStair = portal;
  walked = 0;
  dungeon.reveal(party.leader.position);
  addLog(`You enter Blackburrow, level ${levelNo}.`);
  leavePrompt();
}

function enterDungeon(levelNo, arrive = 'up') {
  party.parkAt(DUNGEON_ENTRANCE.x, DUNGEON_ENTRANCE.z - 4);
  if (!dungeons.has(levelNo)) dungeons.set(levelNo, createDungeon(THREE, scene, levelNo, worldSeed));
  dungeon = dungeons.get(levelNo);
  clearCorpses();
  dungeon.group.visible = true;
  if (!saved) saved = { pitch: view.pitch, distance: view.distance };
  setOutdoorVisible(false);
  world.setIndoors(true);
  party.setResolver(dungeon.resolve);
  const S = dungeon.level.stairs;
  const up = (arrive === 'down' && S.down) || (arrive === 'elevator' && S.elevator) || S.up;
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
function exitDungeon(target = null) {
  const exit = target ?? (dungeon.level.name === 'Blackburrow' ? BLACKBURROW_ENTRANCE : DUNGEON_ENTRANCE);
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
  party.teleport(exit.x, exit.z - 3, Math.PI);
  view.yaw = 0;
  addLog('You climb back into the daylight.');
  leavePrompt(exit.id);
}
function stairPlace(st) {
  const cur = dungeon.level.level;
  if (st.kind === 'portal') {
    if (st.toId === null) return { id: st.id, question: `${st.label}. This destination is not available yet.`, onAnswer: () => leavePrompt() };
    if (st.id === 'everfrost') return { id: st.id, question: 'Return to Everfrost?', onAnswer: yes => { if (yes) exitDungeon(BLACKBURROW_ENTRANCE); else leavePrompt(); } };
    if (st.id === 'qeynos') return { id: st.id, question: 'Go to Qeynos Hills?', onAnswer: yes => { if (yes) exitDungeon(QEYNOS_BLACKBURROW); else leavePrompt(); } };
    const ramp = ['level1', 'level2', 'level3'].includes(st.id);
    return {
      id: st.id, question: ramp ? `Walk ${st.toLevel < cur ? 'up' : 'down'} the ramp to level ${st.toLevel}?` : `Go to ${st.label}?`,
      onAnswer: yes => {
        if (!yes) { leavePrompt(); return; }
        dungeon.group.visible = false;
        dmap?.remove(); dmap = null;
        enterBlackburrow(st.toLevel, st.toId);
      }
    };
  }
  const go = (n, how) => { dungeon.group.visible = false; dmap?.remove(); enterDungeon(n, how); };
  if (st.kind === 'elevator') {
    return {
      id: 'elevator',
      question: 'Which level should the elevator take you to?',
      levels: Array.from({ length: DUNGEON_LEVELS }, (_, i) => i + 1),
      current: cur,
      onPick: n => go(n, 'elevator'),
      onAnswer: () => leavePrompt()
    };
  }
  if (st.kind === 'up') {
    if (cur === 1) return { id: 'stairUp', question: 'Climb the stairs up to the surface?', onAnswer: yes => { if (yes) exitDungeon(); else leavePrompt(); } };
    return { id: 'stairUp', question: `Climb the stairs up to level ${cur - 1}?`, onAnswer: yes => { if (yes) go(cur - 1, 'down'); else leavePrompt(); } };
  }
  const next = cur + 1;
  return {
    id: 'stairDown',
    question: `Descend the stairs to level ${next}?`,
    onAnswer: yes => {
      if (yes && next > DUNGEON_LEVELS) addLog('Rubble blocks the stairs. The way down is sealed.');
      else if (yes) { go(next, 'up'); return; }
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
  posLabel.textContent = `Zone: ${zoneAt(x, z)}\nFlying · ${x.toFixed(0)}, ${z.toFixed(0)}`;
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
  else if (e.code === 'KeyU' && prompted.altLabel) answerPrompt(false, true);
  else if (e.code === 'KeyN' || e.code === 'Escape') answerPrompt(false);
}, true);

window.addEventListener('keydown', e => {
  if (charUi.isOpen()) {
    if (e.key === 'Escape') { charUi.close(); e.preventDefault(); e.stopPropagation(); }
    return;
  }
  if (e.target instanceof Element && e.target.closest('#settingsPanel')?.style.display === 'block') return;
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
  if (e.code === 'KeyF' && party && !paused && !prompted) {
    e.preventDefault();
    if (!e.repeat) {
      if (dungeon) searchDungeon();
      else {
        const p = party.leader.position;
        bridge.post({ type: 'searchArea', x: p.x, z: p.z, outdoors: !flight && alt < 1 });
      }
    }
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
// Click-to-talk dialog for guards and villagers.
let npcDialog = null;
function openNpcDialog(d) {
  if (!d) return;
  if (!npcDialog) {
    npcDialog = document.createElement('div');
    npcDialog.style.cssText = 'position:fixed;left:50%;bottom:70px;transform:translateX(-50%);width:min(520px,90vw);background:rgba(25,15,10,0.93);border:2px solid #c9a44c;border-radius:8px;padding:14px 18px;color:#f1e6c8;font:15px/1.4 sans-serif;z-index:50;display:none';
    npcDialog.innerHTML = '<div id="npcName" style="font-weight:bold;color:#f0d060;font-size:17px"></div><div id="npcTitle" style="font-size:12px;opacity:.7;margin-bottom:8px"></div><div id="npcLine" style="margin-bottom:12px"></div><div style="text-align:right"><button id="npcMore">Say more</button> <button id="npcBye">Farewell</button></div>';
    document.body.appendChild(npcDialog);
    npcDialog.querySelector('#npcBye').onclick = closeNpcDialog;
  }
  npcDialog.querySelector('#npcName').textContent = d.name;
  npcDialog.querySelector('#npcTitle').textContent = d.title;
  npcDialog.querySelector('#npcLine').textContent = '"' + d.line + '"';
  npcDialog.querySelector('#npcMore').onclick = () => { npcDialog.querySelector('#npcLine').textContent = '"' + d.lines[Math.floor(Math.random() * d.lines.length)] + '"'; };
  npcDialog.style.display = 'block';
  paused = true;
  keys.clear();
  autoWalk = false;
}
function closeNpcDialog() {
  if (!npcDialog || npcDialog.style.display === 'none') return;
  npcDialog.style.display = 'none';
  paused = false;
}
window.addEventListener('keydown', e => { if (e.key === 'Escape') closeNpcDialog(); });
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; downAt = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointerup', e => {
  dragging = false;
  if (downAt && party && !paused && !prompted && !flight && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) <= 5) {
    const pn = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    const pr = new THREE.Raycaster();
    pr.setFromCamera(pn, camera);
    const ph = pr.intersectObjects(party.figures, true)[0];
    const pi = ph ? party.figures.findIndex(f => { for (let o = ph.object; o; o = o.parent) if (o === f) return true; return false; }) : -1;
    if (pi >= 0 && bridge.attached) { openCharacter(pi); return; }
  }
  // A click (not a drag) on a house, the dungeon entrance or a dragonfly roost asks whether to go in.
  if (!downAt || !city || dungeon || flight || paused || alt > 0.5 || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
  const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects([city.group, stations?.group, stables?.group, entrance?.group, blackburrowEntrance?.group, qeynos?.group].filter(Boolean), true)[0];
  const npcHit = [npcs?.pick(ray), qeynos?.folk.pick(ray)].filter(Boolean).sort((a, b) => a.distance - b.distance)[0];
  if (npcHit && (!hit || npcHit.distance <= hit.distance)) { openNpcDialog((npcs?.pick(ray)?.fig === npcHit.fig ? npcs : qeynos.folk).talk(npcHit.fig)); return; }
  for (let o = hit?.object; o; o = o.parent) {
    if (o.userData?.blackburrowBook) {
      if (monsterGroup || chestObj) { addLog('You cannot travel during an encounter.'); break; }
      if (teleporting) break;
      autoWalk = false;
      // Same short wait and message as the other travel books.
      teleporting = true;
      const bbNote = document.createElement('div');
      bbNote.textContent = 'Teleporting to Blackburrow...';
      bbNote.style.cssText = 'position:fixed;left:50%;top:38%;transform:translateX(-50%);padding:14px 28px;background:rgba(20,12,4,0.85);color:#f3dc98;font:bold 26px Georgia,serif;border:2px solid #d9bc72;border-radius:8px;z-index:50;pointer-events:none';
      document.body.appendChild(bbNote);
      setTimeout(() => {
        bbNote.remove();
        teleporting = false;
        bridge.post({ type: 'position', x: BLACKBURROW_ENTRANCE.x, z: BLACKBURROW_ENTRANCE.z - 3 });
        enterBlackburrow(1, 'everfrost');
        addLog('The book carries the party to Blackburrow.');
      }, 2000);
      break;
    }
    if (o.userData?.qeynosBook || o.userData?.mythgarBook || o.userData?.northQeynosBook || o.userData?.karanaBook) {
      if (monsterGroup || chestObj) { addLog('You cannot travel during an encounter.'); break; }
      if (teleporting) break;
      autoWalk = false;
      const to = o.userData.qeynosBook ? { x: QEYNOS_BOOK.x + 3, z: QEYNOS_BOOK.z, name: 'Qeynos Hills' }
        : o.userData.northQeynosBook ? { x: NORTH_QEYNOS.x + 3, z: NORTH_QEYNOS.z + 12, name: 'North Qeynos' }
        : o.userData.karanaBook ? { x: KARANA_SITES[0].x + 3, z: KARANA_SITES[0].z + 30, name: 'the Plains of Karana' }
        : { x: -16, z: 66, name: 'the City of Mythgar' };
      // The book needs a moment to work: show a message while the party waits.
      teleporting = true;
      const note = document.createElement('div');
      note.textContent = `Teleporting to ${to.name}...`;
      note.style.cssText = 'position:fixed;left:50%;top:38%;transform:translateX(-50%);padding:14px 28px;background:rgba(20,12,4,0.85);color:#f3dc98;font:bold 26px Georgia,serif;border:2px solid #d9bc72;border-radius:8px;z-index:50;pointer-events:none';
      document.body.appendChild(note);
      setTimeout(() => {
        note.remove();
        teleporting = false;
        party.teleport(to.x, to.z, Math.PI);
        view.yaw = 0;
        bridge.post({ type: 'position', x: to.x, z: to.z });
        addLog(`The book carries the party to ${to.name}.`);
      }, 2000);
      break;
    }
    const place = o.userData?.placeId && city.places.find(p => p.id === o.userData.placeId);
    if (place) { showPrompt(place); break; }
    if (o.userData?.stationId) { showFly(stations.stations.find(s => s.id === o.userData.stationId)); break; }
    if (o.userData?.stableId) { showStable(stables.stables.find(s => s.id === o.userData.stableId)); break; }
    if (o === entrance?.group) { showPrompt(dungeonPlace); break; }
    if (o === blackburrowEntrance?.group) { showPrompt(blackburrowPlace); break; }
  }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (!dragging) return;
  view.yaw -= e.movementX * 0.005;
  view.pitch = Math.min(1.35, Math.max(-1.45, view.pitch + e.movementY * 0.005));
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
// Combat and reward texts: the game shows them as dialogs, in this log, both or neither (settings panel).
const combatLogBox = document.getElementById('combatLog');
const combatLogBody = document.getElementById('combatLogBody');
function sendCombatSettings() {
  combatLogBox.style.display = settings.combatLog ? 'flex' : 'none';
  bridge.post({ type: 'settings', combatDialogs: !!settings.combatDialogs, combatLog: !!settings.combatLog });
}
document.getElementById('combatLogClear').addEventListener('click', () => { combatLogBody.textContent = ''; });
// Movable (drag the title bar) and resizable (drag the lower right corner); the place and size are remembered.
{
  const KEY = 'eldoria.combatLogBox';
  let savedBox = null;
  const place = (l, t) => {
    combatLogBox.style.left = Math.max(0, Math.min(window.innerWidth - 80, l)) + 'px';
    combatLogBox.style.top = Math.max(0, Math.min(window.innerHeight - 30, t)) + 'px';
    combatLogBox.style.right = 'auto';
  };
  try {
    const s = JSON.parse(layout.get(KEY) ?? 'null');
    if (s && [s.l, s.t, s.w, s.h].every(Number.isFinite)) {
      savedBox = s;
      place(s.l, s.t); combatLogBox.style.width = s.w + 'px'; combatLogBox.style.height = s.h + 'px';
    }
  } catch { /* keep the default place */ }
  const save = () => {
    const r = combatLogBox.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const collapsed = combatLogBox.classList.contains('collapsed');
    savedBox = { l: r.left, t: r.top, w: r.width, h: collapsed ? (savedBox?.h ?? (parseFloat(combatLogBox.style.height) || 300)) : r.height };
    layout.set(KEY, JSON.stringify(savedBox));
  };
  const COLLAPSE_KEY = 'eldoria.combatLogCollapsed';
  const toggleBtn = document.getElementById('combatLogToggle');
  const setCollapsed = on => {
    combatLogBox.classList.toggle('collapsed', on);
    toggleBtn.textContent = on ? '\u25BC' : '\u25B2';
    layout.set(COLLAPSE_KEY, on ? '1' : '0');
  };
  setCollapsed(layout.get(COLLAPSE_KEY) === '1');
  toggleBtn.addEventListener('click', () => setCollapsed(!combatLogBox.classList.contains('collapsed')));
  const head = combatLogBox.querySelector('.chead');
  head.addEventListener('dblclick', e => { if (!e.target.closest('button')) setCollapsed(!combatLogBox.classList.contains('collapsed')); });
  head.addEventListener('mousedown', e => {
    if (e.target.closest('button')) return;
    e.preventDefault(); e.stopPropagation();
    const r = combatLogBox.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = ev => place(ev.clientX - dx, ev.clientY - dy);
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); save(); };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  });
  combatLogBox.addEventListener('mousedown', e => e.stopPropagation());
  window.addEventListener('mouseup', save);
}
// Spell tooltips in the combat log: "casts <spell>" gets a hover card with the Player's Handbook picture and/or RetroDungeon's spell data.
const spellTips = new Map();
let spellRegex = null;
function setSpellTips(list) {
  spellTips.clear();
  for (const s of list ?? []) {
    const key = s.name.toLowerCase();
    const e = spellTips.get(key) ?? { name: s.name, img: null, infos: [] };
    e.img ??= s.img;
    e.infos.push(`${s.name} (${s.info.split('\n')[0]})\n${s.info.split('\n').slice(1).join('\n')}`);
    spellTips.set(key, e);
  }
  const names = [...spellTips.keys()].sort((a, b) => b.length - a.length)
    .map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  spellRegex = names.length ? new RegExp(`\\bcasts?\\s+(?:an?\\s+)?(${names.join('|')})(?![\\w'])`, 'i') : null;
}
const spellTipBox = document.getElementById('spellTip');
function showSpellTip(entry, ev) {
  const mode = settings.spellTip;
  spellTipBox.textContent = '';
  if ((mode === 'picture' || mode === 'both') && entry.img) {
    const img = document.createElement('img');
    img.src = entry.img;
    spellTipBox.appendChild(img);
  }
  if (mode === 'data' || mode === 'both' || (mode === 'picture' && !entry.img)) {
    const d = document.createElement('div');
    d.textContent = entry.infos.join('\n\n');
    spellTipBox.appendChild(d);
  }
  spellTipBox.style.display = 'block';
  moveSpellTip(ev);
}
function moveSpellTip(ev) {
  const r = spellTipBox.getBoundingClientRect();
  const x = Math.max(4, Math.min(window.innerWidth - r.width - 4, ev.clientX - r.width - 16));
  const y = Math.max(4, Math.min(window.innerHeight - r.height - 4, ev.clientY - r.height / 2));
  spellTipBox.style.left = x + 'px';
  spellTipBox.style.top = y + 'px';
}
function decorateSpells(line) {
  if (!spellRegex || settings.spellTip === 'none') return;
  const text = line.textContent;
  const m = spellRegex.exec(text);
  if (!m) return;
  const entry = spellTips.get(m[1].toLowerCase());
  const start = m.index + m[0].length - m[1].length;
  const span = document.createElement('span');
  span.className = 'spell';
  span.textContent = text.slice(start, start + m[1].length);
  span.addEventListener('mouseenter', ev => { if (settings.spellTip !== 'none') showSpellTip(entry, ev); });
  span.addEventListener('mousemove', moveSpellTip);
  span.addEventListener('mouseleave', () => { spellTipBox.style.display = 'none'; });
  line.textContent = '';
  line.append(text.slice(0, start), span, text.slice(start + m[1].length));
}
{
  const sel = document.getElementById('spellTipSelect');
  sel.value = settings.spellTip;
  sel.addEventListener('change', () => {
    settings.spellTip = sel.value;
    try { localStorage.setItem('eldoria.settings', JSON.stringify(settings)); } catch { /* storage unavailable */ }
  });
}
function addCombatLog(title, text) {
  const head = document.createElement('div');
  head.className = 'ctitle';
  head.textContent = title;
  const body = document.createElement('div');
  // TO-HIT detail lines are folded into a tooltip on the outcome line that follows.
  let pending = [];
  for (const raw of text.trim().split('\n')) {
    const t = raw.trim();
    if (/^TO-HIT:/i.test(t) || /cannot cast spells in the surprise round\.?$/i.test(t)) { pending.push(t); continue; }
    const line = document.createElement('div');
    line.textContent = raw;
    decorateSpells(line);
    if (pending.length && t) { line.title = pending.join('\n'); line.style.cursor = 'help'; pending = []; }
    body.appendChild(line);
  }
  // Leftover details attach to the previous line if there is one.
  const last = body.lastElementChild;
  for (const p of pending) {
    if (last) { last.title = last.title ? `${last.title}\n${p}` : p; last.style.cursor = 'help'; continue; }
    const line = document.createElement('div'); line.textContent = p; body.appendChild(line);
  }
  combatLogBody.append(head, body);
  while (combatLogBody.childElementCount > 400) combatLogBody.firstChild.remove();
  combatLogBody.scrollTop = combatLogBody.scrollHeight;
}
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
      const running = settings.autoRun || isHeld('shiftleft') || isHeld('shiftright');
      let speed = (running ? 9 * runSpeedFactor : 4.5) * (allMounted ? (running ? 2 : 1.6) : 1);
      // Climbing costs speed, diving adds it.
      if (alt > 0.05) speed = FLY_SPEED_SPELL * (vy > 1 ? 0.65 : vy < -1 ? 1.35 : 1);
      const length = Math.hypot(forward, strafe);
      const sin = Math.sin(view.yaw);
      const cos = Math.cos(view.yaw);
      const dx = (-sin * forward + cos * strafe) / length;
      const dz = (-cos * forward - sin * strafe) / length;
      const before = party.leader.position.clone();
      const distance = dt > 0 ? Math.min(speed * dt, 512) : 0;
      party.move(dx * distance, dz * distance, dt, running && alt <= 0.05);
      walked += before.distanceTo(party.leader.position);
      if (alt >= 2) walked = 0;
      if (walked >= CHECK_DISTANCE) {
        walked = 0;
        const p = party.leader.position;
        const terrain = dungeon ? 'Dungeon' : world.terrainAt(p.x, p.z);
        if (dungeon) {
          if (bridge.attached) {
            paused = true;
            bridge.post({ type: 'encounterCheck', terrain, dungeon: dungeon.level.level, lair: false, zone: dungeon.level.name === 'Blackburrow' ? 'Blackburrow' : '' });
          }
        } else if (terrain !== 'Water' && bridge.attached && !city?.isSafe(p.x, p.z)) {
          paused = true;
          bridge.post({ type: 'encounterCheck', terrain, x: p.x, z: p.z, northwatchRoad: northwatchRoadDistance(p.x, p.z) <= 3, northeast: northeastOfMythgar(p.x, p.z), nearNorthwatch: inNorthwatchClearing(p.x, p.z), night: gameHour < 6 || gameHour >= 18, zone: qeynosZone(p.x, p.z) || (everfrostSnow(p.x, p.z) > 0.5 ? 'Everfrost Peaks' : '') });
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
          bridge.post({ type: 'encounterCheck', terrain: 'Dungeon', dungeon: dungeon.level.level, lair: true, zone: dungeon.level.name === 'Blackburrow' ? 'Blackburrow' : '' });
        }
      }
      const st = paused ? null : dungeon.stairNear(p);
      if (st) { if (ignoreStair !== st) { ignoreStair = st; showPrompt(stairPlace(st)); } }
      else if (!paused) ignoreStair = null;
    }
    if (city && !dungeon && !paused && alt < 1) {
      const p = party.leader.position;
      let near = null;
      for (const pl of [...city.places, dungeonPlace, blackburrowPlace, qeynosGatePlace]) {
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
    updateGateGnolls(dt);
    if (monsterGroup) for (const m of monsterGroup.children) if (!m.userData.fxDead) m.userData.tick?.(performance.now() / 1000 + m.userData.phase);
    tickCorpses(dt);
    if (dungeon) {
      const t = party.leader.position;
      posLabel.textContent = `${dungeonTitle()} · ${dungeon.roomAt(t.x, t.z) ? 'room' : 'corridor'}`;
    } else {
    world.update(dt, party.leader.position);

    const target = party.leader.position;
    sinceReport += dt;
    posLabel.textContent = `Zone: ${zoneAt(target.x, target.z)}\nPosition ${target.x.toFixed(0)}, ${target.z.toFixed(0)} · ${world.biomeAt(target.x, target.z)} · ${world.terrainAt(target.x, target.z)}`;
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
  if (qeynos && party && !dungeon) qeynos.folk.update(dt, party.leader.position, performance.now() / 1000);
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
    const orbitPitch = Math.max(0.08, view.pitch);
    const horizontal = Math.cos(orbitPitch) * view.distance;
    camera.position.set(
      target.x + Math.sin(view.yaw) * horizontal,
      target.y + 1.6 + Math.sin(orbitPitch) * view.distance,
      target.z + Math.cos(view.yaw) * horizontal);
    const minHeight = world.walkHeight(camera.position.x, camera.position.z) + 0.8;
    if (camera.position.y < minHeight) camera.position.y = minHeight;
    if (view.pitch < 0.08) {
      // Looking up: stay behind the party and tilt the view towards the sky.
      const e = 0.08 - view.pitch, ce = Math.cos(e);
      camera.lookAt(camera.position.x - Math.sin(view.yaw) * ce * 50, camera.position.y + Math.sin(e) * 50, camera.position.z - Math.cos(view.yaw) * ce * 50);
    } else camera.lookAt(target.x, target.y + 1.4, target.z);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

sendCombatSettings();
bridge.post({ type: 'ready' });
// Opened in a plain browser (no game attached): a demo party so the world can still be looked at.
if (!bridge.attached) {
  start({ seed: 1, minimap: true, flySeconds: 90, members: [{ name: 'Aragorn', class: 'Ranger' }, { name: 'Gandalf', class: 'Magic-User' }, { name: 'Gimli', class: 'Fighter' }] });
}
requestAnimationFrame(frame);
