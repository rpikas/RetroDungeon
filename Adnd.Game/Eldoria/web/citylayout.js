// Where the city of Mythgar sits and how far the ground is levelled around it. Shared by the terrain (which
// flattens itself here) and the city builder, so both agree on the height of the ground.
export const CITY = {
  x: 0,
  z: 0,
  height: 10,
  wall: 60,         // half the side of the walled square
  gateHalf: 7,      // half the width of the south gate
  flatInner: 150,   // ground is perfectly level inside this radius ...
  flatOuter: 210,   // ... and blends back into the wilderness by here
  safe: 150         // no random encounters inside this radius
};

// Where the party appears: on the road outside the south gate, facing it.
export const CITY_START = { x: 0, z: 100 };

// Roads leading out of the gate and to the Training Grounds, as polylines of [x, z] with a width. Used by the city
// builder and drawn on the maps.
const southRoad = [];
for (let z = CITY.wall; z <= 330; z += 4) southRoad.push([z > 170 ? 22 * Math.sin((z - 170) * 0.025) : 0, z]);
// ---- Halas, the snowy northern settlement (after the dwarven town of Halas in Everquest) ---------------------------
// The layout was drawn on a 550 x 434 pixel map (north up); halasPt turns a map pixel into world (x, z). The map's
// bottom edge (the road out of town) faces the city's north wall; HALAS_PLAZA is where the road arrives.
const HALAS_SCALE = 0.45;
export const halasPt = (px, py) => [(px - 275) * HALAS_SCALE, -165 + (py - 395) * HALAS_SCALE];
export const HALAS_PLAZA = halasPt(245, 365);
export const HALAS = { name: 'Halas', labelAt: halasPt(150, 70), snowH: CITY.height, iceDrop: 1.6 };

// The ground is a union of simple shapes (map pixels): [kind, ...args]. halasDist() is the signed distance to it
// (negative on snow-covered land, positive on the frozen water around it).
const HALAS_SHAPES = [
  ['e', 467, 100, 44, 40],                 // island of the Pit of Doom
  ['c', 440, 135, 385, 185, 16],           // its causeway
  ['c', 385, 185, 360, 200, 18],
  ['e', 135, 95, 75, 52],                  // northern island with the round huts
  ['c', 150, 140, 185, 185, 14],
  ['c', 185, 185, 205, 215, 16],
  ['c', 180, 122, 430, 148, 14],           // long causeway along the north of the lake
  ['c', 20, 205, 95, 205, 15],             // shaman wing
  ['e', 30, 207, 26, 16],
  ['r', 155, 255, 105, 70],                // western quarter
  ['r', 262, 330, 40, 30],                 // neck south of the lake
  ['r', 245, 365, 60, 32],                 // south plaza
  ['r', 380, 260, 65, 80],                 // eastern quarter
  ['r', 310, 320, 30, 15]                  // bridge between the quarters
].map(([k, ...a]) => {
  if (k === 'e') { const [cx, cy, rx, ry] = a, [x, z] = halasPt(cx, cy); return { k, x, z, rx: rx * HALAS_SCALE, rz: ry * HALAS_SCALE }; }
  if (k === 'c') { const [x0, y0, x1, y1, r] = a, p = halasPt(x0, y0), q = halasPt(x1, y1); return { k, x0: p[0], z0: p[1], x1: q[0], z1: q[1], r: r * HALAS_SCALE }; }
  const [cx, cy, hx, hy] = a, [x, z] = halasPt(cx, cy);
  return { k, x, z, hx: hx * HALAS_SCALE, hz: hy * HALAS_SCALE };
});

export function halasDist(x, z) {
  if (x < -170 || x > 170 || z > -10 || z < -330) return 999;
  let best = 999;
  for (const s of HALAS_SHAPES) {
    let d;
    if (s.k === 'e') d = (Math.hypot((x - s.x) / s.rx, (z - s.z) / s.rz) - 1) * Math.min(s.rx, s.rz);
    else if (s.k === 'c') {
      const vx = s.x1 - s.x0, vz = s.z1 - s.z0;
      const t = Math.max(0, Math.min(1, ((x - s.x0) * vx + (z - s.z0) * vz) / (vx * vx + vz * vz)));
      d = Math.hypot(x - s.x0 - vx * t, z - s.z0 - vz * t) - s.r;
    } else {
      const qx = Math.abs(x - s.x) - s.hx, qz = Math.abs(z - s.z) - s.hz;
      d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
    }
    if (d < best) best = d;
  }
  return best;
}

const smoothPath = (pts, rounds = 2) => {
  for (let r = 0; r < rounds; r++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      out.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
};

const eastRoad = [[64, 90], [70, 98], [122, 98], [140, 92], [180, 77], [225, 75], [272, 75]];
const northRoad = [[272, 75], [255, 75], [255, 8], [320, 8], [320, -130]];
const sampleRoad = road => road.slice(1).flatMap((b, i) => {
  const a = road[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
  return Array.from({ length: n }, (_, j) => [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]);
}).concat([road[road.length - 1]]);

export const ROADS = [
  { pts: southRoad, width: 7 },
  { pts: [[0, 108], [24, 106], [48, 98], [66, 86], [78, 76], [80, 75]], width: 5 },
  { pts: sampleRoad(eastRoad), width: 6 },
  // from the gate road round the east side of the walls and the lake to Halas (the mountain lies to the west)
  { pts: smoothPath([[48, 98], [70, 86], [92, 60], [106, 20], [106, -30], [96, -80], [70, -118], [30, -150], [HALAS_PLAZA[0] + 12, HALAS_PLAZA[1] + 14], [HALAS_PLAZA[0], HALAS_PLAZA[1] + 2]]), width: 6 },
  { pts: sampleRoad(northRoad), width: 6 }
];

const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
};
export const eastwatchRoadDistance = (x, z) => {
  if (x < 50 || x > 286 || z < 60 || z > 112) return Infinity;
  let distance = Infinity;
  for (let i = 1; i < eastRoad.length; i++) {
    distance = Math.min(distance, segDist(x, z, ...eastRoad[i - 1], ...eastRoad[i]));
  }
  return distance;
};
export const northwatchRoadDistance = (x, z) => {
  if (x < 240 || x > 335 || z < -145 || z > 90) return Infinity;
  let distance = Infinity;
  for (let i = 1; i < northRoad.length; i++) {
    distance = Math.min(distance, segDist(x, z, ...northRoad[i - 1], ...northRoad[i]));
  }
  return distance;
};
export const northeastOfMythgar = (x, z) => x > CITY.x && z < CITY.z && Math.hypot(x - CITY.x, z - CITY.z) >= CITY.safe;
// True when (x, z) lies on a city road or within `pad` of its edge; trees, bushes and grass keep clear of it.
export const onCityRoad = (x, z, pad = 2) => ROADS.some(r => {
  for (let i = 1; i < r.pts.length; i++) {
    if (segDist(x, z, r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1]) < r.width / 2 + pad) return true;
  }
  return false;
});

// The places that can be entered. (x, z) is the spot at the door that triggers the question.
export const PLACES = [
  { id: 'Temple', name: 'the Temple of Chant', x: 0, z: -21, color: '#e8e8f4' },
  { id: 'Tavern', name: "Gilgamesh's Tavern", x: 22, z: 0, color: '#e8a040' },
  { id: 'AdventuresInn', name: "the Adventurer's Inn", x: -13, z: 38, color: '#6ac0f0' },
  { id: 'Shop', name: "Boltac's Trading Post", x: 14, z: 38, color: '#f0d040' },
  { id: 'TrainingGrounds', name: 'the Training Grounds', x: 78, z: 75, color: '#f07060' }
];

// The way down into the Dungeon of Mythgar, just outside the south gate. (x, z) is the spot in front of the opening
// that triggers the question.
export const DUNGEON_ENTRANCE = { id: 'Dungeon', name: 'the Dungeon of Mythgar', x: 45, z: 131, r: 3.5, color: '#c04040', dungeon: true };

// Dragonfly stations: one by the city gate and one in each corner of the known world. The party can fly between
// them for FLY_COST_GP per traveler. (x, z) is the middle of the landing platform; walking onto it asks about flying.
export const FLY_COST_GP = 10;
export const STATIONS = [
  { id: 'Gate', name: 'Mythgar Gate Roost', x: -34, z: 125, r: 5 },
  { id: 'NorthWest', name: 'Stormwatch Roost', x: -900, z: -900, r: 5 },
  { id: 'NorthEast', name: 'Eaglecrest Roost', x: 900, z: -900, r: 5 },
  { id: 'SouthWest', name: 'Mistmere Roost', x: -900, z: 900, r: 5 },
  { id: 'SouthEast', name: 'Dragonspire Roost', x: 900, z: 900, r: 5 }
];

// A stable beside each dragonfly roost where horses are bought for HORSE_COST_GP each. The party rides them
// afterwards. The barn stands 24 units east and 4 north of its roost with its open front turned toward the city
// centre; (x, z) is the spot 8 units in front of that opening, where standing asks about buying horses.
export const HORSE_COST_GP = 10;
export const STABLES = STATIONS.map(s => {
  const bx = s.x + 24, bz = s.z - 4;
  const len = Math.hypot(CITY.x - bx, CITY.z - bz) || 1;
  const fx = (CITY.x - bx) / len, fz = (CITY.z - bz) / len;
  return {
    id: 'Stable-' + s.id,
    name: s.id === 'Gate' ? 'Mythgar Gate Stable' : s.name.replace(' Roost', ' Stable'),
    bx, bz, facing: Math.atan2(fx, fz), x: bx + fx * 8, z: bz + fz * 8, r: 3.5, station: s.id
  };
});
