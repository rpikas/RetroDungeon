import { BLOCK, GRID_W, GRID_H, edgeKey } from './dungeongen.js';

export const BLACKBURROW_ENTRANCE = { id: 'blackburrow', name: 'Blackburrow', x: -575, z: 47, r: 5 };

// Traced from the three reference maps in map-pixel coordinates; north is up.
const maps = {
  1: {
    bounds: [180, 150, 500, 365],
    polygons: [
      [[286,161],[360,161],[386,172],[391,190],[391,208],[425,208],[425,228],[391,226],[390,250],
       [421,252],[433,266],[432,275],[419,269],[386,267],[365,275],[349,294],[342,316],[348,344],
       [343,356],[333,358],[314,342],[291,336],[274,341],[268,334],[290,323],[290,315],[270,308],
       [249,296],[241,282],[229,280],[221,290],[220,315],[213,329],[196,329],[195,325],[210,314],
       [218,294],[218,276],[225,266],[241,264],[252,268],[263,264],[259,251],[261,232],[263,215],[274,191]]
    ],
    paths: [
      [[390,215],[432,214],[447,218],[463,225],[487,225],[487,196]],
      [[444,216],[429,197],[426,181],[431,170]],
      [[444,216],[459,196],[463,178],[468,170]],
      [[255,273],[265,277],[263,285],[255,288],[247,281],[248,270],[258,264]],
      [[260,280],[242,273],[226,275],[224,305],[209,325]],
      [[277,220],[310,220]], [[280,231],[312,232]], [[277,339],[295,328]]
    ],
    pit: [337,232,20,30],
    water: [[[263,223],[310,223]]],
    landmarks: [],
    portals: [
      ['everfrost', 482, 212, 'Everfrost', 0, ''],
      ['pit-trap', 258, 276, 'Pit trap to level 2', 2, 'pit-trap'],
      ['level2', 250, 292, 'Ramp down to level 2', 2, 'level1'],
      ['level3', 427, 270, 'Ramp down to level 3', 3, 'level1'],
      ['qeynos', 209, 325, 'Qeynos Hills', 0, '']
    ]
  },
  2: {
    bounds: [180, 40, 530, 390],
    polygons: [
      [[300,122],[320,103],[347,92],[371,68],[384,72],[386,85],[372,100],[352,100],[337,114],
       [348,126],[368,125],[390,102],[410,92],[421,104],[418,143],[414,192],[417,216],[432,224],
       [458,220],[468,203],[480,204],[480,215],[497,207],[506,217],[504,230],[490,236],[467,229],
       [451,236],[448,247],[466,250],[480,263],[504,267],[526,283],[525,300],[512,319],[504,340],
       [493,367],[470,380],[445,381],[418,370],[390,356],[357,340],[326,323],[298,304],[291,291],
       [298,278],[310,269],[303,257],[278,261],[265,254],[262,232],[246,226],[236,215],[235,204],
       [244,185],[250,174],[242,157],[228,150],[223,129],[230,107],[240,91],[248,79],[267,79],
       [276,103],[287,108],[296,100],[299,78],[300,59],[310,45],[323,42],[337,48],[343,65],
       [341,83],[330,101],[318,111]]
    ],
    paths: [
      [[210,132],[209,74],[264,74],[270,101],[282,112],[294,107],[301,82],[307,63],[320,61]],
      [[209,132],[231,132]], [[252,172],[238,207],[255,213],[295,214],[311,220],[311,246],[306,266]],
      [[253,213],[255,238],[243,249],[262,263],[247,275],[233,280],[229,286],[239,290],[260,290],[276,281],[305,280]],
      [[307,277],[340,278],[353,284]],
      [[354,251],[382,251],[405,238],[425,235],[450,237]],
      [[375,278],[390,289],[405,316],[422,339]],
      [[463,258],[464,295],[472,327],[483,357]],
      [[402,246],[404,218],[415,216]], [[370,75],[348,105]], [[480,220],[438,230]]
    ],
    pit: [336,228,19,27],
    water: [[[238,282],[268,282],[300,278],[352,281]]],
    landmarks: [['Snake Pit', 252, 130], ['Snake Ledge', 320, 52], ['Elite Room', 368, 82],
      ['Commander Room', 482, 222], ['Pit landing', 254, 282]],
    portals: [
      ['pit-trap', 255, 282, 'Climb to level 1', 1, 'pit-trap'],
      ['level1', 300, 280, 'Ramp up to level 1', 1, 'level2'],
      ['west', 210, 132, 'Level 3 west', 3, 'west'],
      ['north', 320, 65, 'Level 3 north', 3, 'north'],
      ['south', 381, 280, 'Level 3 south', 3, 'south']
    ]
  },
  3: {
    bounds: [30, 40, 530, 390],
    polygons: [
      [[306,46],[328,47],[342,55],[347,74],[365,71],[381,83],[377,104],[366,124],[360,143],[368,166],
       [377,186],[380,208],[446,210],[452,220],[451,239],[442,250],[399,258],[384,273],[379,300],
       [374,316],[357,324],[338,320],[327,308],[305,309],[280,322],[252,322],[230,318],[199,321],
       [188,342],[170,350],[154,342],[146,329],[126,335],[109,365],[86,376],[57,369],[40,354],
       [37,332],[43,303],[52,277],[62,252],[73,238],[84,234],[85,171],[91,150],[88,128],[93,109],
       [107,100],[120,106],[126,119],[142,122],[145,176],[163,180],[163,112],[172,94],[185,88],
       [202,94],[227,111],[240,124],[240,135],[229,153],[220,179],[223,196],[244,211],[260,228],
       [267,235],[279,220],[287,191],[299,165],[310,145],[310,125],[303,110]]
    ],
    paths: [
      [[105,121],[114,119],[123,125],[123,168],[137,188],[169,188],[176,174],[176,132]],
      [[176,132],[176,109],[185,99],[204,107],[225,123],[227,135],[216,158],[213,205]],
      [[97,174],[98,223],[113,232],[150,239],[211,241],[260,241]],
      [[80,249],[70,284],[62,318],[70,332],[119,332],[169,332],[198,332],[312,332],[317,382],
       [380,382],[425,341],[430,318],[430,270]],
      [[361,214],[393,215],[445,219],[442,236],[398,247],[376,267]],
      [[368,80],[393,89],[420,110],[453,136],[480,157],[504,170]],
      [[430,270],[391,272],[379,293],[376,316],[411,330],[430,320]]
    ],
    pit: [333,234,20,29],
    water: [[[320,70],[345,105],[327,160],[307,220],[302,260],[332,290]],
      [[68,265],[59,300],[57,341],[92,359],[112,344]]],
    landmarks: [['The Bridge', 175, 332]],
    portals: [
      ['level1', 430, 270, 'Ramp up to level 1', 1, 'level3'],
      ['west', 176, 132, 'Level 2 west', 2, 'west'],
      ['north', 320, 62, 'Level 2 north', 2, 'north'],
      ['south', 430, 320, 'Level 2 south', 2, 'south'],
      ['jaggedpine', 214, 214, 'Jaggedpine Forest (unavailable)', 0, null]
    ]
  }
};

function inPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function segmentDistance(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}

export function blackburrowLevel(level) {
  const map = maps[level];
  const [x0, y0, x1, y1] = map.bounds;
  const scale = Math.max(x1 - x0, y1 - y0) / (GRID_W - 2);
  const toCell = (x, y) => [Math.max(1, Math.min(GRID_W - 2, Math.floor((x - x0) / scale) + 1)),
    Math.max(1, Math.min(GRID_H - 2, Math.floor((y - y0) / scale) + 1))];
  const owner = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(-1));
  for (let z = 1; z < GRID_H - 1; z++) for (let x = 1; x < GRID_W - 1; x++) {
    const px = x0 + (x - 0.5) * scale, py = y0 + (z - 0.5) * scale;
    const inPit = ((px - map.pit[0]) / map.pit[2]) ** 2 + ((py - map.pit[1]) / map.pit[3]) ** 2 < 1;
    const onPath = map.paths.some(path => path.slice(1).some((b, i) => segmentDistance(px, py, path[i], b) < scale * 0.9));
    if (!inPit && (onPath || map.polygons.some(p => inPolygon(px, py, p)))) owner[z][x] = -2;
  }
  const portals = map.portals.map(([id, x, y, label, toLevel, toId]) => {
    const [bx, bz] = toCell(x, y);
    owner[bz][bx] = -2;
    return { id, kind: 'portal', label, toLevel, toId, bx, bz, x: (bx + 0.5) * BLOCK,
      z: (bz + 0.5) * BLOCK, ax: (bx + 0.5) * BLOCK, az: (bz + 0.5) * BLOCK, r: 1.8 };
  });
  const landmarks = map.landmarks.map(([label, x, y]) => {
    const [bx, bz] = toCell(x, y);
    return { label, x: (bx + 0.5) * BLOCK, z: (bz + 0.5) * BLOCK };
  });
  const water = [];
  for (let z = 1; z < GRID_H - 1; z++) for (let x = 1; x < GRID_W - 1; x++) {
    if (owner[z][x] === -1) continue;
    const px = x0 + (x - 0.5) * scale, py = y0 + (z - 0.5) * scale;
    if (map.water.some(path => path.slice(1).some((b, i) => segmentDistance(px, py, path[i], b) < scale * 0.55)))
      water.push([x, z]);
  }
  const joined = new Set();
  for (let z = 0; z < GRID_H; z++) for (let x = 0; x < GRID_W; x++) {
    if (owner[z][x] === -1) continue;
    if (owner[z]?.[x + 1] === -2) joined.add(edgeKey(x, z, x + 1, z));
    if (owner[z + 1]?.[x] === -2) joined.add(edgeKey(x, z, x, z + 1));
  }
  const cells = owner.flatMap((row, z) => row.flatMap((v, x) => v === -2 ? [[x, z]] : []));
  const center = cells.reduce((sum, [x, z]) => [sum[0] + x / cells.length, sum[1] + z / cells.length], [0, 0]);
  for (const portal of portals) {
    const directions = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dz]) => owner[portal.bz + dz]?.[portal.bx + dx] === -2);
    directions.sort((a, b) => Math.hypot(portal.bx + a[0] - center[0], portal.bz + a[1] - center[1])
      - Math.hypot(portal.bx + b[0] - center[0], portal.bz + b[1] - center[1]));
    const [dx, dz] = directions[0] ?? [0, -1];
    portal.heading = Math.atan2(-dx, -dz);
  }
  const pit = { x: (1 + (map.pit[0] - x0) / scale) * BLOCK, z: (1 + (map.pit[1] - y0) / scale) * BLOCK,
    rx: map.pit[2] / scale * BLOCK, rz: map.pit[3] / scale * BLOCK };
  return { level, name: 'Blackburrow', owner, rooms: [], joined, doors: new Map(), portals, pit, water, landmarks,
    stairs: { up: null, down: null, elevator: null },
    isOpen: (x, z) => owner[z]?.[x] === -2, roomAt: () => null };
}

export function createBlackburrowEntrance(T, scene, world) {
  const e = BLACKBURROW_ENTRANCE;
  const group = new T.Group();
  group.position.set(e.x, world.heightAt(e.x, e.z), e.z);
  const rock = new T.MeshStandardMaterial({ color: 0x676863, roughness: 1, flatShading: true });
  for (const [x, y, z, sx, sy, sz] of [[-5,3,4,5,5,5],[5,3,4,5,5,5],[0,7,5,6,3,5],[0,10,9,10,5,7]]) {
    const mesh = new T.Mesh(new T.IcosahedronGeometry(1, 1), rock);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); group.add(mesh);
  }
  const opening = new T.Mesh(new T.PlaneGeometry(7, 5), new T.MeshBasicMaterial({ color: 0x080809, side: T.DoubleSide }));
  opening.position.set(0, 2.7, 1); group.add(opening);
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
  const g = canvas.getContext('2d'); g.fillStyle = '#342317'; g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#f1dda9'; g.textAlign = 'center'; g.font = 'bold 56px Georgia'; g.fillText('Blackburrow', 256, 68);
  const sign = new T.Mesh(new T.PlaneGeometry(6, 1.15), new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), side: T.DoubleSide }));
  sign.position.set(0, 6, 0.8); group.add(sign);
  scene.add(group);
  return { group, blockers: [{ x: e.x - 6, z: e.z + 4, r: 4 }, { x: e.x + 6, z: e.z + 4, r: 4 }] };
}
