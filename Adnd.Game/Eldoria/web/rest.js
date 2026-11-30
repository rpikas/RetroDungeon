// The camp fire the party rests around: a ring of stones, a few logs, flickering flames, a warm light and the "z"s
// that drift up from the members who are asleep.
export function createRestCamp(T, scene, world) {
  const group = new T.Group();
  group.visible = false;
  scene.add(group);

  const stoneMat = new T.MeshStandardMaterial({ color: 0x7a766c, roughness: 1, flatShading: true });
  const logMat = new T.MeshStandardMaterial({ color: 0x4a3220, roughness: 1 });
  const coalMat = new T.MeshStandardMaterial({ color: 0x401000, emissive: 0xff5010, emissiveIntensity: 1.2 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const s = new T.Mesh(new T.DodecahedronGeometry(0.18 + (i % 3) * 0.03), stoneMat);
    s.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62);
    s.castShadow = true;
    group.add(s);
  }
  for (let i = 0; i < 4; i++) {
    const l = new T.Mesh(new T.CylinderGeometry(0.07, 0.08, 0.8, 7), logMat);
    l.rotation.z = Math.PI / 2 - 0.35;
    l.rotation.order = 'YXZ';
    l.rotation.y = (i / 4) * Math.PI * 2 + 0.4;
    l.position.set(0, 0.2, 0);
    l.castShadow = true;
    group.add(l);
  }
  const coals = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.06, 12), coalMat);
  coals.position.set(0, 0.08, 0);
  group.add(coals);

  const flames = [];
  const flameMats = [0xff3a08, 0xff8a1a, 0xffd040].map(c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false }));
  [[0.38, 1.0, 0], [0.3, 0.8, 1], [0.2, 0.55, 2], [0.26, 0.7, 1]].forEach(([r, h, m], i) => {
    const f = new T.Mesh(new T.ConeGeometry(r, h, 8), flameMats[m]);
    f.position.set(Math.cos(i * 1.9) * 0.14, 0.25 + h / 2, Math.sin(i * 1.9) * 0.14);
    f.userData = { h, base: f.position.y - h / 2, seed: i * 1.7 };
    group.add(f);
    flames.push(f);
  });
  const light = new T.PointLight(0xff8a30, 0, 16, 1.6);
  light.position.set(0, 1.0, 0);
  group.add(light);

  const zTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d');
    c.font = 'bold 48px Georgia, serif';
    c.textAlign = 'center';
    c.fillStyle = '#e8f0ff';
    c.strokeStyle = '#203060';
    c.lineWidth = 4;
    c.strokeText('Z', 32, 50);
    c.fillText('Z', 32, 50);
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })();
  const zs = [];
  for (let i = 0; i < 18; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false }));
    s.visible = false;
    scene.add(s);
    zs.push(s);
  }

  let on = false;
  function start(x, z) {
    group.position.set(x, Math.max(world.heightAt(x, z), world.waterLevel - 0.4), z);
    group.visible = true;
    on = true;
  }
  function stop() {
    group.visible = false;
    light.intensity = 0;
    zs.forEach(s => { s.visible = false; });
    on = false;
  }
  function tick(t, sleepers) {
    if (!on) return;
    flames.forEach(f => {
      const k = 0.8 + Math.sin(t * 9 + f.userData.seed) * 0.15 + Math.sin(t * 23 + f.userData.seed * 3) * 0.08;
      f.scale.set(1 - (k - 0.8) * 0.5, k, 1 - (k - 0.8) * 0.5);
      f.position.y = f.userData.base + f.userData.h * k / 2;
      f.rotation.y = t * 2 + f.userData.seed;
    });
    light.intensity = 9 + Math.sin(t * 11) * 1.5 + Math.sin(t * 27) * 0.8;
    zs.forEach(s => { s.visible = false; });
    sleepers.forEach((fig, i) => {
      for (let j = 0; j < 3; j++) {
        const s = zs[(i * 3 + j) % zs.length];
        const p = ((t * 0.35 + j / 3 + i * 0.27) % 1);
        s.visible = true;
        s.position.set(fig.position.x + p * 0.5, fig.position.y + 0.9 + p * 1.1, fig.position.z + Math.sin(p * 6) * 0.1);
        const size = 0.25 + p * 0.3;
        s.scale.set(size, size, 1);
        s.material.opacity = Math.sin(p * Math.PI);
      }
    });
  }

  return { start, stop, tick };
}
