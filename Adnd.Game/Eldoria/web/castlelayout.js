export const EASTWATCH = { name: 'Eastwatch Castle', x: 320, z: 75, height: 10, wall: 48 };
export const NORTHWATCH = { name: 'Northwatch Keep', x: 320, z: -180, height: 10, width: 92, depth: 82 };

export const inEastwatchClearing = (x, z) =>
  Math.hypot(x - EASTWATCH.x, z - EASTWATCH.z) < 73;
export const inNorthwatchClearing = (x, z) =>
  Math.hypot(x - NORTHWATCH.x, z - NORTHWATCH.z) < 73;
