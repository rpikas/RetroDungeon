// The tunnel through the great mountain west of Mythgar: it starts in the lake, runs straight west through the rock and
// ends in the snow of Everfrost Peaks. The rock above it is terrain (landmarks.js); this builds the passage itself.
import { TUNNEL, WATER_Y, tunnelFloor, PORCH } from './landmarks.js';
import { signTexture } from './city.js';

function stoneTexture(T, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#6b6f76';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    const v = 80 + Math.floor(Math.random() * 60);
    g.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 18, 5 + Math.random() * 12);
  }
  g.strokeStyle = 'rgba(20,20,26,0.5)';
  for (let y = 0; y < 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

export function createMountain(T, scene) {
  const group = new T.Group();
  scene.add(group);
  const { xEast, xWest, half, roofY, z } = TUNNEL;
  const xEnd = xWest - 3, len = xEast - xEnd, mid = (xEast + xEnd) / 2;
  const wallMat = () => new T.MeshStandardMaterial({ map: stoneTexture(T, len / 8, 2), roughness: 0.95, emissive: 0x2a2620, side: T.DoubleSide });
  const bottom = 6;

  // walls and ceiling
  const wall = (dz) => {
    const m = new T.Mesh(new T.PlaneGeometry(len, roofY - bottom), wallMat());
    m.position.set(mid, (roofY + bottom) / 2, z + dz);
    group.add(m);
  };
  wall(-half); wall(half);
  const ceil = new T.Mesh(new T.PlaneGeometry(len, half * 2).rotateX(Math.PI / 2), wallMat());
  ceil.position.set(mid, roofY, z);
  group.add(ceil);

  // sloping floor: flooded at the lake end, dry above it
  const fg = new T.PlaneGeometry(len, half * 2, 24, 1).rotateX(-Math.PI / 2);
  const p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, tunnelFloor(p.getX(i) + mid));
  fg.computeVertexNormals();
  const floor = new T.Mesh(fg, new T.MeshStandardMaterial({ map: stoneTexture(T, len / 6, 2), roughness: 1, color: 0xb0a898 }));
  floor.position.set(mid, 0, z);
  group.add(floor);

  // water over the flooded part
  let xDry = xEast;
  while (xDry > xWest && tunnelFloor(xDry) < WATER_Y) xDry -= 0.5;
  const water = new T.Mesh(new T.PlaneGeometry(xEast - xDry, half * 2).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0x2a6f9e, transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.2 }));
  water.position.set((xEast + xDry) / 2, WATER_Y, z);
  group.add(water);

  // torches
  const stoneMat = new T.MeshStandardMaterial({ map: stoneTexture(T, 2, 3), roughness: 0.95 });
  const flame = new T.MeshStandardMaterial({ color: 0xffb050, emissive: 0xffa030, emissiveIntensity: 1.4 });
  for (let x = xEast - 14; x > xWest + 6; x -= 22) {
    for (const s of [-1, 1]) {
      const f = new T.Mesh(new T.SphereGeometry(0.3, 8, 6), flame);
      f.position.set(x, Math.max(tunnelFloor(x), WATER_Y) + 3.6, z + s * (half - 0.4));
      group.add(f);
    }
    const l = new T.PointLight(0xffa050, 90, 28, 1.6);
    l.position.set(x, Math.max(tunnelFloor(x), WATER_Y) + 4.2, z);
    group.add(l);
  }

  // portals: pillars and a lintel at the lake mouth and at the Everfrost mouth
  const portal = (x, text, bg) => {
    for (const s of [-1, 1]) {
      const pil = new T.Mesh(new T.BoxGeometry(2.6, roofY - 4, 2.6), stoneMat);
      pil.position.set(x, (roofY - 4) / 2 + 4, z + s * (half + 1.3));
      group.add(pil);
    }
    const lintel = new T.Mesh(new T.BoxGeometry(3, 3, half * 2 + 5.2), stoneMat);
    lintel.position.set(x, roofY + 1.5, z);
    group.add(lintel);
    const s = new T.Mesh(new T.PlaneGeometry(9, 2.2), new T.MeshStandardMaterial({ map: signTexture(T, text, bg, '#e8f0ff'), roughness: 0.7 }));
    s.rotation.y = x > mid ? Math.PI / 2 : -Math.PI / 2;
    s.position.set(x + (x > mid ? 1.6 : -1.6), roofY + 1.5, z);
    group.add(s);
  };
  portal(xEast + 0.5, 'TUNNEL TO EVERFROST PEAKS', '#1c2a3c');
  portal(xWest - 0.5, 'EVERFROST PEAKS', '#1c2a3c');

  // stone roofs close the cuts in the terrain at both mouths
  for (const [x0, x1] of [[xEast - PORCH - 0.5, xEast + 0.5], [xWest - 3.5, xWest + PORCH + 0.5]]) {
    const roof = new T.Mesh(new T.BoxGeometry(x1 - x0, 3, half * 2 + 4.6), stoneMat);
    roof.position.set((x0 + x1) / 2, roofY + 1.55, z);
    group.add(roof);
  }

  // a few frosted boulders flank the Everfrost mouth
  const boulderMat = new T.MeshStandardMaterial({ color: 0xe6eef6, roughness: 0.9 });
  for (let i = 0; i < 9; i++) {
    const r = 1.4 + (i % 3) * 0.8;
    const b = new T.Mesh(new T.DodecahedronGeometry(r, 0), boulderMat);
    b.position.set(xWest - 12 - (i % 4) * 6, 10 + r * 0.4, z + (i % 2 ? 1 : -1) * (10 + i * 1.7));
    group.add(b);
  }

  return { group, dispose() { scene.remove(group); } };
}
