import { makeKit } from './gear.js';
import { EASTWATCH } from './castlelayout.js';
import { GLTFLoader } from './lib/GLTFLoader.js';

let gargoyleAsset;
function loadGargoyle() {
  // Locally supplied "Macabre Gargoyle Statue" by UMBRAVISIO, Sketchfab Standard license.
  return gargoyleAsset ??= new GLTFLoader().loadAsync('./models/macabre_gargoyle_statue.glb')
    .catch(error => { console.warn('Eastwatch gargoyle model unavailable:', error); return null; });
}

export function createEastwatch(T, city) {
  const { mat, wood, add } = makeKit(T);
  const stone = mat('stone', 0xaaa79c, { repeat: 5, roughness: 1, bump: 0.35 });
  const trim = mat('stone', 0xc3bbaa, { repeat: 3, roughness: 1, bump: 0.25 });
  const roof = mat('tiles', 0x634b43, { repeat: 4, roughness: 0.95, bump: 0.3 });
  const dark = mat(null, 0x171b1e, { roughness: 1 });
  const iron = mat(null, 0x373a38, { roughness: 0.75, metalness: 0.45 });
  const timber = wood(0x58402f);
  const flag = mat('cloth', 0x8e3932, { repeat: 2, roughness: 1, double: true });
  const group = new T.Group();
  group.position.set(EASTWATCH.x, EASTWATCH.height, EASTWATCH.z);
  group.rotation.y = -Math.PI / 2;
  city.group.add(group);

  const box = (w, h, d, x, y, z, material = stone) =>
    add(group, new T.BoxGeometry(w, h, d), material, x, y, z);
  const cyl = (r, h, x, y, z, material = stone, n = 20) =>
    add(group, new T.CylinderGeometry(r, r, h, n), material, x, y, z);
  const blockRect = (x, z, w, d) => city.addRect(EASTWATCH.x - z, EASTWATCH.z + x, d, w);
  const blockCircle = (x, z, r) => city.addBlocker(EASTWATCH.x - z, EASTWATCH.z + x, r);

  const lineBattlements = (x, z, length, alongX, y) => {
    const count = Math.floor(length / 3.2);
    for (let i = 0; i <= count; i++) {
      const a = -length / 2 + i * length / count;
      box(alongX ? 1.65 : 1.4, 1.8, alongX ? 1.4 : 1.65,
        x + (alongX ? a : 0), y + 0.9, z + (alongX ? 0 : a), trim);
    }
  };
  const roundBattlements = (x, z, r, y, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count;
      const m = box(1.45, 1.65, 1.25, x + Math.cos(a) * r, y + 0.82, z + Math.sin(a) * r, trim);
      m.rotation.y = -a;
    }
  };
  const slit = (x, y, z, rotation = 0) => {
    const m = box(0.65, 2.2, 0.12, x, y, z, dark);
    m.rotation.y = rotation;
  };
  const roundTower = (x, z, r, h, roofed = false) => {
    cyl(r * 1.08, 1.3, x, 0.65, z, trim);
    cyl(r, h, x, h / 2, z);
    cyl(r * 1.04, 0.5, x, h * 0.48, z, trim);
    cyl(r * 1.1, 1.2, x, h + 0.6, z, trim);
    if (roofed) {
      const cone = add(group, new T.ConeGeometry(r * 1.16, r * 1.65, 20), roof, x, h + 1.2 + r * 0.825, z);
      cone.castShadow = true;
      cyl(0.12, 3.2, x, h + r * 1.65 + 2.6, z, iron, 8);
      box(2.4, 1.2, 0.06, x + 1.2, h + r * 1.65 + 3.4, z, flag);
    } else {
      roundBattlements(x, z, r * 0.96, h + 1.2);
    }
    for (const y of [h * 0.35, h * 0.65]) {
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        slit(x + Math.sin(a) * (r + 0.05), y, z + Math.cos(a) * (r + 0.05), a);
      }
    }
    blockCircle(x, z, r);
  };
  const squareTower = (x, z, side, h) => {
    box(side + 0.6, 1.4, side + 0.6, x, 0.7, z, trim);
    box(side, h, side, x, h / 2, z);
    box(side + 1, 1.2, side + 1, x, h + 0.6, z, trim);
    for (const sign of [-1, 1]) for (const offset of [-3, 0, 3]) {
      box(0.7, 0.9, 0.7, x + offset, h - 0.3, z + sign * (side / 2 + 0.25), trim);
      box(0.7, 0.9, 0.7, x + sign * (side / 2 + 0.25), h - 0.3, z + offset, trim);
    }
    for (const sign of [-1, 1]) {
      lineBattlements(x, z + sign * side / 2, side, true, h + 1.2);
      lineBattlements(x + sign * side / 2, z, side, false, h + 1.2);
    }
    for (const y of [h * 0.4, h * 0.7]) {
      slit(x, y, z + side / 2 + 0.07);
      slit(x, y, z - side / 2 - 0.07, Math.PI);
      slit(x + side / 2 + 0.07, y, z, Math.PI / 2);
      slit(x - side / 2 - 0.07, y, z, -Math.PI / 2);
    }
    blockRect(x, z, side, side);
  };

  // Four complete curtain walls and corner towers.
  box(96, 12, 3.5, 0, 6, -48);
  box(3.5, 12, 96, -48, 6, 0);
  box(3.5, 12, 96, 48, 6, 0);
  box(40, 12, 3.5, -28, 6, 48);
  box(40, 12, 3.5, 28, 6, 48);
  box(16, 5, 3.5, 0, 9.5, 48);
  box(16, 0.7, 3.8, 0, 12.35, 48, trim);
  for (const z of [-48, 48]) lineBattlements(0, z, 96, true, 12);
  for (const x of [-48, 48]) lineBattlements(x, 0, 96, false, 12);
  for (const v of [-32, -20, 20, 32]) {
    slit(v, 6, 49.8); slit(v, 6, -49.8, Math.PI);
    slit(49.8, 6, v, Math.PI / 2); slit(-49.8, 6, v, -Math.PI / 2);
  }
  for (const x of [-48, 48]) for (const z of [-48, 48]) squareTower(x, z, 10, 19);
  loadGargoyle().then(model => {
    if (!model) return;
    const bounds = new T.Box3().setFromObject(model.scene);
    const size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3());
    if (!size.y) return;
    const scale = 5.2 / size.y;
    for (const x of [-48, 48]) for (const z of [-48, 48]) {
      const statue = new T.Group();
      statue.name = 'eastwatchGargoyle';
      statue.position.set(x, 20.2, z);
      statue.rotation.y = Math.atan2(-z, x);
      const base = new T.Mesh(new T.BoxGeometry(3.6, 0.3, 3.6), trim);
      base.position.y = 0.15;
      const pillar = new T.Mesh(new T.BoxGeometry(3.1, 2.1, 3.1), stone);
      pillar.position.y = 1.35;
      const cap = new T.Mesh(new T.BoxGeometry(3.8, 0.3, 3.8), trim);
      cap.position.y = 2.55;
      statue.add(base, pillar, cap);
      const figure = model.scene.clone(true);
      figure.scale.setScalar(scale);
      figure.position.set(-center.x * scale, 2.7 - bounds.min.y * scale, -center.z * scale);
      figure.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      for (const piece of [base, pillar, cap]) { piece.castShadow = true; piece.receiveShadow = true; }
      statue.add(figure);
      group.add(statue);
    }
  });
  blockRect(0, -48, 96, 3.5);
  blockRect(-48, 0, 3.5, 96);
  blockRect(48, 0, 3.5, 96);
  blockRect(-28, 48, 40, 3.5);
  blockRect(28, 48, 40, 3.5);
  const gateBlocker = blockRect(0, 48, 16, 3.5);

  // Gatehouse with a portcullis and paired projecting towers.
  const gate = new T.Group();
  group.add(gate);
  gate.add(box(16, 7, 0.4, 0, 3.5, 49.8, dark));
  for (let x = -6.5; x <= 6.5; x += 1.3) gate.add(box(0.16, 7, 0.18, x, 3.5, 50.1, iron));
  for (const y of [1.1, 3.5, 5.9]) gate.add(box(14, 0.18, 0.2, 0, y, 50.2, iron));
  for (const x of [-11, 11]) roundTower(x, 48, 5, 17);
  box(10, 1, 1.5, 0, 11, 50.4, trim);
  box(7, 3, 0.4, 0, 13.2, 50.1, stone);
  for (const x of [-7.3, 7.3]) box(0.7, 8, 0.8, x, 4, 50.2, trim);
  const arch = add(group, new T.TorusGeometry(6.6, 0.48, 8, 24, Math.PI), trim, 0, 6.7, 50.25);
  arch.castShadow = true;
  for (const x of [-6.2, 6.2]) {
    box(0.25, 2.6, 0.25, x, 5, 50.5, iron);
    const flame = new T.Mesh(new T.SphereGeometry(0.28, 8, 6),
      new T.MeshStandardMaterial({ color: 0xffc258, emissive: 0xcc6515, emissiveIntensity: 1.5 }));
    flame.position.set(x, 6.45, 50.5); group.add(flame);
  }

  // Inner keep: a broad square hall and asymmetrical roofed watchtowers.
  box(32, 24, 25, 0, 12, -9);
  blockRect(0, -9, 32, 25);
  for (const x of [-15, 15]) roundTower(x, -10, 5.8, x < 0 ? 34 : 43, true);
  for (const z of [-20, 2]) lineBattlements(0, z, 22, true, 24);
  box(10, 13, 3, 0, 6.5, 5, trim);
  box(5, 8, 0.2, 0, 4, 6.6, dark);
  box(4.4, 7, 0.3, 0, 3.5, 6.8, timber);
  for (const x of [-10, 10]) for (const y of [6, 13, 20]) slit(x, y, 3.6);
  for (const x of [-7, 7]) for (const y of [8, 16]) slit(x, y, -21.6, Math.PI);
  for (const z of [-15, -3]) for (const y of [8, 16]) {
    slit(-16.1, y, z, -Math.PI / 2); slit(16.1, y, z, Math.PI / 2);
  }
  const shape = new T.Shape();
  shape.moveTo(-6, 0); shape.lineTo(6, 0); shape.lineTo(0, 5); shape.closePath();
  add(group, new T.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false }), roof, 0, 13, 3.5);

  // Stable, well and paved approach make the enclosed yard read as a lived-in place.
  for (const x of [-30, 30]) {
    box(11, 7, 15, x, 3.5, 14);
    blockRect(x, 14, 11, 15);
    const gable = new T.Shape();
    gable.moveTo(-6, 0); gable.lineTo(6, 0); gable.lineTo(0, 4); gable.closePath();
    add(group, new T.ExtrudeGeometry(gable, { depth: 16, bevelEnabled: false }), roof, x, 7, 6);
    box(3, 4, 0.15, x, 2, 21.6, timber);
  }
  cyl(2.1, 1.2, -22, 0.6, 28, trim);
  cyl(1.5, 0.1, -22, 1.25, 28, dark);
  for (const x of [-23.8, -20.2]) box(0.25, 3.2, 0.25, x, 2, 28, timber);
  box(4.2, 0.25, 0.3, -22, 3.55, 28, timber);
  blockCircle(-22, 28, 2.1);
  box(7, 0.08, 39, 0, 0.05, 27, trim).receiveShadow = true;
  group.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return {
    group,
    setGateOpen(open) {
      gate.visible = !open;
      gateBlocker.enabled = !open;
    }
  };
}
