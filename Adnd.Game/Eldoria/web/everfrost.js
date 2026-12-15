import map from './everfrost-data.js';

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const distance = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, length = dx * dx + dz * dz;
  const t = length < 1e-6 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / length));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
export const everfrostPoint = (px, py) => [
  map.origin[0] + (px - map.anchor[0]) * map.scale,
  map.origin[1] + (py - map.anchor[1]) * map.scale
];
export const everfrostLabel = { name: map.name, pos: everfrostPoint((map.bounds[0] + map.bounds[2]) / 2, map.bounds[1] + 45) };
export const everfrostPaths = map.features.filter(f => f.kind === 'road' || f.kind === 'river')
  .map(f => ({ kind: f.kind, width: f.width * map.scale, pts: f.points.map(p => everfrostPoint(...p)) }));
const features = map.features.filter(f => f.points.length > 1).map(f => {
  const xs = f.points.map(p => p[0]), ys = f.points.map(p => p[1]);
  return { ...f, minX: Math.min(...xs) - f.width, maxX: Math.max(...xs) + f.width,
    minY: Math.min(...ys) - f.width, maxY: Math.max(...ys) + f.width };
});

export function everfrostRegion(x, z) {
  const px = (x - map.origin[0]) / map.scale + map.anchor[0];
  const py = (z - map.origin[1]) / map.scale + map.anchor[1];
  const [x0, y0, x1, y1] = map.bounds;
  const edge = Math.min(px - x0, x1 - px, py - y0, y1 - py) + Math.sin(px * 0.045) * Math.cos(py * 0.04) * 8;
  let region = smooth(0, 55, edge);
  if (region && map.protectedTunnel) {
    const [ax, az, bx, bz, inner, outer] = map.protectedTunnel;
    region *= smooth(inner, outer, distance(x, z, ax, az, bx, bz));
  }
  return region;
}

export function everfrostMasks(x, z) {
  const region = everfrostRegion(x, z);
  if (!region) return { region: 0, ridge: 0, road: 0, river: 0 };
  const px = (x - map.origin[0]) / map.scale + map.anchor[0];
  const py = (z - map.origin[1]) / map.scale + map.anchor[1];
  let ridge = 0, road = 0, river = 0;
  for (const f of features) {
    if (px < f.minX || px > f.maxX || py < f.minY || py > f.maxY) continue;
    let d = Infinity;
    for (let i = 1; i < f.points.length; i++) {
      d = Math.min(d, distance(px, py, ...f.points[i - 1], ...f.points[i]));
    }
    const strength = 1 - smooth(f.width * 0.45, f.width, d);
    if (f.kind === 'ridge') ridge = Math.max(ridge, strength * f.height);
    else if (f.kind === 'road') road = Math.max(road, strength);
    else if (f.kind === 'river') river = Math.max(river, strength);
  }
  return { region, ridge: ridge * (1 - road), road, river: river * (1 - road) };
}

export function everfrostHeight(h, x, z) {
  const m = everfrostMasks(x, z);
  if (!m.region) return h;
  const px = (x - map.origin[0]) / map.scale + map.anchor[0];
  const py = (z - map.origin[1]) / map.scale + map.anchor[1];
  const detail = Math.sin(px * 0.071) * Math.cos(py * 0.063) * 1.4 * (1 - m.road);
  const target = map.baseHeight + m.ridge + detail - m.river * 1.2;
  return h + (target - h) * m.region;
}
