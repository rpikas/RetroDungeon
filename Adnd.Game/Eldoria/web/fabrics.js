// Photo-style surface painters for clothing, leather, metal, mail and wood. Each paints a 512 px grey-scale
// map (tinted by the material colour) that doubles as the bump map, so thread, pore and grain detail also
// catches the light.

function noiseField(r, N) {
  const g = Float32Array.from({ length: N * N }, r);
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), tx = s(x - x0), ty = s(y - y0);
    const v = (i, j) => g[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
    return (v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx) * (1 - ty) + (v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx) * ty;
  };
}
const fbm = (n, x, y, o = 4) => { let a = 0, amp = 0.5, f = 1; for (let i = 0; i < o; i++) { a += n(x * f, y * f) * amp; amp *= 0.5; f *= 2; } return a; };

function paint(ctx, s, fn) {
  const im = ctx.createImageData(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const v = Math.max(0, Math.min(255, fn(x, y)));
    const k = (y * s + x) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
}

export const realPainters = {
  // Twill weave: diagonal rib, per-thread brightness jitter, slubs and soft mottling.
  cloth(ctx, s, r) {
    const n = noiseField(r, 64);
    const warp = Float32Array.from({ length: s }, () => (r() - 0.5) * 26), weft = Float32Array.from({ length: s }, () => (r() - 0.5) * 26);
    paint(ctx, s, (x, y) => {
      const cell = 4, cx = x % cell, cy = y % cell;
      const over = ((cx + cy) % cell) < 2;                                  // which thread is on top (twill)
      const thread = over ? 20 * (0.6 + 0.4 * Math.cos((cy + 0.5) / cell * Math.PI * 2)) : -4 + 14 * Math.cos((cx + 0.5) / cell * Math.PI * 2) * 0.5;
      const jitter = over ? warp[x] : weft[y];
      const slub = (fbm(n, x / 18, y / 3, 2) - 0.5) * 50 * (n(y / 40, x / 90) > 0.6 ? 1.6 : 0.5);
      const mottle = (fbm(n, x / 55, y / 55, 3) - 0.5) * 60;
      const fuzz = (r() - 0.5) * 14;
      return 196 + thread + jitter + slub + mottle + fuzz;
    });
  },
  // Grained hide: pores, soft folds and scuffed highlights.
  leather(ctx, s, r) {
    const n = noiseField(r, 64), m = noiseField(r, 64);
    paint(ctx, s, (x, y) => {
      const mott = (fbm(n, x / 70, y / 70, 3) - 0.5) * 70;
      const cellN = m(x / 7, y / 7), cellM = m(x / 7 + 31.5, y / 7 + 12.2);
      const pore = Math.min(1, Math.abs(cellN - 0.5) * 3.2 + Math.abs(cellM - 0.5) * 2.4);   // network of fine creases
      const crease = Math.pow(Math.abs(fbm(m, x / 36, y / 120, 3) - 0.5) * 2, 0.6);          // long soft folds
      const scuff = Math.max(0, fbm(n, x / 22 + 9, y / 22, 3) - 0.62) * 140;
      return 150 + mott + pore * 55 - 38 + crease * 36 - 18 + scuff + (r() - 0.5) * 10;
    });
  },
  // Brushed steel with scratches, dents and tarnish.
  metal(ctx, s, r) {
    const n = noiseField(r, 64);
    paint(ctx, s, (x, y) => {
      const brush = (fbm(n, x / 90, y * 1.4, 2) - 0.5) * 46 + (r() - 0.5) * 8;
      const tarnish = (fbm(n, x / 60 + 3, y / 60, 4) - 0.5) * 80;
      const dent = Math.sin(fbm(n, x / 130, y / 130, 2) * 18) * 12;
      return 190 + brush + tarnish + dent;
    });
    ctx.lineWidth = 1;
    for (let i = 0; i < 110; i++) {
      const x = r() * s, y = r() * s, a = (r() - 0.5) * 0.7, len = 20 + r() * 120;
      ctx.strokeStyle = r() < 0.55 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * s, y = r() * s, rad = 10 + r() * 30;
      const g = ctx.createRadialGradient(x - rad * 0.25, y - rad * 0.25, 0, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.6, 'rgba(0,0,0,0.0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
  },
  // Riveted mail: interlocked rings, each lit on one side, with dark gaps between them.
  mail(ctx, s, r) {
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0, 0, s, s);
    const d = 20;
    for (let y = 0; y < s + d; y += d / 2) {
      for (let x = (Math.round(y / (d / 2)) % 2) * (d / 2); x < s + d; x += d) {
        const tone = 0.8 + r() * 0.4;
        const g = ctx.createRadialGradient(x - d * 0.12, y - d * 0.12, d * 0.1, x, y, d * 0.55);
        g.addColorStop(0, `rgba(${Math.floor(120 * tone)},${Math.floor(120 * tone)},${Math.floor(120 * tone)},1)`);
        g.addColorStop(0.62, `rgba(${Math.floor(235 * tone)},${Math.floor(235 * tone)},${Math.floor(235 * tone)},1)`);
        g.addColorStop(0.8, `rgba(${Math.floor(90 * tone)},${Math.floor(90 * tone)},${Math.floor(90 * tone)},1)`);
        g.addColorStop(1, 'rgba(20,20,20,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, d * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(10,10,10,0.9)'; ctx.beginPath(); ctx.arc(x, y, d * 0.12, 0, Math.PI * 2); ctx.fill();
      }
    }
  },
  // Wood with warped growth rings, fine pores and a few knots.
  wood(ctx, s, r) {
    const n = noiseField(r, 64);
    const knots = Array.from({ length: 3 }, () => [r() * s, r() * s, 14 + r() * 20]);
    paint(ctx, s, (x, y) => {
      let wx = x / s * 10 + fbm(n, x / 60, y / 220, 3) * 4;
      for (const [kx, ky, kr] of knots) { const d = Math.hypot(x - kx, (y - ky) * 0.5); if (d < kr * 3) wx += Math.sin(d / kr * Math.PI) * 1.6 * (1 - d / (kr * 3)); }
      const ring = Math.pow(0.5 + 0.5 * Math.sin(wx * Math.PI * 2), 1.7);
      const pores = (n(x / 2, y / 24) > 0.72 ? -26 : 0);
      return 175 + ring * 52 - 30 + pores + (fbm(n, x / 80, y / 40, 3) - 0.5) * 34 + (r() - 0.5) * 10;
    });
  }
};
export const REAL_SIZE = 512;
