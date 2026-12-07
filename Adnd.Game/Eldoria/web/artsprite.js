// Monsters without a hand-built 3D model: the artwork from the encounter dialog stands in the world as an upright
// cut-out (paper background and picture frame removed) with an idle animation, so they at least look like their picture.

const LIGHT = 200;   // luminance above which a pixel counts as paper

// Turns the paper background (and a thin picture frame, when there is one) transparent.
function cutOut(img) {
  const maxSide = 512;
  const k = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(2, Math.round(img.width * k)), h = Math.max(2, Math.round(img.height * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  const px = data.data;
  const lum = i => (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11);
  const isLight = i => px[i * 4 + 3] < 10 || lum(i) > LIGHT;
  const outer = new Uint8Array(w * h);
  const flood = (seeds, mark) => {
    const stack = [];
    for (const s of seeds) if (!mark[s] && isLight(s)) { mark[s] = 1; stack.push(s); }
    while (stack.length) {
      const p = stack.pop();
      const x = p % w, y = (p - x) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (!mark[q] && isLight(q)) { mark[q] = 1; stack.push(q); }
      }
    }
  };
  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  flood(border, outer);

  // A thin dark frame close to every edge: remove it and the paper inside it as well.
  const scan = (start, step, limit) => {
    let i = start, n = 0;
    while (n < limit && isLight(i)) { i += step; n++; }
    if (n >= limit) return null;
    let thick = 0;
    while (thick < 12 && !isLight(i)) { i += step; thick++; }
    return thick <= 8 ? { seed: i, thick } : null;
  };
  const mx = Math.floor(w / 2), my = Math.floor(h / 2);
  const sides = [
    scan(my * w, 1, w * 0.1), scan(my * w + w - 1, -1, w * 0.1),
    scan(mx, w, h * 0.1), scan((h - 1) * w + mx, -w, h * 0.1)
  ];
  const mark = new Uint8Array(w * h);
  mark.set(outer);
  if (sides.every(Boolean)) {
    flood(sides.map(s => s.seed), mark);
    // Peel the frame line: dark pixels within a few steps of the outside.
    let ring = [];
    for (let i = 0; i < w * h; i++) if (outer[i]) ring.push(i);
    for (let step = 0; step < 9; step++) {
      const next = [];
      for (const p of ring) {
        const x = p % w, y = (p - x) / w;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (!mark[q]) { mark[q] = 1; next.push(q); }
        }
      }
      ring = next;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (mark[i]) px[i * 4 + 3] = 0;
    else if (lum(i) > 235) px[i * 4 + 3] = 255;   // white inside the figure stays as parchment
  }
  g.putImageData(data, 0, 0);

  // Trim to the visible bounds so the figure stands on y = 0.
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (px[(y * w + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  if (x1 <= x0 || y1 <= y0) return { canvas: c, aspect: w / h };
  const tw = x1 - x0 + 1, th = y1 - y0 + 1;
  const t = document.createElement('canvas');
  t.width = tw; t.height = th;
  t.getContext('2d').drawImage(c, x0, y0, tw, th, 0, 0, tw, th);
  return { canvas: t, aspect: tw / th };
}

// A standing cut-out of the picture. The group faces +z and stands on y = 0, like the other creature builders.
export function buildArtCreature(T, url, spec) {
  const g = new T.Group();
  const height = 2.1 * (spec.size ?? 1);
  const pivot = new T.Group();
  g.add(pivot);
  const shadow = new T.Mesh(new T.CircleGeometry(0.7, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  const plane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ transparent: true, opacity: 0, alphaTest: 0.4, side: T.DoubleSide, roughness: 1, depthWrite: true }));
  plane.visible = false;
  pivot.add(plane);

  const img = new Image();
  img.onload = () => {
    const { canvas, aspect } = cutOut(img);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace ?? tex.colorSpace;
    plane.material.map = tex;
    plane.material.opacity = 1;
    plane.material.needsUpdate = true;
    const wd = Math.min(height * aspect, 3.2 * (spec.size ?? 1));
    plane.position.y = height / 2;
    plane.visible = true;
    shadow.scale.setScalar(Math.max(0.6, wd * 0.5));
    // Inflate the silhouette into a pillow so the figure has volume instead of being a flat card.
    const gw = Math.max(12, Math.min(56, Math.round(56 * Math.min(1, aspect)))), gh = Math.max(12, Math.min(90, Math.round(gw / aspect)));
    const small = document.createElement('canvas');
    small.width = gw; small.height = gh;
    const sg = small.getContext('2d', { willReadFrequently: true });
    sg.drawImage(canvas, 0, 0, gw, gh);
    const a = sg.getImageData(0, 0, gw, gh).data;
    const inside = i => a[i * 4 + 3] > 100;
    const INF = 1e3;
    const d = new Float32Array(gw * gh);
    for (let i = 0; i < d.length; i++) d[i] = inside(i) ? INF : 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {   // chamfer distance, forward pass
      const i = y * gw + x;
      if (x > 0) d[i] = Math.min(d[i], d[i - 1] + 1);
      if (y > 0) d[i] = Math.min(d[i], d[i - gw] + 1);
    }
    for (let y = gh - 1; y >= 0; y--) for (let x = gw - 1; x >= 0; x--) {   // backward pass
      const i = y * gw + x;
      if (x < gw - 1) d[i] = Math.min(d[i], d[i + 1] + 1);
      if (y < gh - 1) d[i] = Math.min(d[i], d[i + gw] + 1);
    }
    const reach = Math.max(3, Math.min(gw, gh) * 0.22);
    const depth = Math.min(0.5, 0.2 * wd + 0.06);
    const geo = new T.PlaneGeometry(1, 1, gw - 1, gh - 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, depth * Math.sqrt(Math.min(1, d[i] / reach)));
    geo.computeVertexNormals();
    plane.geometry.dispose();
    plane.geometry = geo;
    plane.scale.set(wd, height, 1);
    const back = new T.Mesh(geo, plane.material);
    back.scale.set(wd, height, -1);
    back.position.y = height / 2;
    pivot.add(back);
  };
  img.src = url;

  const phase = Math.random() * 6;
  g.userData.tick = t => {
    // Breathing, a slow sway and a small shift from foot to foot.
    pivot.scale.y = 1 + Math.sin(t * 1.8 + phase) * 0.02;
    pivot.scale.x = 1 - Math.sin(t * 1.8 + phase) * 0.008;
    pivot.rotation.z = Math.sin(t * 0.9 + phase) * 0.04;
    pivot.rotation.y = Math.sin(t * 0.6 + phase) * 0.12;
    pivot.position.y = Math.abs(Math.sin(t * 0.9 + phase)) * 0.03;
  };
  return g;
}
