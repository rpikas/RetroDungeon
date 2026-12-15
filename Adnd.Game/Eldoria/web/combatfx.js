// Plays one combat round on the overland: attackers lunge, blows land or miss, spells show their effect.
const STEP_HIT = 1.7;
const STEP_SPELL = 2.8;

export function createCombatFx(THREE, scene, lookup) {
  // lookup.party(i) / lookup.monster(i) return the Object3D standing for that combatant, or null.
  const effects = [];     // short-lived visuals: { obj, update(p), life, age }

  const tmp = new THREE.Vector3();

  function textSprite(text, color) {
    const canvas = document.createElement('canvas');
    const font = 'bold 64px Georgia, serif';
    const ctx = canvas.getContext('2d');
    ctx.font = font;
    const cw = Math.max(256, Math.ceil(ctx.measureText(text).width) + 40);
    canvas.width = cw; canvas.height = 96;
    ctx.font = font;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = '#000';
    ctx.strokeText(text, cw / 2, 50);
    ctx.fillStyle = color;
    ctx.fillText(text, cw / 2, 50);
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(2.6 * cw / 256, 0.98, 1);
    sprite.renderOrder = 10;
    return sprite;
  }

  function add(obj, life, update) {
    scene.add(obj);
    effects.push({ obj, life, age: 0, update });
  }

  function headOf(o) {
    const p = o.getWorldPosition(new THREE.Vector3());
    const box = new THREE.Box3().setFromObject(o);
    p.y = Math.max(p.y + 1, box.max.y + 0.3);
    return p;
  }

  function floatText(o, text, color) {
    const s = textSprite(text, color);
    s.position.copy(headOf(o));
    const y0 = s.position.y;
    add(s, 1.3, p => { s.position.y = y0 + p * 1.6; s.material.opacity = p < 0.7 ? 1 : (1 - p) / 0.3; });
  }

  function sparks(pos, color, count = 14) {
    const geo = new THREE.SphereGeometry(0.07, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true });
    const group = new THREE.Group();
    const vel = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      group.add(m);
      vel.push(new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 3 + 0.5, (Math.random() - 0.5) * 3));
    }
    group.position.copy(pos);
    add(group, 0.6, p => {
      group.children.forEach((m, i) => m.position.set(vel[i].x * p, vel[i].y * p - 4 * p * p, vel[i].z * p));
      mat.opacity = 1 - p;
    });
  }

  function centerOf(side, count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      const o = side === 'p' ? lookup.party(i) : lookup.monster(i);
      if (o && o.visible) list.push(o);
    }
    const c = new THREE.Vector3();
    if (!list.length) return c;
    list.forEach(o => c.add(o.getWorldPosition(tmp)));
    return c.multiplyScalar(1 / list.length);
  }

  function groupInfo(side) {
    const n = side === 'p' ? lookup.partyCount() : lookup.monsterCount();
    const c = centerOf(side, n);
    const other = centerOf(side === 'p' ? 'm' : 'p', side === 'p' ? lookup.monsterCount() : lookup.partyCount());
    const toward = other.clone().sub(c); toward.y = 0;
    if (toward.lengthSq() < 0.01) toward.set(0, 0, 1);
    toward.normalize();
    let width = 3;
    for (let i = 0; i < n; i++) {
      const o = side === 'p' ? lookup.party(i) : lookup.monster(i);
      if (o) width = Math.max(width, o.position.distanceTo(c) * 2 + 2);
    }
    return { center: c, toward, width };
  }

  const flameMat = (hex) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });

  // Soft flame tongue: bright yellow-white core, orange body and red wavering edges, drawn once and shared.
  let flameTex = null;
  function flameTextures() {
    if (flameTex) return flameTex;
    flameTex = [];
    for (let v = 0; v < 4; v++) {
      const cv = document.createElement('canvas');
      cv.width = 128; cv.height = 256;
      const g = cv.getContext('2d');
      const rnd = (a) => (Math.sin(a * 12.9898 + v * 78.233) * 43758.5453) % 1;
      const shape = (scale, lean) => {
        g.beginPath();
        g.moveTo(64, 252);
        for (let y = 252; y >= 8; y -= 6) {
          const t = (252 - y) / 244;
          const half = 56 * scale * Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 - 0.25 * t) + rnd(y) * 3;
          g.lineTo(64 + lean * t * t - half, y);
        }
        for (let y = 8; y <= 252; y += 6) {
          const t = (252 - y) / 244;
          const half = 56 * scale * Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 - 0.25 * t) + rnd(y + 1) * 3;
          g.lineTo(64 + lean * t * t + half, y);
        }
        g.closePath();
      };
      const lean = (v - 1.5) * 10;
      for (const [scale, c0, c1] of [[1, 'rgba(210,40,0,0.0)', 'rgba(220,50,0,0.85)'], [0.72, 'rgba(255,110,10,0.2)', 'rgba(255,130,20,0.95)'], [0.42, 'rgba(255,230,120,0.4)', 'rgba(255,250,200,1)']]) {
        const grad = g.createLinearGradient(0, 8, 0, 252);
        grad.addColorStop(0, c0);
        grad.addColorStop(0.55, c1);
        grad.addColorStop(1, c1);
        g.fillStyle = grad;
        g.filter = 'blur(3px)';
        shape(scale, lean * scale);
        g.fill();
      }
      const t = new THREE.CanvasTexture(cv);
      flameTex.push(t);
    }
    return flameTex;
  }
  let emberTex = null, smokeTex = null;
  function radialTexture(stops) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(([o, c]) => grad.addColorStop(o, c));
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  }
  const emberTexture = () => (emberTex ??= radialTexture([[0, 'rgba(255,240,170,1)'], [0.35, 'rgba(255,150,30,0.8)'], [1, 'rgba(255,60,0,0)']]));
  const smokeTexture = () => (smokeTex ??= radialTexture([[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]));
  // Spells that keep burning for several rounds live here instead of in the short-lived effects list.
  const lingers = new Map();
  function emit(kind, obj, fn) {
    if (!kind) { add(obj, STEP_SPELL, fn); return; }
    scene.add(obj);
    lingers.set(kind, { obj, fn, age: 0, fade: null });
  }

  const spellFx = {
    firewall(info, linger) {
      const g = new THREE.Group();
      const side = new THREE.Vector3(-info.toward.z, 0, info.toward.x);
      const w = info.width + 3, d = 1.4;
      const tongues = [], embers = [], smoke = [];
      // A glowing scorched strip on the ground under the wall.
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, d + 0.8).rotateX(-Math.PI / 2), flameMat(0xff4a08));
      strip.material.opacity = 0.4;
      strip.position.y = 0.05;
      strip.rotation.y = Math.atan2(-side.z, side.x);
      g.add(strip);
      // Camera-facing flame tongues rise from the ground, lick upward, narrow and fade, each on its own cycle.
      const columns = Math.max(12, Math.round(w / 0.5));
      for (let c = 0; c < columns; c++) {
        const u = -w / 2 + (c + Math.random() * 0.8) * (w / columns), v = (Math.random() - 0.5) * d;
        const tall = 0.75 + 0.5 * Math.sin(c * 1.7) * Math.sin(c * 0.6 + 1) + Math.random() * 0.3;
        for (let k = 0; k < 5; k++) {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTextures()[(c + k) % 4], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
          s.userData = { u, v, tall, phase: Math.random(), speed: 0.7 + Math.random() * 0.5, sway: Math.random() * 6, width: 1.0 + Math.random() * 0.6, k };
          g.add(s); tongues.push(s);
        }
      }
      for (let i = 0; i < Math.round(w * 3); i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emberTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        s.userData = { u: (Math.random() - 0.5) * w, v: (Math.random() - 0.5) * d, phase: Math.random(), speed: 0.25 + Math.random() * 0.35, drift: (Math.random() - 0.5) * 2, size: 0.12 + Math.random() * 0.16 };
        g.add(s); embers.push(s);
      }
      for (let i = 0; i < Math.round(w * 0.7); i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexture(), transparent: true, depthWrite: false, color: 0x2a2220 }));
        s.userData = { u: (Math.random() - 0.5) * w, v: (Math.random() - 0.5) * d, phase: Math.random(), speed: 0.12 + Math.random() * 0.1, size: 2 + Math.random() * 1.6 };
        g.add(s); smoke.push(s);
      }
      const lights = [];
      for (let i = 0; i < 3; i++) {
        const l = new THREE.PointLight(0xff6a10, 12, 26);
        l.position.copy(side).multiplyScalar((i - 1) * w * 0.3); l.position.y = 3;
        g.add(l); lights.push(l);
      }
      g.position.copy(info.center);
      const place = (s, u, v, y) => { s.position.copy(side).multiplyScalar(u).addScaledVector(info.toward, v); s.position.y = y; };
      emit(linger, g, p => {
        const grow = Math.min(1, p * 4) * (p > 0.85 ? (1 - p) / 0.15 : 1);
        const now = performance.now() / 1000;
        tongues.forEach(s => {
          const q = s.userData, life = (now * q.speed + q.phase) % 1;
          const rise = Math.pow(life, 0.8) * 3.4 * q.tall;
          // the tongue is widest and brightest low down, then thins and flickers out as it climbs
          const flick = 0.85 + 0.15 * Math.sin(now * 17 + q.sway * 3);
          const wd = q.width * (1 - 0.75 * life) * flick * grow;
          const ht = (1.5 + 2.4 * q.tall) * (1 - 0.35 * life) * flick * grow;
          place(s, q.u + Math.sin(now * 3.2 + q.sway + life * 5) * 0.28 * life, q.v, ht * 0.5 + rise * 0.5);
          s.scale.set(Math.max(0.01, wd), Math.max(0.01, ht), 1);
          s.material.opacity = Math.min(1, Math.sin(Math.PI * Math.min(1, life * 1.05)) * 1.3) * (q.k === 0 ? 0.7 : 0.45) * grow;
          s.material.rotation = Math.sin(now * 2 + q.sway) * 0.08;
        });
        embers.forEach(s => {
          const q = s.userData, life = (now * q.speed + q.phase) % 1;
          place(s, q.u + Math.sin(now * 2 + q.drift * 5) * 0.5 + q.drift * life, q.v, 0.3 + life * 6);
          s.scale.setScalar(q.size * (1 - life * 0.6));
          s.material.opacity = (1 - life) * grow * 0.9;
        });
        smoke.forEach(s => {
          const q = s.userData, life = (now * q.speed + q.phase) % 1;
          place(s, q.u + life * 1.5, q.v, 3.6 + life * 4.5);
          s.scale.setScalar(q.size * (0.6 + life));
          s.material.opacity = Math.sin(Math.PI * life) * 0.28 * grow;
        });
        lights.forEach((l, i) => { l.intensity = 12 * grow * (0.8 + 0.2 * Math.sin(now * 23 + i * 2) * Math.sin(now * 11 + i)); });
      });
    },
    blind(info) {
      // Dark wisps spiral in and settle over the target's eyes; the blindfold itself is kept by the linger code.
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0x1a0830, transparent: true, opacity: 0.9 });
      const wisps = [];
      for (let i = 0; i < 18; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.09 + Math.random() * 0.06, 8, 8), mat);
        m.userData = { a: (i / 18) * Math.PI * 2, r: 1.6 + Math.random() * 0.8, h: 0.4 + Math.random() * 1.4 };
        g.add(m); wisps.push(m);
      }
      const eye = info.center.clone();
      eye.y += info.eyeHeight ?? 1.4;
      g.position.copy(eye);
      const light = new THREE.PointLight(0x6a2aa8, 4, 6);
      g.add(light);
      add(g, 1.3, p => {
        const k = Math.min(1, p / 0.85);
        wisps.forEach(m => {
          const u = m.userData, a = u.a + p * 7, r = u.r * (1 - k);
          m.position.set(Math.cos(a) * r, (u.h - 0.4) * (1 - k), Math.sin(a) * r);
          m.scale.setScalar(1 - 0.5 * k);
        });
        mat.opacity = p < 0.85 ? 0.9 : (1 - p) / 0.15 * 0.9;
        light.intensity = 4 * Math.sin(Math.min(1, p / 0.85) * Math.PI);
      });
    },

    blades(info) {
      const g = new THREE.Group();
      const side = new THREE.Vector3(-info.toward.z, 0, info.toward.x);
      const steel = new THREE.MeshStandardMaterial({ color: 0xeef3f8, metalness: 0.95, roughness: 0.15, emissive: 0x88aaff, emissiveIntensity: 0.6 });
      const w = info.width + 3, depth = info.width * 0.8 + 3;
      const n = Math.max(6, Math.round(w / 1.3));
      const spinners = [];
      for (let i = 0; i < n; i++) {
        const s = new THREE.Group();
        for (let k = 0; k < 4; k++) {
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.1, 4), steel);
          blade.scale.z = 0.18;
          blade.rotation.z = -Math.PI / 2;
          blade.position.x = 0.55;
          const arm = new THREE.Group();
          arm.rotation.y = k * Math.PI / 2;
          arm.add(blade); s.add(arm);
        }
        s.userData.u = (i / (n - 1) - 0.5) * w;
        s.userData.y = 0.7 + (i % 2) * 0.9;
        s.userData.ph = Math.random() * 6;
        g.add(s); spinners.push(s);
      }
      const glow = new THREE.PointLight(0xaaccff, 6, 14);
      glow.position.y = 1.5; g.add(glow);
      g.position.copy(info.center);
      add(g, STEP_SPELL, p => {
        const fade = Math.min(1, p * 6) * (p > 0.9 ? (1 - p) / 0.1 : 1);
        // the row sweeps back and forth through the monsters
        const v = Math.sin(p * Math.PI * 3) * depth * 0.5;
        spinners.forEach(s => {
          s.position.copy(side).multiplyScalar(s.userData.u).addScaledVector(info.toward, v);
          s.position.y = s.userData.y + Math.sin(p * 20 + s.userData.ph) * 0.15;
          s.rotation.y = p * 90 + s.userData.ph;
          s.rotation.x = 0.25 * Math.sin(p * 12 + s.userData.ph);
          s.scale.setScalar(fade);
        });
        glow.intensity = 6 * fade;
        if (Math.random() < 0.5) {
          const pos = info.center.clone().addScaledVector(side, (Math.random() - 0.5) * w).addScaledVector(info.toward, v);
          pos.y = 1.2; sparks(pos, 0xff3030, 6);
        }
      });
    },
    insects(info, linger) {
      // A swarm of tiny flying insects: elongated bodies with two flapping wings, each heading along its flight path.
      const count = 150;
      const bodyGeo = new THREE.SphereGeometry(0.035, 6, 5);
      bodyGeo.scale(0.55, 0.5, 1.5);
      const wingGeo = side => {
        const g = new THREE.PlaneGeometry(0.075, 0.04);
        g.rotateX(-Math.PI / 2);
        g.translate(side * 0.04, 0.02, 0);
        return g;
      };
      const bodyMat = new THREE.MeshBasicMaterial({ color: 0x14100a });
      const wingMat = new THREE.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
      const body = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
      const wingR = new THREE.InstancedMesh(wingGeo(1), wingMat, count);
      const wingL = new THREE.InstancedMesh(wingGeo(-1), wingMat, count);
      const swarm = new THREE.Group();
      [body, wingR, wingL].forEach(m => { m.frustumCulled = false; swarm.add(m); });
      const seed = [];
      for (let i = 0; i < count; i++) seed.push({ a: Math.random() * 6.28, r: Math.random(), y: Math.random(), s: 1.5 + Math.random() * 3, ph: Math.random() * 6, f: 40 + Math.random() * 25 });
      const radius = Math.max(2.5, info.width * 0.55);
      swarm.position.copy(info.center);
      const dummy = new THREE.Object3D();
      const at = (s, t, grow, out) => {
        const a = s.a + t * s.s * 0.5;
        const r = (0.15 + s.r * 0.85) * radius * grow;
        out.set(Math.cos(a) * r + Math.sin(t * s.s * 2.3 + s.ph) * 0.35, 0.4 + s.y * 2.8 + Math.sin(t * s.s * 3 + s.ph) * 0.35, Math.sin(a) * r + Math.cos(t * s.s * 2.1 + s.ph) * 0.35);
      };
      const cur = new THREE.Vector3(), nxt = new THREE.Vector3();
      emit(linger, swarm, p => {
        const t = performance.now() / 1000;
        const grow = Math.min(1, p * 4);
        for (let i = 0; i < count; i++) {
          const s = seed[i];
          at(s, t, grow, cur);
          at(s, t + 0.05, grow, nxt);
          dummy.position.copy(cur);
          dummy.lookAt(nxt);
          dummy.updateMatrix();
          body.setMatrixAt(i, dummy.matrix);
          const flap = Math.sin(t * s.f + s.ph) * 0.9;
          dummy.rotateZ(flap);
          dummy.updateMatrix();
          wingR.setMatrixAt(i, dummy.matrix);
          dummy.rotateZ(-flap * 2);
          dummy.updateMatrix();
          wingL.setMatrixAt(i, dummy.matrix);
        }
        [body, wingR, wingL].forEach(m => { m.instanceMatrix.needsUpdate = true; });
        swarm.visible = p < 0.95;
      });
    },

    cloud(info, hex, linger) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), flameMat(hex));
      m.position.copy(info.center).add(new THREE.Vector3(0, 1.4, 0));
      const light = new THREE.PointLight(hex, 5, 18);
      m.add(light);
      const r = Math.max(2.5, info.width * 0.65);
      emit(linger, m, p => {
        const k = Math.min(1, p * 4) * (p > 0.85 ? (1 - p) / 0.15 : 1);
        m.scale.set(r * k * 1.1, r * k * 0.7, r * k * 1.1);
        m.material.opacity = 0.35 + 0.1 * Math.sin(performance.now() / 300);
        light.intensity = 5 * k;
      });
    },

    // Fireball: a blazing ball with a flaming tail flies from the caster to the target group and explodes there.
    fireball(info) {
      const k = info.k ?? 1;
      const from = (info.from ?? info.center.clone().add(new THREE.Vector3(0, 0, -6))).clone();
      from.y += 1.6;
      const to = info.center.clone(); to.y += 1.2;
      const FLIGHT = 0.9, TRAIL = 14, r = 0.45 + 0.1 * k;
      const g = new THREE.Group();
      const head = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), flameMat(0xff6a1a));
      const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.6, 14, 10), flameMat(0xfff2a0));
      const light = new THREE.PointLight(0xff7a2a, 6, 14);
      head.add(outer, core, light);
      g.add(head);
      const trail = [];
      for (let j = 0; j < TRAIL; j++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 8, 6), flameMat(j < 5 ? 0xff9a2a : 0xe0501a));
        g.add(m); trail.push(m);
      }
      const posAt = f => new THREE.Vector3().lerpVectors(from, to, f).add(new THREE.Vector3(0, Math.sin(f * Math.PI) * 0.9, 0));
      let boom = false;
      add(g, FLIGHT + 0.1, p => {
        const t = p * (FLIGHT + 0.1);
        const f = clamp01(t / FLIGHT);
        const flying = t < FLIGHT;
        head.visible = flying;
        if (flying) {
          head.position.copy(posAt(f));
          const flick = 1 + Math.sin(t * 50) * 0.12;
          outer.scale.setScalar(flick); core.scale.setScalar(2 - flick);
          if (Math.random() < 0.6) sparks(head.position, 0xffa030, 2);
        }
        trail.forEach((m, j) => {
          const tf = clamp01((t - (j + 1) * 0.035) / FLIGHT);
          m.visible = flying && t - (j + 1) * 0.035 > 0;
          if (m.visible) { m.position.copy(posAt(tf)); m.scale.setScalar(1 - j / TRAIL); m.material.opacity = 0.8 * (1 - j / TRAIL); }
        });
        if (t >= FLIGHT && !boom) { boom = true; spellFx.burst(info, 0xff6a1a); }
      });
    },

    // Illusions (Permanent/Spectral/Phantasmal Force): a shimmering phantom dragon swoops in, breathes fire on the
    // enemy group and flies off again.
    dragon(info) {
      const k = info.k ?? 1;
      const LIFE = 3.9;
      const root = new THREE.Group();
      const bodyMat = new THREE.MeshBasicMaterial({ color: 0x8f6cff, transparent: true, opacity: 0.6, depthWrite: false });
      const wingMat = new THREE.MeshBasicMaterial({ color: 0xb59cff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
      const mats = [bodyMat, wingMat];
      const dragon = new THREE.Group();
      const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
        const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); dragon.add(m); return m;
      };
      const sph = new THREE.SphereGeometry(1, 14, 10);
      part(sph, bodyMat, 0, 0, 0, 0.9, 0.8, 2.2);
      part(sph, bodyMat, 0, 0.45, 2.0, 0.45, 0.45, 0.9);
      part(sph, bodyMat, 0, 0.9, 2.8, 0.4, 0.4, 0.7);
      const head = new THREE.Group();
      head.position.set(0, 1.15, 3.5);
      dragon.add(head);
      const skull = new THREE.Mesh(sph, bodyMat); skull.scale.set(0.45, 0.4, 0.75); head.add(skull);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 8), bodyMat); snout.rotation.x = Math.PI / 2; snout.position.z = 0.8; head.add(snout);
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 6), wingMat);
        horn.position.set(s * 0.25, 0.4, -0.3); horn.rotation.x = -1.1; head.add(horn);
        for (const z of [-0.9, 0.9]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.9, 6), bodyMat);
          leg.position.set(s * 0.65, -0.8, z); leg.rotation.x = 0.4; dragon.add(leg);
        }
      }
      const tail = [];
      for (let j = 0; j < 9; j++) {
        const m = new THREE.Mesh(sph, bodyMat);
        m.scale.setScalar(0.62 - j * 0.055);
        dragon.add(m); tail.push(m);
      }
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0.6); wingShape.lineTo(1.6, 0.9); wingShape.lineTo(3.6, 0.5); wingShape.lineTo(3.0, -0.2);
      wingShape.lineTo(2.6, -0.9); wingShape.lineTo(1.6, -0.3); wingShape.lineTo(1.0, -1.3); wingShape.lineTo(0, -0.9);
      const wingGeo = new THREE.ShapeGeometry(wingShape).rotateX(-Math.PI / 2);
      const wings = [-1, 1].map(s => {
        const pivot = new THREE.Group();
        pivot.position.set(s * 0.5, 0.7, 0.4);
        const w = new THREE.Mesh(wingGeo, wingMat); w.scale.x = s * 1.3; w.scale.z = 1.3; pivot.add(w);
        dragon.add(pivot);
        return { pivot, s };
      });
      const dlight = new THREE.PointLight(0xa080ff, 3, 12); dragon.add(dlight);
      dragon.scale.setScalar(0.9 + 0.15 * k);
      root.add(dragon);

      const center = info.center.clone();
      const toward = info.toward.clone();
      const tgt = center.clone().add(new THREE.Vector3(0, 0.8, 0));
      const hover = center.clone().addScaledVector(toward, 5.5).add(new THREE.Vector3(0, 4.2, 0));
      const start = hover.clone().addScaledVector(toward, 18).add(new THREE.Vector3(0, 4, 0));
      const end = center.clone().addScaledVector(toward, -16).add(new THREE.Vector3(0, 10, 0));
      const flatDir = toward.clone().negate(); flatDir.y = 0.05; flatDir.normalize();

      const N = 32;
      const flames = [];
      for (let i = 0; i < N; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), flameMat(i % 3 ? 0xff7a1a : 0xffd060));
        m.visible = false;
        m.userData.off = new THREE.Vector3((Math.random() - 0.5) * 2.2, (Math.random() - 0.3) * 1.6, (Math.random() - 0.5) * 2.2);
        root.add(m); flames.push(m);
      }
      const fireLight = new THREE.PointLight(0xff7a2a, 0, 16);
      fireLight.position.copy(tgt).add(new THREE.Vector3(0, 1.5, 0));
      root.add(fireLight);

      const ease = x => x * x * (3 - 2 * x);
      let burned = false;
      add(root, 3.0, p => {
        const t = p * LIFE;
        const fly = ease(clamp01(t / 1.2));
        const out = ease(clamp01((t - 2.7) / 1.2));
        const w = ease(clamp01((t - 1.0) / 0.4)) * (1 - ease(clamp01((t - 2.6) / 0.3)));
        const pos = t < 2.7 ? start.clone().lerp(hover, fly) : hover.clone().lerp(end, out * out);
        if (t >= 1.2 && t < 2.7) pos.y += Math.sin(t * 3) * 0.2;
        dragon.position.copy(pos);
        const dir = flatDir.clone().lerp(tgt.clone().sub(pos).normalize(), w);
        if (t >= 2.7) dir.lerp(end.clone().sub(hover).normalize(), out);
        dragon.lookAt(pos.clone().add(dir));
        const flap = Math.sin(t * (t < 1.2 || t > 2.7 ? 9 : 5));
        wings.forEach(({ pivot, s }) => { pivot.rotation.z = -s * flap * 0.55; });
        tail.forEach((m, j) => m.position.set(Math.sin(t * 4 - j * 0.7) * 0.08 * j, -0.1 - j * 0.03, -2.0 - j * 0.62));
        head.rotation.x = w * 0.25;
        const fade = clamp01(t / 0.4) * (1 - clamp01((t - 3.5) / 0.4));
        const shimmer = 0.9 + Math.sin(t * 30) * 0.1;
        bodyMat.opacity = 0.6 * fade * shimmer; wingMat.opacity = 0.5 * fade * shimmer;
        dlight.intensity = 3 * fade;
        if (Math.random() < 0.5) sparks(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5), (Math.random() - 0.5) * 3)), 0xc0a8ff, 1);

        const mouth = head.getWorldPosition(new THREE.Vector3());
        const breathing = t > 1.2 && t < 2.6;
        flames.forEach((m, i) => {
          const u = ((t - 1.2) * 1.8 + i / N) % 1;
          m.visible = breathing;
          if (!breathing) return;
          m.position.lerpVectors(mouth, tgt, u).addScaledVector(m.userData.off, u);
          m.scale.setScalar(0.3 + u * 2.6 * (0.8 + 0.2 * k));
          m.material.opacity = 0.9 * (1 - u * 0.7) * w;
        });
        fireLight.intensity = breathing ? 6 * k * w * (0.8 + 0.2 * Math.sin(t * 40)) : 0;
        if (t > 1.5 && !burned) { burned = true; spellFx.burst({ center, width: info.width, k: 0.9 * k }, 0xff6a1a); }
      });
    },

    burst(info, hex) {
      const k = info.k ?? 1;
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), flameMat(hex));
      m.position.copy(info.center).add(new THREE.Vector3(0, 1.2, 0));
      const light = new THREE.PointLight(hex, 8 * k, 20 + 8 * k);
      m.add(light);
      const max = Math.max(2.5, info.width * 0.6) * (0.7 + k * 0.6);
      add(m, 1.4, p => { m.scale.setScalar(0.3 + p * max); m.material.opacity = 0.9 * (1 - p); light.intensity = 8 * k * (1 - p); });
      sparks(m.position, hex, Math.round(24 * k));
    },

    bolt(info, hex) {
      const k = info.k ?? 1;
      const n = Math.max(1, Math.round(k * 1.6));
      for (let b = 0; b < n; b++) {
        const pts = [];
        for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3((Math.random() - 0.5) * 0.8, 14 - i * 1.7, (Math.random() - 0.5) * 0.8));
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: hex }));
        line.position.copy(info.center);
        if (b > 0) line.position.add(new THREE.Vector3((Math.random() - 0.5) * info.width, 0, (Math.random() - 0.5) * info.width));
        const light = new THREE.PointLight(hex, 10 * k, 25);
        light.position.y = 3; line.add(light);
        const delay = b * 0.08;
        add(line, 0.7 + delay, p => { const t = p * (0.7 + delay) - delay; line.visible = t > 0 && Math.floor(t * 20) % 2 === 0; light.intensity = 10 * k * Math.max(0, 1 - t / 0.7); });
        sparks(line.position.clone().add(new THREE.Vector3(0, 0.5, 0)), hex, 16);
      }
    },

    // Call Lightning: a storm cloud gathers overhead and thick forked bolts strike the targets one after another.
    callLightning(info, targets) {
      const k = info.k ?? 1;
      const hex = 0xcfe6ff;
      const spots = (targets && targets.length ? targets : [info.center]).slice(0, 8);
      const cloud = new THREE.Group();
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0x2a2f40, transparent: true, opacity: 0 });
      for (let i = 0; i < 9; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
        puff.position.set((Math.random() - 0.5) * (info.width + 5), 13 + Math.random(), (Math.random() - 0.5) * (info.width + 3));
        puff.scale.set(2 + Math.random() * 1.5, 0.9, 2 + Math.random() * 1.5);
        cloud.add(puff);
      }
      cloud.position.copy(info.center); cloud.position.y = 0;
      const total = 0.5 + spots.length * 0.35 + 0.7;
      add(cloud, total, p => { cloudMat.opacity = 0.85 * Math.min(1, p * total / 0.4, (1 - p) * total / 0.5); });
      const boltMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
      const glowM = () => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
      const seg = (g, a, b, r, mc, mg) => {
        const d = b.clone().sub(a), len = d.length();
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        const core = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), mc);
        const halo = new THREE.Mesh(new THREE.CylinderGeometry(r * 3, r * 3, len, 6), mg);
        for (const m of [core, halo]) { m.position.copy(mid); m.quaternion.copy(q); g.add(m); }
      };
      spots.forEach((pos, n) => {
        const delay = 0.45 + n * 0.35;
        const life = 0.55;
        const g = new THREE.Group();
        const mc = boltMat(), mg = glowM();
        let a = new THREE.Vector3(pos.x + (Math.random() - 0.5) * 2, 13, pos.z + (Math.random() - 0.5) * 2);
        const end = new THREE.Vector3(pos.x, pos.y + 0.2, pos.z);
        const steps = 9;
        for (let i = 1; i <= steps; i++) {
          const f = i / steps;
          const b = i === steps ? end : new THREE.Vector3(end.x + (Math.random() - 0.5) * 1.6 * (1 - f), a.y + (end.y - 13) / steps, end.z + (Math.random() - 0.5) * 1.6 * (1 - f));
          seg(g, a, b, 0.07 * k, mc, mg);
          if (i > 2 && i < steps && Math.random() < 0.5) {
            const br = b.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, -1.8 - Math.random() * 1.5, (Math.random() - 0.5) * 3));
            seg(g, b, br, 0.035 * k, mc, mg);
          }
          a = b;
        }
        const flash = new THREE.PointLight(hex, 0, 30);
        flash.position.set(pos.x, pos.y + 2, pos.z);
        g.add(flash);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.7, 24).rotateX(-Math.PI / 2), glowM());
        ring.position.set(pos.x, 0.05, pos.z); g.add(ring);
        g.visible = false;
        add(g, delay + life, p => {
          const t = p * (delay + life) - delay;
          g.visible = t > 0;
          if (t <= 0) return;
          if (!g.userData.hit) { g.userData.hit = true; sparks(end.clone(), hex, 18); }
          const on = t < 0.35 ? (Math.floor(t * 30) % 3 !== 2 ? 1 : 0.35) : Math.max(0, 1 - (t - 0.35) / 0.2);
          mc.opacity = on; mg.opacity = 0.45 * on;
          flash.intensity = 40 * k * on;
          ring.scale.setScalar(1 + t * 5); ring.material.opacity = 0.6 * Math.max(0, 1 - t / 0.5);
        });
      });
    },

    magic(info, hex) {
      const k = info.k ?? 1;
      const rings = Math.max(1, Math.round(k));
      const max = Math.max(2, info.width * 0.6) * (0.7 + k * 0.5);
      for (let r = 0; r < rings; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06 + 0.02 * k, 8, 40), flameMat(hex));
        ring.rotation.x = Math.PI / 2;
        const y0 = info.center.y + 0.3;
        ring.position.copy(info.center).setY(y0);
        const delay = r * 0.18;
        add(ring, 1.4 + delay, p => { const t = clamp01((p * (1.4 + delay) - delay) / 1.4); ring.visible = t > 0; ring.scale.setScalar(0.3 + t * max); ring.position.y = y0 + t * 2.5; ring.material.opacity = 0.9 * (1 - t); });
      }
      sparks(info.center.clone().add(new THREE.Vector3(0, 0.6, 0)), hex, Math.round(20 * k));
    },

    // Tall tangled briars with long thorns burst out of the ground across the whole area.
    thorns(info) {
      const k = info.k ?? 1;
      const g = new THREE.Group();
      g.position.copy(info.center);
      const side = new THREE.Vector3(-info.toward.z, 0, info.toward.x);
      const w = info.width + 3, d = info.width * 0.8 + 3;
      const vineMat = new THREE.MeshStandardMaterial({ color: 0x2c5a1c, roughness: 0.8, emissive: 0x0c2a08, emissiveIntensity: 0.6 });
      const thornMat = new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.5, emissive: 0x5a4020, emissiveIntensity: 0.5 });
      const thornGeo = new THREE.ConeGeometry(0.07, 0.5, 5);
      const count = Math.min(70, Math.round(w * d * 0.9));
      const vines = [];
      for (let i = 0; i < count; i++) {
        const u = (Math.random() - 0.5) * w, v = (Math.random() - 0.5) * d;
        const h = 2.6 + Math.random() * 2.4 + k * 0.3;
        const pts = [];
        const turns = 1.2 + Math.random(), r0 = 0.25 + Math.random() * 0.25, ph = Math.random() * 6.28;
        for (let s = 0; s <= 10; s++) {
          const f = s / 10;
          pts.push(new THREE.Vector3(Math.cos(ph + f * turns * 6.28) * r0 * (1 - f * 0.5), f * h, Math.sin(ph + f * turns * 6.28) * r0 * (1 - f * 0.5)));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const vine = new THREE.Group();
        vine.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.09, 6, false), vineMat));
        for (let s = 0; s < 14; s++) {
          const f = 0.05 + (s / 14) * 0.95;
          const p = curve.getPoint(f), tan = curve.getTangent(f);
          const th = new THREE.Mesh(thornGeo, thornMat);
          th.position.copy(p);
          const out = new THREE.Vector3(Math.cos(s * 2.4), 0.2, Math.sin(s * 2.4)).normalize();
          th.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
          th.position.addScaledVector(out, 0.2);
          vine.add(th);
        }
        vine.position.copy(side).multiplyScalar(u).addScaledVector(info.toward, v);
        vine.userData.seed = Math.random() * 6; vine.userData.delay = Math.random() * 0.25;
        g.add(vine); vines.push(vine);
      }
      const light = new THREE.PointLight(0x7aff50, 4 * k, 20);
      light.position.y = 2; g.add(light);
      add(g, STEP_SPELL, p => {
        vines.forEach(vn => {
          const grow = ease(clamp01((p - vn.userData.delay) / 0.2)) * (p > 0.88 ? (1 - p) / 0.12 : 1);
          vn.scale.set(grow, Math.max(0.001, grow), grow);
          vn.rotation.z = Math.sin(performance.now() / 400 + vn.userData.seed) * 0.05;
        });
        light.intensity = 4 * k * Math.min(1, p * 5);
      });
      sparks(info.center.clone().add(new THREE.Vector3(0, 0.3, 0)), 0x6aff40, 20);
    },

    // A shower of fireballs over the whole area; bigger spells rain more of them.
    meteors(info) {
      const k = info.k ?? 1;
      const n = Math.round(5 + 7 * k);
      const side = new THREE.Vector3(-info.toward.z, 0, info.toward.x);
      for (let i = 0; i < n; i++) {
        const delay = Math.random() * 1.9;
        const u = (Math.random() - 0.5) * (info.width + 2), v = (Math.random() - 0.5) * (info.width * 0.8 + 2);
        const ground = info.center.clone().addScaledVector(side, u).addScaledVector(info.toward, v);
        const rock = new THREE.Group();
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), flameMat(0xffa020));
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 3.2, 8, 1, true), flameMat(0xff4a10));
        tail.position.y = 1.7;
        rock.add(core, tail);
        const life = delay + 0.55;
        let boom = false;
        add(rock, life, p => {
          const t = p * life - delay;
          rock.visible = t > 0 && t < 0.55;
          const f = clamp01(t / 0.55);
          rock.position.set(ground.x + (1 - f) * 5, ground.y + 0.3 + (1 - f) * 20, ground.z);
          rock.lookAt(ground.x + 5, ground.y + 20, ground.z);
          rock.rotateX(Math.PI / 2);
          if (t >= 0.55 && !boom) { boom = true; spellFx.burst({ center: ground, width: 2.5, k: 0.8 }, 0xff6a1a); }
        });
      }
    },

    // Fire Storm / Ice Storm: a boiling cloud rolls in over the whole group and rains flames or ice and hail on it.
    storm(info, ice) {
      const k = info.k ?? 1;
      const LIFE = 3.4, R = info.width * 0.7 + 3;
      const cloudHex = ice ? 0x8fa8c0 : 0x5a2010, rainHex = ice ? 0xcdf2ff : 0xff6a1a, coreHex = ice ? 0xffffff : 0xffd060;
      const g = new THREE.Group();
      g.position.copy(info.center);
      const cloudMat = new THREE.MeshBasicMaterial({ color: cloudHex, transparent: true, opacity: 0.0, depthWrite: false });
      const puffs = [];
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R;
        m.position.set(Math.cos(a) * r, 11 + Math.random() * 2, Math.sin(a) * r);
        m.userData = { s: 2.6 + Math.random() * 2.2, seed: Math.random() * 6 };
        g.add(m); puffs.push(m);
      }
      const glowMat = flameMat(rainHex);
      const underglow = new THREE.Mesh(new THREE.CircleGeometry(R * 1.1, 24), glowMat);
      underglow.rotation.x = -Math.PI / 2; underglow.position.y = 0.08;
      g.add(underglow);
      const light = new THREE.PointLight(rainHex, 0, R * 3);
      light.position.y = 6; g.add(light);
      const flameGeo = () => {
        const pts = [[0.001, -0.5], [0.26, -0.38], [0.34, -0.1], [0.24, 0.3], [0.12, 0.7], [0.001, 1.25]].map(([r, y]) => new THREE.Vector2(r, y));
        return new THREE.LatheGeometry(pts, 8);
      };
      const rainGeo = ice ? new THREE.ConeGeometry(0.16, 0.9, 5) : flameGeo();
      const rainMat = ice ? new THREE.MeshBasicMaterial({ color: rainHex }) : flameMat(rainHex);
      const coreMat = flameMat(coreHex);
      const drops = [];
      const n = Math.round(70 + 50 * k);
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(rainGeo, i % 4 === 0 && !ice ? coreMat : rainMat);
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R;
        m.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, off: Math.random(), speed: 1.4 + Math.random() * 1.2, spin: Math.random() * 6 };
        g.add(m); drops.push(m);
      }
      // flame tongues licking up from the ground
      const tongues = [];
      if (!ice) for (let i = 0; i < 34; i++) {
        const t = new THREE.Mesh(flameGeo(), flameMat(i % 3 === 0 ? 0xffd060 : i % 3 === 1 ? 0xff7a1a : 0xff4a08));
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R * 0.95;
        t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        t.userData = { s: 0.9 + Math.random() * 1.1, seed: Math.random() * 6, sp: 5 + Math.random() * 5 };
        g.add(t); tongues.push(t);
      }
      let lastSplash = 0;
      add(g, LIFE, p => {
        const fade = clamp01(p / 0.15) * (p > 0.85 ? (1 - p) / 0.15 : 1);
        const now = performance.now() / 1000;
        cloudMat.opacity = 0.75 * fade;
        puffs.forEach(m => {
          const sc = m.userData.s * (1 + 0.12 * Math.sin(now * 2 + m.userData.seed));
          m.scale.set(sc * 1.5, sc * 0.7, sc * 1.5);
        });
        glowMat.opacity = 0.35 * fade * (0.7 + 0.3 * Math.sin(now * 14));
        light.intensity = (ice ? 3 : 6) * k * fade * (0.8 + 0.2 * Math.sin(now * 17));
        drops.forEach(m => {
          const d = m.userData;
          const f = (p * d.speed * 3 + d.off) % 1;
          m.visible = fade > 0.05;
          m.position.set(d.x + (1 - f) * 3, 0.2 + (1 - f) * 11, d.z);
          if (ice) { m.rotation.set(0, 0, 2.6); m.rotation.y = d.spin + now * 4; }
          else m.scale.set(1 + 0.25 * Math.sin(now * 20 + d.spin), 1 + (1 - f) * 1.2, 1 + 0.25 * Math.cos(now * 18 + d.spin));
        });
        tongues.forEach(t => {
          const d = t.userData, w = Math.sin(now * d.sp + d.seed);
          const h = d.s * (1.3 + 0.7 * w) * k ** 0.3;
          t.visible = fade > 0.05;
          t.scale.set(d.s * (1 + 0.3 * Math.cos(now * d.sp * 0.8 + d.seed)), h * fade, d.s);
          t.rotation.z = 0.25 * Math.sin(now * d.sp * 0.6 + d.seed);
          t.position.y = 0.5 * h * fade;
        });
        if (fade > 0.5 && now - lastSplash > 0.12) {
          lastSplash = now;
          const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R * 0.9;
          sparks(info.center.clone().add(new THREE.Vector3(Math.cos(a) * r, 0.3, Math.sin(a) * r)), rainHex, 6);
        }
      });
    },

    // Finger of Death: the caster points a straight arm at one foe; a dark beam stabs from the fingertip to its heart,
    // which pulses, flashes and goes still.
    finger(info) {
      const k = info.k ?? 1;
      const a = info.fingertip, b = info.heart;
      const dir = b.clone().sub(a), len = dir.length();
      dir.normalize();
      const Y = new THREE.Vector3(0, 1, 0);
      const q = new THREE.Quaternion().setFromUnitVectors(Y, dir);
      const addMat = (hex, o = 1) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
      const g = new THREE.Group();
      // a pale pointing finger with a glowing nail, laid along the beam
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), new THREE.MeshStandardMaterial({ color: 0xe8c4a0, roughness: 0.7 }));
      finger.position.copy(a).addScaledVector(dir, -0.04);
      finger.quaternion.copy(q);
      const tipMat = addMat(0xd8a0ff, 0);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), tipMat);
      orb.position.copy(a);
      const orbCore = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), addMat(0xffffff, 0));
      orbCore.position.copy(a);
      // beam: bright core plus a wider violet halo, and a dark sheath so it reads as death rather than light
      const coreMat = addMat(0xffffff, 0), haloMat = addMat(0xa040ff, 0), sheathMat = new THREE.MeshBasicMaterial({ color: 0x120018, transparent: true, opacity: 0, depthWrite: false });
      const mk = (r, mat) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8, 1, true), mat);
        m.quaternion.copy(q); m.position.copy(a).addScaledVector(dir, len / 2); m.scale.y = 0.001; return m;
      };
      const core = mk(0.035, coreMat), halo = mk(0.11, haloMat), sheath = mk(0.17, sheathMat);
      // rings travelling along the beam
      const rings = [];
      const ringMat = addMat(0xe0b0ff, 0);
      for (let i = 0; i < 5; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 20), ringMat);
        r.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
        r.userData.off = i / 5; g.add(r); rings.push(r);
      }
      // the heart: a dark red pulse and a shock ring
      const heartMat = addMat(0xff1030, 0);
      const heart = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), heartMat);
      heart.position.copy(b);
      const shockMat = addMat(0xff60a0, 0);
      const shock = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), shockMat);
      shock.position.copy(b); shock.lookAt(b.clone().add(dir));
      const light = new THREE.PointLight(0xa040ff, 0, 10);
      light.position.copy(b);
      g.add(finger, orb, orbCore, core, halo, sheath, heart, shock, light);
      const LIFE = 2.3, CHARGE = 0.35, BEAM = 0.72;
      let burst = false;
      add(g, LIFE, p => {
        const now = performance.now() / 1000;
        const charge = clamp01(p / CHARGE);
        const fade = p > 0.88 ? (1 - p) / 0.12 : 1;
        // fingertip orb gathers energy
        const os = (0.03 + 0.09 * charge) * (1 + 0.15 * Math.sin(now * 30));
        orb.scale.setScalar(os * (p > BEAM ? 1.3 : 1)); orbCore.scale.setScalar(os * 0.5);
        tipMat.opacity = 0.9 * charge * fade; orbCore.material.opacity = charge * fade;
        // the beam strikes the instant the charge is full
        const strike = clamp01((p - CHARGE) / 0.04);
        const beamOn = p >= CHARGE && p < BEAM;
        const width = (1 + 0.25 * Math.sin(now * 45)) * (p < BEAM ? 1 : Math.max(0, 1 - (p - BEAM) / 0.12));
        for (const [m, o, w] of [[core, coreMat, 1], [halo, haloMat, 1.4], [sheath, sheathMat, 1.8]]) {
          m.scale.set(width * w * (1 + 0.1 * k), strike * len, width * w * (1 + 0.1 * k));
          o.opacity = (o === sheathMat ? 0.55 : 0.9) * (p >= CHARGE && width > 0.02 ? 1 : 0);
        }
        ringMat.opacity = beamOn ? 0.8 : 0;
        rings.forEach(r => {
          const t = (r.userData.off + now * 1.8) % 1;
          r.position.copy(a).addScaledVector(dir, t * len);
          r.scale.setScalar(1.2 - t * 0.7);
          r.visible = beamOn;
        });
        // the heart: hit, two heavy beats, then dark stillness
        if (p >= CHARGE && !burst) { burst = true; sparks(b, 0xc070ff, Math.round(30 * k)); sparks(b, 0xff2050, 20); }
        const h = p - CHARGE;
        if (h > 0) {
          const beat = h < 0.55 ? Math.max(0, Math.sin(h * 26)) : 0;
          heart.scale.setScalar(0.1 + 0.2 * beat + (h < 0.05 ? h * 3 : 0));
          heartMat.opacity = (h < 0.55 ? 0.9 : Math.max(0, 0.9 - (h - 0.55) * 4)) * fade;
          const sh = clamp01(h / 0.3);
          shock.scale.setScalar(0.2 + sh * 1.6 * (0.8 + 0.3 * k));
          shockMat.opacity = (1 - sh) * 0.8;
          light.intensity = (h < 0.5 ? 9 * k * (0.7 + 0.3 * Math.sin(now * 30)) : Math.max(0, 9 * k * (1 - (h - 0.5) * 3))) * fade;
        }
      });
    },

    // Web: a big spider web is thrown from the caster over the whole group, sags over them and sticks them fast.
    web(info) {
      const k = info.k ?? 1;
      const LIFE = 3.2, R = Math.max(2.6, (info.width ?? 4) * 0.55 + 1.4) * (0.9 + 0.1 * k);
      const start = (info.from ?? info.center.clone().add(new THREE.Vector3(0, 0, -6))).clone();
      start.y += 1.6;
      const land = info.center.clone(); land.y += 1.95;
      const hover = info.center.clone(); hover.y += 3.4;
      const dir = hover.clone().sub(start).normalize();
      const mat = new THREE.MeshBasicMaterial({ color: 0xf4f4ee, transparent: true, opacity: 0.0, depthWrite: false });
      const net = new THREE.Group();
      const spokes = 14, SAG = 0.5;   // the web is a shallow dome so it drapes over the group
      const spokeGeo = new THREE.CylinderGeometry(0.022, 0.022, R, 5).rotateZ(Math.PI / 2).translate(R / 2, 0, 0);
      for (let i = 0; i < spokes; i++) {
        const holder = new THREE.Group();
        holder.rotation.y = (i / spokes) * Math.PI * 2;
        const s = new THREE.Mesh(spokeGeo, mat);
        s.rotation.z = -SAG;
        holder.add(s);
        net.add(holder);
      }
      // concentric rings drawn as straight chords between the spokes, like a real orb web
      for (let j = 1; j <= 7; j++) {
        const r = (j / 7) * R * Math.cos(SAG), y = -(j / 7) * R * Math.sin(SAG);
        const chord = new THREE.CylinderGeometry(0.014, 0.014, 2 * r * Math.sin(Math.PI / spokes), 4).rotateZ(Math.PI / 2);
        for (let i = 0; i < spokes; i++) {
          const a = ((i + 0.5) / spokes) * Math.PI * 2;
          const m = new THREE.Mesh(chord, mat);
          m.position.set(Math.cos(a) * r * Math.cos(Math.PI / spokes), y, -Math.sin(a) * r * Math.cos(Math.PI / spokes));
          m.rotation.y = a + Math.PI / 2;
          net.add(m);
        }
      }
      const spin = new THREE.Group();
      spin.add(net);
      const outer = new THREE.Group();
      outer.add(spin);
      outer.position.copy(start);
      // sticky strands hanging from the settled web down to the ground
      const strands = new THREE.Group();
      const strandGeo = new THREE.CylinderGeometry(0.02, 0.012, 1, 4).translate(0, 0.5, 0);
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R * 0.9;
        const m = new THREE.Mesh(strandGeo, mat);
        m.position.set(land.x + Math.cos(a) * r, 0, land.z + Math.sin(a) * r);
        m.scale.y = Math.max(0.3, 1.95 - r * Math.tan(SAG) * 0.95);
        strands.add(m);
      }
      strands.position.y = info.center.y;
      strands.visible = false;
      const g = new THREE.Group();
      g.add(outer, strands);
      const qFly = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const qFlat = new THREE.Quaternion();
      const FLY = 0.32, SETTLE = 0.58;
      add(g, LIFE, p => {
        const fade = p > 0.85 ? (1 - p) / 0.15 : 1;
        mat.opacity = 0.85 * Math.min(1, p / 0.06) * fade;
        if (p < FLY) {
          const u = p / FLY;
          outer.position.lerpVectors(start, hover, u);
          outer.position.y += Math.sin(u * Math.PI) * 1.4;
          outer.quaternion.copy(qFly);
          spin.rotation.y = u * 9;
          spin.scale.setScalar(0.2 + 0.55 * u);
        } else if (p < SETTLE) {
          const u = (p - FLY) / (SETTLE - FLY), e = u * u * (3 - 2 * u);
          outer.position.lerpVectors(hover, land, e);
          outer.quaternion.slerpQuaternions(qFly, qFlat, Math.min(1, e * 1.6));
          spin.rotation.y = 9 + e * 1.5;
          spin.scale.setScalar(0.75 + 0.25 * e);
          strands.visible = e > 0.6;
          strands.scale.y = Math.max(0.01, (e - 0.6) / 0.4);
        } else {
          outer.position.copy(land);
          outer.position.y += Math.sin((p - SETTLE) * 14) * 0.03;
          outer.quaternion.copy(qFlat);
          strands.visible = true;
          strands.scale.y = 1;
        }
      });
    },

    // Magic missiles: glowing darts with fading trails leave the caster's hand, curve in and burst on the target.
    missiles(info, hex) {
      const k = info.k ?? 1;
      const n = info.count ?? Math.max(1, Math.round(k * 2.2));
      const from = (info.from ?? info.center.clone().add(new THREE.Vector3(0, 0, -6))).clone();
      from.y += 1.6;
      const TRAIL = 12, FLIGHT = 1.0;
      for (let i = 0; i < n; i++) {
        const delay = i * 0.3;
        const g = new THREE.Group();
        const glowMat = flameMat(hex);
        const dart = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        dart.scale.set(1, 1, 2.4);
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), glowMat);
        halo.scale.set(1, 1, 1.8);
        const light = new THREE.PointLight(hex, 4, 7);
        const head = new THREE.Group();
        head.add(dart, halo, light);
        g.add(head);
        const trail = [];
        for (let j = 0; j < TRAIL; j++) {
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 5), glowMat);
          g.add(m); trail.push(m);
        }
        const aim = info.targets ? info.targets[i % info.targets.length] : info.center;
        const to = aim.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.1 + Math.random() * 0.4, (Math.random() - 0.5) * 0.5));
        const bend = new THREE.Vector3((Math.random() - 0.5) * 2, 0.5 + Math.random() * 0.7, (Math.random() - 0.5) * 2);
        const posAt = f => new THREE.Vector3().lerpVectors(from, to, f * f * (3 - 2 * f)).addScaledVector(bend, Math.sin(Math.min(1, Math.max(0, f)) * Math.PI) * (1 - f * 0.3));
        const life = delay + FLIGHT + 0.25;
        let hit = false;
        add(g, life, p => {
          const t = p * life - delay;
          const f = clamp01(t / FLIGHT);
          const flying = t > 0 && t < FLIGHT;
          head.visible = flying;
          if (flying) {
            const pos = posAt(f);
            head.position.copy(pos);
            head.lookAt(posAt(Math.min(1, f + 0.03)).add(pos.clone().sub(posAt(Math.max(0, f - 0.03))).multiplyScalar(0.01)));
            glowMat.opacity = 0.75;
          }
          trail.forEach((m, j) => {
            const tf = clamp01((t - (j + 1) * 0.035) / FLIGHT);
            m.visible = flying && t - (j + 1) * 0.035 > 0;
            if (m.visible) { m.position.copy(posAt(tf)); m.scale.setScalar(1 - j / TRAIL); }
          });
          if (t >= FLIGHT && !hit) {
            hit = true;
            sparks(to, hex, 12);
            sparks(to, 0xffffff, 6);
            const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), flameMat(0xf0e0ff));
            flash.position.copy(to);
            add(flash, 0.3, q => { flash.scale.setScalar(0.2 + q * 0.9); flash.material.opacity = 0.9 * (1 - q); });
          }
        });
      }
    },

    // Healing light gathers around the patient; stronger heals give a taller, brighter glow.
    heal(info, hex = 0x7dff9a) {
      const k = info.k ?? 1;
      const g = new THREE.Group();
      g.position.copy(info.center);
      const radius = 0.8 + 0.3 * k;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.9, 3 + 1.2 * k, 20, 1, true), flameMat(hex));
      column.position.y = (3 + 1.2 * k) / 2;
      g.add(column);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, 3 + 1.2 * k, 12, 1, true), flameMat(0xffffff));
      core.position.y = column.position.y;
      g.add(core);
      const rings = [];
      const nr = 2 + Math.round(k);
      for (let i = 0; i < nr; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.15, 0.05 + 0.015 * k, 8, 32), flameMat(hex));
        ring.rotation.x = Math.PI / 2;
        g.add(ring); rings.push(ring);
      }
      const motes = [];
      const mg = new THREE.SphereGeometry(0.07 + 0.02 * k, 6, 6);
      const mm = flameMat(0xeaffd0);
      const nm = Math.round(16 + 14 * k);
      for (let i = 0; i < nm; i++) {
        const m = new THREE.Mesh(mg, mm);
        m.userData = { a: Math.random() * 6.28, r: radius * (0.4 + Math.random() * 0.9), s: 0.6 + Math.random(), o: Math.random() };
        g.add(m); motes.push(m);
      }
      const light = new THREE.PointLight(hex, 7 * k, 12 + 4 * k);
      light.position.y = 1.5; g.add(light);
      const life = 2.2;
      add(g, life, p => {
        const env = Math.min(1, p * 5) * (p > 0.75 ? (1 - p) / 0.25 : 1);
        column.material.opacity = 0.55 * env;
        core.material.opacity = 0.7 * env;
        mm.opacity = env;
        column.scale.set(1 + 0.08 * Math.sin(p * 40), 1, 1 + 0.08 * Math.sin(p * 40));
        light.intensity = 7 * k * env;
        rings.forEach((r, i) => { const t = (p * 1.6 + i / rings.length) % 1; r.position.y = t * (2.6 + k); r.scale.setScalar(1 - 0.35 * t); r.material.opacity = 0.9 * env * (1 - t); });
        motes.forEach(m => {
          const t = (p * m.userData.s * 1.6 + m.userData.o) % 1;
          const a = m.userData.a + p * 5;
          m.position.set(Math.cos(a) * m.userData.r, t * (2.8 + k), Math.sin(a) * m.userData.r);
        });
      });
    },

    // Raise Dead / Resurrection: a ring of golden runes turns over the body while a column of light rises and the
    // body is lifted a little before it settles again.
    resurrect(info, body) {
      const g = new THREE.Group();
      g.position.copy(info.center);
      const gold = 0xffe08a;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 5.5, 24, 1, true), flameMat(gold));
      column.position.y = 2.75;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 5.5, 12, 1, true), flameMat(0xffffff));
      core.position.y = 2.75;
      g.add(column, core);
      const rings = [1.5, 1.05].map(r => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 40), flameMat(gold));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.08;
        g.add(ring);
        return ring;
      });
      const runes = [];
      for (let i = 0; i < 8; i++) {
        const s = glyph(i % 2 ? '\u2726' : '\u2625', '#ffe9a8', 0.55);
        s.userData.a = (i / 8) * Math.PI * 2;
        g.add(s);
        runes.push(s);
      }
      const motes = [];
      const mg = new THREE.SphereGeometry(0.06, 6, 6);
      const mm = flameMat(0xfff4c8);
      for (let i = 0; i < 40; i++) {
        const m = new THREE.Mesh(mg, mm);
        m.userData = { a: Math.random() * 6.28, r: 0.3 + Math.random() * 1.1, s: 0.5 + Math.random(), o: Math.random() };
        g.add(m);
        motes.push(m);
      }
      const light = new THREE.PointLight(gold, 0, 14);
      light.position.y = 1.5;
      g.add(light);
      const baseY = body ? body.position.y : 0;
      add(g, 4.2, p => {
        const env = Math.min(1, p * 6) * (p > 0.8 ? (1 - p) / 0.2 : 1);
        const flash = Math.max(0, 1 - Math.abs(p - 0.55) / 0.08);
        column.material.opacity = (0.45 + 0.4 * flash) * env;
        core.material.opacity = (0.6 + 0.4 * flash) * env;
        mm.opacity = env;
        light.intensity = (6 + 14 * flash) * env;
        rings.forEach((r, i) => { r.material.opacity = 0.9 * env; r.rotation.z = p * (i ? -6 : 5); });
        runes.forEach(s => {
          const a = s.userData.a + p * 3.5;
          s.position.set(Math.cos(a) * 1.5, 0.35 + 0.25 * Math.sin(p * 9 + s.userData.a), Math.sin(a) * 1.5);
          s.material.opacity = env;
        });
        motes.forEach(m => {
          const t = (p * m.userData.s * 1.8 + m.userData.o) % 1;
          const a = m.userData.a + p * 4;
          m.position.set(Math.cos(a) * m.userData.r, t * 4.5, Math.sin(a) * m.userData.r);
        });
        if (body) body.position.y = baseY + 0.9 * Math.sin(clamp01((p - 0.2) / 0.65) * Math.PI);
      });
    }
  };
  const isHealing = name => /cure|heal|restor|regenerat|raise dead|resurrect|revive|refresh/.test(name);

  function playSpell(step) {
    const name = (step.spell || '').toLowerCase();
    const caster = step.fs === 'p' ? lookup.party(step.fi) : lookup.monster(step.fi);
    if (caster) {
      const glow = new THREE.PointLight(0x9fb8ff, 5, 8);
      glow.position.copy(headOf(caster));
      add(glow, 1.0, p => { glow.intensity = 5 * Math.sin(p * Math.PI); });
      floatText(caster, step.spell, '#bcd0ff');
    }
    const info = groupInfo(step.ts);
    const power = step.power ?? 0;
    info.k = power > 0 ? Math.min(2.8, Math.max(0.7, 0.6 + Math.sqrt(power) * 0.25)) : 1;
    if (caster) info.from = caster.getWorldPosition(new THREE.Vector3());
    if (step.ti >= 0) {
      const t = step.ts === 'p' ? lookup.party(step.ti) : lookup.monster(step.ti);
      if (t && !/plague|insect|wall|barrier|storm|cloud|\bweb\b/.test(name)) { info.center = t.getWorldPosition(new THREE.Vector3()); info.width = 2.5; }
    }
    if (/illusion|phantasm|spectral/.test(name)) {
      // Every illusion spell is the same dragon phantom, always aimed at the opposing group.
      const foe = step.fs === 'p' ? 'm' : 'p';
      const dinfo = groupInfo(foe);
      dinfo.k = info.k; dinfo.width = Math.max(dinfo.width, info.width);
      if (caster) dinfo.from = info.from;
      spellFx.dragon(dinfo);
      return;
    }
    if (step.ti >= 0 && step.ts === step.fs) {
      // Spells on an ally: the caster touches the target while the light plays.
      if (/raise dead|resurrect/.test(name)) spellFx.resurrect(info, step.ts === 'p' ? lookup.party(step.ti) : lookup.monster(step.ti));
      else if (isHealing(name)) spellFx.heal(info);
      else if (/invisib/.test(name)) spellFx.heal(info, 0xbfe4ff);
      else spellFx.heal(info, 0xffe58a);
      if (step.heal > 0) { const t = step.ts === 'p' ? lookup.party(step.ti) : lookup.monster(step.ti); if (t) floatText(t, '+' + step.heal, '#8dff9a'); }
      return;
    }
    const lk = lingerKindOf(name);
    if (lk && wanted.has(lk)) { startLinger(lk); return; }
    if (/insect/.test(name)) spellFx.insects(info);
    else if (/wall of fire|fire wall/.test(name)) spellFx.firewall(info);
    else if (/blindness/.test(name)) {
      const t = step.ti >= 0 ? (step.ts === 'p' ? lookup.party(step.ti) : lookup.monster(step.ti)) : null;
      if (t) info.eyeHeight = eyeHeightOf(t).eye;
      spellFx.blind(info);
    }
    else if (/blade barrier/.test(name)) spellFx.blades(info);
    else if (/thorn/.test(name)) spellFx.thorns(info);
    else if (/\bweb\b/.test(name)) spellFx.web(info);
    else if (/finger of death/.test(name) && caster) {
      const t = step.ti >= 0 ? (step.ts === 'p' ? lookup.party(step.ti) : lookup.monster(step.ti)) : null;
      const tp = t ? t.getWorldPosition(new THREE.Vector3()) : info.center.clone();
      const tb = t ? new THREE.Box3().setFromObject(t) : null;
      info.heart = tp.clone(); info.heart.y += tb ? Math.max(0.3, (tb.max.y - tb.min.y) * 0.62) : 1.2;
      const cb = new THREE.Box3().setFromObject(caster);
      const ch = Math.max(0.5, cb.max.y - cb.min.y);
      const fwd = info.heart.clone().sub(info.from); fwd.y = 0; fwd.normalize();
      info.fingertip = info.from.clone().addScaledVector(fwd, 0.55 * ch).add(new THREE.Vector3(0, 0.72 * ch, 0));
      spellFx.finger(info);
    }
    else if (/fire storm|firestorm/.test(name)) spellFx.storm(info, false);
    else if (/ice storm|icestorm/.test(name)) spellFx.storm(info, true);
    else if (/meteor/.test(name)) spellFx.meteors(info);
    else if (/fire ?ball/.test(name)) spellFx.fireball(info);
    else if (/fire|flame|burning|pyro|incendiary/.test(name)) spellFx.burst(info, 0xff6a1a);
    else if (/call lightning/.test(name)) {
      const side = step.ts;
      const n = side === 'p' ? lookup.partyCount() : lookup.monsterCount();
      const spots = [];
      for (let i = 0; i < n; i++) {
        const o = side === 'p' ? lookup.party(i) : lookup.monster(i);
        if (o && o.visible && !o.userData.fxDead) spots.push(o.getWorldPosition(new THREE.Vector3()));
      }
      spellFx.callLightning(info, spots);
    }
    else if (/lightning|shock/.test(name)) spellFx.bolt(info, 0xcfe6ff);
    else if (/ice|cold|frost/.test(name)) spellFx.burst(info, 0x9fe8ff);
    else if (/acid|cloud|death fog|stinking|poison/.test(name)) spellFx.burst(info, 0x8fcf40);
    else if (/missile|orb|arrow/.test(name)) {
      const side = step.ts;
      const spots = (step.missiles || []).map(i => (side === 'p' ? lookup.party(i) : lookup.monster(i)))
        .map(o => (o ? o.getWorldPosition(new THREE.Vector3()) : null));
      info.targets = spots.some(Boolean) ? spots.map(s => s || info.center) : null;
      info.count = Math.max(step.missileCount || 0, spots.length) || null;
      spellFx.missiles(info, 0xc080ff);
    }
    else spellFx.magic(info, 0xc8a0ff);
  }

  const wanted = new Map();       // kind -> monster indices, from the game state
  const pendingKinds = new Set(); // wanted but not yet shown
  let pendingAge = 0;

  function lingerKindOf(name) {
    if (/wall of fire|fire wall/.test(name)) return 'fire';
    if (/summon insect/.test(name)) return 'insects';
    if (/death fog|stinking cloud/.test(name)) return 'fog';
    if (/incendiary cloud/.test(name)) return 'inferno';
    return null;
  }

  function infoForMonsters(indices) {
    const objs = indices.map(i => lookup.monster(i)).filter(o => o && o.visible);
    const c = new THREE.Vector3();
    objs.forEach(o => c.add(o.getWorldPosition(tmp)));
    if (objs.length) c.multiplyScalar(1 / objs.length);
    const party = centerOf('p', lookup.partyCount());
    const toward = party.sub(c); toward.y = 0;
    if (toward.lengthSq() < 0.01) toward.set(0, 0, 1);
    toward.normalize();
    let width = 3;
    objs.forEach(o => { width = Math.max(width, o.position.distanceTo(c) * 2 + 2); });
    return { center: c, toward, width };
  }

  function startLinger(kind) {
    pendingKinds.delete(kind);
    if (lingers.has(kind) || !wanted.has(kind)) return;
    const info = infoForMonsters(wanted.get(kind));
    if (kind === 'fire') spellFx.firewall(info, kind);
    else if (kind === 'insects') spellFx.insects(info, kind);
    else if (kind === 'fog') spellFx.cloud(info, 0x7fcf40, kind);
    else if (kind === 'inferno') spellFx.cloud(info, 0xff6a1a, kind);
  }

  // ---- chest traps: a bolt, a needle, an explosion, gas or a blast from the chest hits the party ----------------------
  function trapFx(kind, idxs, origin) {
    const o0 = new THREE.Vector3(origin.x, origin.y, origin.z);
    const objs = (idxs || []).map(i => lookup.party(i)).filter(Boolean);
    const Y = new THREE.Vector3(0, 1, 0);
    const hitAt = (o, k = 0.55) => { const p = o.getWorldPosition(new THREE.Vector3()); p.y += eyeHeightOf(o).h * k; return p; };
    const flash = (pos, color, I, life) => {
      const l = new THREE.PointLight(color, I, 10);
      l.position.copy(pos);
      add(l, life, p => { l.intensity = I * (1 - p); });
    };
    const ring = (pos, color, life, size, delay = 0) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), glowMat(color, 0.8));
      m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y += 0.05; m.visible = false;
      add(m, life + delay, p => {
        const q = Math.max(0, (p * (life + delay) - delay) / life);
        m.visible = q > 0;
        m.scale.setScalar(0.4 + q * size); m.material.opacity = 0.8 * (1 - q);
      });
    };
    const steel = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: 0.8, roughness: 0.3 });

    // Dungeon floor traps (the sprung square is under the party leader).
    if (kind === 'dart') { o0.x += 3; o0.y -= 0.2; kind = 'needle'; }
    const floorOf = o => { const p = o.getWorldPosition(new THREE.Vector3()); return p; };
    const dust = (pos, n = 14) => {
      for (let i = 0; i < n; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9a9088, transparent: true, opacity: 0, depthWrite: false }));
        const v = new THREE.Vector3((Math.random() - 0.5) * 3, 0.3 + Math.random() * 0.8, (Math.random() - 0.5) * 3);
        s.position.copy(pos);
        add(s, 1.3, p => { s.position.copy(pos).addScaledVector(v, p); s.scale.setScalar(0.5 + p * 1.6); s.material.opacity = 0.45 * Math.sin(Math.min(1, p) * Math.PI); });
      }
    };

    if (kind === 'block') {
      const stone = new THREE.MeshStandardMaterial({ color: 0x77716a, roughness: 1, transparent: true });
      for (const o of objs) {
        const base = floorOf(o);
        const block = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.3), stone.clone());
        const top = base.y + 7, rest = base.y + 0.5;
        block.position.set(base.x, top, base.z);
        add(block, 2.6, p => {
          const t = Math.min(1, p / 0.22);
          block.position.y = top + (rest - top) * t * t;
          block.material.opacity = p < 0.8 ? 1 : (1 - p) / 0.2;
          if (t >= 1 && !block.userData.hit) {
            block.userData.hit = true;
            const at = new THREE.Vector3(base.x, base.y + 0.3, base.z);
            sparks(at, 0xd8d0c0, 22); dust(at, 12); flash(at, 0xffd8a0, 4, 0.5); ring(at, 0xc8c0b0, 0.8, 5);
            floatText(o, 'CRUSHED!', '#ff4a3a');
            for (let i = 0; i < 6; i++) {
              const ch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.2), new THREE.MeshStandardMaterial({ color: 0x77716a, roughness: 1 }));
              const v = new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 4);
              ch.position.copy(at);
              add(ch, 1.2, q => { const s = (q * 1.2); ch.position.set(at.x + v.x * s, Math.max(base.y + 0.1, at.y + v.y * s - 5 * s * s), at.z + v.z * s); ch.rotation.x += 0.2; });
            }
          }
        });
      }
      return;
    }

    if (kind === 'pit' || kind === 'spikes') {
      const floor = new THREE.Vector3(o0.x, o0.y - 0.7, o0.z);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: 0x030303, transparent: true }));
      hole.rotation.x = -Math.PI / 2; hole.position.copy(floor); hole.position.y += 0.06;
      add(hole, 2.6, p => { hole.scale.setScalar(Math.min(1, p / 0.1) + 0.01); hole.material.opacity = p < 0.85 ? 1 : (1 - p) / 0.15; });
      dust(floor, 16); sparks(floor, 0x8a8078, 16);
      const planks = [];
      for (let i = 0; i < 5; i++) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.2), new THREE.MeshStandardMaterial({ color: 0x5a3f26 }));
        const v = new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.5 + Math.random(), (Math.random() - 0.5) * 2.4);
        pl.position.copy(floor); pl.rotation.y = i;
        add(pl, 1.2, p => { const s = p * 1.2; pl.position.set(floor.x + v.x * s, floor.y + v.y * s - 4.5 * s * s + 0.2, floor.z + v.z * s); pl.rotation.x += 0.15; pl.visible = pl.position.y > floor.y - 2; });
      }
      for (const o of objs) {
        const base = floorOf(o);
        if (kind === 'spikes') {
          for (let i = 0; i < 7; i++) {
            const a = i * 0.9, r = i === 0 ? 0 : 0.35;
            const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 1.1, 6), steel);
            sp.position.set(base.x + Math.cos(a) * r, base.y - 0.6, base.z + Math.sin(a) * r);
            add(sp, 2.6, p => { const t = Math.min(1, p / 0.18); sp.position.y = base.y - 0.6 + t * 0.75; if (p > 0.85) sp.visible = false; });
          }
          sparks(new THREE.Vector3(base.x, base.y + 0.6, base.z), 0xff2a2a, 18);
          floatText(o, 'Impaled!', '#ff4a3a');
        } else floatText(o, 'Pit!', '#ffcf6a');
      }
      return;
    }

    if (kind === 'flame') {
      for (const o of objs) {
        const base = floorOf(o);
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 1, 14, 1, true), flameMat(0xff7a1a));
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.3, 1, 10, 1, true), flameMat(0xfff2a0));
        const g = new THREE.Group(); g.add(jet, core); g.position.copy(base);
        add(g, 1.6, p => {
          const h = Math.sin(Math.min(1, p) * Math.PI) * 3.2 + 0.1;
          jet.scale.set(1, h, 1); core.scale.set(1, h * 0.8, 1); jet.position.y = core.position.y = h / 2;
          jet.material.opacity = 0.8 * (1 - p * 0.5); core.material.opacity = 0.9 * (1 - p);
        });
        sparks(base, 0xff7a1a, 18); flash(new THREE.Vector3(base.x, base.y + 1.2, base.z), 0xff7a30, 5, 1.0);
        floatText(o, 'Burned!', '#ff8a3a');
      }
      return;
    }

    if (kind === 'crossbow' || kind === 'needle') {
      const crossbow = kind === 'crossbow';
      for (const o of objs) {
        const to = hitAt(o, crossbow ? 0.6 : 0.42);
        const dir = to.clone().sub(o0).normalize();
        const bolt = new THREE.Group();
        const len = crossbow ? 0.8 : 0.28;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(crossbow ? 0.025 : 0.012, crossbow ? 0.025 : 0.012, len, 6), crossbow ? new THREE.MeshStandardMaterial({ color: 0x6b4a2a }) : steel);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(crossbow ? 0.055 : 0.02, crossbow ? 0.2 : 0.08, 6), crossbow ? steel : new THREE.MeshBasicMaterial({ color: 0x7dff3a }));
        tip.position.y = len / 2 + 0.05;
        bolt.add(shaft, tip);
        if (crossbow) for (const r of [0, Math.PI / 2]) {
          const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.01), new THREE.MeshStandardMaterial({ color: 0xd8d0c0 }));
          f.position.y = -len / 2 + 0.1; f.rotation.y = r; bolt.add(f);
        }
        bolt.quaternion.setFromUnitVectors(Y, dir);
        bolt.position.copy(o0);
        let landed = false;
        const lift = crossbow ? 0 : 0.3;
        add(bolt, crossbow ? 2.0 : 2.0, p => {
          const t = Math.min(1, p / (crossbow ? 0.14 : 0.2));
          bolt.position.lerpVectors(o0, to, t).addScaledVector(dir, -(len / 2 + 0.05) * t);
          bolt.position.y += Math.sin(t * Math.PI) * lift;
          if (t >= 1 && !landed) {
            landed = true;
            if (crossbow) { sparks(to, 0xff3030, 14); flash(to, 0xff5040, 3, 0.4); floatText(o, 'BOLT!', '#ff4a3a'); }
            else {
              sparks(to, 0x7dff3a, 12); flash(to, 0x7dff3a, 2.5, 0.6); floatText(o, 'Poisoned!', '#8dff5a');
              const head = hitAt(o, 0.9);
              const puff = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0x66d640, transparent: true, opacity: 0.4, depthWrite: false }));
              puff.position.copy(head);
              add(puff, 1.2, q => { puff.scale.setScalar(0.4 + q * 0.9); puff.material.opacity = 0.4 * (1 - q); });
            }
          }
        });
      }
      return;
    }

    if (kind === 'explosion') {
      const g = new THREE.Group();
      const fire = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), flameMat(0xff7a1a));
      const core = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), flameMat(0xfff2a0));
      g.add(fire, core);
      const smoke = [];
      for (let i = 0; i < 7; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3a3532, transparent: true, opacity: 0, depthWrite: false }));
        s.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.8 + Math.random() * 1.4, (Math.random() - 0.5) * 2.4);
        smoke.push(s); g.add(s);
      }
      g.position.copy(o0);
      add(g, 1.6, p => {
        const e = 1 - Math.pow(1 - p, 3);
        fire.scale.setScalar(0.3 + e * 2.8); fire.material.opacity = 0.9 * (1 - p);
        core.scale.setScalar(0.2 + e * 1.6); core.material.opacity = 1 - p * p;
        smoke.forEach(s => { s.position.copy(s.userData.v).multiplyScalar(p * 1.6); s.scale.setScalar(0.5 + p * 1.8); s.material.opacity = Math.sin(Math.min(1, p) * Math.PI) * 0.5; });
      });
      sparks(o0, 0xffa030, 30); sparks(o0, 0xffe070, 20);
      flash(o0, 0xffa040, 8, 0.9);
      ring(o0, 0xffc060, 0.9, 8);
      for (const o of objs) { const p = hitAt(o); sparks(p, 0xff5020, 12); flash(p, 0xff6a30, 2, 0.5); }
      return;
    }

    if (kind === 'gas') {
      const puffs = [];
      for (let i = 0; i < 12; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 9), new THREE.MeshBasicMaterial({ color: 0x7fdc4a, transparent: true, opacity: 0, depthWrite: false }));
        s.userData.v = new THREE.Vector3((Math.random() - 0.5) * 3.2, 0.2 + Math.random() * 0.9, (Math.random() - 0.5) * 3.2);
        s.position.copy(o0); puffs.push(s);
      }
      const g = new THREE.Group(); puffs.forEach(s => g.add(s));
      g.position.set(0, 0, 0);
      add(g, 2.2, p => puffs.forEach(s => {
        s.position.copy(o0).addScaledVector(s.userData.v, p * 1.4);
        s.scale.setScalar(0.5 + p * 2.2);
        s.material.opacity = 0.42 * Math.sin(Math.min(1, p) * Math.PI);
      }));
      for (const o of objs) {
        const head = hitAt(o, 0.85);
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshBasicMaterial({ color: 0x66d640, transparent: true, opacity: 0, depthWrite: false }));
        c.position.copy(head);
        add(c, 2.0, p => { c.scale.setScalar(0.6 + p * 0.7); c.material.opacity = 0.38 * Math.sin(Math.min(1, p) * Math.PI); });
        floatText(o, 'Gas!', '#8dff5a');
      }
      return;
    }

    if (kind === 'mage' || kind === 'priest') {
      const color = kind === 'mage' ? 0x9a6bff : 0xffe27a;
      sparks(o0, color, 18); flash(o0, color, 5, 0.9); ring(o0, color, 0.8, 5);
      for (const o of objs) {
        const to = hitAt(o, 0.6);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), glowMat(color, 0.9));
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), glowMat(0xffffff, 1));
        const g = new THREE.Group(); g.add(beam, core);
        const dir = to.clone().sub(o0); const len = dir.length();
        g.position.copy(o0).addScaledVector(dir, 0.5);
        g.quaternion.setFromUnitVectors(Y, dir.normalize());
        g.scale.y = len;
        add(g, 0.9, p => {
          const k = p < 0.15 ? p / 0.15 : (1 - p) / 0.85;
          const wob = 1 + Math.sin(p * 60) * 0.35;
          beam.scale.x = beam.scale.z = k * wob; core.scale.x = core.scale.z = k;
        });
        sparks(to, color, 16); flash(to, color, 4, 0.7);
        ring(to, color, 0.9, 3.5, 0.1);
        if (kind === 'priest') {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 14, 1, true), glowMat(0xfff0b0, 0.5));
          pillar.position.copy(to); pillar.position.y += 2;
          add(pillar, 1.1, p => { pillar.material.opacity = 0.5 * Math.sin(Math.min(1, p) * Math.PI); });
        } else {
          for (let i = 0; i < 5; i++) {
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glowMat(color, 1));
            const a0 = i * 1.256;
            add(orb, 1.4, p => { const a = a0 + p * 9; orb.position.set(to.x + Math.cos(a) * 0.55, to.y - 0.4 + p * 0.9, to.z + Math.sin(a) * 0.55); orb.material.opacity = 1 - p; });
          }
        }
        floatText(o, kind === 'mage' ? 'Blasted!' : 'Smitten!', kind === 'mage' ? '#c8a8ff' : '#fff0a0');
      }
      return;
    }

    if (kind === 'alarm') {
      const top = o0.clone(); top.y += 1.6;
      const s = textSprite('ALARM!', '#ff4a3a');
      s.position.copy(top);
      add(s, 1.8, p => { s.position.y = top.y + p * 1.2; s.material.opacity = p < 0.75 ? 1 : (1 - p) / 0.25; });
      for (let i = 0; i < 3; i++) ring(o0, 0xff3030, 0.8, 9, i * 0.4);
      flash(o0, 0xff2020, 4, 1.4);
    }
  }

  // ---- poison: the face of a poisoned party member turns sickly green for as long as the poison lasts -------------
  let poisonWanted = new Set();
  const poisonFaces = new Map();   // party object -> { parts: [{ mesh, orig, mat, base }], fade }
  function setPoisoned(list) { poisonWanted = new Set((list || []).map((on, i) => on ? i : -1).filter(i => i >= 0)); }
  function faceParts(o) {
    const head = o.userData.head;
    if (!head) return [];
    const clones = new Map();
    const parts = [];
    head.traverse(m => {
      if (!m.isMesh || !m.material?.userData?.faceSkin) return;
      if (!clones.has(m.material)) clones.set(m.material, m.material.clone());
      parts.push({ mesh: m, orig: m.material, mat: clones.get(m.material), base: m.material.color.clone() });
    });
    return parts;
  }
  const SICK_GREEN = new THREE.Color(0x4fb83a);
  function syncPoison(dt) {
    const want = new Set();
    for (const i of poisonWanted) { const o = lookup.party(i); if (o && !o.userData.fxDead) want.add(o); }
    for (const o of want) {
      if (poisonFaces.has(o)) continue;
      const parts = faceParts(o);
      parts.forEach(p => { p.mesh.material = p.mat; });
      poisonFaces.set(o, { parts, fade: 0 });
    }
    for (const [o, f] of [...poisonFaces]) {
      const keep = want.has(o);
      f.fade = Math.min(1, Math.max(0, f.fade + (keep ? dt : -dt) * 0.8));
      // The sickly tint throbs slightly.
      const k = f.fade * (0.82 + 0.1 * Math.sin(performance.now() / 450));
      const done = new Set();
      for (const p of f.parts) {
        if (done.has(p.mat)) continue;
        done.add(p.mat);
        p.mat.color.copy(p.base).lerp(SICK_GREEN, k);
      }
      if (!keep && f.fade <= 0) {
        f.parts.forEach(p => { p.mesh.material = p.orig; p.mat.dispose(); });
        poisonFaces.delete(o);
      }
    }
  }

  // ---- blindfolds: a dark band over the eyes of every blinded monster, kept while the game says it is blinded ------
  const blindWanted = new Set();
  const blindBands = new Map();   // monster object -> { mesh, eye, fade }
  function eyeHeightOf(o) {
    const box = new THREE.Box3().setFromObject(o);
    const h = Math.max(0.3, box.max.y - box.min.y);
    return { h, eye: (box.max.y - o.getWorldPosition(new THREE.Vector3()).y) - 0.13 * h };
  }
  function makeBand(o) {
    const { h, eye } = eyeHeightOf(o);
    const r = Math.min(0.6, Math.max(0.1, 0.13 * h));
    const mat = new THREE.MeshStandardMaterial({ color: 0x0c0a10, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0 });
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4 * r, 18, 1, true), mat));
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.5 * r, 0.5 * r, 0.3 * r), mat);
    knot.position.set(0, 0, -r);
    g.add(knot);
    for (const s of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.15 * r, 0.8 * r, 0.05 * r), mat);
      tail.position.set(s * 0.25 * r, -0.5 * r, -r * 1.05);
      tail.rotation.z = s * 0.25;
      g.add(tail);
    }
    scene.add(g);
    return { mesh: g, mat, eye, fade: 0 };
  }
  function syncBlindfolds(dt, allowNew) {
    for (const i of blindWanted) {
      const o = lookup.monster(i);
      if (o && !o.userData.fxDead && !blindBands.has(o) && allowNew) blindBands.set(o, makeBand(o));
    }
    for (const [o, b] of [...blindBands]) {
      const idx = [...blindWanted].find(i => lookup.monster(i) === o);
      const keep = idx !== undefined && !o.userData.fxDead;
      b.fade = Math.min(1, Math.max(0, b.fade + (keep ? dt : -dt) * 2.5));
      b.mat.opacity = b.fade;
      const p = o.getWorldPosition(new THREE.Vector3());
      b.mesh.position.set(p.x, p.y + b.eye, p.z);
      b.mesh.rotation.y = o.rotation.y;
      if (!keep && b.fade <= 0) {
        scene.remove(b.mesh);
        b.mesh.traverse(m => m.geometry?.dispose?.());
        blindBands.delete(o);
      }
    }
  }

  // ---- buffs on party members: shown around the member for as long as the game says the spell lasts ----------------
  const buffWanted = new Map();   // kind -> Set of party indices
  const campWanted = new Map();   // spells cast at camp (shield, protection from evil, resist cold): kind -> Set of party indices
  const invisLevel = new Map();   // party index -> 1 (invisible) or 2 (improved)
  const buffFx = new Map();       // `${index}:${kind}` -> { o, group, update, mat list, fade }
  const invisState = new Map();   // party index -> { o, saved: [{ mesh, orig }], fade, target }
  let statusInvis = new Set();    // party members the game reports as Invisible (also outside combat)
  const glowMat = (hex, op) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  function buildBuff(kind, h, o) {
    const s = h / 1.8;
    const g = new THREE.Group();
    const mats = [];
    const m = (hex, op) => { const x = glowMat(hex, op); x.userData = { base: op }; mats.push(x); return x; };
    let update = () => {};
    const icon = (ch, color, size) => { const sp = glyph(ch, color, size * s); sp.material.opacity = 0; g.add(sp); return sp; };
    const fadeOf = () => g.userData.fade ?? 1;
    if (kind === 'bless') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.27 * s, 0.035 * s, 8, 32).rotateX(Math.PI / 2), m(0xffe070, 0.95));
      halo.position.y = h + 0.3 * s;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.5 * s, h * 1.1, 20, 1, true), m(0xffd860, 0.16));
      column.position.y = h * 0.55;
      const motes = [];
      for (let i = 0; i < 8; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.035 * s, 6, 6), m(0xfff0a0, 0.9));
        d.userData = { a: i * 0.8, k: Math.random() };
        g.add(d); motes.push(d);
      }
      g.add(halo, column);
      const sparks = [0, 1, 2, 3].map(() => icon('\u2726', '#ffe070', 0.26));
      update = t => {
        halo.position.y = h + 0.3 * s + Math.sin(t * 2) * 0.04 * s;
        halo.rotation.y = t;
        sparks.forEach((sp, i) => { const a = t * 1.1 + i * Math.PI / 2; sp.position.set(Math.cos(a) * 0.55 * s, h * (0.45 + 0.18 * Math.sin(t * 2 + i)), Math.sin(a) * 0.55 * s); sp.material.opacity = fadeOf() * (0.6 + 0.4 * Math.sin(t * 5 + i)); });
        motes.forEach(d => { const k = (d.userData.k + t * 0.25) % 1; d.position.set(Math.cos(d.userData.a + t) * 0.45 * s, k * h * 1.1, Math.sin(d.userData.a + t) * 0.45 * s); });
      };
    } else if (kind === 'barkskin') {
      // Rough tree bark plates cover the legs, body, arms and head.
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const cx = cv.getContext('2d');
      cx.fillStyle = '#6a4626'; cx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 70; i++) {
        const x = Math.random() * 128, w = 2 + Math.random() * 5;
        cx.fillStyle = Math.random() < 0.5 ? '#3e2814' : '#8a6238';
        cx.fillRect(x, Math.random() * 128, w, 14 + Math.random() * 60);
      }
      const barkTex = new THREE.CanvasTexture(cv);
      barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;
      const rough = geo => {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const k = 1 + (Math.random() - 0.5) * 0.22; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
        geo.computeVertexNormals();
        return geo;
      };
      const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0.92 });
      mats.push(barkMat); barkMat.userData = { base: 0.92 };
      const piece = (geo, x, y, z) => { const mesh = new THREE.Mesh(rough(geo), barkMat); mesh.position.set(x, y, z); g.add(mesh); return mesh; };
      piece(new THREE.CylinderGeometry(0.27 * s, 0.3 * s, h * 0.34, 9, 2), 0, h * 0.62, 0);
      piece(new THREE.CylinderGeometry(0.1 * s, 0.12 * s, h * 0.46, 8, 2), -0.1 * s, h * 0.23, 0);
      piece(new THREE.CylinderGeometry(0.1 * s, 0.12 * s, h * 0.46, 8, 2), 0.1 * s, h * 0.23, 0);
      piece(new THREE.CylinderGeometry(0.075 * s, 0.09 * s, h * 0.34, 7, 2), -0.35 * s, h * 0.62, 0);
      piece(new THREE.CylinderGeometry(0.075 * s, 0.09 * s, h * 0.34, 7, 2), 0.35 * s, h * 0.62, 0);
      const head = piece(new THREE.IcosahedronGeometry(0.17 * s, 1), 0, h * 0.89, 0);
      head.scale.y = 1.1;
      const leaves = [];
      for (let i = 0; i < 6; i++) {
        const l = new THREE.Mesh(new THREE.ConeGeometry(0.06 * s, 0.22 * s, 4), new THREE.MeshBasicMaterial({ color: 0x4a8a2a, transparent: true, opacity: 0.9 }));
        l.userData = { a: i * 1.05, y: 0.2 + (i % 3) * 0.3 };
        mats.push(l.material); l.material.userData = { base: 0.9 };
        g.add(l); leaves.push(l);
      }
      update = t => leaves.forEach(l => { const a = l.userData.a + t * 0.6; l.position.set(Math.cos(a) * 0.5 * s, l.userData.y * h, Math.sin(a) * 0.5 * s); l.rotation.set(t, a, 0.5); });
    } else if (kind === 'strength') {
      const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * s, 0.5 * s, h, 20, 1, true), m(0xff4020, 0.2));
      aura.position.y = h * 0.5;
      const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.46 * s, 0.025 * s, 6, 24).rotateX(Math.PI / 2), m(0xff7040, 0.8)); r.userData.k = i / 3; return r; });
      g.add(aura, ...rings);
      update = t => {
        aura.material.opacity = aura.material.userData.base * (0.7 + 0.3 * Math.sin(t * 5));
        rings.forEach(r => { const k = (r.userData.k + t * 0.5) % 1; r.position.y = k * h; r.scale.setScalar(1 + 0.15 * Math.sin(k * Math.PI)); r.material.opacity = 0.8 * Math.sin(k * Math.PI); });
      };
    } else if (kind === 'haste') {
      const streaks = [0, 1, 2].map(i => {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.55 * s, 0.018 * s, 6, 30, Math.PI * 1.3), m(0xa8e0ff, 0.85));
        r.userData = { y: (0.25 + i * 0.28) * h, sp: 5 + i * 1.5 };
        g.add(r); return r;
      });
      const arrows = [0, 1, 2].map(() => icon('\u00BB', '#bfe8ff', 0.34));
      update = t => {
        streaks.forEach((r, i) => { r.position.y = r.userData.y; r.rotation.set(Math.PI / 2, 0, t * r.userData.sp + i); });
        arrows.forEach((a, i) => { const ang = t * 3 + i * 2.1; a.position.set(Math.cos(ang) * 0.6 * s, (0.3 + i * 0.28) * h, Math.sin(ang) * 0.6 * s); a.material.opacity = fadeOf(); });
      };
    } else if (kind === 'mirror') {
      // Real copies of the caster that circle him and shimmer: they mirror his pose every frame.
      const copies = [];
      const seen = new Map();
      const ghostMat = src => {
        if (seen.has(src)) return seen.get(src);
        const c = src.clone();
        c.transparent = true; c.depthWrite = false;
        c.color?.lerp(new THREE.Color(0x9fe8ff), 0.22);
        c.userData = { base: Math.min(1, src.opacity ?? 1) };
        seen.set(src, c);
        mats.push(c);
        return c;
      };
      const pairs = [];
      const link = (a, b) => {
        if (a.isMesh) return;
        pairs.push([a, b]);
        a.children.forEach((ca, i) => b.children[i] && link(ca, b.children[i]));
      };
      for (let i = 0; i < 3; i++) {
        const c = o.clone(true);
        c.traverse(x => { if (x.isMesh) x.material = Array.isArray(x.material) ? x.material.map(ghostMat) : ghostMat(x.material); x.castShadow = false; });
        c.userData = { i };
        link(o, c);
        g.add(c);
        copies.push(c);
      }
      g.userData.fade = 0;
      update = t => {
        for (const [a, b] of pairs) {
          b.rotation.copy(a.rotation); b.scale.copy(a.scale);
          if (a !== o) b.position.copy(a.position);
        }
        const f = g.userData.fade;
        copies.forEach(c => {
          const a = t * 0.7 + c.userData.i * Math.PI * 2 / 3;
          const reach = (0.6 + 0.4 * f) * 1.15 * s;
          c.position.set(Math.cos(a) * reach, 0, Math.sin(a) * reach * 0.8);
          c.rotation.y = o.rotation.y;
          c.rotation.x = 0; c.rotation.z = 0;
          c.scale.copy(o.scale).multiplyScalar(0.8 + 0.2 * f);
        });
        const shimmer = 0.5 + 0.12 * Math.sin(t * 3);
        mats.forEach(x => { x.opacity = shimmer * f; });
      };
    } else if (kind === 'invis') {
      const ripples = [0, 1].map(i => { const r = new THREE.Mesh(new THREE.RingGeometry(0.4 * s, 0.46 * s, 28).rotateX(-Math.PI / 2), m(0xbfe4ff, 0.6)); r.userData.k = i / 2; r.position.y = 0.04; g.add(r); return r; });
      update = t => ripples.forEach(r => { const k = (r.userData.k + t * 0.35) % 1; r.scale.setScalar(1 + k * 1.2); r.material.opacity = 0.6 * (1 - k); });
    } else if (kind === 'shield') {
      // A shimmering dome with three glowing shield discs circling the member.
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 20, 14), m(0x8ac8ff, 0.14));
      dome.scale.y = h / (1.6 * s); dome.position.y = h * 0.5;
      const outline = new THREE.Shape();
      outline.moveTo(-0.5, 0.6); outline.lineTo(0.5, 0.6); outline.lineTo(0.5, 0.1);
      outline.quadraticCurveTo(0.5, -0.4, 0, -0.75); outline.quadraticCurveTo(-0.5, -0.4, -0.5, 0.1); outline.closePath();
      const discs = [0, 1, 2].map(i => {
        const d = new THREE.Group();
        const rim = new THREE.Mesh(new THREE.ShapeGeometry(outline), m(0xffffff, 0.95));
        const face = new THREE.Mesh(new THREE.ShapeGeometry(outline), m(0x5aa8ff, 0.7));
        face.scale.set(0.8, 0.8, 1); face.position.set(0, 0.02, 0.01);
        const bar1 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.8), m(0xffffff, 0.9));
        const bar2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.1), m(0xffffff, 0.9));
        bar1.position.set(0, 0.02, 0.02); bar2.position.set(0, 0.2, 0.02);
        d.add(rim, face, bar1, bar2);
        d.scale.setScalar(0.5 * s);
        d.userData.a = i * Math.PI * 2 / 3;
        g.add(d); return d;
      });
      g.add(dome);
      update = t => {
        const f = g.userData.fade ?? 1;
        dome.material.opacity = 0.14 * f * (0.75 + 0.25 * Math.sin(t * 3));
        discs.forEach((d, i) => {
          const a = d.userData.a + t * 1.2;
          d.position.set(Math.cos(a) * 0.62 * s, h * (0.55 + 0.12 * Math.sin(t * 2 + i)), Math.sin(a) * 0.62 * s);
          d.rotation.y = Math.PI / 2 - a;
        });
      };
    } else if (kind === 'protevil') {
      // A holy cross of golden light turning above the member, with a soft dome and a ring of light on the ground.
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75 * s, 20, 14), m(0xfff2c0, 0.1));
      dome.scale.y = h / (1.5 * s); dome.position.y = h * 0.5;
      const cross = new THREE.Group();
      const bar = (w, hh) => new THREE.Mesh(new THREE.BoxGeometry(w * s, hh * s, 0.07 * s), m(0xffe38a, 0.95));
      const vert = bar(0.1, 0.62), horiz = bar(0.36, 0.1);
      horiz.position.y = 0.12 * s;
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.34 * s, 14, 10), m(0xfff0b0, 0.25));
      glow.position.y = 0.1 * s;
      cross.add(vert, horiz, glow);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6 * s, 0.03 * s, 6, 40).rotateX(Math.PI / 2), m(0xffe38a, 0.85));
      ring.position.y = 0.05;
      g.add(dome, cross, ring);
      update = t => {
        const f = g.userData.fade ?? 1;
        cross.position.y = h + 0.5 * s + Math.sin(t * 1.8) * 0.05 * s;
        cross.rotation.y = t * 0.9;
        glow.material.opacity = 0.25 * f * (0.7 + 0.3 * Math.sin(t * 4));
        ring.rotation.y = -t; ring.scale.setScalar(1 + 0.06 * Math.sin(t * 2));
        dome.material.opacity = 0.1 * f * (0.7 + 0.3 * Math.sin(t * 2.5));
      };
    } else if (kind === 'rescold') {
      // A frosty blue haze with snowflakes drifting down around the member.
      const haze = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.5 * s, h * 1.1, 20, 1, true), m(0x9fe0ff, 0.14));
      haze.position.y = h * 0.55;
      const flakes = [];
      for (let i = 0; i < 12; i++) {
        const fl = icon('\u2744', '#dff6ff', 0.2);
        fl.userData = { a: i * 0.9, k: Math.random() };
        flakes.push(fl);
      }
      g.add(haze);
      update = t => flakes.forEach(fl => {
        const k = (fl.userData.k + t * 0.18) % 1;
        const a = fl.userData.a + t * 0.5;
        fl.position.set(Math.cos(a) * 0.45 * s, (1 - k) * h * 1.1, Math.sin(a) * 0.45 * s);
        fl.material.opacity = fadeOf() * Math.sin(k * Math.PI);
      });
    }
    const TOP = { bless: ['\u2726', '#ffe070'], barkskin: ['\uD83C\uDF33', '#7ac050'], strength: ['\uD83D\uDCAA', '#ff6040'], invis: ['\uD83D\uDC41', '#bfe4ff'], mirror: ['\uD83D\uDC65', '#9fe8ff'], rescold: ['\u2744', '#9fe0ff'] };
    if (TOP[kind]) {
      // A symbol above the head that says what the buff is.
      const top = icon(TOP[kind][0], TOP[kind][1], 0.42);
      const inner = update;
      update = t => {
        inner(t);
        top.position.set(0, h + 0.62 * s + Math.sin(t * 2) * 0.05 * s, 0);
        top.material.opacity = fadeOf();
      };
    }
    return { group: g, mats, update };
  }

  function setPartyOpacity(o, level, k, idx) {
    // Fades a figure to a ghostly see-through look (k 0..1); the originals are kept so the look is restored exactly.
    let st = invisState.get(idx);
    if (!st) return;
    const target = level >= 2 ? 0.03 : 0.07;
    const now = performance.now() / 1000;
    const op = 1 - (1 - target - 0.015 * Math.sin(now * 3)) * k;
    st.saved.forEach(({ mesh, clone }) => {
      (Array.isArray(clone) ? clone : [clone]).forEach(c => { c.opacity = op; });
    });
  }
  function startInvisible(idx, o) {
    const saved = [];
    o.traverse(mesh => {
      if (!mesh.isMesh || !mesh.material) return;
      const orig = mesh.material;
      const dup = x => {
        const c = x.clone(); c.transparent = true; c.depthWrite = false;
        // clone() drops the custom shader patches (e.g. skin hidden under clothes), which made the party look naked
        c.onBeforeCompile = x.onBeforeCompile; c.customProgramCacheKey = x.customProgramCacheKey;
        return c;
      };
      const clone = Array.isArray(orig) ? orig.map(dup) : dup(orig);
      mesh.material = clone;
      saved.push({ mesh, orig, clone });
    });
    invisState.set(idx, { o, saved, fade: 0 });
  }
  function endInvisible(idx) {
    const st = invisState.get(idx);
    if (!st) return;
    st.saved.forEach(({ mesh, orig, clone }) => {
      mesh.material = orig;
      (Array.isArray(clone) ? clone : [clone]).forEach(c => c.dispose?.());
    });
    invisState.delete(idx);
  }

  // Strength: the arms swell to huge muscled limbs while the buff lasts.
  function setArmBulk(o, f) {
    const ud = o.userData;
    ud.arms?.forEach(a => { if (a.shoulder) a.shoulder.scale.set(1 + 1.7 * f, 1 + 0.2 * f, 1 + 1.7 * f); });
  }

  function syncPartyBuffs(dt, allowNew) {
    const wantedKeys = new Set();
    for (const [kind, set] of buffWanted) for (const i of set) wantedKeys.add(`${i}:${kind}`);
    for (const [kind, set] of campWanted) for (const i of set) wantedKeys.add(`${i}:${kind}`);
    for (const [idx] of invisLevel) wantedKeys.add(`${idx}:invis`);
    for (const idx of statusInvis) wantedKeys.add(`${idx}:invis`);
    for (const key of wantedKeys) {
      if (buffFx.has(key) || !allowNew) continue;
      const [idx, kind] = [Number(key.split(':')[0]), key.split(':')[1]];
      const o = lookup.party(idx);
      if (!o || lookup.partyDead?.(idx)) continue;
      const { h } = eyeHeightOf(o);
      const b = buildBuff(kind, h, o);
      scene.add(b.group);
      buffFx.set(key, { o, idx, kind, ...b, fade: 0 });
      if (kind === 'invis' && !invisState.has(idx)) startInvisible(idx, o);
    }
    const t = performance.now() / 1000;
    for (const [key, b] of [...buffFx]) {
      const keep = wantedKeys.has(key) && !lookup.partyDead?.(b.idx);
      b.fade = Math.min(1, Math.max(0, b.fade + (keep ? dt : -dt) * 2));
      b.mats.forEach(x => { if (x.userData?.base !== undefined && b.kind !== 'strength' && b.kind !== 'mirror' && b.kind !== 'invis') x.opacity = x.userData.base * b.fade; });
      const p = b.o.getWorldPosition(new THREE.Vector3());
      b.group.position.set(p.x, p.y, p.z);
      b.group.userData.fade = b.fade;
      b.update(t);
      if (b.kind === 'strength') setArmBulk(b.o, b.fade);
      if (b.kind === 'invis') setPartyOpacity(b.o, invisLevel.get(b.idx) ?? 1, b.fade, b.idx);
      if (!keep && b.fade <= 0) {
        if (b.kind === 'strength') setArmBulk(b.o, 0);
        scene.remove(b.group);
        b.group.traverse(m => m.geometry?.dispose?.());
        if (b.kind === 'invis') endInvisible(b.idx);
        buffFx.delete(key);
      }
    }
  }

  // ---- status marks on monsters: charm hearts, sleep Zs, webs and so on, kept while the game says the status lasts ----
  const markWanted = new Map();   // kind -> Set of monster indices
  const markFx = new Map();       // `${index}:${kind}` -> { o, idx, kind, group, update, fade }
  const glyphCache = new Map();
  function glyphTex(ch, color) {
    const key = ch + color;
    if (glyphCache.has(key)) return glyphCache.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.font = 'bold 48px "Segoe UI Symbol", "Segoe UI", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 6; x.strokeStyle = 'rgba(20,10,30,0.85)'; x.strokeText(ch, 32, 34);
    x.fillStyle = color; x.fillText(ch, 32, 34);
    const t = new THREE.CanvasTexture(c);
    glyphCache.set(key, t);
    return t;
  }
  function glyph(ch, color, size) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex(ch, color), transparent: true, depthTest: false }));
    s.scale.set(size, size, 1); s.renderOrder = 10; s.material.userData = { base: 1 };
    return s;
  }
  const shellMat = (hex, op, wire) => { const m = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: !!wire }); m.userData = { base: op }; return m; };

  function buildMark(kind, h) {
    const r = Math.max(0.4, h * 0.38);
    const g = new THREE.Group();
    g.userData.fade = 0;
    let update = () => {};
    const rising = (ch, color, n, size, period, y0, y1, spread) => {
      const list = [];
      for (let i = 0; i < n; i++) { const s = glyph(ch, color, size); s.userData = { k: i / n, a: i * 2.1 }; g.add(s); list.push(s); }
      update = t => list.forEach(s => {
        const k = (s.userData.k + t / period) % 1;
        s.position.set(Math.sin(s.userData.a + t * 1.5) * spread, y0 + (y1 - y0) * k, Math.cos(s.userData.a + t * 1.5) * spread * 0.5);
        s.scale.setScalar(size * (0.6 + 0.6 * Math.sin(k * Math.PI)));
        s.material.opacity = Math.sin(k * Math.PI) * g.userData.fade;
      });
    };
    const orbit = (ch, color, n, size, y, speed) => {
      const list = [];
      for (let i = 0; i < n; i++) { const s = glyph(ch, color, size); s.userData = { a: i * Math.PI * 2 / n }; g.add(s); list.push(s); }
      update = t => list.forEach(s => { const a = s.userData.a + t * speed; s.position.set(Math.cos(a) * r * 0.9, y + Math.sin(t * 3 + a) * 0.05 * h, Math.sin(a) * r * 0.9); });
    };
    const cage = (hex) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), shellMat(hex, 0.7, true));
      m.scale.set(r * 1.15, h * 0.58, r * 1.15); m.position.y = h * 0.5;
      const f = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), shellMat(hex, 0.12));
      f.scale.copy(m.scale); f.position.y = m.position.y;
      g.add(m, f);
      update = t => { m.rotation.y = t * 0.2; };
    };
    const shell = (hex, op) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), shellMat(hex, op));
      f.scale.set(r * 1.1, h * 0.58, r * 1.1); f.position.y = h * 0.5;
      g.add(f);
      update = t => { f.material.opacity = f.material.userData.base * g.userData.fade * (0.7 + 0.3 * Math.sin(t * 4)); };
    };
    const roots = () => {
      const k0 = Math.max(1, h / 1.6);
      const bark = new THREE.MeshBasicMaterial({ color: 0x5a3c1e, transparent: true, opacity: 0.95, depthWrite: false });
      bark.userData = { base: 0.95 };
      const leaf = new THREE.MeshBasicMaterial({ color: 0x4a8c2a, transparent: true, opacity: 0.95, depthWrite: false });
      leaf.userData = { base: 0.95 };
      const list = [];
      const n = 9, segs = 28, radial = 5;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * Math.PI * 2 + (i % 2) * 0.3;
        const turns = 0.9 + (i % 3) * 0.35, top = h * (0.14 + (i % 4) * 0.05), rad = r * (0.42 - (i % 3) * 0.04);
        const pts = [];
        for (let s = 0; s <= 14; s++) {
          const k = s / 14, a = a0 + k * turns * Math.PI * 2;
          const rr = rad * (1.5 - 0.5 * Math.min(1, k * 3));
          pts.push(new THREE.Vector3(Math.cos(a) * rr, -0.05 + k * top + Math.sin(k * 9 + i) * 0.03, Math.sin(a) * rr));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.032 * k0, radial), bark);
        mesh.userData = { total: segs * radial * 6, delay: (i % 4) * 0.12 };
        mesh.geometry.setDrawRange(0, 0);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04 * k0, 6, 5), leaf);
        tip.visible = false;
        g.add(mesh, tip);
        list.push({ mesh, tip, curve });
      }
      const ground = new THREE.Mesh(new THREE.CircleGeometry(r * 1.5, 20), new THREE.MeshBasicMaterial({ color: 0x2c1c0c, transparent: true, opacity: 0.55, depthWrite: false }));
      ground.material.userData = { base: 0.55 };
      ground.rotation.x = -Math.PI / 2; ground.position.y = 0.02;
      g.add(ground);
      let t0 = null;
      update = t => list.forEach((x, i) => {
        if (t0 === null) t0 = t;
        const tt = t - t0;
        const k = Math.min(1, Math.max(0, (tt - x.mesh.userData.delay) / 1.4));
        const e = k * k * (3 - 2 * k);
        x.mesh.geometry.setDrawRange(0, Math.floor(x.mesh.userData.total * e / 6) * 6);
        x.tip.visible = e > 0.02;
        x.curve.getPoint(Math.max(0.001, e * 0.999), x.tip.position);
        x.tip.position.y += Math.sin(t * 2 + i) * 0.01;
      });
    };
    switch (kind) {
      case 'charm': rising('\u2665', '#ff6fa8', 5, 0.42 * Math.max(1, h / 1.6), 2.4, h * 0.95, h * 1.7, r * 0.5); break;
      case 'sleep': rising('Z', '#c4d8ff', 3, 0.4 * Math.max(1, h / 1.6), 2.8, h * 1.0, h * 1.8, r * 0.35); break;
      case 'confuse': orbit('?', '#ffe070', 3, 0.4 * Math.max(1, h / 1.6), h * 1.15, 2.2); break;
      case 'maze': orbit('@', '#c898ff', 3, 0.4 * Math.max(1, h / 1.6), h * 1.15, 2.8); break;
      case 'stun': orbit('\u2605', '#ffd23a', 4, 0.34 * Math.max(1, h / 1.6), h * 1.1, 3); break;
      case 'poison': rising('\u25CF', '#7fdc3a', 5, 0.2 * Math.max(1, h / 1.6), 2, h * 0.3, h * 1.3, r * 0.6); break;
      case 'feeble': rising('\u2026', '#c8c8d8', 2, 0.4 * Math.max(1, h / 1.6), 3, h * 1.0, h * 1.5, r * 0.2); break;
      case 'fear': {
        const s = glyph('!', '#ff5040', 0.55 * Math.max(1, h / 1.6)); g.add(s);
        update = t => { s.position.set(Math.sin(t * 25) * 0.04, h * 1.3 + Math.abs(Math.sin(t * 5)) * 0.15, 0); };
        break;
      }
      case 'silence': {
        const s = glyph('\u2716', '#d0d0e0', 0.5 * Math.max(1, h / 1.6)); g.add(s);
        update = t => { s.position.set(0, h * 1.3, 0); s.scale.setScalar(0.5 * Math.max(1, h / 1.6) * (1 + 0.1 * Math.sin(t * 4))); };
        break;
      }
      case 'curse': {
        shell(0x7a2aa0, 0.22);
        const s = glyph('\u2620', '#c070ff', 0.5 * Math.max(1, h / 1.6)); g.add(s);
        const sh = update;
        update = t => { sh(t); s.position.set(0, h * 1.3 + Math.sin(t * 2) * 0.08, 0); };
        break;
      }
      case 'faerie': shell(0xff8ce8, 0.3); break;
      case 'hold': cage(0xffe070); break;
      case 'web': cage(0xf0f0f0); break;
      case 'entangle': roots(); break;
      case 'snare': cage(0xc8a060); break;
      case 'slow': {
        const rings = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(r * (0.8 + i * 0.35), 0.03 * Math.max(1, h / 1.6), 6, 28).rotateX(Math.PI / 2), shellMat(0x6fa0ff, 0.8)); m.position.y = 0.06; g.add(m); return m; });
        update = t => rings.forEach((m, i) => { m.rotation.y = t * (i ? -0.6 : 0.6); m.scale.setScalar(1 + 0.08 * Math.sin(t * 1.5 + i)); });
        break;
      }
      default: break;
    }
    return { group: g, update };
  }

  function syncMarks(dt, allowNew) {
    const wantedKeys = new Set();
    for (const [kind, set] of markWanted) for (const i of set) wantedKeys.add(`${i}:${kind}`);
    if (allowNew) for (const key of wantedKeys) {
      if (markFx.has(key)) continue;
      const [idxS, kind] = key.split(':');
      const idx = Number(idxS);
      const o = lookup.monster(idx);
      if (!o || !o.visible || o.userData.fxDead) continue;
      const b = buildMark(kind, eyeHeightOf(o).h);
      scene.add(b.group);
      markFx.set(key, { o, idx, kind, ...b, fade: 0 });
    }
    const t = performance.now() / 1000;
    for (const [key, b] of [...markFx]) {
      const keep = wantedKeys.has(key) && b.o.visible && !b.o.userData.fxDead;
      b.fade = Math.min(1, Math.max(0, b.fade + (keep ? dt : -dt) * 2));
      b.group.userData.fade = b.fade;
      b.group.traverse(m => { const mat = m.material; if (mat && mat.userData?.base !== undefined) mat.opacity = mat.userData.base * b.fade; });
      b.o.getWorldPosition(b.group.position);
      b.update(t);
      if (!keep && b.fade <= 0) {
        scene.remove(b.group);
        b.group.traverse(m => { m.geometry?.dispose?.(); m.material?.dispose?.(); });
        markFx.delete(key);
      }
    }
  }

  // list: [{ kind, monsters: [indices] }] of effects that are still active in the game.
  // party: [{ kind, members: [indices] }] of buffs on party members.
  // marks: [{ kind, monsters: [indices] }] of statuses on monsters (charm, sleep, hold ...).
  function setLingering(list, party = [], marks = []) {
    markWanted.clear();
    marks.forEach(m => markWanted.set(m.kind, new Set(m.monsters)));
    buffWanted.clear(); invisLevel.clear();
    party.forEach(b => {
      if (b.kind === 'invis' || b.kind === 'invis2') b.members.forEach(i => invisLevel.set(i, Math.max(invisLevel.get(i) ?? 0, b.kind === 'invis2' ? 2 : 1)));
      else buffWanted.set(b.kind, new Set(b.members));
    });
    blindWanted.clear();
    list.filter(l => l.kind === 'blind').forEach(l => l.monsters.forEach(i => blindWanted.add(i)));
    list = list.filter(l => l.kind !== 'blind');
    wanted.clear();
    list.forEach(l => wanted.set(l.kind, l.monsters));
    for (const [kind, l] of lingers) if (!wanted.has(kind) && l.fade === null) l.fade = 0;
    for (const kind of [...pendingKinds]) if (!wanted.has(kind)) pendingKinds.delete(kind);
    for (const kind of wanted.keys()) if (!lingers.has(kind)) pendingKinds.add(kind);
    pendingAge = 0;
  }

  // list: [{ kind, members: [indices] }] of spells cast at camp that are still running; kept apart from the combat buffs.
  function setCampBuffs(list) {
    campWanted.clear();
    list.forEach(b => campWanted.set(b.kind, new Set(b.members)));
  }

  function clearLingering() {
    wanted.clear(); pendingKinds.clear(); blindWanted.clear();
    for (const b of blindBands.values()) scene.remove(b.mesh);
    blindBands.clear();
    buffWanted.clear(); invisLevel.clear(); markWanted.clear();
    for (const [, b] of markFx) { scene.remove(b.group); b.group.traverse(m => m.geometry?.dispose?.()); }
    markFx.clear();
    for (const [, b] of buffFx) { if (b.kind === 'strength') setArmBulk(b.o, 0); scene.remove(b.group); b.group.traverse(m => m.geometry?.dispose?.()); }
    buffFx.clear();
    for (const idx of [...invisState.keys()]) endInvisible(idx);
    for (const l of lingers.values()) { scene.remove(l.obj); l.obj.traverse?.(o => { o.geometry?.dispose?.(); }); }
    lingers.clear();
  }

  function tickLingering(rawDt, showNow) {
    syncBlindfolds(rawDt, showNow);
    syncPartyBuffs(rawDt, true);
    syncMarks(rawDt, showNow);
    if (showNow && pendingKinds.size) {
      pendingAge += rawDt;
      if (pendingAge > 0.3) [...pendingKinds].forEach(startLinger);
    }
    for (const [kind, l] of lingers) {
      l.age += rawDt;
      let p;
      if (l.fade === null) p = Math.min(0.5, l.age * 0.4);
      else { l.fade += rawDt / 0.8; p = 0.85 + 0.15 * Math.min(1, l.fade); }
      l.fn(p);
      if (l.fade !== null && l.fade >= 1) {
        scene.remove(l.obj);
        l.obj.traverse?.(o => { o.geometry?.dispose?.(); });
        lingers.delete(kind);
      }
    }
  }

  // ---- fighters: every combatant keeps a rest pose and is moved by summing contributions each frame ------
  const actors = new Map();
  const engaged = new Map();
  let front = new Set();
  const aliveO = (o, side) => {
    if (!o || o.userData.fxDead) return false;
    if (side === 'm') return o.visible;
    for (let i = 0; i < lookup.partyCount(); i++) if (lookup.party(i) === o) return !lookup.partyDead?.(i);
    return false;
  };
  const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const angleLerp = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

  function actorOf(o, side) {
    if (!o) return null;
    let a = actors.get(o);
    if (a) return a;
    const ud = o.userData ?? {};
    const arm = ud.weaponArm ?? null;
    const twistObj = ud.torso ?? ud.body ?? null;
    // A fighter that closed in on its foe in an earlier round stays where it stood.
    const mem = engaged.get(o);
    const kept = mem && mem.pos.distanceTo(o.position) < 0.05 ? mem : null;
    a = {
      o, side,
      home: kept ? kept.home.clone() : o.position.clone(), baseYaw: o.rotation.y,
      stay: kept ? kept.stay.clone() : new THREE.Vector3(), boundO: kept ? kept.boundO : null, angle: kept ? kept.angle : (Math.random() - 0.5) * 1.6,
      wander: new THREE.Vector3(), wanderGoal: new THREE.Vector3(), wanderT: Math.random() * 1.5,
      radius: side === 'm' ? 0.35 : 0.25,
      atk: new THREE.Vector3(), rec: new THREE.Vector3(),
      yawGoal: null, roll: 0, pitch: 0, hop: 0, twist: 0, lean: 0,
      arm, armRest: arm ? { x: arm.shoulder.rotation.x, y: arm.shoulder.rotation.y, z: arm.shoulder.rotation.z, ex: arm.elbow ? arm.elbow.rotation.x : 0 } : null,
      armPose: null, kneel: 0, cer: null, armsRest: null, offArm: null, offRest: null, pose2: null,
      limbs: arm ? [] : [[ud.armR, 1], [ud.armL, -1]].filter(l => l[0]).map(([sh, mirror]) => ({ sh, mirror, pose: null, rest: { x: sh.rotation.x, y: sh.rotation.y, z: sh.rotation.z } })),
      kickLeg: null,
      twistObj, twistRest: twistObj ? { x: twistObj.rotation.x, y: twistObj.rotation.y } : null,
      legs: ud.legs ?? null,
      lastPos: o.position.clone(), stride: Math.random() * 6, speed: 0,
      attacking: false, casting: false
    };
    actors.set(o, a);
    return a;
  }

  function restoreActor(a) {
    if (a.o.userData.fxDead) return;
    a.o.position.copy(a.home).add(a.stay);
    a.o.rotation.set(0, a.baseYaw, 0);
    if (a.arm) {
      a.arm.shoulder.rotation.set(a.armRest.x, a.armRest.y, a.armRest.z);
      if (a.arm.elbow) a.arm.elbow.rotation.x = a.armRest.ex;
    }
    if (a.offArm && a.offRest) {
      a.offArm.shoulder.rotation.set(a.offRest.x, a.offRest.y, a.offRest.z);
      if (a.offArm.elbow) a.offArm.elbow.rotation.x = a.offRest.ex;
    }
    if (a.twistObj) { a.twistObj.rotation.x = a.twistRest.x; a.twistObj.rotation.y = a.twistRest.y; }
    a.limbs.forEach(l => l.sh.rotation.set(l.rest.x, l.rest.y, l.rest.z));
    if (a.legs) a.legs.forEach(l => { l.hip.rotation.x = 0; l.knee.rotation.x = 0; });
    if (a.armsRest) {
      (a.o.userData.arms ?? []).forEach((arm, j) => {
        const r = a.armsRest[j];
        if (!r) return;
        arm.shoulder.rotation.set(r.x, r.y, r.z);
        if (arm.elbow) arm.elbow.rotation.x = r.ex;
      });
      a.armsRest = null;
    }
  }

  // Poses of the weapon arm over a swing; q runs 0..1 through wind-up, strike and recovery.
  const SWINGS = {
    overhead:   { wind: { x: -2.7, z: -0.15, y: 0, e: -0.9, tw: 0, lean: -0.1 }, hit: { x: -0.35, z: 0.05, y: 0, e: -0.15, tw: 0.1, lean: 0.3 } },
    diagonal:   { wind: { x: -2.1, z: -1.0, y: 0, e: -0.9, tw: -0.5, lean: 0 }, hit: { x: -0.9, z: 0.7, y: 0, e: -0.2, tw: 0.55, lean: 0.15 } },
    horizontal: { wind: { x: -1.35, z: -1.5, y: 0, e: -0.8, tw: -0.7, lean: 0 }, hit: { x: -1.4, z: 0.9, y: 0, e: -0.2, tw: 0.8, lean: 0.05 } },
    thrust:     { wind: { x: 0.5, z: -0.1, y: 0, e: -1.7, tw: -0.35, lean: -0.1 }, hit: { x: -1.5, z: 0.05, y: 0, e: -0.05, tw: 0.25, lean: 0.25 } },
    low:        { wind: { x: 0.3, z: -0.4, y: 0, e: -1.5, tw: -0.3, lean: 0 }, hit: { x: -1.1, z: 0.1, y: 0, e: -0.1, tw: 0.3, lean: 0.3 } },
    dagger:     { wind: { x: 0.1, z: -0.35, y: 0, e: -2.0, tw: -0.15, lean: -0.05 }, hit: { x: -1.15, z: 0.05, y: 0, e: -0.35, tw: 0.2, lean: 0.22 } },
    chop:       { wind: { x: -2.85, z: -0.45, y: 0, e: -1.15, tw: -0.25, lean: -0.18 }, hit: { x: -0.45, z: 0.3, y: 0, e: -0.25, tw: 0.35, lean: 0.4 } },
    sweep:      { wind: { x: -1.2, z: -1.15, y: 0, e: -1.0, tw: -0.65, lean: -0.05 }, hit: { x: -1.2, z: 0.75, y: 0, e: -0.35, tw: 0.7, lean: 0.1 } }
  };

  // Unarmed blows reuse the weapon swing poses, mirrored for the left arm.
  const FISTS = { punch: 'thrust', hook: 'horizontal', smash: 'overhead' };
  function fistPose(limb, key, q) {
    const s = SWINGS[key];
    const weights = swingWeights(q);
    const m = limb.mirror;
    const blend = (w, h, r) => r + (w - r) * weights.wind + (h - r) * weights.hit;
    return {
      x: blend(s.wind.x, s.hit.x, limb.rest.x), y: blend(s.wind.y, s.hit.y, limb.rest.y), z: blend(s.wind.z * m, s.hit.z * m, limb.rest.z),
      tw: blend(s.wind.tw * m, s.hit.tw * m, 0), lean: blend(s.wind.lean, s.hit.lean, 0)
    };
  }

  function swingWeights(q) {
    if (q < 0.4) return { wind: ease(q / 0.4), hit: 0 };
    if (q < 0.6) {
      const hit = ease((q - 0.4) / 0.2);
      return { wind: 1 - hit, hit };
    }
    return { wind: 0, hit: 1 - ease((q - 0.6) / 0.4) };
  }

  // The body being raised keeps lying where it is, so it is not driven like a fighter.
  const corpseStub = o => ({ o, home: o.position.clone(), stay: new THREE.Vector3(), wander: new THREE.Vector3() });

  // Thrown and shot weapons: returns { kind, always } or null. Daggers and spears are only thrown from a distance.
  function rangedKind(step, o) {
    const n = String(step.weapon || '').toLowerCase();
    const wk = String(o?.userData?.weaponKind ?? '').toLowerCase();
    if (/crossbow/.test(n)) return { kind: 'crossbow', always: true };
    if (/sling/.test(n)) return { kind: 'sling', always: true };
    if (/bow/.test(n)) return { kind: 'bow', always: true };
    if (/dart/.test(n)) return { kind: 'dart', always: true };
    if (/javelin/.test(n)) return { kind: 'spear', always: true };
    if (/throwing|hand ?axe/.test(n)) return { kind: 'axe', always: true };
    if (!n && wk === 'bow') return { kind: 'bow', always: true };
    if (/dagger|knife/.test(n)) return { kind: 'dagger', always: false };
    if (/spear|trident/.test(n)) return { kind: 'spear', always: false };
    return null;
  }

  function projectileMesh(kind) {
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.85, roughness: 0.25 });
    const feather = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, side: THREE.DoubleSide });
    const g = new THREE.Group();
    const part = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; g.add(m); return m; };
    if (kind === 'sling') {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a8a84, roughness: 0.9 })));
    } else if (kind === 'dagger') {
      part(new THREE.BoxGeometry(0.05, 0.3, 0.012), metal, 0.05);
      part(new THREE.ConeGeometry(0.025, 0.08, 4), metal, 0.24);
      part(new THREE.BoxGeometry(0.12, 0.025, 0.03), wood, -0.11);
      part(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6), wood, -0.18);
    } else if (kind === 'axe') {
      part(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), wood, 0);
      part(new THREE.BoxGeometry(0.16, 0.14, 0.03), metal, 0.2);
    } else if (kind === 'spear') {
      part(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 6), wood, 0);
      part(new THREE.ConeGeometry(0.04, 0.2, 6), metal, 0.8);
    } else {
      const bolt = kind === 'crossbow';
      const len = bolt ? 0.45 : kind === 'dart' ? 0.22 : 0.8;
      part(new THREE.CylinderGeometry(0.008, 0.008, len, 5), wood, 0);
      part(new THREE.ConeGeometry(0.02, 0.07, 6), metal, len / 2 + 0.03);
      const f = part(new THREE.BoxGeometry(0.05, 0.1, 0.004), feather, -len / 2 + 0.04);
      if (kind !== 'dart') { const f2 = f.clone(); f2.rotation.y = Math.PI / 2; g.add(f2); }
    }
    return g;
  }

  // Fires the projectile from the attacker's hand; returns when it lands via the impact trigger in update().
  function launchProjectile(state, flight) {
    const { step, from, to } = state;
    const o0 = new THREE.Vector3();
    const hand = from.o.userData.weaponArm?.hand;
    if (hand) hand.getWorldPosition(o0); else { from.o.getWorldPosition(o0); o0.y += 1.2 * from.o.scale.y; }
    const tgt = to.o.getWorldPosition(new THREE.Vector3());
    tgt.y += 1.1 * Math.max(1, to.o.scale.y);
    const dir0 = tgt.clone().sub(o0).normalize();
    const end = tgt.clone();
    if (step.t !== 'hit') {
      const side = (Math.random() < 0.5 ? -1 : 1) * 0.7;
      end.add(new THREE.Vector3(dir0.z * side, 0, -dir0.x * side)).addScaledVector(dir0, 2.2);
      end.y = to.o.getWorldPosition(new THREE.Vector3()).y + 0.08;
    }
    const kind = state.ranged;
    const mesh = projectileMesh(kind);
    if (kind === 'bow' || kind === 'crossbow' || kind === 'dart') mesh.scale.setScalar(1.6);
    const outer = new THREE.Group();
    outer.add(mesh);
    outer.position.copy(o0);
    const tumble = kind === 'dagger' || kind === 'axe';
    const arc = { spear: 0.5, dagger: 0.5, axe: 0.5, dart: 0.4, bow: 0.5, sling: 0.3, crossbow: 0.05 }[kind] ?? 0.3;
    const total = flight + 1.0;
    const prev = o0.clone();
    const Yv = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    add(outer, total, p => {
      const t = Math.min(1, (p * total) / flight);
      pos.lerpVectors(o0, end, t);
      pos.y += Math.sin(t * Math.PI) * arc;
      if (t < 1) {
        const v = pos.clone().sub(prev);
        if (v.lengthSq() > 1e-8) outer.quaternion.setFromUnitVectors(Yv, v.normalize());
        if (tumble) mesh.rotation.x = t * Math.PI * 6;
        else mesh.rotation.x = 0;
      }
      outer.position.copy(pos);
      prev.copy(pos);
    });
    if (kind === 'sling') flash(o0, 0xffffff, 1, 0.15);
  }

  function rangedPose(state, p) {
    const { from } = state;
    const a = from.armRest;
    const kind = state.ranged;
    if (kind === 'bow') {
      const k = ease(clamp01(p / 0.2)) * (1 - ease(clamp01((p - 0.78) / 0.17)));
      from.armPose = { x: lerp(a.x, -1.5, k), y: a.y, z: lerp(a.z, -0.12, k), e: lerp(a.ex, -0.05, k), tw: 0, lean: -0.04 * k };
      from.twist += -0.35 * k;
      const r = from.offRest;
      if (r && from.offArm) {
        const m = from.offArm === from.o.userData.arms?.[0] ? 1 : -1;
        const stages = [
          r,
          { x: -2.9, y: 0, z: -m * 0.35, ex: -0.9 },      // reaches back over the shoulder to the quiver
          { x: -1.5, y: 0, z: -m * 0.3, ex: -2.3 },       // nocks the arrow and draws to the cheek
          { x: -1.5, y: 0, z: -m * 0.3, ex: -1.2 },       // lets go
          r
        ];
        const w = [0, ease(clamp01((p - 0.1) / 0.15)), ease(clamp01((p - 0.27) / 0.2)), clamp01((p - state.launchAt) / 0.05), ease(clamp01((p - 0.78) / 0.17))];
        let cur = stages[0];
        for (let i = 1; i < stages.length; i++) {
          const nx = stages[i];
          cur = { x: lerp(cur.x, nx.x, w[i]), y: lerp(cur.y, nx.y, w[i]), z: lerp(cur.z, nx.z, w[i]), ex: lerp(cur.ex, nx.ex, w[i]) };
        }
        from.pose2 = cur;
      }
      if (state.handArrow) state.handArrow.visible = p > 0.24 && !state.launched;
    } else if (kind === 'crossbow') {
      const k = ease(clamp01(p / 0.3)) * (1 - ease(clamp01((p - 0.5) / 0.3)));
      from.armPose = { x: lerp(a.x, -1.5, k), y: a.y, z: lerp(a.z, -0.1, k), e: lerp(a.ex, -0.1, k), tw: 0, lean: (kind === 'bow' ? -0.07 : 0.05) * k };
      from.twist += -0.15 * k;
    } else if (kind === 'sling') {
      const k = ease(clamp01(p / 0.2)) * (1 - ease(clamp01((p - 0.48) / 0.25)));
      from.armPose = { x: lerp(a.x, -2.9, k), y: a.y, z: lerp(a.z, -0.2, k), e: lerp(a.ex, -0.3, k), tw: 0, lean: -0.04 * k };
      if (p < 0.45) from.twist += Math.sin(p * 45) * 0.18 * k;
    } else {
      const w = ease(clamp01(p / 0.4)), s = ease(clamp01((p - 0.4) / 0.1)), r = ease(clamp01((p - 0.62) / 0.3));
      const x = lerp(lerp(lerp(a.x, -2.7, w), -1.2, s), a.x, r);
      from.armPose = { x, y: a.y, z: lerp(a.z, -0.2, w * (1 - r)), e: lerp(a.ex, -0.3, w * (1 - s)), tw: 0, lean: (-0.12 * w + 0.4 * s) * (1 - r) };
    }
    from.lean += from.armPose.lean;
  }

  function begin(step) {
    const fromO = step.fs === 'p' ? lookup.party(step.fi) : lookup.monster(step.fi);
    let toO = step.ts === 'p' ? lookup.party(step.ti) : lookup.monster(step.ti);
    const from = actorOf(fromO, step.fs);
    let rk = from && step.t !== 'spell' ? rangedKind(step, fromO) : null;
    if (rk && !from.arm) rk = null;
    if (rk && !rk.always) {
      const tmpTo = step.ts === 'p' ? lookup.party(step.ti) : lookup.monster(step.ti);
      const gap = tmpTo ? fromO.position.distanceTo(tmpTo.position) : 0;
      if (gap < 2.2 && front.has(fromO)) rk = null;
    }
    const ceremony = step.t === 'spell' && step.fs === 'p' && step.ts === 'p' && step.ti >= 0 && step.fi !== step.ti
      && /raise dead|resurrect/i.test(step.spell || '');
    let to = ceremony ? corpseStub(toO) : actorOf(toO, step.ts);
    // Melee fighters (the front three of the party, and monsters facing them) hold one foe until it falls;
    // the rear rank and anyone with no foe to close on strike from where they stand.
    let still = false;
    if (from && to && step.t !== 'spell' && !rk) {
      const canMove = step.fs === 'm' || front.has(fromO);
      const meleeFoe = step.fs === 'p' || front.has(toO);
      if (from.boundO && !aliveO(from.boundO, step.ts)) from.boundO = null;
      if (!from.boundO && canMove && meleeFoe) from.boundO = toO;
      if (from.boundO && canMove) { toO = from.boundO; to = actorOf(toO, step.ts); } else still = true;
    }
    const state = { step, from, to, age: 0, duration: ceremony ? 5.5 : step.t === 'spell' ? STEP_SPELL : STEP_HIT + Math.random() * 0.3, triggered: false, ceremony };
    if (step.t === 'spell') {
      if (from) from.casting = true;
      state.touch = !!(from && to && from !== to && step.ts === step.fs);
      if (state.touch) {
        const now = x => x.home.clone().add(x.stay).add(x.wander);
        const tp = now(to), fp = now(from);
        const dir = tp.clone().sub(fp); dir.y = 0;
        const gap = dir.length();
        dir.normalize();
        state.dir = dir;
        state.goal = dir.clone().multiplyScalar(Math.max(0, gap - (ceremony ? 1.0 : 1.15)));
        if (ceremony) {
          from.armsRest = (from.o.userData.arms ?? []).map(a => ({ x: a.shoulder.rotation.x, y: a.shoulder.rotation.y, z: a.shoulder.rotation.z, ex: a.elbow ? a.elbow.rotation.x : 0 }));
        }
      } else {
        playSpell(step);
      }
      return state;
    }
    if (from) from.attacking = true;
    if (from && to && rk) {
      const now = x => x.home.clone().add(x.stay).add(x.wander);
      const dir = now(to).sub(now(from)); dir.y = 0;
      dir.normalize();
      state.ranged = rk.kind;
      state.style = 'shoot';
      state.goal = new THREE.Vector3();
      state.dir = dir;
      const archer = rk.kind === 'bow';
      state.duration = STEP_HIT + (archer ? 1.5 : rk.kind === 'crossbow' ? 0.4 : 0.8);
      state.launchAt = archer ? 0.62 : rk.kind === 'crossbow' ? 0.42 : 0.5;
      state.flight = 0.4;
      state.impactAt = state.launchAt + state.flight / state.duration;
      // The off hand fetches an arrow from the quiver, nocks it and draws.
      const off = archer ? from.o.userData.arms?.find(a => a !== from.arm) : null;
      if (off) {
        const rest = from.offArm === off ? from.offRest : null;
        from.offArm = off;
        from.offRest = rest ?? { x: off.shoulder.rotation.x, y: off.shoulder.rotation.y, z: off.shoulder.rotation.z, ex: off.elbow ? off.elbow.rotation.x : 0 };
        const arrow = projectileMesh('bow');
        arrow.scale.setScalar(1.3);
        arrow.rotation.x = Math.PI / 2;
        arrow.visible = false;
        (off.hand ?? off.elbow ?? off.shoulder).add(arrow);
        state.handArrow = arrow;
      }
      return state;
    }
    if (from && to) {
      const weapon = String(from.o.userData.weaponKind ?? 'none').toLowerCase();
      const canKick = !!(from.legs && from.legs.length === 2);
      if (from.arm) {
        const styles = weapon === 'dagger' ? ['dagger', 'dagger', 'low']
          : weapon === 'spear' ? ['thrust', 'thrust', 'low']
          : weapon === 'staff' ? ['sweep', 'thrust', 'sweep']
          : weapon === 'axe' || weapon === 'mace' ? ['chop', 'chop', 'diagonal']
          : ['overhead', 'diagonal', 'horizontal', 'diagonal', 'thrust'];
        state.style = pick(styles);
        if (canKick && Math.random() < 0.15) state.style = 'kick';
      } else if (from.limbs.length) {
        state.style = pick(canKick ? ['punch', 'punch', 'hook', 'hook', 'smash', 'kick'] : ['punch', 'hook', 'smash']);
        if (state.style === 'smash') state.limbs = from.limbs;
        else if (state.style !== 'kick') state.limbs = [pick(from.limbs)];
      } else {
        state.style = 'pounce';
      }
      state.kickIdx = Math.random() < 0.5 ? 0 : 1;
      // Strike from a random side: the attacker circles to a point around the target.
      const now = (x) => x.home.clone().add(x.stay).add(x.wander);
      const tp = now(to), fp = now(from);
      const dir = tp.clone().sub(fp); dir.y = 0;
      const gap = Math.max(0.01, dir.length());
      dir.normalize();
      const angle = from.angle;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const approach = new THREE.Vector3(dir.x * ca - dir.z * sa, 0, dir.x * sa + dir.z * ca);
      const reach = ({ thrust: 1.9, low: 1.9, dagger: 1.3, sweep: 1.8, punch: 1.7, kick: 1.8, smash: 1.6 }[state.style] ?? 1.5) + Math.random() * 0.3;
      const goal = tp.clone().addScaledVector(approach, -reach).sub(fp);
      goal.y = 0;
      if (still || gap < reach + 0.4) goal.set(0, 0, 0);
      state.goal = goal;
      state.dir = dir;
    }
    return state;
  }

  function impact(state) {
    const { step, from, to } = state;
    if (!to) return;
    const o = to.o;
    const chest = o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.1 * Math.max(1, o.scale.y), 0));
    const dir = state.dir ?? new THREE.Vector3(0, 0, 1);
    if (step.t === 'hit') {
      floatText(o, step.dmg > 0 ? `-${step.dmg}` : 'HIT', '#ff4a3a');
      sparks(chest, 0xff3020, 12 + Math.min(14, step.dmg));
    } else {
      floatText(o, 'MISS', '#e8e8e8');
    }
    if (state.ranged) return;
    // A streak shows the path of the weapon through the air.
    const hitMat = flameMat(step.t === 'hit' ? 0xfff0c0 : 0xb8c8e0);
    let trail;
    const yaw = Math.atan2(dir.x, dir.z);
    const off = step.t === 'hit' ? 0 : (Math.random() < 0.5 ? -0.7 : 0.7);
    const straight = ['thrust', 'low', 'dagger', 'punch', 'kick'].includes(state.style);
    if (straight) {
      trail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.05, 1.8, 6), hitMat);
      trail.rotation.set(Math.PI / 2, 0, 0);
      const holder = new THREE.Group();
      holder.add(trail); trail.position.z = -0.8;
      holder.rotation.y = yaw;
      holder.position.copy(chest).add(new THREE.Vector3(dir.z * off, (state.style === 'low' || state.style === 'kick') ? -0.35 : 0, -dir.x * off));
      add(holder, 0.25, p => { hitMat.opacity = 0.9 * (1 - p); trail.scale.set(1, 1 + p, 1); });
    } else {
      trail = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 6, 24, Math.PI * 0.75), hitMat);
      const holder = new THREE.Group();
      holder.add(trail);
      trail.rotation.z = state.style === 'overhead' || state.style === 'chop' ? Math.PI * 0.62 : Math.PI * 0.12;
      if (state.style === 'horizontal' || state.style === 'sweep') holder.rotation.set(Math.PI / 2, 0, 0);
      const outer = new THREE.Group();
      outer.add(holder);
      outer.rotation.y = yaw + Math.PI / 2;
      if (state.style === 'diagonal') holder.rotation.z = (Math.random() < 0.5 ? 1 : -1) * 0.7;
      outer.position.copy(chest).add(new THREE.Vector3(dir.z * off, 0, -dir.x * off));
      add(outer, 0.3, p => { hitMat.opacity = 0.9 * (1 - p); outer.scale.setScalar(0.85 + p * 0.3); });
    }
  }

  // Adds this step's contribution to its fighters for the frame.
  function update(state, dt) {
    state.age += dt;
    const p = Math.min(1, state.age / state.duration);
    const { step, from, to } = state;

    if (step.t === 'spell' && state.touch && state.ceremony) {
      // The healer walks up, goes down on one knee beside the body, holds both hands out over it, then lifts them
      // to the sky while the light rises.
      const near = p < 0.2 ? ease(p / 0.2) : p < 0.88 ? 1 : 1 - ease((p - 0.88) / 0.12);
      from.atk.addScaledVector(state.goal, near);
      from.yawGoal = Math.atan2(state.dir.x, state.dir.z);
      from.kneel = ease((p - 0.14) / 0.14) * (1 - ease((p - 0.8) / 0.1));
      const reach = ease((p - 0.28) / 0.1) * (1 - ease((p - 0.82) / 0.08));
      const sky = ease((p - 0.52) / 0.12) * (1 - ease((p - 0.76) / 0.08));
      from.cer = { reach, sky, t: state.age };
      from.lean += 0.3 * from.kneel * (1 - sky);
      if (!state.triggered && p >= 0.3) { state.triggered = true; playSpell(step); }
      return p >= 1;
    }
    if (step.t === 'spell' && state.touch) {
      // Walk up to the patient, reach out with the casting arm and touch while the light plays.
      const near = p < 0.22 ? ease(p / 0.22) : p < 0.85 ? 1 : 1 - ease((p - 0.85) / 0.15);
      from.atk.addScaledVector(state.goal, near);
      from.yawGoal = Math.atan2(state.dir.x, state.dir.z);
      const reach = clamp01((p - 0.15) / 0.15) * (p > 0.85 ? 1 - ease((p - 0.85) / 0.15) : 1);
      if (from.arm) from.armPose = { x: lerp(from.armRest.x, -1.45, reach), y: from.armRest.y, z: lerp(from.armRest.z, -0.1, reach), e: lerp(from.armRest.ex, -0.15, reach), tw: 0, lean: 0.1 * reach };
      if (!state.triggered && p >= 0.3) { state.triggered = true; playSpell(step); }
      return p >= 1;
    }
    if (step.t === 'spell') {
      if (from) {
        const raise = Math.sin(Math.min(1, p / 0.6) * Math.PI);
        if (from.arm && /finger of death/i.test(step.spell || '')) {
          // straight arm held out toward the victim for the whole spell
          const pt = clamp01(p / 0.15) * (p > 0.85 ? 1 - ease((p - 0.85) / 0.15) : 1);
          from.armPose = { x: lerp(from.armRest.x, -1.55, pt), y: from.armRest.y, z: lerp(from.armRest.z, -0.05, pt), e: lerp(from.armRest.ex, 0, pt), tw: 0, lean: 0.08 * pt };
          if (to) from.yawGoal = Math.atan2(to.home.x - from.home.x, to.home.z - from.home.z);
        } else if (from.arm) from.armPose = { x: lerp(from.armRest.x, -2.7, raise), y: from.armRest.y, z: lerp(from.armRest.z, -0.35, raise), e: lerp(from.armRest.ex, -0.4, raise), tw: 0, lean: -0.05 * raise };
        from.hop += Math.max(0, Math.sin(Math.min(1, p / 0.6) * Math.PI)) * 0.08;
      }
      return p >= 1;
    }
    if (!from || !to) return p >= 1;

    // 0..0.3 close in, then swing; the fighter keeps the ground it gained.
    const approach = p < 0.3 ? ease(p / 0.3) : 1;
    from.atk.addScaledVector(state.goal, approach);
    from.yawGoal = Math.atan2(state.dir.x, state.dir.z);

    const q = clamp01((p - 0.22) / 0.4);
    if (state.ranged) {
      rangedPose(state, p);
      if (!state.launched && p >= state.launchAt) {
        state.launched = true;
        if (state.handArrow) { state.handArrow.removeFromParent(); state.handArrow = null; }
        launchProjectile(state, state.flight);
      }
    } else if (state.style === 'kick') {
      if (q > 0 && q < 1) {
        const weights = swingWeights(q);
        const bl = (w, h) => w * weights.wind + h * weights.hit;
        from.kickLeg = { idx: state.kickIdx, hip: bl(0.5, -1.4), knee: bl(1.1, 0.12) };
        from.lean += bl(-0.2, 0.12);
        from.twist += bl(-0.2, 0.25) * (state.kickIdx ? 1 : -1);
      }
    } else if (state.limbs) {
      if (q > 0 && q < 1) {
        const key = FISTS[state.style];
        state.limbs.forEach((l, i) => {
          const pose = fistPose(l, key, q);
          l.pose = pose;
          if (i === 0) { from.twist += pose.tw; from.lean += pose.lean; }
        });
      }
    } else if (from.arm) {
      if (q > 0 && q < 1) {
        const pose = swingPose(from, state.style, q);
        from.armPose = pose;
        from.twist += pose.tw; from.lean += pose.lean;
      }
    } else {
      // Animals pounce: rear up, then dip the head and hop through the target.
      if (q > 0 && q < 1) {
        const weights = swingWeights(q);
        from.pitch -= weights.wind * 0.3 + weights.hit * 0.4;
        from.hop += Math.max(0, Math.sin(q * Math.PI)) * 0.25;
      }
    }

    const impactAt = state.ranged ? state.impactAt : 0.42;
    if (!state.triggered && p >= impactAt) {
      state.triggered = true;
      state.block = step.t !== 'hit' && !!to.o.userData.hasShield && !!to.o.userData.arms?.some(a => a !== to.arm) && Math.random() < 0.5;
      impact(state);
    }
    if (state.triggered) {
      const r = clamp01((p - impactAt) / 0.3);
      const env = Math.sin(r * Math.PI);
      if (step.t === 'hit') {
        const force = 0.45 + Math.min(1.1, (step.dmg ?? 0) * 0.05);
        to.rec.addScaledVector(state.dir, force * env);
        to.roll += env * 0.18 * (state.goal.x > 0 ? 1 : -1);
        to.pitch -= env * 0.12;
        to.lean -= env * 0.18;
        if (to.arm && !to.attacking && !to.casting) {
          const rest = to.armRest;
          to.armPose = { x: lerp(rest.x, -0.55, env), y: rest.y, z: lerp(rest.z, -0.18, env), e: lerp(rest.ex, -0.8, env) };
        }
      } else if (state.block && !to.attacking && !to.casting) {
        const off = to.o.userData.arms?.find(a => a !== to.arm);
        if (off) {
          if (to.offArm !== off) {
            to.offArm = off;
            to.offRest = { x: off.shoulder.rotation.x, y: off.shoulder.rotation.y, z: off.shoulder.rotation.z, ex: off.elbow?.rotation.x ?? 0 };
          }
          const r = to.offRest;
          to.pose2 = { x: lerp(r.x, -1.1, env), y: r.y, z: lerp(r.z, 0.25, env), ex: lerp(r.ex, -0.8, env) };
          to.rec.addScaledVector(state.dir, 0.12 * env);
          to.lean -= 0.08 * env;
        }
      } else {
        // Dodge: step sideways, away from the swing.
        const sgn = state.goal.x * state.dir.z - state.goal.z * state.dir.x >= 0 ? 1 : -1;
        to.rec.add(new THREE.Vector3(state.dir.z * sgn, 0, -state.dir.x * sgn).multiplyScalar(0.9 * env));
        to.hop += env * 0.12;
        to.roll += sgn * env * 0.2;
        to.twist += sgn * env * 0.15;
      }
    }
    if (p >= 1) { from.stay.add(state.goal); if (state.handArrow) { state.handArrow.removeFromParent(); state.handArrow = null; } if (state.ranged) from.pose2 = null; }
    return p >= 1;
  }

  // Pose of the weapon arm through one swing (q 0..1).
  function swingPose(a, style, q) {
    const s = SWINGS[style];
    const rest = a.armRest;
    const weights = swingWeights(q);
    const blend = (w, h, r) => r + (w - r) * weights.wind + (h - r) * weights.hit;
    return {
      x: blend(s.wind.x, s.hit.x, rest.x), y: blend(s.wind.y, s.hit.y, rest.y), z: blend(s.wind.z, s.hit.z, rest.z),
      e: blend(s.wind.e, s.hit.e, rest.ex), tw: blend(s.wind.tw, s.hit.tw, 0), lean: blend(s.wind.lean, s.hit.lean, 0)
    };
  }

  const active = [];
  let queue = [];
  let onDone = null;
  let finalState = null;
  let sinceStart = 0;
  let settling = 0;
  let playing = false;
  let speed = 1;
  const MAX_PARALLEL = 4;

  function play(steps, monstersAlive, done) {
    actors.clear();
    front = new Set();
    for (let i = 0; i < lookup.partyCount() && front.size < 3; i++) if (!lookup.partyDead?.(i)) front.add(lookup.party(i));
    for (let i = 0; i < lookup.partyCount(); i++) if (!lookup.partyDead?.(i)) actorOf(lookup.party(i), 'p');
    for (let i = 0; i < lookup.monsterCount(); i++) { const m = lookup.monster(i); if (m && m.visible) actorOf(m, 'm'); }
    queue = steps.slice();
    active.length = 0;
    finalState = monstersAlive;
    onDone = done;
    sinceStart = 1;
    settling = 0;
    playing = true;
  }

  function canStart(step) {
    const fromO = step.fs === 'p' ? lookup.party(step.fi) : lookup.monster(step.fi);
    const a = actors.get(fromO);
    if (!a) return true;
    if (a.attacking || a.casting) return false;
    if (step.t === 'spell' && active.some(s => s.step.t === 'spell')) return false;
    return true;
  }

  function resetFrame() {
    for (const a of actors.values()) {
      a.atk.set(0, 0, 0); a.rec.set(0, 0, 0);
      a.roll = 0; a.pitch = 0; a.hop = 0; a.twist = 0; a.lean = 0; a.armPose = null; a.yawGoal = null; a.kickLeg = null; a.kneel = 0; a.cer = null; a.pose2 = null; a.limbs.forEach(l => { l.pose = null; });
    }
  }

  function applyActors(dt, wander) {
    for (const a of actors.values()) {
      if (a.o.userData.fxDead) continue;
      // Fighters shuffle about their spot, picking a new place now and then.
      a.wanderT -= dt;
      if (!wander) a.wanderGoal.set(0, 0, 0);
      else if (a.wanderT <= 0) {
        a.wanderT = 0.9 + Math.random() * 1.6;
        a.wanderGoal.set((Math.random() - 0.5) * 2 * a.radius, 0, (Math.random() - 0.5) * 2 * a.radius);
      }
      const toGoal = a.wanderGoal.clone().sub(a.wander);
      const step = Math.min(toGoal.length(), 1.1 * dt);
      if (step > 0) a.wander.addScaledVector(toGoal.normalize(), step);

      const x = a.home.x + a.stay.x + a.wander.x + a.atk.x + a.rec.x;
      const z = a.home.z + a.stay.z + a.wander.z + a.atk.z + a.rec.z;
      const gy = lookup.ground ? lookup.ground(x, z) - lookup.ground(a.home.x, a.home.z) : 0;
      const o = a.o;
      o.position.set(x, a.home.y + gy + a.hop - 0.48 * (o.scale.y || 1) * a.kneel, z);

      const moved = Math.hypot(x - a.lastPos.x, z - a.lastPos.z) / Math.max(dt, 1e-4);
      a.speed = lerp(a.speed, moved, 1 - Math.exp(-dt * 17));
      a.lastPos.set(x, o.position.y, z);
      const amp = Math.min(1, a.speed / 1.8);

      // Face the foe; otherwise turn slowly toward the direction of travel, then back to the rest heading.
      let yaw = a.baseYaw;
      if (a.yawGoal !== null) yaw = a.yawGoal;
      o.rotation.y = angleLerp(o.rotation.y, yaw, 1 - Math.exp(-dt * 9));
      o.rotation.x = a.pitch;
      o.rotation.z = a.roll;

      if (a.legs) {
        a.stride += dt * (4 + a.speed * 3);
        a.legs.forEach((leg, i) => {
          const ph = a.stride + i * Math.PI;
          let hip = -Math.sin(ph) * 0.55 * amp;
          let knee = Math.max(0, Math.cos(ph)) * 0.8 * amp;
          if (a.kickLeg) {
            hip = i === a.kickLeg.idx ? a.kickLeg.hip : 0.05;
            knee = i === a.kickLeg.idx ? a.kickLeg.knee : 0.1;
          }
          if (a.kneel > 0 && a.legs.length === 2) {
            hip = lerp(hip, i === 0 ? -1.45 : 0.1, a.kneel);
            knee = lerp(knee, i === 0 ? 1.5 : 1.55, a.kneel);
          }
          const blend = 1 - Math.exp(-dt * 16);
          leg.hip.rotation.x = angleLerp(leg.hip.rotation.x, hip, blend);
          leg.knee.rotation.x = angleLerp(leg.knee.rotation.x, knee, blend);
          if (leg.boot) leg.boot.rotation.x = angleLerp(leg.boot.rotation.x, -(leg.hip.rotation.x + leg.knee.rotation.x) * 0.5, blend);
        });
      } else {
        o.position.y += Math.abs(Math.sin(a.stride)) * 0.05 * amp;
        a.stride += dt * (4 + a.speed * 3);
      }

      if (a.arm) {
        const pose = a.armPose;
        const sh = a.arm.shoulder;
        sh.rotation.x = angleLerp(sh.rotation.x, pose ? pose.x : a.armRest.x, 1 - Math.exp(-dt * (pose ? 30 : 8)));
        sh.rotation.y = angleLerp(sh.rotation.y, pose ? pose.y : a.armRest.y, 1 - Math.exp(-dt * 20));
        sh.rotation.z = angleLerp(sh.rotation.z, pose ? pose.z : a.armRest.z, 1 - Math.exp(-dt * (pose ? 30 : 8)));
        if (a.arm.elbow) a.arm.elbow.rotation.x = angleLerp(a.arm.elbow.rotation.x, pose ? pose.e : a.armRest.ex, 1 - Math.exp(-dt * 25));
      }
      a.limbs.forEach(l => {
        const pose = l.pose;
        l.sh.rotation.x = angleLerp(l.sh.rotation.x, pose ? pose.x : l.rest.x, 1 - Math.exp(-dt * (pose ? 30 : 8)));
        l.sh.rotation.y = angleLerp(l.sh.rotation.y, pose ? pose.y : l.rest.y, 1 - Math.exp(-dt * 20));
        l.sh.rotation.z = angleLerp(l.sh.rotation.z, pose ? pose.z : l.rest.z, 1 - Math.exp(-dt * (pose ? 30 : 8)));
      });
      if (a.offArm && a.offRest) {
        const t = a.pose2 ?? a.offRest, k = 1 - Math.exp(-dt * (a.pose2 ? 18 : 8));
        a.offArm.shoulder.rotation.x = angleLerp(a.offArm.shoulder.rotation.x, t.x, k);
        a.offArm.shoulder.rotation.y = angleLerp(a.offArm.shoulder.rotation.y, t.y, k);
        a.offArm.shoulder.rotation.z = angleLerp(a.offArm.shoulder.rotation.z, t.z, k);
        if (a.offArm.elbow) a.offArm.elbow.rotation.x = angleLerp(a.offArm.elbow.rotation.x, t.ex, k);
      }
      if (a.cer && a.armsRest) {
        const { reach, sky, t } = a.cer;
        (a.o.userData.arms ?? []).forEach((arm, j) => {
          const r = a.armsRest[j];
          if (!r) return;
          const m = j === 0 ? 1 : -1;
          const sway = Math.sin(t * 5 + j * 1.7) * 0.05 * reach;
          arm.shoulder.rotation.x = lerp(r.x, lerp(-1.3, -2.8, sky) + sway, reach);
          arm.shoulder.rotation.y = lerp(r.y, 0, reach);
          arm.shoulder.rotation.z = lerp(r.z, m * lerp(0.12, 0.3, sky), reach);
          if (arm.elbow) arm.elbow.rotation.x = lerp(r.ex, lerp(-0.45, -0.2, sky), reach);
        });
      }
      if (a.twistObj) {
        a.twistObj.rotation.y = angleLerp(a.twistObj.rotation.y, a.twistRest.y + a.twist, 1 - Math.exp(-dt * 20));
        a.twistObj.rotation.x = angleLerp(a.twistObj.rotation.x, a.twistRest.x + a.lean, 1 - Math.exp(-dt * 20));
      }
      a.o.userData.animateSecondary?.(dt, Math.max(amp, Math.abs(a.twist), Math.abs(a.lean)), a.stride);
    }
  }

  function setSpeed(s) { speed = Math.min(8, Math.max(0.25, s)); return speed; }

  // A fallen monster topples onto its back and stays there; main.js removes the corpse after a while.
  function fall(o, animated) {
    if (!o || o.userData.fxDead) return;
    o.userData.fxDead = true;
    const y = o.position.y;
    const box = new THREE.Box3().setFromObject(o);
    const sc = o.scale.x || 1;
    const h = Math.max(0.5, (box.max.y - box.min.y) / sc);
    const wide = Math.max(0.4, (box.max.x - box.min.x) / sc);
    // Limbs go slack, and blood pools under and splatters over the body.
    const ud = o.userData;
    ud.arms?.forEach?.((a, j) => {
      if (!a.shoulder) return;
      a.shoulder.rotation.x = 0.15 * (j ? -1 : 1);
      a.shoulder.rotation.z = (j === 0 ? 0.55 : -0.55) + 0.1 * (j ? -1 : 1);
      if (a.elbow) a.elbow.rotation.x = -0.2;
    });
    ud.legs?.forEach?.((l, j) => {
      if (!l.hip) return;
      l.hip.rotation.z = (j === 0 ? 0.18 : -0.22);
      l.hip.rotation.x = 0.1 * (j ? 1 : -1);
      if (l.knee) l.knee.rotation.x = 0;
    });
    const blood = new THREE.Group();
    const redMat = () => new THREE.MeshStandardMaterial({ color: 0x6b0b0b, roughness: 0.25, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(Math.min(0.9, Math.max(0.3, wide * 0.4)), 24), redMat());
    pool.scale.set(1.1, 0.8, 1);
    pool.position.set(0, h * 0.45, -0.1);
    blood.add(pool);
    for (let i = 0; i < 2; i++) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.05 + Math.random() * 0.06, 10), redMat());
      const a = Math.random() * Math.PI * 2, r = wide * (0.35 + Math.random() * 0.4);
      d.position.set(Math.cos(a) * r, h * 0.45 + Math.sin(a) * r * 0.9, -0.098);
      blood.add(d);
    }
    // Wounds on the body facing up (local +z once the body lies on its back).
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.05 + Math.random() * 0.04, 8, 6), redMat());
      w.scale.z = 0.35;
      w.position.set((Math.random() - 0.5) * wide * 0.7, h * (0.5 + Math.random() * 0.25), wide * 0.28 + 0.02);
      blood.add(w);
    }
    blood.scale.setScalar(0.001);
    o.add(blood);
    const set = p => {
      o.rotation.x = -Math.PI / 2 * p;
      o.position.y = y + 0.12 * p;
      blood.scale.setScalar(Math.max(0.001, p * p));
    };
    if (animated) add(new THREE.Object3D(), 0.7, p => set(p * p * (3 - 2 * p)));
    else set(1);
  }

  function endRound() {
    if (finalState) {
      finalState.forEach((alive, i) => {
        const o = lookup.monster(i);
        if (o && !alive) fall(o, true);
      });
    }
  }

  function complete() {
    for (const a of actors.values()) {
      restoreActor(a);
      engaged.set(a.o, { home: a.home.clone(), stay: a.stay.clone(), pos: a.o.position.clone(), boundO: a.boundO, angle: a.angle });
    }
    actors.clear();
    playing = false;
    [...pendingKinds].forEach(startLinger);
    const cb = onDone;
    onDone = null;
    if (cb) cb();
  }

  // Finishes the round at once: every blow is dropped, positions are restored and the dead are removed.
  function skip() {
    if (!playing) return;
    queue = [];
    active.length = 0;
    for (const e of effects) scene.remove(e.obj);
    effects.length = 0;
    if (finalState) finalState.forEach((alive, i) => {
      const o = lookup.monster(i);
      if (o && !alive) fall(o, false);
    });
    complete();
  }

  function tick(rawDt) {
    const dt = rawDt * speed;
    tickLingering(rawDt, !playing);
    syncPoison(rawDt);
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      e.age += dt;
      const p = Math.min(1, e.age / e.life);
      e.update?.(p);
      if (p >= 1) {
        scene.remove(e.obj);
        e.obj.traverse?.(o => { o.geometry?.dispose?.(); });
        effects.splice(i, 1);
      }
    }
    if (!playing) return;

    resetFrame();
    sinceStart += dt;
    // Start further blows while others are still in flight, so several exchanges overlap.
    while (queue.length && active.length < MAX_PARALLEL && sinceStart >= 0.35) {
      const idx = queue.findIndex(canStart);
      if (idx < 0) break;
      const state = begin(queue.splice(idx, 1)[0]);
      active.push(state);
      sinceStart = 0;
    }
    for (let i = active.length - 1; i >= 0; i--) {
      if (update(active[i], dt)) {
        const s = active.splice(i, 1)[0];
        if (s.from) { s.from.attacking = false; s.from.casting = false; }
      }
    }

    const fighting = queue.length > 0 || active.length > 0;
    if (!fighting && settling === 0) { endRound(); settling = 0.0001; }
    if (settling > 0) settling += dt;
    applyActors(dt, fighting);
    if (settling > 1.0) complete();
  }

  // Forgets who stands where; called when an encounter ends or a new one starts.
  function reset() { engaged.clear(); }

  function setInvisible(flags) { statusInvis = new Set((flags ?? []).map((v, i) => (v ? i : -1)).filter(i => i >= 0)); }
  return { play, tick, reset, fall, setLingering, setCampBuffs, setInvisible, clearLingering, trapFx, setPoisoned, skip, setSpeed, get speed() { return speed; }, get busy() { return playing; } };
}
