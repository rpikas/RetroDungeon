// Dragonfly stations: a stone landing pad with a perched giant dragonfly and a name board, plus the dragonfly model
// that carries the party during a flight.
import { STATIONS } from './citylayout.js';

export function makeDragonfly(T, scale = 1) {
  const g = new T.Group();
  const body = new T.MeshStandardMaterial({ color: 0x1f7a8c, roughness: 0.45, metalness: 0.35 });
  const dark = new T.MeshStandardMaterial({ color: 0x103a46, roughness: 0.6 });
  const eyeMat = new T.MeshStandardMaterial({ color: 0xe8b030, roughness: 0.2, metalness: 0.4, emissive: 0x402800 });
  const wingMat = new T.MeshStandardMaterial({
    color: 0xcfe8f0, transparent: true, opacity: 0.45, roughness: 0.2, side: T.DoubleSide, depthWrite: false
  });

  const thorax = new T.Mesh(new T.SphereGeometry(0.55, 14, 10), body);
  thorax.scale.set(1, 0.9, 1.5);
  thorax.position.set(0, 0, 0);
  const abdomen = new T.Mesh(new T.CylinderGeometry(0.2, 0.1, 3.2, 10), body);
  abdomen.rotation.x = Math.PI / 2;
  abdomen.position.set(0, -0.05, 2.2);
  const head = new T.Mesh(new T.SphereGeometry(0.4, 12, 10), dark);
  head.position.set(0, 0.05, -1.0);
  for (const s of [-1, 1]) {
    const eye = new T.Mesh(new T.SphereGeometry(0.3, 12, 10), eyeMat);
    eye.position.set(s * 0.28, 0.12, -1.15);
    g.add(eye);
  }
  g.add(thorax, abdomen, head);
  // Stripes along the tail.
  for (let i = 0; i < 6; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(0.17 - i * 0.012, 0.035, 6, 12), dark);
    ring.position.set(0, -0.05, 1.0 + i * 0.5);
    g.add(ring);
  }

  // Four wings, each on a pivot at the thorax so they can beat.
  const wingShape = new T.Shape();
  wingShape.moveTo(0, 0); wingShape.quadraticCurveTo(1.6, -0.5, 3.4, -0.15); wingShape.quadraticCurveTo(1.8, 0.45, 0, 0.3); wingShape.closePath();
  const wingGeo = new T.ShapeGeometry(wingShape);
  const wings = [];
  for (const side of [-1, 1]) {
    for (const [z, name] of [[-0.35, 'front'], [0.3, 'back']]) {
      const pivot = new T.Group();
      pivot.position.set(side * 0.3, 0.35, z);
      const w = new T.Mesh(wingGeo, wingMat);
      w.rotation.x = -Math.PI / 2;
      if (side < 0) w.scale.x = -1;
      pivot.add(w);
      pivot.userData = { side, name };
      g.add(pivot);
      wings.push(pivot);
    }
  }
  g.userData.flap = (t, amount = 1) => {
    for (const w of wings) {
      const phase = w.userData.name === 'front' ? 0 : 1.2;
      w.rotation.z = w.userData.side * Math.sin(t * 38 + phase) * 0.45 * amount;
    }
  };
  g.scale.setScalar(scale);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function nameBoard(T, text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(30, 20, 8, 0.85)'; g.fillRect(0, 0, 512, 96);
  g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 90);
  g.fillStyle = '#ffe9a8'; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 50);
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), fog: false, depthWrite: false }));
  sprite.scale.set(16, 3, 1);
  return sprite;
}

export function createStations(T, scene, world) {
  const group = new T.Group();
  scene.add(group);
  const stone = new T.MeshStandardMaterial({ color: 0xb4a888, roughness: 0.95 });
  const post = new T.MeshStandardMaterial({ color: 0x6a4a28, roughness: 0.9 });
  const cloth = new T.MeshStandardMaterial({ color: 0x1f7a8c, roughness: 0.8, side: T.DoubleSide });
  const flies = [];

  const stations = STATIONS.map(s => {
    const y = world.heightAt(s.x, s.z);
    const st = new T.Group();
    st.position.set(s.x, y, s.z);
    st.userData.stationId = s.id;

    const pad = new T.Mesh(new T.CylinderGeometry(8, 8.6, 0.7, 28), stone);
    pad.position.y = 0.25;
    pad.receiveShadow = true;
    st.add(pad);
    const inner = new T.Mesh(new T.CylinderGeometry(5.2, 5.2, 0.76, 28), new T.MeshStandardMaterial({ color: 0x8d8264, roughness: 1 }));
    inner.position.y = 0.27;
    st.add(inner);

    // Ring of posts with a banner on each.
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      const px = Math.cos(a) * 7.2, pz = Math.sin(a) * 7.2;
      const pole = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 5, 8), post);
      pole.position.set(px, 2.9, pz);
      pole.castShadow = true;
      const banner = new T.Mesh(new T.PlaneGeometry(0.9, 2.2), cloth);
      banner.position.set(px + Math.cos(a + Math.PI / 2) * 0.5, 4.3, pz + Math.sin(a + Math.PI / 2) * 0.5);
      banner.rotation.y = -a;
      st.add(pole, banner);
    }

    const fly = makeDragonfly(T, 1.5);
    fly.position.set(0, 1.9, 0);
    fly.rotation.y = Math.PI;
    st.add(fly);
    flies.push(fly);

    const board = nameBoard(T, s.name);
    board.position.set(0, 12, 0);
    st.add(board);

    group.add(st);
    return { ...s, y };
  });

  function tick(t) {
    flies.forEach((f, i) => {
      f.userData.flap(t + i, 0.12);   // a lazy twitch while it waits
      f.position.y = 1.9 + Math.sin(t * 1.5 + i) * 0.04;
    });
  }

  return { group, stations, tick };
}
