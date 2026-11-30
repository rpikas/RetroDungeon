// Stables: a wooden barn with an open front beside each dragonfly roost. Horses stand in the stalls, there is hay,
// a trough and a name board. Walking up to the front (STABLES x, z) opens the buy-a-horse prompt in main.js.
import { STABLES } from './citylayout.js';
import { createCreature } from './creatures.js';
import { nameBoard } from './station.js';

export function createStables(T, scene, world) {
  const group = new T.Group();
  scene.add(group);
  const wood = new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.95 });
  const darkWood = new T.MeshStandardMaterial({ color: 0x4e3320, roughness: 0.95 });
  const roofMat = new T.MeshStandardMaterial({ color: 0x8a3a24, roughness: 0.9, side: T.DoubleSide });
  const hay = new T.MeshStandardMaterial({ color: 0xd6b85a, roughness: 1 });
  const floorMat = new T.MeshStandardMaterial({ color: 0x9a7e52, roughness: 1 });
  const water = new T.MeshStandardMaterial({ color: 0x3a6f94, roughness: 0.2 });
  const horses = [];

  const box = (w, h, d, mat, x, y, z) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  const stables = STABLES.map((s, n) => {
    const cx = s.bx, cz = s.bz;
    const y = world.heightAt(cx, cz);
    const st = new T.Group();
    st.position.set(cx, y, cz);
    // Local +z is the open front; turn it toward the city.
    st.rotation.y = s.facing;
    st.userData.stableId = s.id;

    const W = 13, D = 8, H = 4;
    st.add(box(W + 1, 0.3, D + 1, floorMat, 0, 0.1, 0));
    st.add(box(W, H, 0.3, wood, 0, H / 2 + 0.2, -D / 2));              // back
    st.add(box(0.3, H, D, wood, -W / 2, H / 2 + 0.2, 0));              // sides
    st.add(box(0.3, H, D, wood, W / 2, H / 2 + 0.2, 0));
    for (const x of [-W / 2, -W / 6, W / 6, W / 2]) st.add(box(0.4, H + 0.6, 0.4, darkWood, x, (H + 0.6) / 2 + 0.2, D / 2));
    st.add(box(W + 0.6, 0.4, 0.4, darkWood, 0, H + 0.2, D / 2));       // front beam

    // Gabled roof.
    const slope = Math.atan2(2, D / 2 + 0.8);
    for (const side of [-1, 1]) {
      const r = new T.Mesh(new T.BoxGeometry(W + 1.2, 0.25, (D / 2 + 0.8) / Math.cos(slope)), roofMat);
      r.position.set(0, H + 1.1, side * (D / 4 + 0.2));
      r.rotation.x = side * slope;
      r.castShadow = true;
      st.add(r);
    }
    // Stalls: three horses with hay and a trough each, plus loose bales and a hitching rail.
    const colors = ['Brown Horse', 'Black Horse', 'White Horse'];
    for (let i = 0; i < 3; i++) {
      const sx = (i - 1) * (W / 3);
      if (i > 0) st.add(box(0.15, 1.6, 4.5, darkWood, sx - W / 6, 1.1, -D / 2 + 2.4));
      const h = createCreature(T, colors[(i + n) % 3]);
      h.scale.setScalar(0.95);
      h.position.set(sx, 0.25, -0.8);
      h.rotation.y = Math.PI + (i - 1) * 0.15;
      st.add(h);
      horses.push({ g: h, phase: i * 1.7 + n });
      st.add(box(1.6, 0.5, 0.8, hay, sx, 0.55, -D / 2 + 0.8));
      const trough = box(1.7, 0.45, 0.6, darkWood, sx + 1.0, 0.5, 1.6);
      st.add(trough);
      const wat = new T.Mesh(new T.PlaneGeometry(1.5, 0.4), water);
      wat.rotation.x = -Math.PI / 2;
      wat.position.set(sx + 1.0, 0.74, 1.6);
      st.add(wat);
    }
    // Loose hay bales outside.
    st.add(box(1.2, 0.8, 0.9, hay, -W / 2 - 1.5, 0.6, D / 2 - 0.5));
    st.add(box(1.2, 0.8, 0.9, hay, -W / 2 - 1.5, 1.4, D / 2 - 0.4));
    // Hitching rail in front.
    st.add(box(4, 0.2, 0.2, darkWood, 0, 1.1, D / 2 + 2.2));
    for (const x of [-2, 2]) st.add(box(0.2, 1.3, 0.2, darkWood, x, 0.75, D / 2 + 2.2));

    const board = nameBoard(T, s.name);
    board.scale.set(11, 2.1, 1);
    board.position.set(0, H + 3.4, 0);
    st.add(board);

    group.add(st);
    return { ...s, y };
  });

  function tick(t) {
    for (const h of horses) {
      h.g.userData.tick?.(t + h.phase);
    }
  }

  function setVisible(on) { group.visible = on; }

  return { group, stables, tick, setVisible };
}
