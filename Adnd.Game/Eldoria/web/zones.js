// The overland world is divided into named zones. Each zone is a rectangle [x0, x1, z0, z1]; the first one that
// contains the point wins, so small zones (Blackburrow, Halas, ...) are listed before the larger ones around them.
export const ZONES = [
  { name: 'Blackburrow', rect: [-640, -510, -20, 110], color: '#ff9a7a', label: false },
  { name: 'Everfrost Peaks', rect: [-700, -280, -300, 60], color: '#bfe0ff' },
  { name: 'Halas', rect: [-200, 200, -360, -140], color: '#d8ecff', label: false },
  { name: 'Mythgar', rect: [-300, 300, -140, 235], color: '#ffe9a8', label: [230, 215] },
  { name: 'Gorge of King Xorbb', rect: [560, 780, 240, 395], color: '#d8c08a', label: false },
  { name: 'Western Karana', rect: [-360, -60, 240, 690], color: '#b8e08a', label: [-210, 520] },
  { name: 'Northern Karana', rect: [-60, 240, 240, 690], color: '#b8e08a', label: [90, 520] },
  { name: 'Eastern Karana', rect: [240, 780, 240, 690], color: '#b8e08a', label: [510, 560] },
  { name: 'Southern Karana', rect: [-360, 780, 690, 1000], color: '#b8e08a', label: [210, 850] },
  { name: 'Qeynos Hills', rect: [-860, -360, 235, 645], color: '#9ad08a', label: [-610, 580] },
  { name: 'North Qeynos', rect: [-860, -360, 645, 1000], color: '#9ad08a', label: [-600, 900] },
  { name: 'Stormwatch Highlands', rect: [-1200, -200, -1200, -300], color: '#c0c8d8' },
  { name: 'Frozen Reach', rect: [-200, 200, -1200, -360], color: '#dfeaf5' },
  { name: 'Eaglecrest Heights', rect: [200, 1200, -1200, -300], color: '#d8b890' },
  { name: 'Mythgar Marches', rect: [-700, 300, -300, 235], color: '#c8d890', label: [-470, 150] },
  { name: 'Eastern Highlands', rect: [300, 1200, -300, 240], color: '#d8b890' },
  { name: 'Westmarch Wilds', rect: [-1200, -700, -300, 235], color: '#a8c890' },
  { name: 'Mistmere Coast', rect: [-1200, -860, 235, 1200], color: '#90c8d8', label: [-990, 700] },
  { name: 'Dragonspire Reach', rect: [780, 1200, 240, 1200], color: '#e0a070', label: [935, 700] },
  { name: 'Southern Marches', rect: [-860, 780, 1000, 1200], color: '#c8b890' }
];
const OUTSIDE = 'Wilds of Eldoria';

const zoneIndex = (x, z) => ZONES.findIndex(({ rect: [x0, x1, z0, z1] }) => x >= x0 && x < x1 && z >= z0 && z < z1);
export const zoneAt = (x, z) => ZONES[zoneIndex(x, z)]?.name ?? OUTSIDE;

// Boundaries and label spots are worked out once on the same grid as the world map (CELL world units per cell).
const CELL = 8, CELLS = 300, HALF = CELLS / 2;
let cached = null;
function build() {
  const grid = new Int16Array(CELLS * CELLS);
  const sums = ZONES.map(() => [0, 0, 0]);
  for (let j = 0; j < CELLS; j++) {
    for (let i = 0; i < CELLS; i++) {
      const zi = zoneIndex((i - HALF) * CELL, (j - HALF) * CELL);
      grid[j * CELLS + i] = zi;
      if (zi >= 0) { sums[zi][0] += i; sums[zi][1] += j; sums[zi][2]++; }
    }
  }
  const edges = [];   // [x1, z1, x2, z2] in world units
  for (let i = 0; i < CELLS - 1; i++) {   // vertical edges between column i and i + 1
    let start = -1;
    for (let j = 0; j <= CELLS; j++) {
      const on = j < CELLS && grid[j * CELLS + i] !== grid[j * CELLS + i + 1];
      if (on && start < 0) start = j;
      if (!on && start >= 0) {
        const x = (i - HALF) * CELL + CELL / 2;
        edges.push([x, (start - HALF) * CELL - CELL / 2, x, (j - HALF) * CELL - CELL / 2]);
        start = -1;
      }
    }
  }
  for (let j = 0; j < CELLS - 1; j++) {   // horizontal edges between row j and j + 1
    let start = -1;
    for (let i = 0; i <= CELLS; i++) {
      const on = i < CELLS && grid[j * CELLS + i] !== grid[(j + 1) * CELLS + i];
      if (on && start < 0) start = i;
      if (!on && start >= 0) {
        const z = (j - HALF) * CELL + CELL / 2;
        edges.push([(start - HALF) * CELL - CELL / 2, z, (i - HALF) * CELL - CELL / 2, z]);
        start = -1;
      }
    }
  }
  const labels = ZONES.map((zn, k) => {
    if (zn.label === false || !sums[k][2]) return null;
    const [x, z] = zn.label ?? [(sums[k][0] / sums[k][2] - HALF) * CELL, (sums[k][1] / sums[k][2] - HALF) * CELL];
    return { name: zn.name, color: zn.color, x, z };
  }).filter(Boolean);
  return { edges, labels };
}
export const zoneMap = () => (cached ??= build());
