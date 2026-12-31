// Landmarks between Mythgar and the far north: a small lake between the city and Halas, a huge mountain beside the
// city's west wall, and a tunnel that starts in the lake, runs straight through the mountain and comes out in the snowy
// Everfrost Peaks. Pure functions shared by the terrain (world.js), the party (swimming, blocked slopes) and the
// builder of the tunnel and water (mountain.js).
import { everfrostHeight, everfrostMasks, everfrostRegion } from './everfrost.js';
import { BLACKBURROW_ENTRANCE } from './blackburrow.js';
import { qeynosHeight, qeynosMountainBlocked, inQeynosLake, inQeynosLakeArea } from './qeynos.js';
import { EASTWATCH, NORTHWATCH } from './castlelayout.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const segDist = (x, z, x0, z0, x1, z1) => {
  const vx = x1 - x0, vz = z1 - z0;
  const t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(x - x0 - vx * t, z - z0 - vz * t);
};

export const WATER_Y = 9;                      // surface of the lake; the city streets lie at 10

export const MOUNTAIN = { x: -175, z: 10, rx: 100, rz: 165, peak: 150 };
export const LAKE = { x: -50, z: -100, rx: 55, rz: 28, floor: 6.3 };
export const TUNNEL = {
  z: -100,
  xEast: -104,                                 // mouth on the lake
  xWest: -250,                                 // mouth toward Everfrost Peaks
  half: 5.5,                                   // half the width of the passage
  roofY: 19,
  rampEnd: -150,                               // the flooded floor has risen to street level by here
  floorDry: 10
};
export const EVERFROST = { x: -300, z: -100, r: 150 };
const CANAL = { x0: TUNNEL.xEast, x1: -70, r: 8 };
const MOUND_Y = TUNNEL.roofY + 2.5;

export const mountainRise = (x, z) => {
  const m = 1 - Math.hypot((x - MOUNTAIN.x) / MOUNTAIN.rx, (z - MOUNTAIN.z) / MOUNTAIN.rz);
  return m > 0 ? MOUNTAIN.peak * Math.pow(m, 1.3) : 0;
};
const lakeNorm = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
const canalDist = (x, z) => segDist(x, z, CANAL.x0, TUNNEL.z, CANAL.x1, TUNNEL.z);

export const tunnelFloor = x => TUNNEL.floorDry - (TUNNEL.floorDry - LAKE.floor) * Math.min(1, Math.max(0, (x - TUNNEL.rampEnd) / (TUNNEL.xEast - TUNNEL.rampEnd)));
export const inTunnel = (x, z) => Math.abs(z - TUNNEL.z) < TUNNEL.half - 0.2 && x > TUNNEL.xWest - 3 && x < TUNNEL.xEast + 1;

const moundWeight = (x, z) => {
  const wz = 1 - smooth(TUNNEL.half + 1.5, TUNNEL.half + 9, Math.abs(z - TUNNEL.z));
  return wz * smooth(TUNNEL.xEast, TUNNEL.xEast - 3, x) * smooth(TUNNEL.xWest - 3, TUNNEL.xWest, x);
};

// Reshapes the ground height h at (x, z): the mountain, the lake basin and canal, the rock over the tunnel and the
// level approach on the Everfrost side.
export function applyLandmarks(h, x, z) {
  h = everfrostHeight(h, x, z);
  h = qeynosHeight(h, x, z);
  const castleDistance = Math.hypot(x - EASTWATCH.x, z - EASTWATCH.z);
  if (castleDistance < 90) h += (EASTWATCH.height - h) * (1 - smooth(72, 90, castleDistance));
  const keepDistance = Math.hypot(x - NORTHWATCH.x, z - NORTHWATCH.z);
  if (keepDistance < 92) h += (NORTHWATCH.height - h) * (1 - smooth(72, 92, keepDistance));
  const entranceDistance = Math.hypot(x - BLACKBURROW_ENTRANCE.x, z - (BLACKBURROW_ENTRANCE.z - 10));
  if (entranceDistance < 38) h += (10 - h) * (1 - smooth(18, 38, entranceDistance));
  if (x < -300 || x > 20 || z < -150 || z > 190) return h;
  h += mountainRise(x, z);

  const d = lakeNorm(x, z);
  if (d < 1.3) {
    const target = LAKE.floor + 3 * smooth(0.5, 1, d);
    h += (target - h) * (1 - smooth(0.95, 1.25, d));
  }
  const cd = canalDist(x, z);
  if (cd < CANAL.r + 5) h += (LAKE.floor - h) * (1 - smooth(CANAL.r, CANAL.r + 5, cd));

  const ex = segDist(x, z, TUNNEL.xWest - 2, TUNNEL.z, TUNNEL.xWest - 45, TUNNEL.z);
  if (ex < 22) h += (TUNNEL.floorDry - h) * (1 - smooth(10, 22, ex));

  const w = moundWeight(x, z);
  if (w > 0 && h < MOUND_Y) h += (MOUND_Y - h) * w;
  return h;
}

// Height of the water surface at (x, z): the lake, its canal and the flooded start of the tunnel, otherwise the sea.
export function surfaceAt(x, z, seaLevel = 0) {
  if (inQeynosLake(x, z)) return WATER_Y;
  if (x < -260 || x > 20 || z < -140 || z > -60) return seaLevel;
  if (lakeNorm(x, z) < 1 || canalDist(x, z) < CANAL.r) return WATER_Y;
  if (inTunnel(x, z) && tunnelFloor(x) < WATER_Y) return WATER_Y;
  return seaLevel;
}

// Where the party stands: on the tunnel floor inside the tunnel, otherwise on the terrain.
export const walkHeight = (x, z, heightAt) => (inTunnel(x, z) ? tunnelFloor(x) : heightAt(x, z));

// The mountain and the rock over the tunnel cannot be climbed; the tunnel itself can be walked.
export const isBlocked = (x, z) => {
  if (inTunnel(x, z)) return false;
  const m = everfrostMasks(x, z);
  return mountainRise(x, z) > 12 || qeynosMountainBlocked(x, z) || moundWeight(x, z) > 0.3 || m.ridge * m.region > 16;
};

// 0..1: how much of the Everfrost snow lies here.
export const everfrostSnow = (x, z) => Math.max(everfrostRegion(x, z), x > -170 ? 0 : 1 - smooth(60, EVERFROST.r, Math.hypot(x - EVERFROST.x, z - EVERFROST.z)));

// The lake and the tunnel are safe from random encounters.
export const inLakeArea = (x, z) => inQeynosLakeArea(x, z) || lakeNorm(x, z) < 1.4 || inTunnel(x, z) || canalDist(x, z) < CANAL.r + 6;

export const LAKE_COLOR_AT = (x, z) => lakeNorm(x, z) < 1.12 || canalDist(x, z) < CANAL.r + 3;
export const CANAL_SEG = CANAL;
export const lakeOutline = (steps = 48) => Array.from({ length: steps }, (_, i) => {
  const a = (i / steps) * Math.PI * 2;
  return [LAKE.x + Math.cos(a) * LAKE.rx, LAKE.z + Math.sin(a) * LAKE.rz];
});

// The terrain is cut open where the steep rock face meets a mouth, so the passage can be seen from outside (mountain.js roofs the cut).
export const PORCH = 8;
export const inPortalCut = (x, z) => Math.abs(z - TUNNEL.z) < TUNNEL.half + 0.9 && ((x > TUNNEL.xEast - PORCH && x < TUNNEL.xEast + 0.5) || (x > TUNNEL.xWest - 3.5 && x < TUNNEL.xWest + PORCH));
export const inExitClearing = (x, z) => Math.abs(z - TUNNEL.z) < 16 && x > TUNNEL.xWest - 70 && x < TUNNEL.xWest + 10;
export const inBlackburrowClearing = (x, z) =>
  Math.hypot(x - BLACKBURROW_ENTRANCE.x, z - (BLACKBURROW_ENTRANCE.z - 10)) < 30;
