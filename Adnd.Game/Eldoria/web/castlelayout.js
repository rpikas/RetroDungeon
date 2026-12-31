export const EASTWATCH = { name: 'Eastwatch Castle', x: 320, z: 75, height: 10, wall: 48 };

export const inEastwatchClearing = (x, z) =>
  Math.hypot(x - EASTWATCH.x, z - EASTWATCH.z) < 73;
