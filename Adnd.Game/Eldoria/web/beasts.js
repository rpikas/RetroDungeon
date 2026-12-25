import { buildHood } from './figure.js';
import { attachRealHead } from './realhead.js';
import { buildWeapon, makeKit } from './gear.js';

// Species-specific monster models. Each builder gets the creature context from creatures.js (materials, ellipsoid and
// limb helpers) and returns a group that faces +z and stands on y = 0, with an optional userData.tick(t) idle animation.

export const lighten = (T, hex, f) => new T.Color(hex).multiplyScalar(f).getHex();

// Smooth (non-lumpy) ellipsoid for hard shells, teeth and horns.
export function smooth(T, rx, ry, rz, m, pos, rot) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 20), m);
  mesh.scale.set(rx, ry, rz);
  if (pos) mesh.position.copy(pos);
  if (rot) mesh.rotation.set(rot.x ?? 0, rot.y ?? 0, rot.z ?? 0);
  return mesh;
}

// A cone whose axis runs from a to b.
export function spike(T, a, b, r, m) {
  const dir = b.clone().sub(a);
  const mesh = new T.Mesh(new T.ConeGeometry(r, dir.length(), 10), m);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

// Taper a curved surface through a series of radii, keeping its ends on the centreline.
export function tapered(T, points, radii, material, sides = 10) {
  const curve = new T.CatmullRomCurve3(points);
  return profiledTube(T, curve, (points.length - 1) * 5, sides, material, u => {
    const f = curve.getUtoTmapping(u) * (radii.length - 1);
    const j = Math.min(Math.floor(f), radii.length - 2);
    return T.MathUtils.lerp(radii[j], radii[j + 1], f - j);
  });
}

export function profiledTube(T, curve, steps, sides, material, radiusAt) {
  const geo = new T.TubeGeometry(curve, steps, 1, sides);
  const p = geo.attributes.position;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, r = radiusAt(u);
    const c = curve.getPointAt(u);
    for (let k = i * (sides + 1); k < (i + 1) * (sides + 1); k++) {
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r);
    }
  }
  geo.computeVertexNormals();
  return new T.Mesh(geo, material);
}

// The ghast shares the ghoul's skull. Anchor its details after the crouch has reshaped the mesh.
export function addGhastFeatures(T, model) {
  const skull = model.getObjectByName('Object_4');
  if (!skull) return;
  const box = new T.Box3().setFromObject(skull, true);
  const face = new T.Group(), V = (x, y, z) => new T.Vector3(x, y, z);
  box.getCenter(face.position);
  face.scale.setScalar(box.max.y - box.min.y);
  model.add(face);
  const hair = new T.MeshStandardMaterial({ color: 0x211c1c, roughness: 0.72 });
  const bone = new T.MeshStandardMaterial({ color: 0xd9caab });
  const eye = new T.MeshStandardMaterial({ color: 0xc7e4bf, emissive: 0x879d77 });
  const flesh = new T.MeshStandardMaterial({ color: 0x764c45 });
  for (const s of [-1, 1]) {
    face.add(smooth(T, 0.042, 0.022, 0.027, eye, V(s * 0.11, 0.126, 0.254), { z: s * 0.22 }));
    face.add(spike(T, V(s * 0.105, -0.039, 0.239), V(s * 0.09, -0.177, 0.241), 0.031, bone));
    face.add(tapered(T, [V(s * 0.174, 0.045, 0), V(s * 0.245, 0.093, -0.024), V(s * 0.38, 0.226, -0.09)], [0.066, 0.046, 0], flesh));
    for (let i = 0; i < 15; i++) {
      const f = i / 14;
      face.add(tapered(T, [V(s * 0.113, 0.359, 0.12 - f * 0.28),
        V(s * (0.25 - 0.14 * f * f), 0.18, 0.05 - 0.42 * f),
        V(s * (0.29 - 0.16 * f * f + 0.027 * Math.sin(i * 3.7)), -0.141, 0.04 - 0.56 * f),
        V(s * (0.32 + 0.047 * Math.sin(i * 7)), -0.48 - (i % 5) * 0.081, 0.11 - f * 0.68)],
      [0.022, 0.033, 0.022, 0], hair, 6));
    }
  }
  const tongue = tapered(T, [V(0, 0, 0), V(0, -0.084, 0.188), V(-0.02, -0.211, 0.234),
    V(0.061, -0.325, 0.26), V(0.038, -0.417, 0.255)], [0.052, 0.047, 0.036, 0.02, 0],
  new T.MeshStandardMaterial({ color: 0x853943, roughness: 0.28 }));
  tongue.position.set(0, -0.186, 0.163);
  face.add(tongue);
  return t => { tongue.rotation.z = 0.14 * Math.sin(t * 3.3); };
}

export function buildTick({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), body = new T.Group(), mouth = new T.Group();
  const hide = mat(spec.color, 'skin', { roughness: 0.49 });
  const shell = mat(0x351a12, 'skin', { roughness: 0.32 });
  const rim = mat(0x79412a, 'skin', { roughness: 0.45 });
  const horn = flat(0x0d0907, { roughness: 0.18 });
  g.add(body);
  body.position.y = 0.205;
  const sac = smooth(T, 0.36, 0.21, 0.475, hide, V(0, 0.026, -0.075));
  sac.rotation.x = 0.066;
  const p = sac.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const crease = Math.exp(-((y - 0.06) ** 2) * 30);
    const f = 1 - 0.09 * z - crease * (0.082 + 0.052 * Math.cos(11 * Math.atan2(x, z)));
    p.setXYZ(i, x * f, y, z * f);
  }
  sac.geometry.computeVertexNormals();
  body.add(sac, smooth(T, 0.265, 0.158, 0.245, shell, V(0, 0.04, 0.197)));
  mouth.position.z = 0.37;
  body.add(mouth);
  mouth.add(smooth(T, 0.135, 0.088, 0.115, shell), spike(T, V(0, 0, 0.08), V(0, -0.1, 0.267), 0.033, horn));
  const legs = [];
  for (const s of [-1, 1]) {
    mouth.add(smooth(T, 0.032, 0.03, 0.029, horn, V(s * 0.096, 0.051, 0.073)));
    body.add(tapered(T, [V(s * 0.047, 0.113, 0.39), V(s * 0.133, 0.153, 0.303),
      V(s * 0.175, 0.159, 0.213), V(s * 0.131, 0.18, 0.124)], [0, 0.015, 0.012, 0], rim));
    mouth.add(tapered(T, [V(s * 0.08, 0, 0.05), V(s * 0.072, -0.02, 0.155), V(s * 0.038, -0.087, 0.203)], [0.038, 0.025, 0], rim));
    for (let i = 0; i < 4; i++) {
      const hip = new T.Group();
      hip.position.set(s * 0.19, 0.18, 0.273 - i * 0.146);
      g.add(hip);
      const reach = [0.49, 0.196, -0.147, -0.474][i];
      const width = [0.235, 0.446, 0.488, 0.392][i] * s;
      const knee = V(width * 0.68, 0.173, reach * 0.59);
      const ankle = V(width * 0.9, -0.12, reach * 0.85);
      const toe = V(width, -0.18, reach);
      hip.add(tapered(T, [V(0, 0, 0), knee.clone().multiplyScalar(0.65), knee, knee.clone().lerp(ankle, 0.3), ankle, toe],
        [0.057, 0.045, 0.032, 0.037, 0.016, 0], shell));
      hip.add(smooth(T, 0.037, 0.036, 0.037, rim, knee), smooth(T, 0.019, 0.019, 0.019, rim, ankle));
      for (const f of [0.34, 0.63]) {
        const base = knee.clone().lerp(ankle, f);
        hip.add(spike(T, base, base.clone().add(V(s * 0.048, -0.046, 0.012)), 0.017, horn));
      }
      legs.push({ hip, s, i, width });
    }
  }
  const pos = V(0, 0, 0), last = V(0, 0, 0);
  let phase = 0, previous, stride = 0;
  g.userData.tick = t => {
    g.getWorldPosition(pos);
    const distance = Math.hypot(pos.x - last.x, pos.z - last.z) / g.scale.x;
    const moving = previous !== undefined && t > previous && distance > 0.0001 && distance < 0.6;
    if (moving) phase += distance * Math.PI / 0.16;
    const dt = previous === undefined ? 0 : Math.max(0, t - previous);
    stride = T.MathUtils.damp(stride, moving ? 1 : 0, 22, dt);
    last.copy(pos);
    previous = t;
    sac.scale.y = 0.21 + 0.006 * Math.sin(t * 2.6);
    mouth.rotation.x = 0.1 + Math.sin(t * 3) * 0.12;
    mouth.rotation.y = Math.sin(t * 1.8) * 0.14;
    for (const { hip, s, i, width } of legs) {
      const step = phase + i * Math.PI;
      const probe = i === 0 ? 0.05 * Math.sin(t * 3 + s) : 0;
      hip.rotation.y = T.MathUtils.lerp(probe, 0.075 * Math.cos(step) / Math.abs(width), stride);
      hip.rotation.z = stride * Math.max(0, s * Math.sin(step)) * 0.056 / width;
    }
  };
  return g;
}

export function buildGiantWeasel({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), head = new T.Group(), jaw = new T.Group(), tail = new T.Group();
  const coat = color => mat(color, 'fur', { bumpScale: 0.09, roughness: 0.88 });
  const fur = coat(spec.color), mask = coat(0x39241d), cream = coat(0xe1c49b);
  const ivory = flat(0xf4e3c0), nail = flat(0xbd9a73), nose = flat(0x211715, { roughness: 0.3 });
  const eye = flat(0x100c09, { roughness: 0.12 }), mouth = flat(0x351117);
  const { sin, cos } = Math;
  const torso = tapered(T, [V(0,0.54,-1.01), V(0,0.62,-0.78), V(0,0.707,-0.41),
    V(0,0.605,0.04), V(0,0.493,0.48), V(0,0.412,0.72), V(0,0.395,0.893)],
    [0.09,0.344,0.402,0.368,0.34,0.269,0.176], fur, 32);
  g.add(torso, head, tail);
  tail.position.set(0,0.54,-0.84);
  tail.add(tapered(T, [V(0,0,0), V(0.08,-0.129,-0.33), V(0.36,-0.298,-0.643),
    V(0.76,-0.391,-0.83), V(1.035,-0.413,-0.868), V(1.16,-0.414,-0.83)],
    [0.116,0.144,0.155,0.136,0.101,0.007], fur, 22));
  head.position.set(0,0.394,1.005);
  head.add(smooth(T,0.345,0.278,0.318,fur,V(0,0.037,-0.028)));
  head.add(smooth(T,0.236,0.18,0.23,fur,V(0,0.007,0.113)));
  head.add(smooth(T,0.15,0.082,0.149,mouth,V(0,-0.12,0.189)));
  jaw.position.set(0,-0.113,0.064);
  head.add(jaw);
  jaw.add(smooth(T,0.136,0.058,0.163,cream,V(0,-0.046,0.126)));
  jaw.add(smooth(T,0.114,0.032,0.149,mouth,V(0,-0.009,0.129)));
  jaw.add(smooth(T,0.077,0.018,0.104,flat(0xae5452),V(0,0.016,0.155)));
  head.add(smooth(T,0.087,0.055,0.051,nose,V(0,-0.006,0.392)));
  const whiskers = [];
  const legs = [];
  for (const s of [-1,1]) {
    head.add(smooth(T,0.101,0.122,0.055,cream,V(s*0.247,0.187,-0.027),{z:s*0.35}));
    head.add(smooth(T,0.075,0.094,0.041,mask,V(s*0.251,0.186,-0.002),{z:s*0.35}));
    head.add(smooth(T,0.043,0.063,0.021,flat(0x925d49),V(s*0.26,0.193,0.022),{z:s*0.35}));
    head.add(smooth(T,0.126,0.069,0.073,mask,V(s*0.167,0.059,0.208),{y:s*0.59,z:s*0.28}));
    head.add(smooth(T,0.043,0.035,0.039,eye,V(s*0.154,0.065,0.28)));
    head.add(smooth(T,0.01,0.01,0.006,ivory,V(s*0.155+0.009,0.079,0.316)));
    head.add(smooth(T,0.127,0.052,0.064,fur,V(s*0.145,0.111,0.224),{y:s*0.51,z:s*0.31}));
    head.add(smooth(T,0.113,0.082,0.102,cream,V(s*0.082,-0.04,0.281)));
    head.add(smooth(T,0.021,0.014,0.009,eye,V(s*0.047,0.001,0.434)));
    head.add(tapered(T,[V(s*0.113,-0.078,0.309), V(s*0.115,-0.159,0.341),
      V(s*0.11,-0.26,0.344), V(s*0.099,-0.352,0.316)], [0.038,0.032,0.021,0.001],ivory,16));
    for (const x of [0.016,0.046,0.076]) {
      head.add(spike(T,V(s*x,-0.089,0.333),V(s*x,-0.144,0.337),0.016,ivory));
      jaw.add(spike(T,V(s*x,-0.031,0.26),V(s*x,0.023,0.268),0.014,ivory));
    }
    for (let i = 0; i < 7; i++) {
      const line = new T.QuadraticBezierCurve3(V(s*0.133,-0.055+i*0.008,0.351),
        V(s*0.319,-0.126+i*0.035,0.341), V(s*(0.533+0.043*sin(i*5)),-0.169+i*0.047,0.217));
      const pts = line.getPoints(8);
      for (let j = 1; j < pts.length; j++) whiskers.push(pts[j-1],pts[j]);
    }
    for (const front of [true,false]) {
      const leg = new T.Group();
      leg.position.set(s*(front ? 0.361 : 0.319),0,front ? 0.499 : -0.514);
      g.add(leg);
      const paw = V(s*0.133,0.081,front ? 0.549 : 0.068);
      const path = front
        ? [V(-s*0.121,0.569,-0.12),V(s*0.038,0.421,-0.061),V(s*0.119,0.295,0.052),V(s*0.133,0.151,0.339),paw]
        : [V(-s*0.116,0.612,0),V(s*0.031,0.493,0.046),V(s*0.085,0.324,0.064),V(s*0.119,0.202,-0.115),paw];
      leg.add(tapered(T,path,front ? [0.142,0.184,0.138,0.103,0.082] : [0.185,0.224,0.172,0.112,0.083],fur,20));
      leg.add(smooth(T,0.14,0.079,0.149,mask,paw));
      for (let i = -1.5; i <= 1.5; i++) {
        const x = paw.x+i*0.067, z = paw.z+0.119-0.023*Math.abs(i);
        leg.add(smooth(T,0.039,0.052,0.079,fur,V(x,0.053,z)));
        leg.add(tapered(T,[V(x,0.076,z+0.025),V(x+i*0.008,0.064,z+0.087),V(x+i*0.014,0.008,z+0.127)],
          [0.023,0.017,0.001],nail,10));
      }
      legs.push({ leg, z: leg.position.z, sign: front ? s : -s });
    }
  }
  head.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(whiskers),
    new T.LineBasicMaterial({ color: 0xdec8a7, transparent: true, opacity: 0.68 })));
  // Run the grain along the animal rather than around each tube.
  g.traverse(mesh => {
    const geo = mesh.geometry;
    if (!(geo instanceof T.TubeGeometry) || mesh.material !== fur) return;
    const { uv, normal } = geo.attributes;
    const sides = geo.parameters.radialSegments;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getY(i) * 2, uv.getX(i));
      if (i % (sides + 1) === sides) normal.copyAt(i, normal, i - sides);
    }
  });
  const here = new T.Vector3(), last = new T.Vector3();
  let stride = 0, walking = 0, started = false;
  const phase = Math.random() * 6;
  g.userData.tick = time => {
    const t = time + phase;
    g.getWorldPosition(here);
    const distance = started ? Math.hypot(here.x-last.x,here.z-last.z) : 0;
    started = true;
    last.copy(here);
    walking += ((distance > 0.0001 ? 1 : 0) - walking) * 0.28;
    stride += Math.min(distance,0.14) * 10;
    for (const { leg, z, sign } of legs) {
      leg.position.z = z + sign * 0.126 * walking * sin(stride);
      leg.position.y = 0.079 * walking * Math.max(0,sign*cos(stride));
    }
    torso.position.y = 0.011*sin(t*3.4) + 0.024*walking*sin(2*stride);
    head.rotation.y = 0.226*sin(t*1.8);
    head.rotation.x = -0.044 + 0.026*cos(t*2.9);
    jaw.rotation.x = 0.477 + 0.102*sin(t*3.7);
    tail.rotation.y = 0.11*sin(t*2.1) + 0.154*walking*cos(stride);
  };
  return g;
}

export function buildToad({ THREE: T, V, mat, flat, spec, rnd }) {
  const g = new T.Group(), head = new T.Group(), mouth = new T.Group(), lids = [];
  const poison = spec.poison, skin = mat(spec.color), spots = mat(poison ? 0x302336 : 0x414921);
  const throat = mat(poison ? 0xb29772 : 0xd3c381), wart = mat(poison ? 0xc38232 : 0x9b994c);
  const black = flat(0x100d0c), iris = flat(poison ? 0xff8e20 : 0xd1b453), shine = flat(0xfff7dd);
  const pink = mat(0xab424b), tooth = flat(0xf6e6bd);
  const h = poison ? 0.548 : 0.398, length = poison ? 0.781 : 0.86;
  g.add(smooth(T, 0.614, h, length, skin, V(0, h + 0.045, -0.151)));
  g.add(smooth(T, 0.545, h * 0.641, length * 0.933, throat, V(0, h * 0.763, -0.087)));
  for (let i = 0; i < (poison ? 89 : 41); i++) {
    const a = i * 2.4, b = 0.15 + rnd() * 1.53, r = 0.027 + rnd() * 0.061;
    const p = V(0.609 * Math.cos(a) * Math.sin(b), h + 0.045 + h * Math.cos(b), -0.151 + length * Math.sin(a) * Math.sin(b));
    g.add(smooth(T, r, r * 0.76, r, i % 3 ? spots : wart, p));
    if (poison && i % 2) g.add(smooth(T, r * 0.72, r * 0.69, r * 0.72, wart, p.clone().add(V(0, r * 0.31, 0))));
  }
  g.add(head);
  head.position.set(0, poison ? 0.747 : 0.601, poison ? 0.418 : 0.568);
  head.add(smooth(T, 0.535, 0.243, 0.467, skin, V(0, 0.081, 0.043)));
  head.add(smooth(T, 0.486, 0.144, 0.408, black, V(0, -0.084, 0.094)));
  head.add(smooth(T, 0.471, 0.141, 0.383, throat, V(0, -0.208, 0.081), { x: 0.095 }));
  const sac = smooth(T, 0.429, 0.211, 0.322, throat, V(0, -0.282, -0.048));
  head.add(sac, mouth);
  for (const s of [-1, 1]) {
    const knee = V(s * 0.72, 0.251, -0.076), heel = V(s * 0.603, 0.119, -length - 0.169);
    g.add(smooth(T, 0.273, 0.254, 0.484, skin, V(s * 0.614, 0.326, -0.424), { x: 0.216, y: s * 0.32 }));
    g.add(tapered(T, [knee, V(s * 0.788, 0.137, -0.458), heel, V(s * 0.481, 0.071, -0.318)], [0.139, 0.132, 0.079, 0.045], skin, 14));
    const palm = V(s * (poison ? 0.545 : 0.704), 0.072, poison ? 0.895 : 0.803);
    g.add(tapered(T, [V(s * 0.392, h + 0.121, 0.291), V(s * 0.604, 0.399, 0.296),
      V(s * 0.686, 0.22, 0.315), V(s * 0.689, 0.149, 0.581), palm], [0.154, 0.161, 0.104, 0.115, 0.061], skin, 16));
    g.add(smooth(T, 0.118, 0.059, 0.114, skin, palm));
    for (const rear of [false, true]) {
      const base = rear ? V(s * 0.487, 0.065, -0.371) : palm;
      for (let i = -1.5; i <= 1.5; i++) {
        const end = base.clone().add(V(s * (i * 0.123 + (rear ? 0.373 : -0.047)), -base.y + 0.024, (rear ? 0.446 : 0.361) - i * i * 0.058));
        const mid = base.clone().lerp(end, 0.47);
        mid.y += 0.029;
        g.add(tapered(T, [base, mid, end], [0.041, 0.028, 0.013], skin));
        g.add(smooth(T, 0.027, 0.021, 0.031, poison ? tooth : wart, end));
      }
    }
    head.add(smooth(T, 0.184, 0.189, 0.203, skin, V(s * 0.318, 0.217, 0.169)));
    const eye = new T.Group();
    eye.position.set(s * 0.342, 0.226, 0.308);
    eye.rotation.y = s * 0.566;
    eye.add(smooth(T, 0.134, 0.128, 0.1, spots));
    eye.add(smooth(T, 0.11, 0.103, 0.078, iris, V(0, 0, 0.041)));
    eye.add(smooth(T, 0.091, 0.045, 0.033, black, V(0, 0, 0.096)));
    eye.add(smooth(T, 0.021, 0.019, 0.012, shine, V(-0.033, 0.026, 0.121)));
    head.add(eye);
    lids.push(eye);
    head.add(tapered(T, [V(s * 0.119, 0.234, 0.31), V(s * 0.32, 0.366, 0.276), V(s * 0.497, 0.253, 0.138)],
      [0.038, poison ? 0.074 : 0.049, 0.024], skin));
    head.add(smooth(T, 0.029, 0.018, 0.021, spots, V(s * 0.106, 0.143, 0.484)));
    head.add(tapered(T, [V(s * 0.454, -0.136, 0.143), V(s * 0.341, -0.05, 0.393), V(0, 0.014, 0.518)],
      [0.036, 0.044, 0.042], skin));
    head.add(tapered(T, [V(s * 0.459, -0.148, 0.134), V(s * 0.328, -0.196, 0.369), V(0, -0.21, 0.469)],
      [0.029, 0.039, 0.042], throat));
    if (poison) {
      for (let i = 0; i < 12; i++) {
        const u = i / 12, r = 0.018 + 0.021 * (0.5 + 0.5 * Math.sin(i * 4));
        const p = V(s * (0.702 - 0.126 * u * u + 0.054 * Math.sin(i * 2.4)), 0.323 - 0.171 * u, 0.374 + 0.466 * u);
        g.add(smooth(T, r, r, r, i % 3 ? spots : wart, p));
      }
      for (let i = 0; i < 6; i++) {
        const p = V(s * (0.035 + i * 0.058), -0.009 - i * i * 0.0026, 0.537 - i * i * 0.0046);
        head.add(spike(T, p, p.clone().add(V(-s * 0.014, i === 3 ? -0.134 : -0.079, 0.009)), 0.024, tooth));
      }
      for (let i = 0; i < 13; i++) {
        const p = V(s * (0.427 + 0.067 * Math.cos(i * 2.4)), 0.096 + 0.124 * Math.sin(i * 2.4), 0.222 + rnd() * 0.087);
        head.add(smooth(T, 0.037, 0.039, 0.037, i % 4 ? skin : wart, p));
      }
    }
  }
  mouth.position.set(0, -0.129, 0.424);
  if (poison) {
    mouth.add(tapered(T, [V(0, 0, 0), V(-0.083, -0.008, 0.159), V(-0.109, -0.194, 0.216), V(-0.052, -0.353, 0.249)],
      [0.065, 0.049, 0.036, 0.009], pink, 14));
  } else {
    const prey = mat(0xac7344);
    mouth.add(tapered(T, [V(0, 0, 0), V(0.027, 0.016, 0.222), V(0.092, -0.206, 0.348), V(0.135, -0.391, 0.497),
      V(0.021, -0.459, 0.673), V(-0.115, -0.364, 0.806)], [0.066, 0.097, 0.071, 0.047, 0.028, 0], prey, 14));
    for (const s of [-1, 1]) {
      const foot = V(s * 0.187, -0.36, 0.32);
      mouth.add(tapered(T, [V(0.044, -0.032, 0.236), V(s * 0.212, -0.132, 0.138), foot], [0.046, 0.033, 0.016], prey));
      for (let i = -1; i <= 1; i++) mouth.add(spike(T, foot, foot.clone().add(V(i * 0.051, -0.062, 0.056)), 0.013, prey));
    }
  }
  g.userData.tick = t => {
    head.rotation.x = -0.089 + Math.sin(t * 1.8) * 0.031;
    sac.scale.y = 0.211 + 0.036 * Math.sin(t * 3.3);
    mouth.rotation.z = 0.132 * Math.sin(t * (poison ? 3.6 : 1.8));
    for (const eye of lids) eye.scale.y = 1 - 0.946 * Math.max(0, Math.cos(t * 1.48)) ** 142;
  };
  return g;
}

function hookedPaw({ THREE: T, V }, skin, nail, side) {
  const paw = new T.Group();
  paw.add(smooth(T, 0.119, 0.127, 0.068, skin));
  for (let i = -1.5; i <= 1.5; i++) {
    const x = i * 0.052, y = -0.224 + i * i * 0.023;
    const tip = V(x * 1.56, y, 0.073);
    paw.add(tapered(T, [V(x, -0.043, 0), V(x * 1.34, y * 0.67, 0.013), tip], [0.036, 0.031, 0.022], skin));
    paw.add(tapered(T, [tip, V(x * 1.59, y - 0.054, 0.115), V(x * 1.47, y - 0.064, 0.176)], [0.025, 0.016, 0], nail));
  }
  paw.add(tapered(T, [V(-side * 0.061, 0.031, 0), V(-side * 0.146, -0.042, 0.069), V(-side * 0.147, -0.113, 0.138)], [0.051, 0.036, 0.009], skin));
  return paw;
}

export function buildSuMonster(ctx) {
  const { THREE: T, V, mat, flat, spec } = ctx;
  const g = new T.Group(), swing = new T.Group(), body = new T.Group(), head = new T.Group();
  const fur = mat(spec.color), pale = mat(0xd3c6a8), skin = mat(0x77423b, 'skin');
  const dark = flat(0x24151a), ivory = flat(0xffedca), eye = flat(0xffb942);
  // Keep the tail's grip fixed while the rest of the animal swings below it.
  g.add(swing);
  swing.position.set(0, 2.16, -0.45);
  swing.add(body);
  body.position.copy(swing.position).negate();
  body.add(tapered(T, [V(-0.13, 0.694, 0.246), V(0, 0.968, 0), V(0.125, 1.318, -0.296),
    V(0.114, 1.519, -0.379)], [0.231, 0.189, 0.232, 0.062], fur, 18));
  body.add(tapered(T, [V(0.114, 1.47, -0.37), V(-0.087, 1.826, -0.49), V(-0.147, 2.135, -0.469),
    V(-0.01, 2.251, -0.45), V(0.111, 2.142, -0.442), V(0.02, 2.073, -0.403)], [0.078, 0.046, 0.039, 0.033, 0.028, 0.006], fur, 14));
  body.add(smooth(T, 0.357, 0.226, 0.234, fur, V(-0.116, 0.735, 0.194)));
  body.add(smooth(T, 0.179, 0.391, 0.103, pale, V(0.043, 1.064, 0.106), { x: -0.76, z: -0.29 }));
  body.add(head);
  head.position.set(-0.139, 0.513, 0.413);
  head.scale.setScalar(1.15);
  head.add(smooth(T, 0.233, 0.227, 0.2, fur));
  head.add(smooth(T, 0.175, 0.137, 0.111, skin, V(0, -0.08, 0.149)));
  head.add(smooth(T, 0.144, 0.088, 0.06, dark, V(0, -0.121, 0.221)));
  head.add(smooth(T, 0.083, 0.052, 0.058, skin, V(0, -0.02, 0.239)));
  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.245 - 0.112, 0.755, 0.216), hip = V(0.112 + s * 0.124, 1.32, -0.284);
    const wrist = V(s * 0.76 - 0.046, 0.483 - s * 0.143, 0.596);
    const ankle = V(s * 0.606 + 0.08, 1.542 - s * 0.104, -0.522);
    body.add(tapered(T, [shoulder, V(s * 0.475 - 0.107, 0.721, 0.312), V(s * 0.661 - 0.1, 0.64 - s * 0.089, 0.358), wrist],
      [0.16, 0.144, 0.093, 0.064], fur, 14));
    body.add(tapered(T, [hip, V(s * 0.302 + 0.081, 1.526, -0.243), V(s * 0.377 + 0.071, 1.655, -0.332), ankle],
      [0.148, 0.139, 0.084, 0.059], fur, 14));
    for (const end of [wrist, ankle]) {
      const paw = hookedPaw(ctx, skin, dark, s);
      paw.scale.setScalar(0.82);
      paw.position.copy(end);
      paw.rotation.z = end === ankle ? s * 1.46 : s * 0.79 - 0.57;
      body.add(paw);
    }
    head.add(smooth(T, 0.097, 0.109, 0.046, skin, V(s * 0.213, 0.034, -0.011)));
    head.add(smooth(T, 0.071, 0.059, 0.052, dark, V(s * 0.087, 0.044, 0.172)));
    head.add(smooth(T, 0.048, 0.029, 0.029, eye, V(s * 0.087, 0.04, 0.213)));
    head.add(smooth(T, 0.013, 0.022, 0.011, dark, V(s * 0.085, 0.04, 0.237)));
    head.add(smooth(T, 0.128, 0.043, 0.063, pale, V(s * 0.101, 0.097, 0.163), { z: s * 0.228 }));
    head.add(smooth(T, 0.021, 0.016, 0.011, dark, V(s * 0.036, -0.02, 0.289)));
    for (let i = 0; i < 7; i++) {
      const p = V(s * 0.156, 0.076 - i * 0.029, 0.097);
      head.add(spike(T, p, p.clone().add(V(s * (0.166 - i * 0.009), -0.053 - i * 0.013, 0.024)), 0.061, i % 3 ? pale : fur));
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (0.015 + i * 0.031), z = 0.273 - i * i * 0.002;
      head.add(spike(T, V(x, -0.063, z), V(x, i === 3 ? -0.19 : -0.104, z + 0.01), 0.018, ivory));
      head.add(spike(T, V(x, -0.187 + i * 0.006, z), V(x, -0.153 + i * 0.007, z + 0.008), 0.015, ivory));
    }
  }
  g.userData.tick = t => {
    swing.rotation.z = 0.085 * Math.sin(1.7 * t);
    swing.rotation.x = 0.067 * Math.cos(1.7 * t);
    head.rotation.y = 0.21 * Math.sin(t * 2.3);
    head.rotation.x = -0.146 + 0.073 * Math.sin(t * 3);
  };
  return g;
}

export function buildWereboar(ctx) {
  const { THREE: T, V, mat, flat, spec, rnd } = ctx;
  const g = new T.Group(), upper = new T.Group(), head = new T.Group();
  const fur = mat(spec.color), mane = mat(0x291e1c), tips = mat(0x70503a);
  const hide = mat(0x815044, 'skin'), black = flat(0x150f0e), ivory = mat(0xe3c79b, 'bone'), eyes = flat(0xffb53d);
  g.add(upper);
  upper.add(smooth(T, 0.336, 0.524, 0.267, fur, V(0, 1.094, -0.018), { x: 0.23 }));
  upper.add(smooth(T, 0.488, 0.376, 0.368, mane, V(0, 1.477, 0.09), { x: 0.49 }));
  upper.add(head);
  head.position.set(-0.079, 1.577, 0.397);
  head.add(smooth(T, 0.244, 0.256, 0.291, fur));
  head.add(tapered(T, [V(0, 0, 0.088), V(0, -0.051, 0.314), V(0, -0.098, 0.527)], [0.188, 0.143, 0.105], fur, 18));
  head.add(smooth(T, 0.137, 0.099, 0.057, hide, V(0, -0.095, 0.519), { x: -0.248 }));
  head.add(smooth(T, 0.128, 0.065, 0.203, black, V(0, -0.179, 0.302)));
  head.add(smooth(T, 0.134, 0.057, 0.19, fur, V(0, -0.233, 0.299), { x: 0.095 }));
  for (const s of [-1, 1]) {
    const x = s * 0.253, z = s * 0.144;
    g.add(tapered(T, [V(s * 0.139, 0.916, 0), V(x, 0.703, z + 0.048), V(x, 0.55, z + 0.114),
      V(x * 1.192, 0.268, z - 0.098), V(x * 1.32, 0.112, z)], [0.176, 0.156, 0.111, 0.076, 0.063], fur, 14));
    for (const d of [-1, 1]) g.add(smooth(T, 0.064, 0.088, 0.153, black, V(x * 1.32 + d * 0.059, 0.08, z + 0.054), { y: d * 0.139 }));
    const shoulder = V(s * 0.374, 1.493, 0.092), raised = s > 0;
    const elbow = raised ? V(0.699, 1.103, 0.148) : V(-0.521, 1.084, 0.297);
    const wrist = raised ? V(0.952, 1.714, 0.357) : V(-0.646, 0.653, 0.593);
    upper.add(tapered(T, [shoulder, shoulder.clone().lerp(elbow, 0.42), elbow, elbow.clone().lerp(wrist, 0.432), wrist],
      [0.181, 0.147, 0.094, 0.12, 0.067], fur, 14));
    const paw = hookedPaw(ctx, mane, ivory, s);
    paw.position.copy(wrist);
    paw.rotation.z = raised ? -0.593 : -0.15;
    paw.rotation.x = raised ? -0.51 : -0.27;
    paw.scale.setScalar(1.24);
    upper.add(paw);
    head.add(tapered(T, [V(s * 0.126, 0.117, -0.06), V(s * 0.215, 0.248, -0.103), V(s * 0.266, 0.341, -0.172)], [0.103, 0.064, 0], mane));
    head.add(spike(T, V(s * 0.194, 0.178, -0.012), V(s * 0.249, 0.306, -0.104), 0.042, hide));
    head.add(smooth(T, 0.023, 0.036, 0.014, black, V(s * 0.059, -0.096, 0.569)));
    head.add(smooth(T, 0.049, 0.032, 0.034, eyes, V(s * 0.171, 0.051, 0.2)));
    head.add(smooth(T, 0.017, 0.024, 0.013, black, V(s * 0.177, 0.052, 0.228)));
    head.add(smooth(T, 0.112, 0.041, 0.069, mane, V(s * 0.161, 0.103, 0.174), { z: s * 0.373 }));
    head.add(tapered(T, [V(s * 0.088, -0.226, 0.365), V(s * 0.163, -0.161, 0.431),
      V(s * 0.184, -0.076, 0.436), V(s * 0.154, 0.008, 0.384)], [0.045, 0.038, 0.023, 0], ivory, 14));
    for (let i = 0; i < 8; i++) {
      const p = V(s * 0.184, 0.098 - i * 0.033, 0.025);
      head.add(spike(T, p, p.clone().add(V(s * (0.111 + rnd() * 0.056), -0.157, -0.089)), 0.083, i % 2 ? mane : fur));
    }
  }
  for (let i = 0; i < 102; i++) {
    const a = i * 2.4, y = 0.85 + i * 0.0083, r = y < 1.26 ? 0.276 : 0.402;
    const p = V(r * Math.sin(a), y, (y - 1.18) * 0.238 + r * 0.79 * Math.cos(a));
    upper.add(tapered(T, [p, p.clone().add(V(0.047 * Math.sin(a), -0.083, 0.069 * Math.cos(a))),
      p.clone().add(V(0.072 * Math.sin(a), -0.168 - rnd() * 0.123, 0.114 * Math.cos(a)))], [0.061, 0.063, 0], i % 5 ? fur : tips, 7));
  }
  g.userData.tick = t => {
    upper.position.y = Math.sin(t * 2.37) * 0.016;
    head.rotation.y = -0.796 + Math.sin(t * 1.44) * 0.153;
    head.rotation.x = 0.052 * Math.cos(t * 2);
  };
  return g;
}

export function clenchedHand({ THREE: T, V }, skin, size) {
  const hand = new T.Group();
  hand.scale.setScalar(size);
  hand.add(smooth(T, 0.098, 0.09, 0.066, skin, V(0, 0, -0.043)));
  for (let i = -1.5; i <= 1.5; i++) {
    const x = i * 0.044, y = 0.096 - i * i * 0.011;
    hand.add(tapered(T, [V(x, 0, -0.071), V(x, y, -0.024), V(x, y * 0.83, 0.058), V(x, -0.02, 0.069), V(x, -0.042, 0.043)],
      [0.026, 0.026, 0.024, 0.021, 0.012], skin));
  }
  hand.add(smooth(T, 0.036, 0.081, 0.034, skin, V(0.052, -0.033, 0.047), { z: 0.98 }));
  return hand;
}

export function buildDoppleganger(ctx) {
  const { THREE: T, V, mat, flat, spec } = ctx;
  const g = new T.Group(), upper = new T.Group(), head = new T.Group();
  const skin = mat(spec.color), shadow = mat(0x737e76), socket = flat(0x313235), eye = flat(0xf7f3db);
  const wrap = mat(0x514139);
  g.add(upper);
  upper.add(tapered(T, [V(0, 0.86, 0), V(0.046, 1.1, -0.028), V(0, 1.28, 0), V(-0.05, 1.435, 0.03), V(-0.094, 1.65, 0.095)],
    [0.146, 0.105, 0.176, 0.143, 0.065], skin, 20));
  upper.add(smooth(T, 0.239, 0.159, 0.126, skin, V(-0.028, 1.392, 0)));
  g.add(smooth(T, 0.192, 0.153, 0.141, wrap, V(0, 0.866, 0)));
  upper.add(smooth(T, 0.139, 0.114, 0.119, wrap, V(0.025, 0.982, 0)));
  for (let i = 0; i < 4; i++) upper.add(smooth(T, 0.153 - i * 0.01, 0.039, 0.136 - i * 0.008, i % 2 ? wrap : mat(0x796456),
    V(0.025, 0.95 + 0.037 * i, 0), { z: -0.35 }));
  upper.add(head);
  head.position.set(-0.105, 1.75, 0.128);
  head.add(smooth(T, 0.176, 0.211, 0.167, skin, V(0, 0.074, -0.04)));
  head.add(smooth(T, 0.114, 0.143, 0.116, skin, V(0, -0.056, 0.057)));
  head.add(smooth(T, 0.044, 0.029, 0.024, socket, V(0, -0.127, 0.15)));
  for (const s of [-1, 1]) {
    head.add(spike(T, V(s * 0.117, -0.01, -0.023), V(s * 0.257, 0.015, -0.106), 0.054, skin));
    head.add(smooth(T, 0.074, 0.076, 0.045, shadow, V(s * 0.074, 0.011, 0.106)));
    head.add(smooth(T, 0.061, 0.058, 0.041, eye, V(s * 0.074, 0.009, 0.123)));
    head.add(smooth(T, 0.014, 0.019, 0.009, socket, V(s * 0.069, 0.013, 0.163)));
    head.add(smooth(T, 0.082, 0.022, 0.029, skin, V(s * 0.075, 0.078, 0.119), { z: s * 0.31 }));
    for (let i = 0; i < 3; i++) {
      const y = 0.126 + i * 0.035;
      const crease = [0.012, 0.053, 0.092, 0.13].map(x => V(s * x, y + x * 0.14,
        -0.04 + 0.167 * Math.sqrt(1 - (x / 0.176) ** 2 - ((y + x * 0.14 - 0.074) / 0.211) ** 2)));
      head.add(tapered(T, crease, [0, 0.005, 0.004, 0], shadow));
    }
    const step = s * 0.16;
    g.add(tapered(T, [V(s * 0.105, 0.88, 0), V(s * 0.17, 0.684, step), V(s * 0.205, 0.49, step + 0.067),
      V(s * 0.237, 0.315, step), V(s * 0.268, 0.062, step - 0.031)], [0.106, 0.095, 0.058, 0.072, 0.036], skin, 14));
    g.add(smooth(T, 0.062, 0.053, 0.135, skin, V(s * 0.268, 0.052, step + 0.04)));
    const raised = s < 0, shoulder = V(s * 0.219 - 0.03, 1.445, 0);
    const elbow = raised ? V(-0.557, 1.198, 0.107) : V(0.488, 1.191, 0.056);
    const grip = raised ? V(-0.589, 1.656, 0.286) : V(0.184, 0.882, 0.299);
    upper.add(smooth(T, 0.098, 0.093, 0.1, skin, shoulder));
    upper.add(tapered(T, [shoulder, shoulder.clone().lerp(elbow, 0.45), elbow, elbow.clone().lerp(grip, 0.34), grip],
      [0.082, 0.069, 0.048, 0.067, 0.034], skin, 14));
    const fist = clenchedHand(ctx, skin, 0.94);
    fist.position.copy(grip);
    fist.rotation.z = raised ? 0.24 : 2.48;
    upper.add(fist);
  }
  g.userData.tick = t => {
    upper.rotation.y = -0.474 + Math.sin(t * 1.2) * 0.071;
    head.rotation.z = 0.083 + Math.sin(t * 1.7) * 0.083;
    head.rotation.y = 0.17 + Math.sin(t) * 0.21;
  };
  return g;
}

export function buildMinotaur(ctx) {
  const { THREE: T, V, spec, mat, flat } = ctx;
  const g = new T.Group(), chest = new T.Group(), head = new T.Group(), axe = new T.Group();
  const fur = mat(spec.color), mane = mat(0x46271a), tawny = mat(0x975933), hoof = flat(0x241b19);
  const muzzle = mat(0xb68669, 'skin'), ivory = mat(0xead8ad, 'bone'), black = flat(0x130c09);
  const wood = mat(0x77432a, 'skin'), iron = flat(0x82919c, { metalness: 0.58, roughness: 0.35 });
  g.add(chest);
  chest.add(smooth(T, 0.32, 0.432, 0.221, fur, V(0, 1.244, 0)));
  chest.add(smooth(T, 0.522, 0.303, 0.282, mane, V(0, 1.573, -0.019)));
  g.add(smooth(T, 0.314, 0.218, 0.225, mane, V(0, 0.909, 0)));
  chest.add(head, axe);
  head.position.set(0, 1.868, 0.276);
  head.add(smooth(T, 0.25, 0.275, 0.225, fur));
  head.add(smooth(T, 0.142, 0.281, 0.183, tawny, V(0, -0.103, 0.18), { x: -0.61 }));
  head.add(smooth(T, 0.146, 0.093, 0.162, mane, V(0, -0.303, 0.291)));
  head.add(smooth(T, 0.143, 0.055, 0.086, black, V(0, -0.298, 0.381)));
  head.add(smooth(T, 0.177, 0.093, 0.115, muzzle, V(0, -0.211, 0.384)));
  for (let i = -3; i <= 3; i++) head.add(smooth(T, 0.016, 0.023, 0.017, ivory, V(i * 0.032, -0.309 + i * i * 0.001, 0.461 - i * i * 0.004)));

  // Both grips and the blade share the shaft's local axis.
  axe.position.set(-0.012, 1.258, 0.536);
  axe.rotation.z = 0.619;
  axe.add(ctx.limb(V(-1.031, 0, 0), V(1.04, 0, 0), 0.047, 0.047, wood));
  for (let i = -10; i <= 10; i++) axe.add(ctx.limb(V(i * 0.095, 0, 0), V(i * 0.095 + 0.014, 0, 0), 0.049, 0.049, mane));
  const blade = new T.Shape();
  blade.moveTo(0.724, 0.072);
  blade.quadraticCurveTo(0.726, -0.194, 0.533, -0.342);
  blade.quadraticCurveTo(0.846, -0.52, 1.198, -0.312);
  blade.quadraticCurveTo(0.952, -0.187, 0.987, 0.072);
  blade.closePath();
  const steel = new T.Mesh(new T.ExtrudeGeometry(blade, { depth: 0.054, bevelSize: 0.015, bevelThickness: 0.016 }), iron);
  steel.position.z = -0.027;
  axe.add(steel);
  for (const s of [-1, 1]) {
    const x = s * 0.294, step = s * 0.121;
    g.add(tapered(T, [V(s * 0.161, 0.959, 0), V(x, 0.701, step + 0.087), V(x, 0.541, step + 0.135),
      V(x * 1.18, 0.298, step - 0.099), V(x * 1.26, 0.109, step)], [0.169, 0.177, 0.121, 0.088, 0.073], fur, 16));
    for (const d of [-1, 1]) g.add(smooth(T, 0.067, 0.097, 0.159, hoof, V(x * 1.26 + d * 0.061, 0.085, step + 0.06), { y: d * 0.12 }));
    chest.add(smooth(T, 0.248, 0.168, 0.116, fur, V(s * 0.209, 1.526, 0.182), { z: s * 0.14 }));
    for (let i = 0; i < 3; i++) chest.add(smooth(T, 0.117, 0.082, 0.057, fur, V(s * 0.099, 1.117 + i * 0.119, 0.175)));
    const shoulder = V(s * 0.468, 1.561, 0), elbow = V(s * 0.631, s < 0 ? 1.089 : 1.137, 0.21);
    const grip = s < 0 ? -0.687 : 0.241, fist = clenchedHand(ctx, tawny, 1.34);
    fist.position.x = grip;
    axe.add(fist);
    const wrist = axe.localToWorld(V(grip, -0.036, -0.063));
    chest.add(tapered(T, [shoulder, shoulder.clone().lerp(elbow, 0.57), elbow, elbow.clone().lerp(wrist, 0.39), wrist],
      [0.167, 0.149, 0.099, 0.127, 0.076], tawny, 16));
    chest.add(smooth(T, 0.201, 0.184, 0.197, fur, shoulder));
    for (let i = 0; i < 15; i++) {
      const a = i * 0.4;
      const p = shoulder.clone().add(V(0.143 * Math.sin(a), 0.049, 0.149 * Math.cos(a)));
      chest.add(spike(T, p, p.clone().add(V(s * 0.118, -0.237 - 0.046 * Math.sin(i * 4), 0.055 * Math.cos(a))), 0.069, i % 3 ? fur : mane));
    }
    head.add(tapered(T, [V(s * 0.147, 0.143, -0.042), V(s * 0.307, 0.241, -0.042),
      V(s * 0.493, 0.294, 0.019), V(s * 0.749, 0.366, 0.136)], [0.092, 0.074, 0.036, 0], ivory, 18));
    head.add(smooth(T, 0.158, 0.063, 0.041, fur, V(s * 0.289, 0.052, -0.075), { z: s * 0.236 }));
    head.add(smooth(T, 0.098, 0.032, 0.022, muzzle, V(s * 0.311, 0.057, -0.044), { z: s * 0.236 }));
    head.add(smooth(T, 0.082, 0.058, 0.046, mane, V(s * 0.132, 0.03, 0.178)));
    head.add(smooth(T, 0.047, 0.025, 0.025, flat(0xffbc42), V(s * 0.135, 0.027, 0.21)));
    head.add(smooth(T, 0.019, 0.017, 0.01, black, V(s * 0.132, 0.028, 0.231)));
    head.add(smooth(T, 0.119, 0.049, 0.063, tawny, V(s * 0.128, 0.085, 0.181), { z: s * 0.33 }));
    head.add(smooth(T, 0.039, 0.026, 0.021, black, V(s * 0.092, -0.2, 0.479), { z: -s * 0.4 }));
  }
  g.userData.tick = t => {
    chest.position.y = Math.sin(t * 2) * 0.013;
    head.rotation.y = 0.164 * Math.sin(t * 1.2);
    head.rotation.x = 0.072 + 0.043 * Math.cos(t * 2);
  };
  return g;
}

// Japanese ogre mage: pale blue skin, ivory horns and tusks, a topknot, lacquered samurai armour on one side, a leopard-spotted
// kilt, and a long staff gripped in both hands with a katana in the sash.
function spottedCloth(T) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#dccfa8'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) {
    const px = (i * 53) % 128, py = (i * 37 + (i % 3) * 19) % 128;
    for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) {
      x.fillStyle = '#4a3a24'; x.beginPath(); x.ellipse(px + dx, py + dy, 8, 6, i, 0, 6.3); x.fill();
      x.fillStyle = '#dccfa8'; x.beginPath(); x.ellipse(px + dx, py + dy, 2.5, 1.8, i, 0, 6.3); x.fill();
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2, 1);
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.85 });
}

export function buildOgreMage(ctx) {
  const { THREE: T, V, spec, mat, flat } = ctx;
  const g = new T.Group(), upper = new T.Group(), head = new T.Group(), pole = new T.Group(), sword = new T.Group();
  const skin = mat(spec.color, 'skin'), shade = mat(0x6d8fac, 'skin'), lip = mat(0x3d5c7a, 'skin');
  const hair = flat(0x0f1218), ivory = mat(0xf4ecd2, 'bone'), black = flat(0x0b0c0f), white = flat(0xf5f2e6);
  const lacquer = flat(0x23262f, { roughness: 0.4, metalness: 0.2 }), gold = flat(0xb89a52, { metalness: 0.5, roughness: 0.4 });
  const cord = flat(0x8a2626), wood = mat(0x6a4528, 'skin'), steel = flat(0xb4c0ca, { metalness: 0.7, roughness: 0.26 });
  const straw = mat(0xb59a5a, 'skin'), kilt = spottedCloth(T);
  g.add(upper);

  upper.add(smooth(T, 0.47, 0.44, 0.31, skin, V(0, 1.42, 0.02)));
  upper.add(smooth(T, 0.41, 0.38, 0.31, skin, V(0, 1.03, 0.05)));
  upper.add(tapered(T, [V(0, 1.6, 0.02), V(0, 1.78, 0.1)], [0.2, 0.17], skin, 16));
  for (const s of [-1, 1]) {
    upper.add(smooth(T, 0.23, 0.18, 0.13, skin, V(s * 0.22, 1.46, 0.25)));
    for (let i = 0; i < 3; i++) upper.add(smooth(T, 0.075, 0.05, 0.04, shade, V(s * 0.08, 1.2 - i * 0.1, 0.36)));
    upper.add(smooth(T, 0.21, 0.21, 0.21, skin, V(s * 0.57, 1.63, 0)));
  }
  const sash = new T.Mesh(new T.TorusGeometry(0.41, 0.055, 10, 32), cord);
  sash.position.set(0, 0.9, 0.04); sash.rotation.x = Math.PI / 2; sash.scale.y = 0.82;
  upper.add(sash);
  upper.add(tapered(T, [V(-0.52, 1.72, 0.1), V(-0.3, 1.42, 0.33), V(0.05, 1.12, 0.35), V(0.3, 0.95, 0.3)], [0.03, 0.03, 0.03, 0.03], lacquer));
  upper.add(smooth(T, 0.06, 0.06, 0.03, gold, V(-0.3, 1.42, 0.36)));
  for (let i = 0; i < 4; i++) {
    upper.add(smooth(T, 0.055, 0.065, 0.24, lacquer, V(-0.47, 1.4 - i * 0.1, 0.07), { z: 0.22 }));
    upper.add(smooth(T, 0.02, 0.02, 0.2, cord, V(-0.5, 1.4 - i * 0.1, 0.07)));
  }
  for (let i = 0; i < 3; i++) {
    upper.add(smooth(T, 0.22 - i * 0.012, 0.05, 0.21, lacquer, V(-0.64 - i * 0.04, 1.8 - i * 0.11, 0), { z: 0.55 }));
    upper.add(smooth(T, 0.03, 0.03, 0.03, gold, V(-0.74 - i * 0.04, 1.73 - i * 0.11, 0.2)));
  }

  g.add(smooth(T, 0.46, 0.26, 0.38, kilt, V(0, 0.95, 0.04)));
  const skirt = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 0.5, 28, 1, true), kilt);
  skirt.material = kilt; skirt.material.side = T.DoubleSide;
  skirt.position.set(0, 0.86, 0.04); skirt.scale.z = 0.86;
  g.add(skirt);

  pole.position.set(0.1, 1.2, 0.52);
  pole.rotation.z = 0.78;
  pole.add(ctx.limb(V(-1.15, 0, 0), V(1.3, 0, 0), 0.042, 0.042, wood));
  for (const x of [-1.15, 1.3]) pole.add(smooth(T, 0.06, 0.055, 0.055, gold, V(x, 0, 0)));
  for (const x of [-0.95, 1.1]) pole.add(ctx.limb(V(x, 0, 0), V(x + 0.07, 0, 0), 0.05, 0.05, cord));
  upper.add(pole);

  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.57, 1.63, 0);
    const elbow = s < 0 ? V(-0.8, 1.2, 0.26) : V(0.86, 1.32, 0.3);
    const grip = s < 0 ? -0.66 : 0.78;
    const fist = clenchedHand(ctx, skin, 1.5);
    fist.position.x = grip;
    pole.add(fist);
    const wrist = pole.localToWorld(V(grip, -0.036, -0.063));
    const arm = [shoulder, shoulder.clone().lerp(elbow, 0.5), elbow, elbow.clone().lerp(wrist, 0.5), wrist];
    upper.add(tapered(T, arm, [0.17, 0.16, 0.12, 0.125, 0.085], skin, 16));
    upper.add(smooth(T, 0.12, 0.11, 0.12, skin, elbow));
    if (s < 0) {
      upper.add(tapered(T, [elbow.clone().lerp(wrist, 0.12), elbow.clone().lerp(wrist, 0.5), elbow.clone().lerp(wrist, 0.86)], [0.155, 0.14, 0.118], lacquer, 14));
      upper.add(tapered(T, [elbow.clone().lerp(wrist, 0.45), elbow.clone().lerp(wrist, 0.55)], [0.162, 0.162], gold, 14));
    }
  }

  const step = { '-1': 0.26, 1: -0.12 };
  for (const s of [-1, 1]) {
    const z = step[s], x = s * 0.3;
    const knee = V(x, 0.46, z * 0.6), ankle = V(x * 1.05, 0.1, z);
    g.add(tapered(T, [V(s * 0.26, 0.76, 0), knee, V(x, 0.27, z * 0.85), ankle], [0.2, 0.16, 0.12, 0.085], skin, 16));
    g.add(tapered(T, [knee.clone().add(V(0, -0.02, 0.02)), V(x, 0.28, z * 0.85 + 0.02), ankle.clone().add(V(0, 0.06, 0.01))], [0.185, 0.14, 0.115], lacquer, 14));
    for (const y of [0.4, 0.2]) g.add(smooth(T, 0.115, 0.018, 0.115, gold, V(x, y, z * 0.7 + 0.02)));
    g.add(smooth(T, 0.115, 0.03, 0.22, straw, V(ankle.x, 0.03, z + 0.1)));
    g.add(smooth(T, 0.095, 0.05, 0.12, skin, V(ankle.x, 0.07, z + 0.12)));
    for (let i = -2; i <= 2; i++) {
      g.add(smooth(T, 0.026, 0.03, 0.045, skin, V(ankle.x + i * 0.04, 0.06, z + 0.31 - Math.abs(i) * 0.012)));
      g.add(smooth(T, 0.017, 0.012, 0.014, black, V(ankle.x + i * 0.04, 0.07, z + 0.35 - Math.abs(i) * 0.012)));
    }
    g.add(tapered(T, [V(ankle.x - 0.08, 0.08, z + 0.2), V(ankle.x, 0.14, z + 0.06), V(ankle.x + 0.08, 0.08, z + 0.2)], [0.014, 0.014, 0.014], cord));
  }

  sword.position.set(-0.42, 0.96, 0.14);
  sword.rotation.z = -2.4;
  sword.rotation.y = 0.18;
  sword.add(ctx.limb(V(-0.04, 0, 0), V(-0.24, 0, 0), 0.028, 0.028, cord));
  sword.add(smooth(T, 0.02, 0.07, 0.07, gold, V(0.02, 0, 0)));
  const edge = new T.Shape();
  edge.moveTo(0, -0.03);
  edge.quadraticCurveTo(0.45, -0.07, 0.9, 0.08);
  edge.lineTo(0.95, 0.12);
  edge.quadraticCurveTo(0.45, 0.07, 0, 0.05);
  edge.closePath();
  const blade = new T.Mesh(new T.ExtrudeGeometry(edge, { depth: 0.012, bevelEnabled: false }), steel);
  blade.position.z = -0.006;
  sword.add(blade);
  upper.add(sword);

  upper.add(head);
  head.position.set(0, 1.9, 0.14);
  head.add(smooth(T, 0.28, 0.29, 0.29, skin));
  head.add(smooth(T, 0.26, 0.07, 0.15, shade, V(0, 0.07, 0.2), { x: -0.2 }));
  head.add(tapered(T, [V(0, 0.03, 0.24), V(0, -0.05, 0.34), V(0, -0.12, 0.36)], [0.05, 0.075, 0.07], skin, 14));
  head.add(smooth(T, 0.1, 0.06, 0.07, skin, V(0, -0.11, 0.33)));
  head.add(smooth(T, 0.2, 0.13, 0.22, skin, V(0, -0.2, 0.15)));
  head.add(smooth(T, 0.14, 0.04, 0.06, black, V(0, -0.21, 0.33)));
  head.add(smooth(T, 0.15, 0.025, 0.05, lip, V(0, -0.175, 0.335)));
  for (let i = -3; i <= 3; i++) head.add(smooth(T, 0.014, 0.02, 0.012, ivory, V(i * 0.03, -0.185, 0.355 - i * i * 0.003)));
  head.add(tapered(T, [V(0, 0.18, -0.2), V(0, -0.15, -0.34), V(0, -0.55, -0.3)], [0.17, 0.15, 0.03], hair, 16));
  head.add(smooth(T, 0.25, 0.14, 0.24, hair, V(0, 0.19, -0.13), { x: -0.5 }));
  head.add(tapered(T, [V(0, 0.3, -0.18), V(0, 0.48, -0.24), V(0, 0.66, -0.12)], [0.08, 0.075, 0.01], hair));
  head.add(smooth(T, 0.09, 0.035, 0.09, cord, V(0, 0.33, -0.19)));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.15, 0.1, 0.11, skin, V(s * 0.16, -0.1, 0.19)));
    head.add(smooth(T, 0.055, 0.042, 0.036, white, V(s * 0.115, 0.04, 0.265)));
    head.add(smooth(T, 0.022, 0.026, 0.012, black, V(s * 0.115, 0.04, 0.298)));
    head.add(smooth(T, 0.1, 0.032, 0.045, shade, V(s * 0.115, 0.095, 0.265), { z: s * 0.38 }));
    head.add(spike(T, V(s * 0.25, 0.02, -0.02), V(s * 0.5, 0.14, -0.05), 0.07, skin));
    head.add(spike(T, V(s * 0.09, -0.2, 0.31), V(s * 0.1, -0.02, 0.4), 0.034, ivory));
  }
  head.add(tapered(T, [V(-0.12, 0.2, 0.14), V(-0.2, 0.4, 0.16), V(-0.3, 0.56, 0.06)], [0.075, 0.055, 0], ivory, 12));
  head.add(tapered(T, [V(0.12, 0.22, 0.14), V(0.17, 0.38, 0.16), V(0.2, 0.5, 0.12)], [0.06, 0.045, 0], ivory, 12));

  g.userData.tick = t => {
    upper.position.y = Math.sin(t * 2) * 0.013;
    head.rotation.y = 0.15 * Math.sin(t * 1.1);
    head.rotation.x = 0.05 * Math.cos(t * 1.8);
  };
  return g;
}

// AD&D berserker: advancing with a crescent axe, sword drawn back for an overhead cut.
export function buildBerserker(ctx) {
  const { THREE: T, V, mat, flat } = ctx;
  const g = new T.Group(), upper = new T.Group(), head = new T.Group(), axe = new T.Group(), sword = new T.Group();
  const skin = flat(0xc18a65, { roughness: 0.86 }), shade = flat(0xa87654), hair = mat(0x35261a, 'fur');
  const fur = mat(0x30282a, 'fur', { side: T.DoubleSide });
  const leather = flat(0x825437, { roughness: 0.88 }), dark = mat(0x3b2a1b, 'skin'), tunic = flat(0x95734c, { side: T.DoubleSide });
  const steel = flat(0xaeb8c2, { metalness: 0.7, roughness: 0.3 }), iron = flat(0x6c7681, { metalness: 0.6, roughness: 0.4 });
  const wood = mat(0x6f4a2a, 'skin'), gold = flat(0xb89a52, { metalness: 0.5, roughness: 0.4 }), black = flat(0x0d0b0a);
  g.add(upper);

  // Shape successive cross-sections of the jerkin and the folded, split hem over the leading thigh.
  function garment(material, rows, drape = false) {
    const geo = new T.PlaneGeometry(1, 1, 64, rows.length - 1);
    const p = geo.attributes.position;
    rows.forEach(([y, width, depth, z], j) => {
      for (let i = 0; i <= 64; i++) {
        const a = i * Math.PI / 32 - Math.PI, t = drape ? j / (rows.length - 1) : 0;
        const fold = t * (0.024 * Math.sin(11 * a + t) + 0.013 * Math.cos(7 * a));
        const slit = Math.max(0, Math.cos(a - 0.49)) ** 28;
        const lift = Math.max(0, Math.cos(a - 0.57)) ** 5;
        p.setXYZ(j * 65 + i, (width + fold + t * lift * 0.05) * Math.sin(a), y + t * t * (0.19 * slit + fold),
          z + (depth + fold) * Math.cos(a) + t * lift * 0.127);
      }
    });
    geo.computeVertexNormals();
    upper.add(new T.Mesh(geo, material));
  }
  garment(leather, [[1.63, 0.1, 0.1, 0.09], [1.55, 0.29, 0.17, 0.08], [1.42, 0.28, 0.2, 0.07],
    [1.24, 0.22, 0.16, 0.045], [1.13, 0.2, 0.15, 0.03], [1.09, 0.22, 0.16, 0.025], [1, 0.18, 0.14, 0]]);
  garment(tunic, [[1.05, 0.195, 0.15, 0], [0.93, 0.28, 0.22, 0], [0.8, 0.35, 0.29, 0.025], [0.7, 0.415, 0.32, 0.04]], true);
  garment(dark, [[1.07, 0.216, 0.16, 0.02], [1.025, 0.211, 0.16, 0.01], [0.994, 0.216, 0.17, 0]]);
  upper.add(smooth(T, 0.046, 0.037, 0.017, gold, V(-0.034, 1.03, 0.18)));
  for (const y of [1.005, 1.057]) {
    const piping = new T.Mesh(new T.TorusGeometry(0.215, 0.008, 6, 40), leather);
    piping.rotation.x = Math.PI / 2;
    piping.scale.y = 0.8;
    piping.position.set(0, y, 0.012);
    upper.add(piping);
  }
  upper.add(tapered(T, [V(0, 1.55, 0.08), V(-0.035, 1.71, 0.13)], [0.105, 0.08], skin, 16));
  upper.add(tapered(T, [V(-0.18, 1.55, 0.21), V(-0.1, 1.38, 0.26), V(0.15, 1.06, 0.125)], [0.034, 0.035, 0.03], dark));
  upper.add(smooth(T, 0.046, 0.05, 0.021, gold, V(-0.15, 1.5, 0.245)));

  // Wind lifts the axe side of the pelt, leaving the opposite corner trailing behind the knee.
  const cape = new T.PlaneGeometry(1, 1, 96, 24), pos = cape.attributes.position;
  for (let j = 0; j <= 24; j++) {
    for (let i = 0; i <= 96; i++) {
      const u = i / 48 - 1, t = j / 24, fringe = Math.sin(177 * u) * Math.cos(63 * u);
      const edge = u * u, wave = Math.sin(19 * u + 3 * t) * 0.043 + Math.cos(31 * u - t) * 0.024;
      pos.setXYZ(j * 97 + i, u * (0.32 + 0.3 * Math.sin(2.25 * t)) - 0.08 * t + edge ** 6 * 0.035 * Math.sin(91 * t),
        1.61 - t * (1.01 - 0.3 * u - 0.1 * edge) + t ** 8 * fringe * 0.11,
        -0.135 - 0.385 * t + edge * (0.16 + 0.23 * t) + wave * (0.4 + t));
    }
  }
  cape.computeVertexNormals();
  upper.add(new T.Mesh(cape, fur));
  upper.add(smooth(T, 0.28, 0.091, 0.13, fur, V(0, 1.594, -0.08)));
  for (const s of [-1, 1]) {
    const shoulderZ = 0.065 + s * 0.08;
    upper.add(smooth(T, 0.235, 0.112, 0.175, fur, V(s * 0.205, 1.575, shoulderZ), { z: -s * 0.16 }));
    for (let i = 0; i < 16; i++) {
      const a = i * 0.2, x = s * (0.23 + 0.18 * Math.cos(a)), z = shoulderZ + 0.14 * Math.sin(a);
      upper.add(spike(T, V(x, 1.58, z), V(x + s * 0.055, 1.455 + 0.034 * Math.sin(7 * a), z + 0.04), 0.035, fur));
    }
  }

  // Sword raised behind the head; its grip runs along the local x axis.
  sword.position.set(-0.095, 1.99, -0.12);
  sword.rotation.z = -0.59;
  sword.add(ctx.limb(V(-0.165, 0, 0), V(0.03, 0, 0), 0.02, 0.02, dark));
  sword.add(smooth(T, 0.037, 0.04, 0.04, gold, V(-0.17, 0, 0)));
  sword.add(smooth(T, 0.02, 0.175, 0.03, gold, V(0.04, 0, 0)));
  const bl = new T.Shape();
  bl.moveTo(0.05, -0.028); bl.lineTo(0.88, -0.02); bl.lineTo(1.0, 0.0); bl.lineTo(0.88, 0.024); bl.lineTo(0.05, 0.028); bl.closePath();
  const blade = new T.Mesh(new T.ExtrudeGeometry(bl, { depth: 0.012, bevelSize: 0.009, bevelThickness: 0.005 }), steel);
  blade.position.z = -0.006;
  sword.add(blade);
  for (const s of [-1, 1]) sword.add(spike(T, V(0.055, 0, s * 0.011), V(0.91, 0, s * 0.011), 0.009, iron));
  upper.add(sword);

  // Bearded axe, haft along the local x axis, head at the left end hanging below the haft.
  axe.position.set(0.085, 1.285, 0.57);
  axe.rotation.z = -0.09;
  axe.add(ctx.limb(V(-0.37, 0, 0), V(0.42, 0, 0), 0.026, 0.026, wood));
  axe.add(smooth(T, 0.03, 0.03, 0.03, iron, V(0.42, 0, 0)));
  const hd = new T.Shape();
  hd.moveTo(-0.37, 0.015);
  hd.quadraticCurveTo(-0.38, -0.125, -0.555, -0.065);
  hd.bezierCurveTo(-0.47, -0.26, -0.2, -0.255, -0.12, -0.08);
  hd.quadraticCurveTo(-0.29, -0.14, -0.29, 0.015);
  hd.closePath();
  const bit = new T.Mesh(new T.ExtrudeGeometry(hd, { depth: 0.035, bevelSize: 0.008, bevelThickness: 0.008 }), iron);
  bit.position.z = -0.0175;
  const edge = new T.Shape();
  edge.moveTo(-0.555, -0.065);
  edge.bezierCurveTo(-0.47, -0.26, -0.2, -0.255, -0.12, -0.08);
  edge.bezierCurveTo(-0.21, -0.222, -0.46, -0.228, -0.555, -0.065);
  const polished = flat(0xe1e8ee, { metalness: 0.36, roughness: 0.28, side: T.DoubleSide });
  for (const s of [-1, 1]) {
    const bevel = new T.Mesh(new T.ShapeGeometry(edge), polished);
    bevel.position.z = s * 0.026;
    axe.add(bevel);
  }
  axe.add(bit, ctx.limb(V(-0.33, -0.025, 0), V(-0.33, 0.115, 0), 0.055, 0.039, iron));
  for (const y of [0.04, 0.07, 0.1]) axe.add(ctx.limb(V(-0.33, y, 0), V(-0.33, y + 0.01, 0), 0.05, 0.05, gold));
  upper.add(axe);

  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.29, 1.52, 0.065 + s * 0.08);
    const elbow = s < 0 ? V(-0.535, 1.79, -0.1) : V(0.49, 1.23, 0.25);
    const owner = s < 0 ? sword : axe, grip = s < 0 ? -0.08 : 0.26;
    const fist = clenchedHand(ctx, skin, s < 0 ? 0.78 : 0.91);
    fist.position.x = grip;
    owner.add(fist);
    const wrist = owner.localToWorld(V(grip, -0.036, -0.063));
    const fore = t => elbow.clone().lerp(wrist, t);
    upper.add(smooth(T, 0.113, 0.116, 0.11, skin, shoulder), smooth(T, 0.069, 0.069, 0.069, skin, elbow));
    upper.add(tapered(T, [shoulder, shoulder.clone().lerp(elbow, 0.46), elbow], [0.1, 0.104, 0.065], skin, 18));
    upper.add(tapered(T, [elbow, fore(0.28), fore(0.8), wrist], [0.067, 0.086, 0.057, 0.05], skin, 18));
    if (s < 0) {
      upper.add(ctx.limb(fore(0.15), fore(0.91), 0.099, 0.067, iron));
      for (const t of [0.15, 0.86]) {
        const r = 0.11 - 0.042 * t;
        upper.add(ctx.limb(fore(t), fore(t + 0.06), r, r, gold));
      }
    }
  }

  const feet = [
    { s: 1, hip: V(0.105, 0.93, 0.04), knee: V(0.135, 0.56, 0.37), ankle: V(0.34, 0.09, 0.49), yaw: 0.32 },
    { s: -1, hip: V(-0.11, 0.93, -0.04), knee: V(-0.36, 0.52, 0), ankle: V(-0.26, 0.09, -0.36), yaw: -0.58 }
  ];
  for (const { s, hip, knee, ankle, yaw } of feet) {
    g.add(tapered(T, [hip, hip.clone().lerp(knee, 0.5), knee, knee.clone().lerp(ankle, 0.35), knee.clone().lerp(ankle, 0.7), ankle],
      [0.137, 0.128, 0.075, 0.091, 0.06, 0.045], skin, 20));
    g.add(smooth(T, 0.059, 0.079, 0.047, skin, knee.clone().add(V(0, 0.008, 0.031))));
    const foot = new T.Group();
    foot.position.set(ankle.x, 0.045, ankle.z);
    foot.rotation.y = yaw;
    foot.add(smooth(T, 0.056, 0.055, 0.095, skin, V(0, 0.026, 0.032), { x: 0.35 }));
    foot.add(smooth(T, 0.071, 0.045, 0.134, skin, V(0, 0, 0.08)));
    for (let i = -2; i <= 2; i++) {
      const z = 0.201 - s * i * 0.009;
      foot.add(smooth(T, 0.016 - s * i * 0.002, 0.02, 0.036, skin, V(i * 0.028, -0.019, z)));
      foot.add(smooth(T, 0.01, 0.005, 0.012, shade, V(i * 0.028, -0.002, z + 0.016)));
    }
    g.add(foot);
  }

  upper.add(head);
  head.position.set(-0.04, 1.775, 0.135);
  head.add(smooth(T, 0.135, 0.16, 0.15, skin));
  head.add(tapered(T, [V(0, 0.02, 0.13), V(0, -0.03, 0.18), V(0, -0.06, 0.18)], [0.02, 0.032, 0.03], skin, 10));
  head.add(smooth(T, 0.15, 0.17, 0.1, hair, V(0, -0.12, 0.09)));
  head.add(tapered(T, [V(0, -0.15, 0.12), V(0, -0.3, 0.14), V(0, -0.4, 0.12)], [0.1, 0.07, 0.01], hair, 12));
  head.add(smooth(T, 0.095, 0.028, 0.04, hair, V(0, -0.06, 0.15)));
  head.add(smooth(T, 0.04, 0.025, 0.02, black, V(0, -0.095, 0.158)));
  head.add(smooth(T, 0.15, 0.08, 0.16, hair, V(0, 0.1, -0.03)));
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, r = 0.14;
    const p = V(Math.sin(a) * r, 0.1 + 0.03 * Math.cos(i * 2), Math.cos(a) * r * 0.9 - 0.03);
    head.add(spike(T, p, p.clone().add(V(Math.sin(a) * 0.1, 0.04 + (i % 3) * 0.04, Math.cos(a) * 0.07 - 0.07)), 0.04, hair));
  }
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.03, 0.024, 0.016, flat(0xf2eee0), V(s * 0.052, 0.025, 0.135)));
    head.add(smooth(T, 0.012, 0.014, 0.008, black, V(s * 0.052, 0.025, 0.148)));
    head.add(smooth(T, 0.05, 0.016, 0.025, hair, V(s * 0.055, 0.06, 0.135), { z: s * 0.3 }));
    head.add(smooth(T, 0.025, 0.04, 0.02, skin, V(s * 0.14, 0, 0)));
  }

  const fallback = new T.Group();
  fallback.userData.part = 'skin';
  fallback.scale.setScalar(0.76);
  fallback.add(...head.children);
  head.add(fallback);
  head.scale.setScalar(1.14);
  const locks = [mat(0x573923, 'fur'), mat(0x775137, 'fur'), mat(0x462d22, 'fur')];
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.011, side = Math.abs(i) / 6, z = 0.148 - side ** 2 * 0.066;
    head.add(tapered(T, [V(x, -0.11 + side * 0.035, z - 0.015), V(x, -0.142, z + 0.01),
      V(x * 0.87 + 0.009 * Math.sin(i), -0.193, z + 0.017), V(x * 0.75 - 0.025, -0.27 + 0.066 * side + 0.021 * Math.sin(i * 4), z + 0.031)],
      [0.016, 0.019, 0.013, 0.001], locks[(i + 6) % 3]));
  }
  for (const s of [-1, 1]) {
    head.add(tapered(T, [V(0, -0.076, 0.158), V(s * 0.039, -0.087, 0.15), V(s * 0.072, -0.14, 0.14)],
      [0.011, 0.017, 0.002], locks[0]));
    for (let i = 0; i < 10; i++) {
      const z = 0.091 - i * 0.018;
      head.add(tapered(T, [V(s * 0.018, 0.109, z), V(s * 0.075, 0.082 + 0.01 * Math.sin(i), z),
        V(s * (0.096 + 0.009 * Math.cos(i * 3)), -0.013, z - 0.013), V(s * 0.11, -0.074, z - 0.022),
        V(s * (0.135 + 0.03 * Math.cos(i)), -0.148 + 0.044 * Math.sin(i * 5), z - 0.087)],
        [0.012, 0.022, 0.017, 0.013, 0.001], locks[i % 3]));
    }
  }
  attachRealHead(T, head, {
    female: false, raceName: 'Human', face: 'Angular', demeanor: 'Evil', widthScale: 1.08, seed: 7,
    skinColor: 0xe1b48e, hairColor: 0x654731, style: 'Wild', beard: 'Full', beardLength: 1.45
  });
  g.userData.tick = t => {
    upper.position.y = Math.sin(t * 2.4) * 0.008;
    head.rotation.y = -0.35 + 0.07 * Math.sin(t * 1.2);
    head.rotation.x = 0.04 * Math.cos(t * 2);
  };
  return g;
}

export function buildCockatrice({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), head = new T.Group(), wings = [];
  const gold = mat(spec.color), hackle = mat(0xe3a64d), red = mat(0xa51d18, 'skin');
  const scales = mat(0x909639, 'scale'), horn = flat(0xeaa330), brown = mat(0x543226);
  const membrane = mat(0x98958e, 'skin', { side: T.DoubleSide }), rib = flat(0x554339);
  g.add(smooth(T, 0.315, 0.38, 0.47, gold, V(0, 0.86, 0), { x: 0.61 }));
  g.add(tapered(T, [V(0, 0.92, 0.15), V(0, 1.21, -0.14), V(0, 1.47, -0.06), V(0, 1.65, 0.38)],
    [0.23, 0.165, 0.115, 0.092], scales, 18));
  head.position.set(0, 1.65, 0.38);
  g.add(head);
  head.add(smooth(T, 0.137, 0.142, 0.176, gold));
  head.add(tapered(T, [V(0, 0.012, 0.09), V(0, 0.082, 0.255), V(0, 0.076, 0.374)], [0.087, 0.041, 0], horn));
  head.add(tapered(T, [V(0, -0.047, 0.074), V(0, -0.123, 0.21), V(0, -0.16, 0.32)], [0.063, 0.032, 0], horn));
  head.add(spike(T, V(0, -0.081, 0.14), V(0, -0.039, 0.302), 0.024, red));
  for (let i = 0; i < 6; i++) {
    const z = 0.03 - i * 0.068, y = 0.1 - i * 0.025;
    head.add(tapered(T, [V(0, y - 0.05, z), V(0, y + 0.11, z - 0.104), V(0, y + 0.176 - i * 0.018, z - 0.35)], [0.049, 0.029, 0], red));
  }
  g.add(tapered(T, [V(0, 0.76, -0.24), V(0, 0.55, -0.82), V(0.23, 0.15, -1.06),
    V(0.51, 0.072, -0.66), V(0.59, 0.064, 0.24), V(0.46, 0.17, 0.69)], [0.2, 0.13, 0.081, 0.061, 0.042, 0.025], scales, 16));
  for (let i = -4; i <= 4; i++) {
    g.add(tapered(T, [V(0.46, 0.17, 0.66), V(0.46 + i * 0.042, 0.23, 0.89), V(0.44 + i * 0.078, 0.13 + 0.021 * i, 1.26 - i * i * 0.016)],
      [0.017, 0.049, 0], i % 2 ? gold : hackle));
  }
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.034, 0.038, 0.04, flat(0xf03411), V(s * 0.115, 0.035, 0.068)));
    head.add(smooth(T, 0.013, 0.024, 0.017, flat(0x140806), V(s * 0.14, 0.036, 0.083)));
    head.add(smooth(T, 0.037, 0.125, 0.048, red, V(s * 0.041, -0.171, 0.049), { x: 0.29 }));
    for (let i = 0; i < 11; i++) {
      const a = i * 0.28;
      g.add(smooth(T, 0.072, 0.184, 0.074, i % 3 ? gold : hackle,
        V(s * 0.27 * Math.sin(a), 0.828 + 0.072 * Math.cos(a), 0.39 * Math.cos(a)), { x: 0.48, z: s * 0.18 }));
    }
    const foot = s < 0 ? V(-0.21, 0.51, 0.74) : V(0.112, 0.078, 0.13);
    g.add(smooth(T, 0.148, 0.247, 0.156, brown, V(s * 0.159, 0.603, s < 0 ? 0.245 : -0.068), { x: s * 0.59 }));
    g.add(tapered(T, [V(s * 0.18, 0.56, s < 0 ? 0.31 : -0.09), V(s * 0.2, s < 0 ? 0.372 : 0.318, s < 0 ? 0.39 : -0.22), foot], [0.079, 0.051, 0.038], horn));
    for (let i = -1; i <= 1; i++) {
      const p = foot.clone().add(V(i * 0.102, s < 0 ? 0.034 : -0.043, 0.143 - Math.abs(i) * 0.03));
      g.add(tapered(T, [foot, p, p.clone().add(V(i * 0.032, s < 0 ? -0.085 : -0.034, 0.063))], [0.035, 0.021, 0], horn));
    }
    const wing = new T.Group(), vertices = [];
    wing.position.set(s * 0.23, 1, 0.114);
    const wrist = V(s * 0.65, 0.69, -0.37);
    wing.add(tapered(T, [V(0, 0, 0), wrist, wrist.clone().add(V(0, 0.158, 0.032))], [0.069, 0.032, 0], rib));
    let prev = wrist;
    for (let i = 1; i <= 6; i++) {
      const a = i * 0.358;
      const end = V(s * (0.65 + 0.45 * Math.sin(a)), 0.72 * Math.cos(a), -0.37 - 0.84 * Math.sin(a));
      const mid = prev.clone().lerp(end, 0.5).multiplyScalar(0.906);
      vertices.push(0, 0, 0, ...prev.toArray(), ...mid.toArray(), 0, 0, 0, ...mid.toArray(), ...end.toArray());
      wing.add(spike(T, V(0, 0, 0), end.clone().multiplyScalar(1.06), 0.026, rib));
      prev = end;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(vertices.filter((_, i) => i % 3 !== 0), 2));
    geo.computeVertexNormals();
    wing.add(new T.Mesh(geo, membrane));
    g.add(wing);
    wings.push(wing);
  }
  g.userData.tick = t => {
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.061 + 0.115 * Math.sin(t * 3)); });
    head.rotation.y = 0.24 * Math.sin(t * 2.4);
    head.rotation.x = -0.19 + 0.08 * Math.cos(t * 3);
  };
  return g;
}

function displacerLimbs({ THREE: T, V, flat }, body, hide, ivory) {
  const tips = flat(0x998597), lashes = [];
  for (const s of [-1, 1]) {
    for (const [z, reach, spread] of [[0.56, 1.4, 0.59], [0.04, 0.32, 0.69], [-0.65, -0.63, 0.49]]) {
      const x = s * spread, back = z < 0;
      body.add(tapered(T, [V(s * 0.21, 1, z), V(x * 0.68, 0.71, z + (back ? 0.22 : 0)),
        V(x * 0.9, 0.39, back ? -0.91 : reach - 0.33), V(x, 0.13, reach - 0.1)],
      [0.18, 0.16, 0.105, 0.092], hide, 16));
      body.add(smooth(T, 0.17, 0.12, 0.19, hide, V(x, 0.12, reach)));
      for (let i = -1.5; i <= 1.5; i++) {
        const tx = x + i * 0.083, tz = reach + 0.18 - i * i * 0.025;
        body.add(smooth(T, 0.052, 0.079, 0.096, hide, V(tx, 0.085, tz)));
        body.add(tapered(T, [V(tx, 0.105, tz + 0.04), V(tx, 0.09, tz + 0.13), V(tx + i * 0.012, 0, tz + 0.19)], [0.038, 0.03, 0], ivory));
      }
    }
    const lash = new T.Group();
    lash.position.set(s * 0.23, 1.18, 0.42);
    const path = [V(0, 0, 0), V(s * 0.32, 0.63 + s * 0.18, -0.48), V(s * 0.88, 0.937 + s * 0.23, -0.08),
      V(s * 1.04, 0.63, 0.86), V(s * 0.68, 0.26 + s * 0.27, 1.3), V(s * 0.63, 0.18 + s * 0.39, 1.59),
      V(s * 0.72, 0.31 + s * 0.49, 1.82), V(s * 1.11, 0.57 + s * 0.47, 1.75)];
    lash.add(tapered(T, path, [0.115, 0.078, 0.068, 0.063, 0.05, 0.048, 0.041, 0], hide, 14));
    const arc = new T.CatmullRomCurve3(path);
    for (let i = 0; i < 13; i++) {
      const p = arc.getPoint((4.55 + i * 0.19) / 7), r = 0.064 - 0.002 * i;
      lash.add(smooth(T, r, r, r, tips, p));
      for (const d of [-1, 1]) lash.add(spike(T, p, p.clone().add(V(-s * 0.052, d * r * 2.35, 0.08)), r * 0.64, ivory));
    }
    body.add(lash);
    lashes.push(lash);
  }
  return lashes;
}

// ---- Big cats: lion (with mane), tiger (stripes), leopard (spots), panther, lynx ---------------------------------
export function buildCat(ctx) {
  const { THREE: T, spec, mat, flat, V, ellipsoid, limb, eyes } = ctx;
  const g = new T.Group();
  const body = new T.Group();
  g.add(body);
  const kind = spec.cat;
  const m = mat(spec.color);
  const belly = mat(lighten(T, spec.color, kind === 'panther' ? 1.0 : 1.3));
  const dark = flat(0x1a1410);
  const clawMat = flat(0xe8e2d0);
  const lynx = kind === 'lynx';

  // A deep chest, a narrow waist and strong hips: the silhouette that separates a cat from a bear.
  body.add(ellipsoid(0.42, 0.46, 0.55, m, V(0, 0.95, 0.42)));
  body.add(ellipsoid(0.3, 0.32, 0.5, m, V(0, 0.88, -0.15)));
  body.add(ellipsoid(0.34, 0.37, 0.42, m, V(0, 0.86, -0.65)));
  body.add(ellipsoid(0.26, 0.2, 0.75, belly, V(0, 0.64, 0.02)));
  body.add(ellipsoid(0.3, 0.16, 0.3, m, V(0, 1.3, 0.38)));   // shoulder blades

  const lashes = spec.kind === 'displacer' ? displacerLimbs(ctx, body, m, clawMat) : null;
  // Forelegs are straight pillars with big paws; hind legs fold at the hock.
  if (!lashes) for (const s of [-1, 1]) {
    body.add(limb(V(s * 0.22, 0.95, 0.5), V(s * 0.2, 0.5, 0.46), 0.14, 0.1, m));
    body.add(limb(V(s * 0.2, 0.5, 0.46), V(s * 0.2, 0.12, 0.56), 0.1, 0.085, m));
    body.add(ellipsoid(0.1, 0.1, 0.15, belly, V(s * 0.2, 0.07, 0.62)));
    body.add(limb(V(s * 0.26, 0.9, -0.62), V(s * 0.28, 0.5, -0.4), 0.17, 0.1, m));
    body.add(ellipsoid(0.15, 0.2, 0.2, m, V(s * 0.28, 0.72, -0.55)));   // thigh
    body.add(limb(V(s * 0.28, 0.5, -0.4), V(s * 0.24, 0.3, -0.85), 0.1, 0.07, m));
    body.add(limb(V(s * 0.24, 0.3, -0.85), V(s * 0.24, 0.1, -0.74), 0.07, 0.07, m));
    body.add(ellipsoid(0.1, 0.07, 0.17, belly, V(s * 0.24, 0.07, -0.68)));
    for (const [px, pz] of [[s * 0.2, 0.74], [s * 0.24, -0.56]]) {
      for (let t = -1; t <= 1; t++) {
        body.add(smooth(T, 0.022, 0.018, 0.05, clawMat, V(px + t * 0.05, 0.05, pz + 0.05)));
      }
    }
  }

  // Head, carried low and forward as a stalking cat does.
  const neckBase = V(0, 1.08, 0.7), headC = V(0, 1.02, 1.12);
  body.add(limb(neckBase, headC.clone().add(V(0, 0, -0.1)), 0.3, 0.23, m));
  const head = new T.Group();
  head.position.copy(headC);
  head.add(ellipsoid(0.24, 0.22, 0.25, m));
  head.add(ellipsoid(0.15, 0.11, 0.15, belly, V(0, -0.07, 0.23)));           // muzzle
  head.add(smooth(T, 0.075, 0.045, 0.04, flat(0x3a2020), V(0, -0.01, 0.37)));  // nose pad
  head.add(smooth(T, 0.1, 0.045, 0.13, belly, V(0, -0.15, 0.19)));            // lower jaw
  for (const s of [-1, 1]) {
    head.add(spike(T, V(s * 0.07, -0.11, 0.33), V(s * 0.07, -0.25, 0.33), 0.022, flat(0xf4eedc)));   // canines
    head.add(smooth(T, 0.075, 0.06, 0.07, belly, V(s * 0.075, -0.08, 0.3)));                         // whisker pads
    for (let w = 0; w < 3; w++) {
      head.add(limb(V(s * 0.1, -0.07 + w * 0.018, 0.33), V(s * 0.38, -0.03 + w * 0.05 - 0.02, 0.28), 0.004, 0.002, flat(0xf2f2ea)));
    }
    head.add(smooth(T, 0.1, 0.035, 0.07, m, V(s * 0.1, 0.12, 0.17), { z: s * 0.3 }));                // brow
    head.add(ellipsoid(lynx ? 0.07 : 0.085, lynx ? 0.14 : 0.085, 0.035, m, V(s * 0.17, 0.2, -0.04)));  // ears
    head.add(smooth(T, 0.045, lynx ? 0.09 : 0.045, 0.012, dark, V(s * 0.17, 0.2, -0.015)));
    if (lynx) {
      head.add(spike(T, V(s * 0.17, 0.32, -0.04), V(s * 0.19, 0.5, -0.04), 0.02, dark));             // ear tufts
      head.add(smooth(T, 0.06, 0.12, 0.05, belly, V(s * 0.24, -0.08, 0.02)));                        // cheek ruff
    }
  }
  eyes(head, 0.1, 0.07, 0.19, 0.035, kind === 'panther' ? 0xd0e030 : 0xe8b020);

  // Lion mane: rings of shaggy tufts behind the face that spill down the chest.
  if (kind === 'lion') {
    const mane = mat(0x4a2c12);
    for (let ring = 0; ring < 3; ring++) {
      const R = 0.27 + ring * 0.1, n = 11 + ring * 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.3;
        const sy = Math.sin(a), cx = Math.cos(a);
        if (ring === 0 && sy < -0.6 && Math.abs(cx) < 0.5) continue;   // keep the chin clear
        head.add(ellipsoid(0.13, 0.17, 0.15, mane, V(cx * R, sy * R * 0.95, -0.07 - ring * 0.1)));
      }
    }
    body.add(ellipsoid(0.46, 0.4, 0.32, mane, V(0, 1.0, 0.7)));
    body.add(ellipsoid(0.38, 0.22, 0.4, mane, V(0, 0.78, 0.55)));
  }
  body.add(head);

  // Markings.
  if (lashes) {
    head.scale.setScalar(1.46);
    head.position.set(0, 0.81, 1.19);
    for (const s of [-1, 1]) {
      head.add(spike(T, V(s * 0.155, 0.16, -0.03), V(s * 0.29, 0.34, -0.09), 0.095, m));
      head.add(smooth(T, 0.11, 0.036, 0.061, flat(0x636285), V(s * 0.11, 0.13, 0.174), { z: s * 0.32 }));
    }
  }
  const widthAt = z => 0.46 - Math.abs(z - 0.4) * 0.16;
  if (kind === 'tiger') {
    const stripe = flat(0x14100c);
    for (let i = 0; i < 11; i++) {
      const z = -0.85 + i * 0.16;
      const w = Math.max(0.3, widthAt(z));
      const cy = z > 0 ? 0.95 : 0.86;
      for (const s of [-1, 1]) {
        body.add(smooth(T, 0.03, 0.16, 0.05, stripe, V(s * w * 0.95, cy + 0.06, z), { z: s * 0.35 }));
        body.add(smooth(T, 0.025, 0.1, 0.035, stripe, V(s * w * 0.7, cy + 0.2, z + 0.04), { z: s * 0.9 }));
      }
      body.add(smooth(T, 0.08, 0.018, 0.035, stripe, V(0, cy + 0.33, z)));
    }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      body.add(smooth(T, 0.1, 0.02, 0.04, stripe, V(s * 0.21, 0.78 - i * 0.14, -0.6 + i * 0.0), { z: 0 }));
      head.add(smooth(T, 0.03, 0.1, 0.03, stripe, V(s * 0.1 + s * i * 0.02, 0.16, 0.1 - i * 0.05), { z: s * 0.3 }));
    }
  } else if (kind === 'leopard') {
    const spot = flat(0x22180f);
    for (let i = 0; i < 46; i++) {
      const z = -0.9 + ctx.rnd() * 1.65, a = (ctx.rnd() * 2 - 1) * 2.1;
      const w = Math.max(0.28, widthAt(z));
      const cy = z > 0 ? 0.95 : 0.86;
      const sx = Math.sin(a) * w * 1.02, sy = cy + Math.cos(a) * w * 0.98;
      body.add(smooth(T, 0.04, 0.04, 0.025, spot, V(sx, sy, z), { y: Math.sin(a) > 0 ? 1.2 : -1.2 }));
    }
  }

  // Tail with a dark tuft for a lion, a stub for a lynx.
  const tail = new T.Group();
  tail.position.set(0, 0.95, -1.02);
  const pts = lynx ? [V(0, -0.05, -0.12), V(0, 0.0, -0.22)] : [V(0, -0.15, -0.3), V(0, -0.35, -0.6), V(0, -0.35, -0.95), V(0, -0.12, -1.2), V(0, 0.15, -1.3)];
  let prev = V(0, 0, 0), r = lynx ? 0.07 : 0.06;
  const chimera = !!spec.chimera;
  const tailM = chimera ? mat(0x4f7a3a, 'scale') : m;
  for (const p of pts) { tail.add(limb(prev, p, r, r * 0.9, tailM)); prev = p; r *= 0.93; }
  if (chimera) {
    // The chimera's tail is a snake: arrowhead skull, slit eyes, fangs.
    const sh = new T.Group();
    sh.position.copy(prev).add(V(0, 0.04, -0.06));
    sh.rotation.x = -0.5;
    sh.add(ellipsoid(0.07, 0.055, 0.12, tailM));
    for (const s of [-1, 1]) {
      sh.add(smooth(T, 0.016, 0.02, 0.016, flat(0xf0d020), V(s * 0.05, 0.025, -0.05)));
      sh.add(spike(T, V(s * 0.025, -0.04, -0.1), V(s * 0.025, -0.1, -0.1), 0.01, flat(0xf4eedc)));
    }
    tail.add(sh);
  } else if (kind === 'lion') tail.add(ellipsoid(0.09, 0.09, 0.19, mat(0x3a2410), prev.clone().add(V(0, 0.02, -0.12))));
  else if (!lynx) tail.add(smooth(T, 0.06, 0.06, 0.08, dark, prev.clone().add(V(0, 0.0, -0.05))));
  body.add(tail);

  const jaw = head.children.find(c => c.scale.y === 0.045 && c.scale.x === 0.1);
  g.userData.tick = t => {
    body.position.y = Math.sin(t * 2) * 0.012;
    lashes?.forEach((lash, i) => {
      lash.rotation.x = Math.sin(t * 1.7 + i * 3) * 0.13;
      lash.rotation.y = Math.sin(t * 1.2 + i) * 0.105;
    });
    tail.rotation.y = Math.sin(t * 1.6) * 0.35;
    tail.rotation.x = Math.sin(t * 1.1) * 0.08;
    head.rotation.y = Math.sin(t * 0.8) * 0.3;
    head.rotation.x = 0.05 + Math.sin(t * 1.3) * 0.05;
    if (jaw) jaw.position.y = -0.15 - (Math.sin(t * 0.7) > 0.85 ? 0.05 : 0);
  };
  return g;
}

// ---- Beetles: domed wing cases, shield-like thorax, big mandibles (stag), horn (rhinoceros), glowing glands (fire) -
export function buildBeetle(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const v = spec.beetle;
  const shell = mat(spec.color, 'skin', { roughness: 0.18, metalness: v === 'fire' ? 0.25 : 0.65 });
  const edge = flat(lighten(T, spec.color, 0.45), { roughness: 0.4, metalness: 0.3 });
  const legMat = flat(lighten(T, spec.color, 0.55), { roughness: 0.4, metalness: 0.3 });
  const seam = flat(0x050505);

  // Wing cases: two halves meeting at a dark seam, with ridges along them.
  for (const s of [-1, 1]) {
    g.add(smooth(T, 0.36, 0.46, 0.9, shell, V(s * 0.3, 0.55, -0.25), { z: -s * 0.08 }));
    for (let i = 0; i < 4; i++) {
      const x = s * (0.14 + i * 0.1), top = 0.55 + 0.44 * Math.sqrt(Math.max(0, 1 - (x / 0.62) ** 2)) - 0.02;
      g.add(limb(V(x, top, 0.35 - i * 0.08), V(x, top - 0.02 - i * 0.05, -0.95 + i * 0.08), 0.012, 0.008, edge));
    }
  }
  g.add(limb(V(0, 1.0, 0.4), V(0, 0.96, -1.1), 0.014, 0.01, seam));
  g.add(smooth(T, 0.62, 0.13, 0.95, edge, V(0, 0.2, -0.2)));                     // underside rim
  g.add(smooth(T, 0.4, 0.28, 0.46, shell, V(0, 0.55, 0.68)));                    // pronotum
  g.add(smooth(T, 0.42, 0.05, 0.1, edge, V(0, 0.45, 0.98)));                     // collar

  if (v === 'fire') {
    for (const s of [-1, 1]) g.add(smooth(T, 0.075, 0.05, 0.1, flat(0xff7a10, { emissive: 0xff5a00, emissiveIntensity: 1.3 }), V(s * 0.17, 0.78, 0.82)));
  }

  // Head with eyes and mandibles.
  const head = new T.Group();
  head.position.set(0, 0.4, 1.02);
  head.add(smooth(T, 0.2, 0.15, 0.2, shell));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.06, 0.07, 0.06, flat(0x050505, { roughness: 0.1, metalness: 0.5 }), V(s * 0.17, 0.07, 0.07)));
    // Antennae with a clubbed tip.
    const a0 = V(s * 0.08, 0.1, 0.17), a1 = V(s * 0.2, 0.28, 0.4), a2 = V(s * 0.3, 0.4, 0.55);
    head.add(limb(a0, a1, 0.02, 0.015, legMat), limb(a1, a2, 0.015, 0.012, legMat));
    for (let k = 0; k < 3; k++) head.add(smooth(T, 0.04 - k * 0.006, 0.02, 0.05, legMat, a2.clone().add(V(s * 0.03 * k, 0.02 * k, 0.05 * k))));
  }
  const big = v === 'stag' ? 2.1 : 1;
  const jaws = [-1, 1].map(s => {
    const j = new T.Group();
    j.position.set(s * 0.1, -0.02, 0.17);
    const p1 = V(s * 0.03, 0, 0.12 * big), p2 = V(-s * 0.02 * big, 0, 0.28 * big), p3 = V(-s * 0.1 * big, 0, 0.4 * big);
    j.add(limb(V(0, 0, 0), p1, 0.06, 0.05, shell), limb(p1, p2, 0.05, 0.035, shell), limb(p2, p3, 0.035, 0.01, shell));
    if (v === 'stag') {
      j.add(spike(T, p1.clone().lerp(p2, 0.6), p1.clone().lerp(p2, 0.6).add(V(-s * 0.12, 0, 0.1)), 0.025, shell));
      j.add(spike(T, p2, p2.clone().add(V(-s * 0.1, 0, 0.14)), 0.022, shell));
    }
    head.add(j);
    return { j, s };
  });
  if (v === 'rhino') {
    head.add(limb(V(0, 0.1, 0.1), V(0, 0.42, 0.28), 0.07, 0.05, shell));
    head.add(limb(V(0, 0.42, 0.28), V(0, 0.65, 0.2), 0.05, 0.012, shell));
    g.add(spike(T, V(0, 0.8, 0.7), V(0, 1.05, 0.6), 0.07, shell));
  }
  g.add(head);

  // Six stout legs, with spiked shins.
  for (const [z, reach] of [[0.62, 1.0], [0.1, 1.15], [-0.45, 1.05]]) {
    for (const s of [-1, 1]) {
      const root = V(s * 0.38, 0.38, z), knee = V(s * 0.8, 0.55, z + reach * 0.2 * (z > 0 ? 1 : -0.2)), foot = V(s * 1.0, 0.03, z + reach * 0.4 * (z > 0 ? 1 : -0.4));
      g.add(limb(root, knee, 0.075, 0.06, legMat), limb(knee, foot, 0.06, 0.025, legMat));
      g.add(smooth(T, 0.08, 0.08, 0.08, legMat, knee));
      for (let k = 1; k <= 3; k++) {
        const p = knee.clone().lerp(foot, k * 0.22);
        g.add(spike(T, p, p.clone().add(V(s * 0.1, 0.06, 0.03)), 0.018, seam));
      }
      g.add(spike(T, foot, foot.clone().add(V(s * 0.08, -0.02, 0.1)), 0.02, seam));
    }
  }

  g.userData.tick = t => {
    head.rotation.y = Math.sin(t * 1.3) * 0.18;
    for (const { j, s } of jaws) j.rotation.y = -s * (0.12 + Math.sin(t * 2.2) * 0.1);
    g.position.y = Math.abs(Math.sin(t * 2.5)) * 0.01;
  };
  return g;
}

// ---- Scorpion: flat armoured body, two pincers, tail arched over the back with a stinger ---------------------------
export function buildScorpion(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const shell = mat(spec.color, 'skin', { roughness: 0.3, metalness: 0.35 });
  const joint = flat(lighten(T, spec.color, 0.6), { roughness: 0.4 });
  const dark = flat(0x120a06);

  g.add(smooth(T, 0.42, 0.16, 0.62, shell, V(0, 0.3, -0.1)));
  g.add(smooth(T, 0.34, 0.12, 0.3, shell, V(0, 0.4, 0.38)));
  for (let i = 0; i < 4; i++) g.add(smooth(T, 0.4 - i * 0.02, 0.025, 0.07, joint, V(0, 0.41 - i * 0.02, -0.25 - i * 0.14)));
  for (const s of [-1, 1]) g.add(smooth(T, 0.05, 0.05, 0.05, flat(0x050505, { roughness: 0.1 }), V(s * 0.09, 0.53, 0.5)));

  // Tail: a ring of segments curling back, up and forward over the body.
  const tail = new T.Group();
  tail.position.set(0, 0.35, -0.6);
  const R = 0.5;
  let prev = V(0, 0, 0);
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const th = (i / n) * 3.5;
    const p = V(0, R * (1 - Math.cos(th)), -R * Math.sin(th));
    const r = 0.12 - i * 0.007;
    tail.add(limb(prev, p, r, r * 0.9, shell));
    tail.add(smooth(T, r * 1.1, r * 1.1, r * 1.1, shell, p));
    prev = p;
  }
  const tip = prev.clone();
  tail.add(smooth(T, 0.1, 0.1, 0.12, flat(0x6a1a10), tip));
  tail.add(spike(T, tip.clone().add(V(0, 0.04, 0.04)), tip.clone().add(V(0, -0.22, 0.2)), 0.045, flat(0xe0d8c0)));
  g.add(tail);

  const claws = [];
  for (const s of [-1, 1]) {
    const c = new T.Group();
    c.position.set(s * 0.28, 0.3, 0.55);
    const elbow = V(s * 0.35, 0.02, 0.3), hand = V(s * 0.28, 0, 0.62);
    c.add(limb(V(0, 0, 0), elbow, 0.08, 0.07, shell), limb(elbow, hand, 0.07, 0.07, shell));
    c.add(smooth(T, 0.15, 0.07, 0.2, shell, hand.clone().add(V(0, 0, 0.12))));
    const fixed = spike(T, hand.clone().add(V(s * 0.08, 0, 0.1)), hand.clone().add(V(s * 0.02, 0, 0.5)), 0.05, shell);
    const mover = new T.Group();
    mover.position.copy(hand).add(V(-s * 0.08, 0, 0.1));
    mover.add(spike(T, V(0, 0, 0), V(s * 0.05, 0, 0.4), 0.045, shell));
    c.add(fixed, mover);
    claws.push({ mover, s });
    g.add(c);
  }
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const z = 0.3 - i * 0.22;
      const root = V(s * 0.3, 0.28, z), knee = V(s * 0.75, 0.5, z + 0.08), foot = V(s * 0.95, 0.02, z + 0.2 - i * 0.12);
      g.add(limb(root, knee, 0.045, 0.035, joint), limb(knee, foot, 0.035, 0.015, joint));
    }
  }
  g.userData.tick = t => {
    tail.rotation.y = Math.sin(t * 1.4) * 0.12;
    tail.rotation.x = Math.sin(t * 2.2) * 0.04;
    for (const { mover, s } of claws) mover.rotation.y = s * (0.15 + Math.sin(t * 2.6) * 0.15);
  };
  void dark;
  return g;
}

// ---- Giant centipede: a long, segmented body with a pair of legs per segment and venomous fangs --------------------
export function buildCentipede(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const a = mat(spec.color, 'skin', { roughness: 0.4, metalness: 0.2 });
  const b = mat(lighten(T, spec.color, 0.65), 'skin', { roughness: 0.4, metalness: 0.2 });
  const legMat = flat(0xb08a30, { roughness: 0.5 });
  const segs = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const z = 0.9 - i * 0.2;
    const seg = new T.Group();
    seg.position.set(0, 0.24, z);
    const k = 1 - Math.abs(i - 4) * 0.025 - (i > 8 ? (i - 8) * 0.04 : 0);
    seg.add(smooth(T, 0.28 * k, 0.17 * k, 0.15, i % 2 ? b : a));
    for (const s of [-1, 1]) {
      const knee = V(s * 0.45, 0.08, 0.02), foot = V(s * 0.62, -0.2, 0.12 + (i % 2) * 0.04);
      seg.add(limb(V(s * 0.2, -0.05, 0), knee, 0.025, 0.02, legMat), limb(knee, foot, 0.02, 0.008, legMat));
    }
    g.add(seg);
    segs.push(seg);
  }
  // Head with antennae and curved venom fangs.
  const head = new T.Group();
  head.position.set(0, 0.25, 1.12);
  head.add(smooth(T, 0.22, 0.14, 0.2, flat(lighten(T, spec.color, 1.5), { roughness: 0.4 })));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.04, 0.04, 0.04, flat(0x050505), V(s * 0.12, 0.06, 0.12)));
    head.add(limb(V(s * 0.1, 0.06, 0.15), V(s * 0.25, 0.14, 0.5), 0.016, 0.008, legMat), limb(V(s * 0.25, 0.14, 0.5), V(s * 0.42, 0.06, 0.78), 0.008, 0.004, legMat));
    head.add(limb(V(s * 0.08, -0.07, 0.15), V(s * 0.17, -0.1, 0.34), 0.04, 0.025, flat(0x5a1a10)), limb(V(s * 0.17, -0.1, 0.34), V(s * 0.05, -0.06, 0.5), 0.025, 0.005, flat(0x5a1a10)));
  }
  g.add(head);
  const sting = new T.Group();
  for (const s of [-1, 1]) sting.add(limb(V(s * 0.1, 0.26, -1.9), V(s * 0.2, 0.2, -2.3), 0.025, 0.006, legMat));
  g.add(sting);
  g.userData.tick = t => {
    segs.forEach((s, i) => { s.position.x = Math.sin(t * 2.4 - i * 0.6) * 0.09; s.rotation.y = Math.cos(t * 2.4 - i * 0.6) * 0.12; });
    head.position.x = Math.sin(t * 2.4 + 0.6) * 0.09;
    head.rotation.y = Math.cos(t * 2.4 + 0.6) * 0.15;
  };
  return g;
}

// ---- Oozes: black pudding, ochre jelly, gray ooze, slimes, gelatinous cubes -------------------------------------
export function buildOoze(ctx) {
  const { THREE: T, spec, V } = ctx;
  const g = new T.Group();
  const cube = spec.ooze === 'cube';
  const m = new T.MeshPhysicalMaterial({
    color: spec.color, roughness: spec.ooze === 'pudding' ? 0.15 : 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1,
    transparent: cube || spec.ooze === 'jelly',     opacity: cube ? 0.38 : spec.ooze === 'jelly' ? 0.85 : 1, depthWrite: !cube
  });
  const blob = (rx, ry, rz, x, y, z) => {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 20), m);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const parts = [];
  if (cube) {
    const box = new T.Mesh(new T.BoxGeometry(1.5, 1.5, 1.5), m);
    box.position.y = 0.78;
    g.add(box);
    // Everything the cube has swallowed hangs inside it: bones, skulls and the gear of dead adventurers.
    const boneM = new T.MeshStandardMaterial({ color: 0xd8d0b8, roughness: 0.8 });
    const darkM = new T.MeshStandardMaterial({ color: 0x1a1612, roughness: 1 });
    const steelM = new T.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.35, metalness: 0.8 });
    const woodM = new T.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.85 });
    const leatherM = new T.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 });
    const goldM = new T.MeshStandardMaterial({ color: 0xe8c040, roughness: 0.3, metalness: 0.9 });
    const glassM = new T.MeshStandardMaterial({ color: 0xc03050, roughness: 0.1, transparent: true, opacity: 0.8 });
    const place = (obj, x, y, z, rx = 0, ry = 0, rz = 0) => { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); g.add(obj); parts.push(obj); return obj; };
    const mk = (geo, mt, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); return o; };

    const bone = len => {
      const b = new T.Group();
      b.add(mk(new T.CylinderGeometry(0.03, 0.03, len, 6), boneM));
      for (const s of [-1, 1]) for (const k of [-1, 1]) b.add(mk(new T.SphereGeometry(0.045, 8, 6), boneM, k * 0.03, s * len / 2, 0));
      return b;
    };
    const skull = () => {
      const s = new T.Group();
      s.add(mk(new T.SphereGeometry(0.15, 14, 12), boneM, 0, 0.02, 0));
      s.add(mk(new T.BoxGeometry(0.15, 0.07, 0.14), boneM, 0, -0.13, 0.03));
      for (const k of [-1, 1]) s.add(mk(new T.SphereGeometry(0.04, 8, 6), darkM, k * 0.06, 0.03, 0.13));
      s.add(mk(new T.BoxGeometry(0.03, 0.04, 0.03), darkM, 0, -0.05, 0.14));
      return s;
    };
    const sword = () => {
      const s = new T.Group();
      s.add(mk(new T.BoxGeometry(0.07, 0.62, 0.015), steelM, 0, 0.2, 0));
      s.add(mk(new T.BoxGeometry(0.26, 0.04, 0.04), goldM, 0, -0.12, 0));
      s.add(mk(new T.CylinderGeometry(0.022, 0.022, 0.16, 6), leatherM, 0, -0.22, 0));
      return s;
    };
    const shield = () => {
      const s = new T.Group();
      const disc = mk(new T.CylinderGeometry(0.28, 0.28, 0.04, 20), woodM);
      disc.rotation.x = Math.PI / 2;
      const boss = mk(new T.SphereGeometry(0.07, 10, 8), steelM, 0, 0, 0.03);
      const rim = mk(new T.TorusGeometry(0.28, 0.018, 6, 24), steelM);
      s.add(disc, boss, rim);
      return s;
    };
    const helmet = () => {
      const h = new T.Group();
      h.add(mk(new T.SphereGeometry(0.17, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), steelM));
      const rim = mk(new T.TorusGeometry(0.17, 0.02, 6, 16));
      rim.material = steelM;
      rim.rotation.x = Math.PI / 2;
      h.add(rim);
      return h;
    };
    const pack = () => {
      const p = new T.Group();
      p.add(mk(new T.BoxGeometry(0.26, 0.32, 0.14), leatherM));
      p.add(mk(new T.BoxGeometry(0.2, 0.1, 0.16), woodM, 0, 0.1, 0));
      return p;
    };
    const potion = () => {
      const p = new T.Group();
      p.add(mk(new T.SphereGeometry(0.075, 10, 8), glassM, 0, 0, 0));
      p.add(mk(new T.CylinderGeometry(0.025, 0.03, 0.09, 8), glassM, 0, 0.09, 0));
      p.add(mk(new T.CylinderGeometry(0.03, 0.03, 0.03, 8), woodM, 0, 0.16, 0));
      return p;
    };
    const coins = () => {
      const c = new T.Group();
      for (let i = 0; i < 6; i++) c.add(mk(new T.CylinderGeometry(0.035, 0.035, 0.008, 10), goldM, (i % 3) * 0.06 - 0.06, 0, Math.floor(i / 3) * 0.06 - 0.03));
      return c;
    };
    const torch = () => {
      const t = new T.Group();
      t.add(mk(new T.CylinderGeometry(0.02, 0.026, 0.4, 6), woodM));
      t.add(mk(new T.CylinderGeometry(0.035, 0.022, 0.08, 8), darkM, 0, 0.22, 0));
      return t;
    };

    // Fixed spread so every item stays inside the cube and is readable from the front; the idle tick only turns them.
    const spots = [
      [-0.35, 0.45, 0.1], [0.3, 0.55, -0.2], [0, 0.35, 0.3], [0.35, 1.1, 0.25], [-0.3, 1.15, -0.15],
      [-0.05, 0.85, 0.3], [0.1, 1.2, -0.3], [-0.4, 0.8, 0.3], [0.4, 0.85, 0.05], [0.0, 0.7, -0.25], [0.2, 0.3, -0.3]
    ];
    const tilt = (obj, i, rz) => place(obj, ...spots[i], 0, (i * 1.7) % 1.2 - 0.6, rz);
    tilt(bone(0.5), 0, 0.9); tilt(bone(0.45), 1, -0.5); tilt(bone(0.4), 2, 1.4); tilt(bone(0.45), 3, -1.1);
    tilt(skull(), 4, 0.15); tilt(skull(), 5, -0.2);
    tilt(sword(), 6, -0.7); tilt(shield(), 7, 0); tilt(helmet(), 8, 0); tilt(pack(), 9, 0.2);
    tilt(potion(), 10, 0.3); place(coins(), 0.3, 0.2, 0.3); place(torch(), -0.45, 0.75, -0.3, 0, 0, 0.25);

    g.userData.tick = t => {
      box.scale.set(1 + Math.sin(t * 1.6) * 0.02, 1 - Math.sin(t * 1.6) * 0.03, 1 + Math.sin(t * 1.3) * 0.02);
      parts.forEach((b, i) => { b.rotation.y += 0.002 * (i % 3 + 1); b.position.y += Math.sin(t * 0.8 + i) * 0.0004; });
    };
    return g;
  }
  // A low heaped mound with lobes and trailing pseudopods.
  const core = blob(0.95, 0.55, 0.95, 0, 0.5, 0);
  blob(0.65, 0.5, 0.6, 0.15, 0.85, -0.05);
  const lobes = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const r = 0.8 + Math.random() * 0.25;
    lobes.push({ mesh: blob(0.34 + Math.random() * 0.12, 0.2 + Math.random() * 0.08, 0.34, Math.cos(a) * r, 0.2, Math.sin(a) * r), a, r, ph: Math.random() * 6 });
  }
  const bubbles = [];
  for (let i = 0; i < 4; i++) bubbles.push({ mesh: blob(0.06, 0.06, 0.06, (Math.random() - 0.5) * 0.9, 0.7 + Math.random() * 0.5, (Math.random() - 0.5) * 0.9), ph: Math.random() * 6 });
  // A pale skull half-swallowed by the mound (pudding and ooze only).
  if (spec.ooze === 'pudding' || spec.ooze === 'ooze') {
    const bone = new T.MeshStandardMaterial({ color: 0xcfc6aa, roughness: 0.8 });
    const sk = new T.Mesh(new T.SphereGeometry(0.16, 12, 10), bone);
    sk.position.set(-0.5, 0.78, 0.55);
    g.add(sk);
  }
  g.userData.tick = t => {
    core.scale.set(0.95 + Math.sin(t * 1.5) * 0.04, 0.55 - Math.sin(t * 1.5) * 0.05, 0.95 + Math.cos(t * 1.2) * 0.04);
    lobes.forEach(({ mesh, a, r, ph }) => {
      const rr = r + Math.sin(t * 1.1 + ph) * 0.12;
      mesh.position.set(Math.cos(a) * rr, 0.2, Math.sin(a) * rr);
      mesh.scale.y = 0.22 + Math.sin(t * 1.7 + ph) * 0.05;
    });
    bubbles.forEach(({ mesh, ph }) => { mesh.position.y = 0.75 + ((t * 0.25 + ph) % 1) * 0.5; mesh.scale.setScalar(0.06 * (1 - ((t * 0.25 + ph) % 1) * 0.5)); });
  };
  return g;
}

// ---- Chimera: a maned lion with a goat's head rising from the back, bat wings and a snake for a tail ---------------
export function buildChimera(ctx) {
  const { THREE: T, mat, flat, V, limb, ellipsoid } = ctx;
  const g = buildCat(ctx);
  const goatM = mat(0xc8c0a8, 'fur');
  const hornM = flat(0x4a3a2a, { roughness: 0.6 });
  const wingM = new T.MeshStandardMaterial({ color: 0x6a3a2a, roughness: 0.8, side: T.DoubleSide });
  const boneM = mat(0x4a2c1c, 'skin');

  // Goat head on a neck that grows out of the shoulders.
  const goat = new T.Group();
  goat.position.set(0, 1.28, 0.3);
  goat.add(limb(V(0, 0, 0), V(0, 0.42, 0.14), 0.15, 0.1, goatM));
  const gh = new T.Group();
  gh.position.set(0, 0.52, 0.2);
  gh.rotation.x = 0.25;
  gh.add(ellipsoid(0.13, 0.15, 0.2, goatM));
  gh.add(ellipsoid(0.09, 0.09, 0.16, goatM, V(0, -0.06, 0.18)));          // muzzle
  gh.add(ellipsoid(0.03, 0.025, 0.02, flat(0x2a1a18), V(0, -0.03, 0.33)));
  for (const s of [-1, 1]) {
    gh.add(ellipsoid(0.1, 0.03, 0.05, goatM, V(s * 0.2, 0.06, -0.04), { z: s * 0.5 }));    // ears
    gh.add(ellipsoid(0.025, 0.022, 0.02, flat(0xe8c820), V(s * 0.1, 0.05, 0.12)));       // eyes
    // Ridged horns sweeping back and out.
    let prev = V(s * 0.06, 0.13, 0.0);
    for (let i = 1; i <= 5; i++) {
      const t = i / 5;
      const p = V(s * (0.06 + t * 0.12), 0.13 + Math.sin(t * 2.2) * 0.2, -t * 0.34);
      gh.add(limb(prev, p, 0.035 * (1 - t * 0.6), 0.035 * (1 - (i / 5) * 0.6), hornM));
      prev = p;
    }
  }
  gh.add(limb(V(0, -0.12, 0.26), V(0, -0.3, 0.22), 0.03, 0.005, goatM));      // beard
  goat.add(gh);
  g.add(goat);

  // Wings: arm bones and a fan of leathery membrane that flaps.
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new T.Group();
    w.position.set(s * 0.26, 1.32, 0.1);
    const shoulder = V(0, 0, 0), elbow = V(s * 0.5, 0.35, -0.15), wrist = V(s * 1.1, 0.7, -0.1);
    const tips = [V(s * 1.7, 0.45, -0.45), V(s * 1.55, 0.1, -0.75), V(s * 1.15, -0.2, -0.9), V(s * 0.6, -0.25, -0.75)];
    w.add(limb(shoulder, elbow, 0.05, 0.04, boneM), limb(elbow, wrist, 0.04, 0.03, boneM));
    const pos = [];
    const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const root = V(s * 0.05, -0.2, -0.5);
    let last = wrist;
    for (const tip of tips) {
      w.add(limb(wrist, tip, 0.025, 0.01, boneM));
      tri(wrist, last, tip);
      tri(root, last, tip);
      last = tip;
    }
    tri(shoulder, elbow, root); tri(elbow, wrist, root);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    w.add(new T.Mesh(geo, wingM));
    g.add(w);
    wings.push({ w, s });
  }

  const baseTick = g.userData.tick;
  g.userData.tick = t => {
    baseTick?.(t);
    wings.forEach(({ w, s }) => {
      w.rotation.z = -s * (0.15 + Math.sin(t * 1.4) * 0.22);
      w.rotation.y = s * Math.sin(t * 1.4 + 0.5) * 0.08;
    });
    goat.rotation.y = Math.sin(t * 0.9 + 1) * 0.35;
    goat.rotation.x = Math.sin(t * 1.2) * 0.06;
  };
  return g;
}

function fungalShell(T, profile, material, shape) {
  const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 160);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = geo.attributes.uv.getX(i) * 2 * Math.PI;
    const [r, y] = profile[i % profile.length];
    const [radius, height, lean = 0] = shape(a, r, y);
    pos.setXYZ(i, radius * Math.sin(a) + lean, height, radius * Math.cos(a));
  }
  geo.computeVertexNormals();
  return new T.Mesh(geo, material);
}

export function buildVioletFungus({ THREE: T, spec, mat, V }) {
  const { sin, cos, PI } = Math;
  const g = new T.Group(), cap = new T.Group();
  const stem = mat(0x957a99, 'skin', { bumpScale: 0.31 });
  const gills = mat(0x654568, 'skin', { bumpScale: 0.14 });
  const skin = mat(spec.color, 'skin', { vertexColors: true, bumpScale: 0.18, roughness: 0.58 });
  const limb = mat(0x553058, 'skin', { bumpScale: 0.21, roughness: 0.43 });
  const stalk = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return [0.268 + 0.056 * (1 - t) ** 3 + 0.039 * t ** 6, 0.076 + t * 0.948];
  });
  g.add(fungalShell(T, [[0, 0.076], ...stalk], stem, (a, r, y) => {
    const ribs = sin(24*a + 1.6*sin(5*a + y*4)) + 0.52*cos(39*y + 3*sin(9*a));
    return [r * (1 + 0.089*ribs + 0.051*sin(7*a)), y, 0.039*sin(PI*y)];
  }));
  for (let i = 0; i < 9; i++) {
    const a = 2 * PI * i / 9, h = 0.126 + 0.026 * sin(i * 4);
    g.add(smooth(T, 0.109, h, 0.132, stem, V(0.302*sin(a), h, 0.302*cos(a)), { y: a }));
  }
  g.add(cap);
  cap.position.y = 0.958;
  const rim = a => 0.019*sin(5*a) + 0.012*cos(9*a);
  const rimRadius = a => 0.469 + 0.47 * rim(a);
  cap.add(fungalShell(T, [[0.18,-0.037],[0.292,-0.039],[0.352,-0.026],[0.435,0.018],[0.461,0.034],[0.469,0.047]],
    gills, (a,r,y) => [r * rimRadius(a) / 0.469, y + rim(a) + 0.014*cos(36*a)*Math.min(1,(0.047-y)*41)]));

  // Depress the skin around each pore and lift its lip along the dome normal.
  const pores = [];
  for (const [count, latitude, offset] of [[10,0.229,0],[8,0.624,0.33],[5,1.044,0.08],[1,PI/2,0]]) {
    for (let i = 0; i < count; i++) {
      const a = offset + 2*PI*i/count, b = latitude + 0.041*sin(i*7);
      pores.push(V(sin(a)*cos(b), sin(b), cos(a)*cos(b)));
    }
  }
  const dome = Array.from({ length: 65 }, (_, i) => {
    const b = PI*i/128;
    return [cos(b), sin(b)];
  });
  const colors = [];
  const crown = fungalShell(T, dome, skin, (a,r,y) => {
    const x = r*sin(a), z = r*cos(a);
    let dot = -1;
    for (const p of pores) dot = Math.max(dot, x*p.x + y*p.y + z*p.z);
    const d = Math.sqrt(Math.max(0, 2 - 2*dot));
    const pit = 1 - T.MathUtils.smoothstep(d, 0.054, 0.132);
    const border = (d - 0.146) / 0.037;
    const lip = Math.exp(-border * border);
    const relief = (0.015*lip - 0.029*pit) * T.MathUtils.smoothstep(y, 0, 0.065);
    const shade = (1 + 0.13*sin(21*y+7*x)*cos(18*z)) * (1 - 0.94*pit) + 1.17*lip;
    colors.push(shade, shade, shade);
    return [r*(rimRadius(a)+relief), 0.047 + y*(0.594+relief) + r*rim(a)];
  });
  crown.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  cap.add(crown);

  const branches = [[-1.13,0.16,-0.21,0.69],[1.56,0.328,0.31,0.646],
    [-1.74,0.42,0.089,0.58],[-0.84,0.577,0.99,0.446]].map(([a,y,pitch,length]) => {
    const joint = new T.Group(), branch = new T.Group();
    const radius = 0.394 * Math.sqrt(1 - ((y - 0.047) / 0.594) ** 2);
    joint.position.set(radius*sin(a),y,radius*cos(a));
    joint.rotation.y = a;
    cap.add(joint);
    joint.add(branch);
    branch.add(tapered(T, [V(0,0,0), V(0,0.01,length*0.27), V(0.036,-0.023,length*0.54),
      V(0.021,0.023,length*0.83), V(-0.009,0.091,length)], [0.054,0.036,0.028,0.019,0.002], limb, 14));
    for (const s of [-1,1]) {
      branch.add(tapered(T, [V(0.036,-0.023,length*0.54), V(0.036+s*0.072,-0.053,length*0.75),
        V(s*0.14,-0.108+s*0.049,length*0.93)], [0.029,0.018,0.002], limb, 12));
    }
    return { branch, pitch };
  });
  const phase = Math.random() * 2 * PI;
  g.userData.tick = time => {
    const t = time + phase;
    cap.rotation.z = 0.032*sin(t*1.47);
    branches.forEach(({ branch, pitch }, i) => {
      const f = t*1.81 + i*2.4;
      branch.rotation.set(-pitch + 0.137*sin(f), 0.166*cos(f*0.74), 0.28*sin(f*0.59));
    });
  };
  return g;
}

// ---- Shrieker: a thick ridged stalk, a broad dark cap patterned with pale rosettes, bulbous toes, shriek waves --------
export function buildShrieker(ctx) {
  const { THREE: T, spec, mat, flat, V } = ctx;
  const { sin, cos, PI } = Math;
  const g = new T.Group();
  const stalkM = mat(spec.color, 'skin', { roughness: 0.9, bumpScale: 0.32 });
  const gillM = mat(0xd5bb94, 'skin', { bumpScale: 0.16 });
  const stem = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return [0.34 + 0.12 * (1 - t) ** 3 + 0.024 * sin(PI * t), 0.07 + t * 1.23];
  });
  g.add(fungalShell(T, [[0, 0.07], ...stem], stalkM, (a, r, y) => {
    const fold = 28 * a + 1.8 * sin(5 * a + y) + 0.6 * sin(8 * y + 3 * a);
    const scales = sin(36 * y + 3 * sin(13 * a) + sin(7 * a));
    return [r * (1 + 0.064 * sin(fold) + 0.037 * scales + 0.03 * sin(7 * a)), y, -0.14 * y];
  }));
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * PI / 9;
    const h = 0.15 + 0.022 * cos(3 * a);
    g.add(smooth(T, 0.145, h, 0.155, stalkM, V(0.41 * sin(a), h, 0.41 * cos(a)), { y: a }));
  }
  const cap = new T.Group();
  cap.position.set(-0.17, 1.2, 0);
  const ripple = a => 0.019 * sin(5 * a) + 0.012 * cos(9 * a);
  cap.add(fungalShell(T, [[0.25, 0], [0.37, -0.036], [0.39, 0], [0.37, 0.04], [0.48, 0.08],
    [0.56, 0.14], [0.59, 0.19], [0.601, 0.224], [0.606, 0.246]], gillM, (a, r, y) => {
    const pleat = 0.019 * cos(40 * a + 2 * y) * Math.min(1, (0.246 - y) * 18);
    return [r * (1 + ripple(a)) + pleat, y + r * 1.6 * ripple(a) - pleat];
  }));
  // Lay the rosettes directly into the dome's UVs so the petals follow its curvature.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = '#39262b';
  c.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 6500; i++) {
    c.fillStyle = i % 2 ? '#b9886033' : '#160f1655';
    c.fillRect(512 + 512 * sin(i * 79), 128 + 128 * sin(i * 17), 1 + i % 4, 1 + i % 3);
  }
  for (const [count, y, width] of [[11, 190, 39], [8, 97, 55], [4, 34, 93]]) {
    for (let i = 0; i < count; i++) {
      c.save();
      c.translate((i + 0.5) * 1024 / count, y + 8 * sin(i * 4));
      c.scale(width, 32 + 6 * cos(i));
      for (let j = 0; j < 16; j++) {
        c.rotate(PI / 8);
        c.fillStyle = j % 2 ? '#dbc095' : '#b99574';
        c.beginPath();
        c.ellipse(0.74, 0, 0.26 + 0.05 * sin(j * 7), 0.11, 0.1, 0, PI * 2);
        c.fill();
      }
      c.restore();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const dome = Array.from({ length: 25 }, (_, i) => {
    const angle = PI * i / 48;
    return [0.606 * cos(angle), 0.246 + 0.407 * sin(angle)];
  });
  cap.add(fungalShell(T, dome, flat(0xffffff, { map, bumpMap: map, bumpScale: 0.06, roughness: 0.74 }),
    (a, r, y) => [r * (1 + ripple(a)), y + r * 1.6 * ripple(a)]));
  g.add(cap);
  const waveM = new T.LineBasicMaterial({ color: 0xffedbf, transparent: true, depthWrite: false });
  const points = [];
  for (let i = 0; i < 21; i++) {
    const a = i * PI * 2 / 21;
    const ray = t => {
      const r = 0.42 + 0.26 * t + 0.016 * sin(t * 22 + i);
      return V(r * sin(a), 0.49 + t * (0.29 + 0.09 * cos(i * 4)), r * cos(a));
    };
    for (let j = 0; j < 24; j++) points.push(ray(j / 24), ray((j + 1) / 24));
  }
  const waves = new T.LineSegments(new T.BufferGeometry().setFromPoints(points), waveM);
  cap.add(waves);
  g.userData.tick = t => {
    const pulse = Math.max(0, sin(t * 2.6));
    waveM.opacity = pulse * 0.78;
    waves.scale.setScalar(0.92 + pulse * 0.08);
    cap.rotation.set(-0.14, 0, 0.17 + sin(t * 1.3) * 0.015);
  };
  return g;
}

// ---- Mind flayer: a long robe with wide flared sleeves, a hooded cephalopod head with writhing tentacles, a skull charm ----
export function buildMindFlayer(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const robeM = mat(spec.color, 'skin', { roughness: 0.95 });
  const skinM = mat(0xb49aa8, 'skin', { roughness: 0.6 });
  const hoodM = mat(lighten(T, spec.color, 0.65), 'skin', { roughness: 0.95, side: T.DoubleSide });
  const trimM = flat(0xd8c890, { roughness: 0.6 });
  const boneM = flat(0xe4dcc4, { roughness: 0.7 });
  const holeM = flat(0x0a0608);

  const lathe = (pts, m) => new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 24), m);
  // Robe: wide hem, narrow waist, sloping shoulders.
  g.add(lathe([[0.001, 0], [0.62, 0.0], [0.55, 0.35], [0.38, 0.85], [0.3, 1.05], [0.36, 1.35], [0.4, 1.5], [0.14, 1.64], [0.001, 1.66]], robeM));
  // Pale V-shaped trim down the chest.
  g.add(limb(V(-0.2, 1.52, 0.33), V(0, 0.95, 0.35), 0.022, 0.03, trimM));
  g.add(limb(V(0.2, 1.52, 0.33), V(0, 0.95, 0.35), 0.022, 0.03, trimM));
  g.add(limb(V(0, 0.95, 0.35), V(0, 0.2, 0.55), 0.03, 0.04, trimM));

  // Head and hood.
  const head = new T.Group();
  head.position.set(0, 1.82, 0.02);
  const hood = buildHood(T, hoodM);
  hood.scale.set(2.12, 2.05, 2.18);
  hood.position.set(0, 0.024, 0.036);
  head.add(hood);
  head.add(smooth(T, 0.19, 0.26, 0.2, skinM, V(0, 0, 0.1)));               // domed face
  head.add(smooth(T, 0.15, 0.12, 0.12, skinM, V(0, -0.2, 0.18)));          // jaw and mouth area
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.045, 0.05, 0.03, flat(0xf0ecd8), V(s * 0.09, 0.05, 0.27)));
    head.add(smooth(T, 0.02, 0.025, 0.02, holeM, V(s * 0.09, 0.05, 0.295)));
    head.add(limb(V(s * 0.14, 0.12, 0.25), V(s * 0.05, 0.1, 0.29), 0.012, 0.012, skinM));   // brow
  }
  head.add(smooth(T, 0.04, 0.03, 0.03, holeM, V(0, -0.12, 0.27)));          // nose slits stand in for a nose
  // Tentacles from the mouth: two long trailing ones and two shorter hanging ones.
  const tentacles = [];
  const tent = (side, len, spread, hang) => {
    const piv = new T.Group();
    piv.position.set(side * 0.05, -0.24, 0.26);
    const n = 6;
    let prev = V(0, 0, 0);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const p = V(side * spread * t * t, -hang * t - Math.sin(t * 3) * 0.05, len * t * 0.4);
      piv.add(limb(prev, p, 0.036 * (1 - t * 0.7), 0.036 * (1 - (i / n) * 0.7), skinM));
      prev = p;
    }
    head.add(piv);
    tentacles.push({ piv, side, phase: Math.random() * 6 });
  };
  tent(-1, 1.2, 0.5, 0.65); tent(1, 1.6, 1.0, 0.45);
  tent(-1, 0.9, 0.15, 0.55); tent(1, 0.9, 0.15, 0.55);
  g.add(head);

  // Arms: wide flared sleeves ending in bare, clawed hands.
  const hands = [];
  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.36, 1.45, 0), elbow = V(s * 0.55, 1.2, 0.2), hand = V(s * 0.72, 0.98, 0.58);
    g.add(limb(shoulder, elbow, 0.12, 0.1, robeM));
    const sleeve = spike(T, V(s * 0.66, 1.03, 0.5), elbow, 0.22, robeM);
    g.add(sleeve);
    const cuff = new T.Mesh(new T.TorusGeometry(0.22, 0.018, 6, 20), trimM);
    cuff.position.set(s * 0.66, 1.03, 0.5);
    cuff.quaternion.setFromUnitVectors(V(0, 0, 1), V(s * 0.66, 1.03, 0.5).sub(elbow).normalize());
    g.add(cuff);
    const h = new T.Group();
    h.position.copy(hand);
    h.add(smooth(T, 0.05, 0.04, 0.07, skinM));
    for (let f = -1.5; f <= 1.5; f++) {
      h.add(limb(V(f * 0.025, 0, 0.05), V(f * 0.04 + s * 0.01, -0.04, 0.22), 0.014, 0.008, skinM));
    }
    g.add(h);
    hands.push({ h, s });
  }

  // Skull charm on a cord at the hip.
  g.add(limb(V(0.1, 1.08, 0.3), V(0.3, 0.8, 0.43), 0.008, 0.008, trimM));
  g.add(smooth(T, 0.075, 0.08, 0.07, boneM, V(0.3, 0.72, 0.45)));
  g.add(smooth(T, 0.05, 0.035, 0.05, boneM, V(0.3, 0.65, 0.46)));
  for (const s of [-1, 1]) g.add(smooth(T, 0.02, 0.022, 0.02, holeM, V(0.3 + s * 0.03, 0.74, 0.51)));

  g.userData.tick = t => {
    tentacles.forEach(({ piv, side, phase }) => {
      piv.rotation.z = Math.sin(t * 1.7 + phase) * 0.18 * side;
      piv.rotation.x = Math.sin(t * 1.3 + phase * 1.3) * 0.12;
    });
    hands.forEach(({ h, s }, i) => { h.rotation.x = Math.sin(t * 2 + i) * 0.1; });
    head.rotation.y = Math.sin(t * 0.7) * 0.12;
    g.rotation.z = Math.sin(t * 0.9) * 0.012;
  };
  return g;
}

// ---- Giant wasp / bee: striped abdomen, big eyes, four beating wings, a stinger ----------------------------------
export function buildWasp(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const bee = spec.wasp === 'bee';
  const black = mat(0x15110d, 'skin', { roughness: 0.4 });
  const yellow = mat(bee ? 0xd8a020 : 0xe8c820, 'skin', { roughness: 0.4 });
  const wingMat = new T.MeshStandardMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false, roughness: 0.2 });
  const legMat = flat(0x15110d);

  g.add(smooth(T, 0.26, 0.24, 0.3, bee ? yellow : black, V(0, 0, 0)));
  g.add(smooth(T, 0.1, 0.08, 0.12, black, V(0, -0.03, -0.3)));   // waist
  // Abdomen as a stack of alternating stripes whose radius follows a teardrop.
  for (let i = 0; i < 6; i++) {
    const t = i / 5, rad = 0.22 * Math.sin(0.35 + t * 2.4);
    g.add(smooth(T, rad, rad * 0.95, 0.12, i % 2 ? black : yellow, V(0, -0.1 - t * 0.18, -0.5 - i * 0.15)));
  }
  g.add(spike(T, V(0, -0.3, -1.4), V(0, -0.45, -1.8), 0.035, flat(0x2a1a10)));

  const head = new T.Group();
  head.position.set(0, 0.04, 0.4);
  head.add(smooth(T, 0.2, 0.18, 0.17, yellow));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.1, 0.14, 0.1, flat(0x501810, { roughness: 0.15, metalness: 0.2 }), V(s * 0.14, 0.04, 0.06)));
    head.add(limb(V(s * 0.05, 0.12, 0.12), V(s * 0.16, 0.34, 0.3), 0.012, 0.008, legMat), limb(V(s * 0.16, 0.34, 0.3), V(s * 0.12, 0.42, 0.5), 0.008, 0.005, legMat));
    head.add(limb(V(s * 0.04, -0.12, 0.12), V(s * 0.02, -0.2, 0.26), 0.035, 0.012, flat(0x3a2010)));
  }
  g.add(head);

  const shape = new T.Shape();
  shape.moveTo(0, 0); shape.quadraticCurveTo(0.7, -0.35, 1.4, -0.1); shape.quadraticCurveTo(0.8, 0.28, 0, 0.12); shape.closePath();
  const wingGeo = new T.ShapeGeometry(shape);
  const wings = [];
  for (const s of [-1, 1]) {
    for (const [z, len] of [[0.12, 1], [-0.05, 0.75]]) {
      const pivot = new T.Group();
      pivot.position.set(s * 0.14, 0.2, z);
      const w = new T.Mesh(wingGeo, wingMat);
      w.rotation.x = -Math.PI / 2;
      w.scale.set(s * len, len, len);
      pivot.add(w);
      pivot.userData = { s, len };
      g.add(pivot);
      wings.push(pivot);
    }
  }
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      const root = V(s * 0.12, -0.18, 0.15 - i * 0.12);
      g.add(limb(root, root.clone().add(V(s * 0.16, -0.2, 0.1)), 0.02, 0.014, legMat), limb(root.clone().add(V(s * 0.16, -0.2, 0.1)), root.clone().add(V(s * 0.2, -0.42, 0.18)), 0.014, 0.007, legMat));
    }
  }
  g.userData.tick = t => {
    for (const w of wings) w.rotation.z = w.userData.s * Math.sin(t * 60 + (w.userData.len < 1 ? 1 : 0)) * 0.45;
    g.rotation.x = Math.sin(t * 1.5) * 0.06 - 0.12;
  };
  return g;
}

// The membrane spans the wrist and the long fingers. Each bay bows inward at the free edge.
function batWing({ THREE: T, V, mat }, skin, claw) {
  const wing = new T.Group();
  const membrane = mat(0x533535, 'skin', { side: T.DoubleSide, roughness: 0.55, bumpScale: 0.06 });
  membrane.map.repeat.set(3, 2);
  const wrist = V(0.73, 0.98, 0.07);
  const tips = [V(0.16, 0.1, 0), V(0.31, -0.67, -0.49), V(0.85, -0.69, -0.62),
    V(1.34, -0.82, -0.54), V(1.61, 0.48, -0.23)];
  const rays = tips.map((p, i) => {
    const mid = wrist.clone().lerp(p, 0.5);
    mid.x += [-0.198, -0.05, 0.015, 0.084, 0.145][i];
    mid.y += i === 4 ? 0.293 : 0.035;
    mid.z += i === 0 ? -0.08 : 0.12;
    return new T.QuadraticBezierCurve3(wrist, mid, p);
  });
  const positions = [], uv = [], indices = [];
  const rows = 20, cols = 16;
  for (let bay = 0; bay < rays.length - 1; bay++) {
    const a = new T.Vector3(), b = new T.Vector3(), p = new T.Vector3();
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      rays[bay].getPoint(t, a);
      rays[bay + 1].getPoint(t, b);
      for (let k = 0; k <= cols; k++) {
        const u = k / cols, bend = Math.sin(Math.PI * u);
        p.lerpVectors(a, b, u);
        const scallop = Math.pow(t, 3) * Math.pow(bend, 0.65);
        p.y += [0, 0.221, 0.244, 0.1][bay] * scallop;
        p.x -= (bay === 3 ? 0.122 : 0.018) * scallop;
        p.z -= bend * t * (0.075 + 0.069 * Math.sin(Math.PI * t));
        const n = positions.length / 3;
        positions.push(p.x, p.y, p.z);
        uv.push((bay + u) / 4, t);
        if (j && k) {
          indices.push(n - cols - 2, n - 1, n);
          if (j > 1) indices.push(n - cols - 2, n, n - cols - 1);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  wing.add(new T.Mesh(geo, membrane));
  rays.forEach((ray, i) => {
    wing.add(profiledTube(T, ray, rows, 8, skin, t => (i === 4 ? 0.035 : 0.023) * (1 - 0.93 * t)));
  });
  wing.add(tapered(T, [V(0.135, 0.086, 0.055), V(0.47, 0.336, 0.056), V(0.554, 0.389, 0.062),
    V(0.595, 0.56, 0.068), wrist], [0.098, 0.056, 0.058, 0.044, 0.031], skin, 16));
  wing.add(smooth(T, 0.049, 0.066, 0.044, skin, wrist));
  wing.add(tapered(T, [wrist, V(0.76, 1.065, 0.088), V(0.829, 1.116, 0.125), V(0.888, 1.107, 0.154)],
    [0.029, 0.023, 0.014, 0.001], claw, 12));

  // Bend skin and spars together, keeping the attachment at the flank and foot stationary.
  for (const mesh of wing.children) {
    mesh.updateMatrix();
    const geometry = mesh.geometry;
    geometry.applyMatrix4(mesh.matrix);
    mesh.position.set(0, 0, 0);
    mesh.scale.setScalar(1);
    const down = geometry.attributes.position.clone();
    for (let i = 0; i < down.count; i++) {
      const x = down.getX(i), y = down.getY(i), z = down.getZ(i);
      const reach = Math.max(0, x - 0.29);
      const lift = T.MathUtils.smoothstep(y, -0.65, 0.9) * T.MathUtils.smoothstep(x, 0.17, 0.74);
      down.setXYZ(i, x - 0.27 * reach + 0.19 * lift, y - 0.42 * reach - 0.69 * lift, z + 0.91 * reach + 0.34 * lift);
    }
    const target = new T.BufferGeometry();
    target.setIndex(geometry.index);
    target.setAttribute('position', down);
    target.computeVertexNormals();
    geometry.morphAttributes.position = [down];
    geometry.morphAttributes.normal = [target.attributes.normal];
    mesh.updateMorphTargets();
  }
  return wing;
}

export function buildGiantBat(ctx) {
  const { THREE: T, spec, mat, flat, V, ellipsoid } = ctx;
  const g = new T.Group(), bat = new T.Group(), head = new T.Group();
  g.add(bat);
  bat.add(head);
  head.position.set(0, 0.144, 0.338);
  const fur = mat(spec.color, 'fur', { bumpScale: 0.09 });
  const ruff = mat(0x80614a, 'fur', { bumpScale: 0.09 });
  const skin = mat(0x875951, 'skin', { bumpScale: 0.12 });
  const inner = mat(0x5e3031, 'skin', { side: T.DoubleSide });
  const claw = flat(0x25191a), black = flat(0x0a0808), ivory = flat(0xf5dfb4);
  const eye = flat(0x5a210d, { roughness: 0.15 });
  const torso = ellipsoid(0.262, 0.504, 0.249, fur, V(0, -0.182, -0.13));
  torso.rotation.x = 0.83;
  bat.add(torso);
  const mantle = ellipsoid(0.297, 0.343, 0.288, ruff, V(0, 0.017, 0.064));
  mantle.rotation.x = 0.87;
  bat.add(mantle);
  const skull = ellipsoid(0.224, 0.217, 0.205, fur, V(0, 0, 0));
  head.add(skull);
  // Guard hairs follow the actual uneven surface and break up the outline of the coat.
  for (const coat of [torso, mantle, skull]) {
    const hairs = [], roots = coat.geometry.attributes.position, triangles = coat.geometry.index;
    const root = new T.Vector3(), tip = new T.Vector3();
    for (let i = 0; i < triangles.count; i += 3) {
      root.fromBufferAttribute(roots, triangles.getX(i));
      root.lerp(tip.fromBufferAttribute(roots, triangles.getX(i + 1)), ctx.rnd());
      root.lerp(tip.fromBufferAttribute(roots, triangles.getX(i + 2)), 1 - Math.sqrt(ctx.rnd()));
      if (Math.abs(root.y) > 0.98 || (coat === skull && root.z > 0.54)) continue;
      tip.copy(root).multiplyScalar(1.024 + ctx.rnd() * 0.061);
      tip.x += (ctx.rnd() - 0.5) * 0.039;
      tip.y += coat === skull ? 0.042 : -0.053;
      hairs.push(root.x, root.y, root.z, tip.x, tip.y, tip.z);
    }
    const strands = new T.BufferGeometry();
    strands.setAttribute('position', new T.Float32BufferAttribute(hairs, 3));
    coat.add(new T.LineSegments(strands, new T.LineBasicMaterial({ color: coat === mantle ? 0x9b7756 : 0x674b38,
      transparent: true, opacity: 0.33, depthWrite: false })));
  }
  const jaw = new T.Group();
  head.add(jaw);
  jaw.position.set(0, -0.069, 0.136);
  for (const part of [smooth(T, 0.125, 0.156, 0.082, skin, V(0, -0.098, 0.032)),
    smooth(T, 0.109, 0.141, 0.064, flat(0x140f10), V(0, -0.091, 0.066))]) {
    const p = part.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + 0.28 * p.getY(i)));
    part.geometry.computeVertexNormals();
    jaw.add(part);
  }
  jaw.add(tapered(T, [V(0, -0.205, 0.08), V(0, -0.165, 0.103), V(0, -0.115, 0.105), V(0, -0.091, 0.091)],
    [0.026, 0.041, 0.034, 0.009], flat(0xac525d), 16));
  jaw.add(smooth(T, 0.079, 0.026, 0.054, ruff, V(0, -0.23, 0.07)));
  head.add(smooth(T, 0.078, 0.052, 0.044, skin, V(0, 0.03, 0.252)));
  const wing = batWing(ctx, skin, claw), mirror = wing.clone();
  mirror.scale.x = -1;
  bat.add(wing, mirror);
  const tail = new T.PlaneGeometry(1, 1, 32, 10);
  const web = tail.attributes.position;
  for (let i = 0; i < web.count; i++) {
    const x = web.getX(i) * 2, r = Math.abs(x), t = 0.5 - web.getY(i);
    const edge = -0.921 + 0.251 * r + 0.102 * Math.sin(r * Math.PI);
    web.setXYZ(i, x * (0.146 + 0.164 * t), T.MathUtils.lerp(-0.31, edge, t),
      T.MathUtils.lerp(-0.26, -0.85 + 0.36 * r, t));
  }
  tail.computeVertexNormals();
  bat.add(new T.Mesh(tail, inner));
  bat.add(tapered(T, [V(0, -0.453, -0.447), V(0, -0.692, -0.641), V(0, -0.93, -0.853)],
    [0.041, 0.017, 0.002], skin));
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new T.Group();
    head.add(ear);
    ears.push(ear);
    ear.position.set(s * 0.151, 0.079, -0.043);
    ear.rotation.z = -s * 0.19;
    const rim = [V(0, -0.028, 0), V(-0.102, 0.105, 0.02), V(-0.079, 0.254, 0.024),
      V(0, 0.43, -0.02), V(0.079, 0.254, 0.024), V(0.102, 0.105, 0.02), V(0, -0.028, 0)];
    const edge = new T.CatmullRomCurve3(rim);
    const bowl = new T.PlaneGeometry(1, 1, 36, 8);
    const pos = bowl.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const p = edge.getPoint(pos.getX(i) + 0.5), r = pos.getY(i) + 0.5;
      pos.setXYZ(i, p.x * r, 0.16 + r * (p.y - 0.16), p.z * r - 0.071 * (1 - r * r));
    }
    bowl.computeVertexNormals();
    ear.add(new T.Mesh(bowl, inner));
    ear.add(tapered(T, rim, [0.033, 0.025, 0.018, 0.006, 0.018, 0.025, 0.033], ruff, 12));
    ear.add(tapered(T, [V(0, 0, 0), V(s * 0.04, 0.084, 0.058), V(s * 0.02, 0.164, 0.043)],
      [0.036, 0.024, 0.001], skin));
    ear.add(tapered(T, [V(-s * 0.043, 0.052, 0.011), V(-s * 0.068, 0.159, -0.021), V(-s * 0.029, 0.261, -0.037)],
      [0.016, 0.009, 0.001], skin));
    head.add(smooth(T, 0.089, 0.046, 0.056, ruff, V(s * 0.117, -0.025, 0.138), { z: s * 0.44 }));
    head.add(smooth(T, 0.083, 0.057, 0.074, ruff, V(s * 0.06, -0.016, 0.195)));
    head.add(smooth(T, 0.022, 0.013, 0.009, black, V(s * 0.033, 0.035, 0.291), { z: s * 0.52 }));
    head.add(smooth(T, 0.056, 0.051, 0.036, black, V(s * 0.113, 0.052, 0.159)));
    head.add(smooth(T, 0.039, 0.039, 0.033, eye, V(s * 0.112, 0.052, 0.179)));
    head.add(smooth(T, 0.028, 0.031, 0.012, black, V(s * 0.104, 0.052, 0.205)));
    head.add(smooth(T, 0.008, 0.008, 0.005, ivory, V(s * 0.1, 0.066, 0.216)));
    head.add(tapered(T, [V(s * 0.033, 0.069, 0.191), V(s * 0.101, 0.098, 0.165), V(s * 0.165, 0.124, 0.077)],
      [0.017, 0.034, 0.009], ruff, 14));
    head.add(tapered(T, [V(s * 0.087, -0.044, 0.235), V(s * 0.084, -0.108, 0.249), V(s * 0.074, -0.157, 0.234)],
      [0.024, 0.014, 0.001], ivory));
    jaw.add(spike(T, V(s * 0.064, -0.208, 0.103), V(s * 0.073, -0.142, 0.133), 0.016, ivory));
    for (const x of [0.012, 0.034]) jaw.add(spike(T, V(s * x, -0.224, 0.116), V(s * x, -0.185, 0.131), 0.012, ivory));
    for (const x of [0.014, 0.042]) head.add(spike(T, V(s * x, -0.048, 0.243), V(s * x, -0.086, 0.246), 0.014, ivory));

    const ankle = V(s * 0.31, -0.67, -0.49);
    bat.add(tapered(T, [V(s * 0.125, -0.293, -0.243), V(s * 0.236, -0.471, -0.326), ankle],
      [0.103, 0.072, 0.027], fur, 14));
    for (const toe of [-1, 0, 1]) {
      const end = ankle.clone().add(V(toe * 0.079, -0.096 + 0.02 * Math.abs(toe), 0.052));
      bat.add(tapered(T, [ankle, ankle.clone().lerp(end, 0.62), end], [0.021, 0.014, 0.016], skin));
      bat.add(tapered(T, [end, end.clone().add(V(toe * 0.013, -0.055, 0.021)),
        end.clone().add(V(toe * 0.018, -0.082, 0.074)), end.clone().add(V(toe * 0.022, -0.058, 0.134))],
        [0.016, 0.013, 0.009, 0.001], claw));
    }
  }
  const phase = Math.random() * 6;
  g.userData.tick = t => {
    const beat = t * 9 + phase;
    const stroke = 0.5 + 0.5 * Math.sin(beat);
    for (const side of [wing, mirror]) for (const mesh of side.children) mesh.morphTargetInfluences[0] = stroke;
    bat.rotation.z = -0.21 * Math.sin(t * 1.6 + phase);
    bat.rotation.x = 0.06 * Math.cos(beat);
    head.rotation.z = -0.28 * bat.rotation.z;
    head.rotation.y = 0.063 * Math.sin(t * 2.1 + phase);
    jaw.rotation.x = 0.21 + 0.24 * Math.sin(t * 3.4 + phase);
    ears.forEach((ear, i) => { ear.rotation.x = -0.13 + 0.08 * Math.sin(beat + i); });
  };
  return g;
}

function koboldHide(T, color) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const c = tile.getContext('2d');
  c.fillStyle = '#7b655b';
  c.fillRect(0, 0, 256, 256);
  for (let row = -1; row < 16; row++) {
    for (let col = -1; col <= 12; col++) {
      const x = (col + (row & 1) / 2) * 256 / 12, y = row * 16;
      const light = c.createLinearGradient(x, y - 10, x, y + 10);
      light.addColorStop(0, '#9f9288');
      light.addColorStop(0.74, '#fff6e6');
      light.addColorStop(1, '#c5b5a4');
      c.fillStyle = light;
      c.beginPath();
      c.ellipse(x, y, 10.15, 10.5, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  const map = new T.CanvasTexture(tile);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: 0.14, roughness: 0.68 });
}

export function buildKobold({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), body = new T.Group(), head = new T.Group();
  g.add(body);
  body.add(head);
  head.position.set(0, 1.514, 0.107);
  const scales = koboldHide(T, spec.color);
  const skin = mat(0xa65b38, 'skin', { bumpScale: 0.12 }), muzzle = mat(0xc48455, 'skin', { bumpScale: 0.12 });
  const dark = flat(0x211415), ivory = mat(0xf4dfb2, 'bone'), iris = flat(0xed641a, { roughness: 0.2 });
  const vest = mat(0xa43d1e, 'skin').userData.plain, lining = mat(0x56271c, 'skin').userData.plain;
  const linen = mat(0xe4bf87, 'skin').userData.plain, brass = flat(0xe0aa59, { metalness: 0.42, roughness: 0.34 });
  const kit = makeKit(T);
  const tail = new T.Group();
  tail.position.set(0, 0.73, -0.104);
  g.add(tail);
  tail.add(tapered(T, [V(0, 0, 0), V(0.067, -0.154, -0.246), V(0.212, -0.323, -0.427),
    V(0.364, -0.369, -0.488), V(0.452, -0.277, -0.465), V(0.429, -0.196, -0.355),
    V(0.342, -0.223, -0.276)], [0.078, 0.053, 0.033, 0.024, 0.018, 0.012, 0.001], scales, 16));

  // Build the pleats from the waist down, keeping the waistband flush against the vest.
  function garment(rows, material, pleats = 0) {
    const geo = new T.LatheGeometry(rows.map(([y, r]) => new T.Vector2(r, y)), 96);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const angle = Math.atan2(x, z);
      const fold = pleats * T.MathUtils.smoothstep(0.8 - y, 0, 0.24);
      const r = 1 + fold * Math.cos(16 * angle + 2 * y);
      const flare = fold * Math.max(0, Math.cos(angle)) * (1 - 0.83 * Math.sin(angle));
      p.setXYZ(i, x * r, y + fold * (0.31 * Math.sin(3 * angle) + 0.088 * Math.cos(16 * angle)), z * r * 0.76 + flare * 0.77);
    }
    geo.computeVertexNormals();
    body.add(new T.Mesh(geo, material));
  }
  garment([[0.518, 0.235], [0.513, 0.285], [0.528, 0.299], [0.592, 0.282], [0.71, 0.221], [0.804, 0.172]], linen, 0.087);
  garment([[0.746, 0.196], [0.762, 0.207], [0.841, 0.18], [0.93, 0.179], [1.062, 0.221],
    [1.178, 0.25], [1.237, 0.236], [1.278, 0.179], [1.312, 0.108], [1.315, 0]], vest);
  garment([[0.754, 0.203], [0.761, 0.21], [0.784, 0.203], [0.79, 0.198]], lining);
  body.add(tapered(T, [V(0, 1.231, 0), V(0, 1.342, 0.038), V(0, 1.481, 0.089)], [0.117, 0.091, 0.115], scales, 18));
  const front = [[0.775, 0.153], [0.866, 0.136], [0.946, 0.141], [1.024, 0.161], [1.108, 0.177], [1.19, 0.19]];
  for (const s of [-1, 1]) {
    const edge = front.map(([y, z]) => V(s * 0.042, y, z));
    edge.push(V(s * 0.081, 1.26, 0.142), V(s * 0.135, 1.296, 0.01), V(s * 0.113, 1.274, -0.104));
    body.add(tapered(T, edge, edge.map(() => 0.012), lining));
    for (let i = 1; i < front.length; i++) {
      const [y, z] = front[i];
      body.add(smooth(T, 0.014, 0.014, 0.009, brass, V(s * 0.055, y, z + 0.007)));
      const [by, bz] = front[i - 1];
      body.add(tapered(T, [V(s * 0.051, y, z + 0.013), V(-s * 0.051, by, bz + 0.013)], [0.006, 0.006], lining, 6));
    }
  }

  head.add(smooth(T, 0.154, 0.151, 0.158, scales, V(0, 0, -0.012)));
  head.add(smooth(T, 0.119, 0.108, 0.113, skin, V(0, 0.012, 0.067)));
  head.add(smooth(T, 0.083, 0.062, 0.14, muzzle, V(0, -0.009, 0.178), { x: -0.09 }));
  head.add(smooth(T, 0.053, 0.037, 0.033, dark, V(0, 0.014, 0.301)));
  head.add(smooth(T, 0.078, 0.043, 0.101, dark, V(0, -0.078, 0.148)));
  const jaw = new T.Group();
  head.add(jaw);
  jaw.position.set(0, -0.078, 0.093);
  jaw.add(smooth(T, 0.067, 0.032, 0.108, muzzle, V(0, -0.017, 0.087)));
  jaw.add(smooth(T, 0.049, 0.014, 0.081, flat(0x963e3e), V(0, 0.006, 0.091)));
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    head.add(tapered(T, [V(s * 0.066, 0.102, 0.043), V(s * 0.074, 0.17, 0.047), V(s * 0.083, 0.235, 0.077)],
      [0.039, 0.026, 0.001], ivory, 14));
    const ear = tapered(T, [V(s * 0.114, 0.013, 0), V(s * 0.176, 0.042, -0.036), V(s * 0.226, 0.161, -0.099)],
      [0.051, 0.073, 0.002], skin, 16);
    ear.scale.z = 0.5;
    head.add(ear);
    head.add(tapered(T, [V(s * 0.136, 0.018, 0.024), V(s * 0.177, 0.05, 0.012), V(s * 0.218, 0.139, -0.032)],
      [0.012, 0.031, 0.001], lining));
    head.add(smooth(T, 0.049, 0.047, 0.039, skin, V(s * 0.082, 0.041, 0.111)));
    head.add(smooth(T, 0.036, 0.03, 0.025, dark, V(s * 0.084, 0.042, 0.131)));
    head.add(smooth(T, 0.024, 0.025, 0.019, iris, V(s * 0.088, 0.042, 0.143)));
    head.add(smooth(T, 0.014, 0.02, 0.009, dark, V(s * 0.088, 0.042, 0.157)));
    head.add(smooth(T, 0.005, 0.006, 0.004, ivory, V(s * 0.086, 0.052, 0.164)));
    head.add(smooth(T, 0.061, 0.022, 0.031, skin, V(s * 0.074, 0.077, 0.124), { z: s * 0.34 }));
    head.add(smooth(T, 0.063, 0.057, 0.059, scales, V(s * 0.09, -0.036, 0.071)));
    for (let i = 0; i < 4; i++) {
      const z = 0.144 + 0.035 * i, x = s * (0.063 - i * 0.005);
      head.add(spike(T, V(x, -0.042, z), V(x, i === 2 ? -0.098 : -0.074, z + 0.005), 0.012, ivory));
      jaw.add(spike(T, V(x * 0.82, 0, z - 0.093), V(x * 0.82, 0.026, z - 0.093), 0.009, ivory));
    }

    const hip = new T.Group();
    g.add(hip);
    hip.position.set(s * 0.099, 0.675, 0);
    const step = -s * 0.087;
    const foot = new T.Group();
    hip.add(foot);
    foot.position.set(s * 0.086, -0.608, step);
    legs.push({ hip, foot, s });
    hip.add(tapered(T, [V(0, 0, 0), V(s * 0.062, -0.144, 0.075 + step * 0.6), V(s * 0.091, -0.264, 0.113 + step),
      V(s * 0.088, -0.367, 0.05 + step), V(s * 0.083, -0.511, -0.061 + step), V(s * 0.086, -0.608, step)],
      [0.096, 0.094, 0.066, 0.073, 0.041, 0.051], scales, 16));
    foot.add(smooth(T, 0.073, 0.051, 0.112, scales, V(0, -0.014, 0.052)));
    for (const toe of [-1, 0, 1]) {
      const x = toe * 0.044;
      foot.add(smooth(T, 0.029, 0.028, 0.062, skin, V(x, -0.038, 0.138)));
      foot.add(spike(T, V(x, -0.033, 0.178), V(x + toe * 0.008, -0.061, 0.221), 0.015, dark));
    }

    const arm = new T.Group();
    body.add(arm);
    arms.push(arm);
    arm.position.set(s * 0.206, 1.157, 0);
    const raised = s < 0;
    const elbow = raised ? V(-0.157, -0.246, 0.141) : V(0.24, -0.136, -0.133);
    const hand = raised ? V(-0.239, -0.095, 0.467) : V(0.068, -0.355, 0.213);
    arm.add(smooth(T, 0.09, 0.102, 0.099, scales, V(0, 0, 0)));
    arm.add(smooth(T, 0.059, 0.061, 0.059, scales, elbow));
    arm.add(tapered(T, [V(0, 0, 0), elbow.clone().multiplyScalar(0.5), elbow, elbow.clone().lerp(hand, 0.34), hand],
      [0.088, 0.08, 0.055, 0.066, 0.039], scales, 16));
    arm.add(tapered(T, [0.35, 0.39, 0.78, 0.82].map(t => elbow.clone().lerp(hand, t)),
      [0.064, 0.075, 0.055, 0.045], lining, 16));
    for (const t of [0.41, 0.75]) {
      const r = t < 0.5 ? 0.076 : 0.059;
      arm.add(tapered(T, [elbow.clone().lerp(hand, t), elbow.clone().lerp(hand, t + 0.044)], [r, r - 0.002], brass));
    }
    const fist = new T.Group();
    arm.add(fist);
    fist.position.copy(hand);
    fist.rotation.set(0, raised ? 0.84 : 0.65, raised ? -0.297 : 1.52, 'YXZ');
    fist.add(smooth(T, 0.057, 0.067, 0.056, scales, V(0, 0, -0.019)));
    for (let i = 0; i < 4; i++) fist.add(smooth(T, 0.049, 0.017, 0.024, skin, V(0, i * 0.029 - 0.044, 0.027)));
    fist.add(smooth(T, 0.02, 0.044, 0.026, skin, V(-s * 0.038, 0.017, 0.03), { z: s * 0.56 }));
    const weapon = buildWeapon(T, kit, raised ? 'sword' : 'dagger');
    weapon.scale.set(raised ? 0.79 : 1.17, raised ? 0.854 : 1.42, 1);
    weapon.position.y = raised ? 0.064 : 0.05;
    fist.add(weapon);
  }
  const here = new T.Vector3(), last = new T.Vector3();
  let stride = 0, walking = 0, started = false;
  const phase = Math.random() * 6;
  g.userData.tick = t => {
    g.getWorldPosition(here);
    const distance = started ? Math.hypot(here.x - last.x, here.z - last.z) : 0;
    started = true;
    last.copy(here);
    walking += ((distance > 0.0001 ? 1 : 0) - walking) * 0.28;
    stride += Math.min(distance, 0.11) * 12;
    const swing = Math.sin(stride) * walking;
    for (const { hip, foot, s } of legs) {
      // Center the staggered stance during a stride and keep the planted sole level.
      const angle = -s * (0.154 * walking + 0.224 * swing);
      hip.rotation.x = angle;
      foot.rotation.x = -angle;
      const lift = 0.058 * walking * Math.max(0, s * Math.cos(stride));
      hip.position.y = 0.067 + lift - foot.position.y * Math.cos(angle) + foot.position.z * Math.sin(angle);
    }
    body.position.y = 0.009 * Math.sin(t * 3 + phase) + 0.029 * Math.abs(swing);
    arms[0].rotation.x = 0.087 * Math.sin(t * 2 + phase) - swing * 0.14;
    arms[1].rotation.x = 0.053 * Math.cos(t * 2 + phase) + swing * 0.14;
    head.rotation.y = 0.124 * Math.sin(t * 1.7 + phase);
    head.rotation.x = -0.09 + 0.034 * Math.sin(t * 2.4 + phase);
    jaw.rotation.x = 0.323 + 0.104 * Math.sin(t * 3.5 + phase);
    tail.rotation.y = 0.2 * Math.sin(t * 2.8 + phase) + 0.2 * swing;
  };
  return g;
}

export function buildBugbear({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), body = new T.Group(), head = new T.Group();
  g.add(body);
  body.add(head);
  head.position.set(0, 1.715, 0.17);
  const fur = mat(spec.color, 'fur', { bumpScale: 0.32 }), mane = mat(0x68321c), skin = mat(0xbc854f, 'skin');
  const leather = mat(0x422b21, 'skin'), black = flat(0x1c0e0b);
  const iron = flat(0x918675, { metalness: 0.39, roughness: 0.57 });
  const steel = flat(0xc4c9cc, { metalness: 0.46, roughness: 0.34 });
  const brass = flat(0xc7964e, { metalness: 0.38 });
  const tooth = flat(0xead8ae), eye = flat(0xe1f1b3), pupil = flat(0x90180c);
  const { sin, cos, PI } = Math;
  // Comb tapered locks away from the surface, sharing geometry across each patch.
  const shag = (parent, count, place) => {
    const locks = new T.InstancedMesh(new T.ConeGeometry(1, 1, 5), fur, count);
    const lock = new T.Object3D(), up = V(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const [root, dir, width] = place(i);
      dir.multiplyScalar(0.95 + 0.23 * sin(i * 37));
      lock.position.copy(root).addScaledVector(dir, 0.5);
      lock.scale.set(width, dir.length(), width);
      lock.quaternion.setFromUnitVectors(up, dir.normalize());
      lock.updateMatrix();
      locks.setMatrixAt(i, lock.matrix);
      locks.setColorAt(i, new T.Color().setScalar(0.79 + 0.32 * cos(i * 19)));
    }
    parent.add(locks);
  };
  body.add(smooth(T, 0.338, 0.439, 0.219, fur, V(0, 1.188, 0)));
  body.add(smooth(T, 0.302, 0.204, 0.211, fur, V(0, 0.949, 0)));
  body.add(smooth(T, 0.233, 0.21, 0.191, mane, V(0, 1.55, 0.042)));
  // Curved lamellar rows open at the front below the waist.
  const cuirass = new T.Group();
  cuirass.scale.z = 0.72;
  body.add(cuirass);
  const rows = [0.407, 0.38, 0.354, 0.359, 0.393, 0.419, 0.369];
  const studs = new T.InstancedMesh(new T.SphereGeometry(0.012, 8, 6), brass, rows.length * 16 - 4);
  let stud = 0;
  const pitch = PI / 8;
  for (let i = 0; i < rows.length; i++) {
    const y = 0.863 + 0.101 * i, r = rows[i], top = rows[i + 1] ?? 0.268;
    const profile = [[r - 0.03, 0], [r, 0.004], [r, 0.015], [top, 0.097], [top - 0.01, 0.101], [top - 0.03, 0.101]];
    const tile = new T.LatheGeometry(profile.map(([x, h]) => new T.Vector2(x, h)), 6, 0.012, pitch - 0.024);
    const liner = new T.Mesh(new T.LatheGeometry([new T.Vector2(r - 0.015, y), new T.Vector2(top - 0.015, y + 0.103)],
      48, i < 2 ? pitch : 0, i < 2 ? 2 * PI - 2 * pitch : 2 * PI), leather);
    const gap = i < 2 ? 1 : 0;
    const plates = new T.InstancedMesh(tile, iron, 16 - 2 * gap);
    plates.position.y = y;
    cuirass.add(liner, plates);
    for (let j = gap; j < 16 - gap; j++) {
      plates.setMatrixAt(j - gap, new T.Matrix4().makeRotationY(j * pitch));
      const a = (j + 0.5) * pitch, radius = (r + top) / 2;
      studs.setMatrixAt(stud++, new T.Matrix4().makeTranslation(radius * sin(a), y + 0.05, radius * cos(a)));
    }
  }
  cuirass.add(studs);

  head.add(smooth(T, 0.236, 0.186, 0.192, mane, V(0, 0.014, -0.011)));
  head.add(smooth(T, 0.199, 0.161, 0.155, skin, V(0, -0.008, 0.056)));
  shag(head, 240, i => {
    const a = i * 2.4, h = (i % 31) / 31, r = Math.sqrt(1 - h * h);
    return [V(0.222 * sin(a) * r, 0.022 + 0.171 * h, 0.177 * cos(a) * r - 0.012),
      V(0.068 * sin(a), 0.085 * h - 0.053, 0.049 * cos(a) - 0.03), 0.026];
  });
  head.add(smooth(T, 0.138, 0.064, 0.098, skin, V(0, -0.126, 0.123)));
  head.add(tapered(T, [V(-0.128, -0.068, 0.173), V(0, -0.102, 0.196), V(0.128, -0.068, 0.173)],
    [0.018, 0.04, 0.018], black, 18));
  head.add(smooth(T, 0.137, 0.047, 0.078, skin, V(0, -0.045, 0.177)));
  head.add(smooth(T, 0.084, 0.044, 0.056, leather, V(0, -0.011, 0.227)));
  for (const s of [-1, 1]) {
    const ear = tapered(T, [V(s * 0.163, 0, 0), V(s * 0.247, 0.037, 0), V(s * 0.385, 0.162, -0.065)],
      [0.081, 0.062, 0.002], skin, 16);
    ear.scale.z = 0.55;
    head.add(ear);
    head.add(tapered(T, [V(s * 0.201, 0.003, 0.03), V(s * 0.249, 0.038, 0.027), V(s * 0.358, 0.132, -0.021)],
      [0.022, 0.029, 0.001], leather));
    head.add(smooth(T, 0.065, 0.039, 0.035, leather, V(s * 0.087, 0.031, 0.18)));
    head.add(smooth(T, 0.042, 0.023, 0.026, eye, V(s * 0.086, 0.026, 0.203), { z: s * 0.21 }));
    head.add(smooth(T, 0.013, 0.017, 0.006, pupil, V(s * 0.081, 0.026, 0.227)));
    head.add(tapered(T, [V(s * 0.005, 0.048, 0.197), V(s * 0.091, 0.079, 0.185), V(s * 0.18, 0.075, 0.107)],
      [0.021, 0.038, 0.013], mane, 16));
    head.add(smooth(T, 0.019, 0.01, 0.009, black, V(s * 0.036, -0.022, 0.275)));
    head.add(smooth(T, 0.071, 0.064, 0.048, skin, V(s * 0.141, -0.036, 0.12)));
    shag(head, 64, i => {
      const f = i / 64, z = 0.125 + 0.035 * sin(i * 17);
      return [V(s * (0.196 - 0.089 * f), 0.011 - 0.14 * f, z),
        V(s * (0.052 - 0.044 * f), -0.079, 0.024), 0.024];
    });
    for (let j = 0; j < 4; j++) {
      const x = s * (0.014 + 0.027 * j), z = 0.237 - x * x * 1.59;
      const lift = x * x * 2.15;
      head.add(spike(T, V(x, -0.077 + lift, z), V(x, j === 3 ? -0.132 : -0.105 + lift, z + 0.006), j === 3 ? 0.018 : 0.014, tooth));
      head.add(spike(T, V(x, -0.132 + lift, z - 0.008), V(x, -0.108 + lift, z), 0.012, tooth));
    }

    const hip = V(s * 0.165, 0.971, 0), knee = V(s * 0.301, 0.477, 0.1 - s * 0.084);
    const ankle = V(s * 0.372, 0.107, -s * 0.093);
    g.add(tapered(T, [hip, hip.clone().lerp(knee, 0.38), knee, ankle.clone().lerp(knee, 0.65), ankle],
      [0.164, 0.153, 0.094, 0.109, 0.061], fur, 20));
    shag(g, 175, i => {
      const t = 0.24 + (i % 39) / 55, a = i * 2.4, r = 0.173 - 0.083 * t;
      return [hip.clone().lerp(knee, t).add(V(r * sin(a), 0, r * cos(a))), V(0.029 * sin(a), -0.082, 0.033 * cos(a)), 0.018];
    });
    g.add(smooth(T, 0.087, 0.078, 0.092, skin, knee));
    const foot = new T.Group();
    foot.position.set(ankle.x, 0, ankle.z);
    foot.rotation.y = s * 0.38;
    g.add(foot);
    foot.add(smooth(T, 0.091, 0.074, 0.151, skin, V(0, 0.075, 0.056), { x: 0.23 }));
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.049, z = 0.203 - s * x * 0.31;
      foot.add(smooth(T, 0.028, 0.032, 0.061, skin, V(x, 0.033, z - 0.026)));
      foot.add(spike(T, V(x, 0.036, z), V(x, 0.012, z + 0.064), 0.02, leather));
    }
  }

  const arms = [-1, 1].map(s => {
    const arm = new T.Group();
    arm.position.set(s * 0.33, 1.447, 0);
    body.add(arm);
    const elbow = s < 0 ? V(-0.153, -0.289, 0.142) : V(0.237, -0.175, 0.098);
    const hand = s < 0 ? V(-0.059, -0.343, 0.425) : V(0.215, 0.223, 0.124);
    const reach = t => elbow.clone().lerp(hand, t);
    arm.add(smooth(T, 0.135, 0.141, 0.142, fur, V(0, 0, 0)));
    arm.add(tapered(T, [V(0, 0, 0), elbow.clone().multiplyScalar(0.55), elbow, reach(0.32), hand],
      [0.13, 0.117, 0.087, 0.097, 0.052], fur, 18));
    arm.add(tapered(T, [reach(0.22), reach(0.28), reach(0.73), reach(0.79)], [0.094, 0.11, 0.085, 0.064], leather, 16));
    for (const t of [0.29, 0.69]) arm.add(tapered(T, [reach(t), reach(t + 0.07)], [0.127 - 0.054 * t, 0.126 - 0.054 * t], brass, 16));
    arm.add(smooth(T, 0.083, 0.084, 0.069, skin, hand));
    for (let j = 0; j < 4; j++) {
      arm.add(smooth(T, 0.022, 0.057, 0.039, skin, hand.clone().add(V((j - 1.5) * 0.039, 0.012, 0.048)), { z: 0.21 }));
    }
    arm.add(smooth(T, 0.032, 0.066, 0.034, skin, hand.clone().add(V(-s * 0.056, 0.011, 0.027)), { z: -s * 0.61 }));
    if (s < 0) {
      const weapon = new T.Group();
      arm.add(weapon);
      weapon.position.copy(hand);
      weapon.rotation.z = 0.286;
      weapon.add(tapered(T, [V(-0.154, 0, 0), V(0, 0, 0), V(0.387, 0, 0)], [0.031, 0.026, 0.025], leather));
      weapon.add(smooth(T, 0.044, 0.044, 0.044, brass, V(-0.154, 0, 0)));
      const blade = new T.Shape();
      blade.moveTo(0.349, 0.025);
      blade.quadraticCurveTo(0.819, 0.021, 1.103, 0.118);
      blade.bezierCurveTo(0.86, -0.015, 0.963, -0.235, 0.342, -0.133);
      blade.closePath();
      const edge = new T.Mesh(new T.ExtrudeGeometry(blade, { depth: 0.018, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 3 }), steel);
      weapon.add(edge);
      const bevel = edge.clone();
      bevel.material = flat(0x646c74, { metalness: 0.34, roughness: 0.42 });
      bevel.scale.set(0.95, 0.81, 1.35);
      bevel.position.set(0.018, 0.004, -0.003);
      weapon.add(bevel);
    }
    return arm;
  });
  const phase = Math.random() * PI * 2;
  g.userData.tick = time => {
    const t = time + phase;
    body.position.y = 0.009 * sin(t * 2.5);
    body.rotation.y = 0.046 * sin(t * 1.8);
    head.rotation.y = 0.082 * sin(t * 1.5);
    head.rotation.x = 0.038 * cos(t * 2.5);
    arms[0].rotation.x = 0.063 * sin(t * 2);
    arms[1].rotation.z = 0.085 * cos(t * 2);
  };
  return g;
}

export function buildGoblin({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), body = new T.Group(), head = new T.Group();
  g.add(body);
  body.add(head);
  head.position.set(0, 1.29, 0.16);
  const skin = mat(spec.color), shadow = mat(0x536038), black = flat(0x1c100d);
  const hide = mat(0x513628).userData.plain, strap = mat(0xb57a43), cloth = mat(0x413735).userData.plain;
  const steel = flat(0x94979a, { metalness: 0.52, roughness: 0.38 });
  const brass = flat(0xc59753, { metalness: 0.4, roughness: 0.4 });
  const ivory = mat(0xe9d4a2, 'bone'), fur = mat(0xc0a27d, 'fur');
  const eye = flat(0xffbc41, { roughness: 0.22 });
  const profile = (parent, material, depth, rows) => {
    const points = rows.map(([y, r]) => new T.Vector2(r, y));
    const mesh = new T.Mesh(new T.LatheGeometry(points, 32), material);
    mesh.scale.z = depth;
    parent.add(mesh);
    return mesh;
  };

  const tunic = profile(body, hide, 0.71, [[0.51, 0], [0.51, 0.283], [0.54, 0.285], [0.61, 0.259], [0.69, 0.216], [0.77, 0.229],
    [0.94, 0.298], [1.04, 0.31], [1.09, 0.287], [1.14, 0.19], [1.18, 0.118], [1.21, 0]]);
  // Lift the hem over the advancing thigh.
  const hem = tunic.geometry.attributes.position;
  for (let i = 0; i < hem.count; i++) {
    const f = Math.max(0, (0.69 - hem.getY(i)) / 0.18);
    const lift = f * T.MathUtils.smoothstep(-hem.getX(i), 0, 0.14) * T.MathUtils.smoothstep(hem.getZ(i), -0.04, 0.09);
    hem.setY(i, hem.getY(i) + 0.087 * lift);
    hem.setZ(i, hem.getZ(i) + 0.117 * lift + f * 0.012 * Math.sin(hem.getX(i) * 57));
  }
  tunic.geometry.computeVertexNormals();
  profile(body, black, 0.73, [[0.65, 0.223], [0.655, 0.24], [0.72, 0.238], [0.725, 0.22]]);
  body.add(smooth(T, 0.054, 0.036, 0.012, brass, V(0, 0.69, 0.175)));
  body.add(smooth(T, 0.134, 0.16, 0.143, skin, V(0, 1.15, 0.066)));

  profile(head, skin, 0.89, [[-0.195, 0], [-0.181, 0.086], [-0.14, 0.135], [-0.06, 0.171],
    [0, 0.19], [0.07, 0.182], [0.133, 0.164], [0.18, 0.105], [0.19, 0]]);
  head.add(smooth(T, 0.126, 0.062, 0.093, skin, V(0, -0.135, 0.105)));
  head.add(tapered(T, [V(-0.106, -0.114, 0.145), V(0, -0.145, 0.185), V(0.106, -0.114, 0.145)],
    [0.013, 0.022, 0.013], skin, 14));
  head.add(smooth(T, 0.116, 0.041, 0.025, black, V(0, -0.105, 0.17)));
  head.add(smooth(T, 0.108, 0.039, 0.058, skin, V(0, -0.056, 0.152)));
  head.add(tapered(T, [V(0, 0.075, 0.142), V(0, 0.013, 0.178), V(0, -0.026, 0.22), V(0, -0.053, 0.222)],
    [0.023, 0.032, 0.046, 0.012], skin, 18));
  profile(head, steel, 0.94, [[0.078, 0.202], [0.12, 0.198], [0.149, 0.186], [0.17, 0.17],
    [0.195, 0.142], [0.218, 0.104], [0.234, 0.058], [0.241, 0]]);
  head.add(tapered(T, [V(0, 0.095, 0.184), V(0, 0.184, 0.146), V(0, 0.239, 0),
    V(0, 0.184, -0.146), V(0, 0.095, -0.184)], [0.012, 0.012, 0.012, 0.012, 0.012], brass));
  profile(head, brass, 0.94, [[0.069, 0.192], [0.074, 0.207], [0.103, 0.207], [0.11, 0.196]]);
  for (const s of [-1, 1]) {
    const ear = tapered(T, [V(s * 0.15, -0.046, 0), V(s * 0.204, -0.005, 0), V(s * 0.267, 0.043, -0.052)],
      [0.056, 0.05, 0.002], skin, 16);
    ear.scale.z = 0.48;
    head.add(ear);
    head.add(smooth(T, 0.043, 0.019, 0.009, shadow, V(s * 0.202, -0.01, 0.016), { z: s * 0.72 }));
    head.add(smooth(T, 0.064, 0.042, 0.043, skin, V(s * 0.099, -0.036, 0.123), { z: s * 0.37 }));
    head.add(smooth(T, 0.058, 0.039, 0.028, shadow, V(s * 0.077, 0.02, 0.148)));
    head.add(smooth(T, 0.035, 0.025, 0.023, eye, V(s * 0.074, 0.016, 0.168)));
    head.add(smooth(T, 0.014, 0.018, 0.006, black, V(s * 0.069, 0.016, 0.188)));
    head.add(smooth(T, 0.004, 0.004, 0.003, ivory, V(s * 0.069 + 0.005, 0.023, 0.193)));
    head.add(tapered(T, [V(s * 0.012, 0.04, 0.176), V(s * 0.088, 0.062, 0.152), V(s * 0.15, 0.044, 0.095)],
      [0.022, 0.037, 0.014], skin, 14));
    head.add(smooth(T, 0.015, 0.008, 0.008, black, V(s * 0.029, -0.041, 0.244)));
    head.add(tapered(T, [V(s * 0.078, -0.145, 0.158), V(s * 0.085, -0.119, 0.194), V(s * 0.081, -0.071, 0.205)],
      [0.017, 0.014, 0.001], ivory, 12));
    for (const x of [0.014, 0.043]) head.add(spike(T, V(s * x, -0.078, 0.196), V(s * x, -0.109, 0.197), 0.014, ivory));
    head.add(tapered(T, [V(s * 0.159, 0.127, 0.017), V(s * 0.208, 0.164, 0.019), V(s * 0.223, 0.222, 0.006)],
      [0.051, 0.032, 0.001], ivory, 16));
    head.add(smooth(T, 0.011, 0.011, 0.009, steel, V(s * 0.118, 0.089, 0.16)));

    const knee = V(s * 0.21, 0.368, -s * 0.17 + 0.1), ankle = V(s * 0.22, 0.105, -s * 0.19);
    g.add(tapered(T, [V(s * 0.114, 0.627, 0), V(s * 0.169, 0.501, knee.z * 0.64), knee, ankle],
      [0.126, 0.128, 0.084, 0.058], cloth, 18));
    g.add(smooth(T, 0.082, 0.088, 0.049, hide, knee.clone().add(V(0, 0.035, s < 0 ? 0.057 : 0.09)), { x: s * 0.22 }));
    g.add(tapered(T, [ankle, ankle.clone().lerp(knee, 0.59), knee], [0.073, 0.097, 0.087], hide, 18));
    g.add(tapered(T, [ankle.clone().lerp(knee, 0.67), ankle.clone().lerp(knee, 0.78), ankle.clone().lerp(knee, 0.92), knee],
      [0.089, 0.116, 0.118, 0.082], fur, 18));
    g.add(tapered(T, [ankle.clone().lerp(knee, 0.17), ankle.clone().lerp(knee, 0.34)], [0.085, 0.093], strap, 16));
    const boot = new T.Group();
    g.add(boot);
    boot.position.set(ankle.x, 0, ankle.z);
    boot.rotation.y = s * 0.23;
    boot.add(smooth(T, 0.09, 0.077, 0.155, hide, V(0, 0.076, 0.064), { x: 0.16 }));
    profile(boot, black, 1.72, [[0, 0], [0, 0.087], [0.014, 0.094], [0.041, 0.092], [0.042, 0]]).position.z = 0.062;
    // The two baldrics wrap over the shoulders and tuck under the belt.
    for (const face of [-1, 1]) {
      const sling = tapered(T, [V(s * 0.197, 1.108, 0), V(s * 0.19, 1.096, 0.13),
        V(s * 0.158, 1.056, 0.18), V(0, 0.903, 0.206 + s * 0.006), V(-s * 0.137, 0.758, 0.138),
        V(-s * 0.164, 0.692, 0.092)], [0.023, 0.023, 0.023, 0.023, 0.023, 0.02], strap);
      sling.scale.z = face;
      body.add(sling);
    }
  }
  body.add(smooth(T, 0.036, 0.036, 0.014, brass, V(0, 0.902, 0.235)));

  const arms = [-1, 1].map(s => {
    const arm = new T.Group();
    body.add(arm);
    arm.position.set(s * 0.268, 1.033, 0);
    const elbow = V(s * 0.174, s < 0 ? -0.183 : -0.112, 0.074);
    const hand = V(s * 0.243, s < 0 ? -0.235 : 0.119, 0.347);
    const along = t => elbow.clone().multiplyScalar(t);
    arm.add(tapered(T, [along(-0.39), along(-0.28), along(-0.13), along(0.19), along(0.55), elbow],
      [0.002, 0.068, 0.096, 0.114, 0.108, 0.081], cloth, 18));
    arm.add(tapered(T, [along(0.61), along(0.66), along(0.81), along(0.84)], [0.1, 0.11, 0.105, 0.092], strap, 18));
    arm.add(smooth(T, 0.103, 0.102, 0.1, cloth, elbow));
    arm.add(tapered(T, [elbow, elbow.clone().lerp(hand, 0.37), hand], [0.082, 0.088, 0.054], skin, 18));
    arm.add(tapered(T, [0.45, 0.5, 0.78, 0.83].map(t => elbow.clone().lerp(hand, t)), [0.083, 0.09, 0.076, 0.061], hide, 16));
    arm.add(smooth(T, 0.083, 0.086, 0.067, skin, hand));
    for (let i = 0; i < 4; i++) arm.add(smooth(T, 0.062, 0.021, 0.033, skin, hand.clone().add(V(0, i * 0.036 - 0.054, 0.046))));
    arm.add(smooth(T, 0.029, 0.056, 0.034, skin, hand.clone().add(V(-s * 0.047, 0.027, 0.051)), { z: s * 0.57 }));
    const item = new T.Group();
    arm.add(item);
    item.position.copy(hand);
    return { arm, item };
  });
  const mace = arms[0].item;
  mace.rotation.z = 0.231;
  profile(mace, strap, 1, [[-0.15, 0], [-0.14, 0.038], [-0.109, 0.029], [0.428, 0.033]]);
  profile(mace, brass, 1, [[-0.155, 0], [-0.144, 0.04], [-0.121, 0.04], [-0.116, 0.03]]);
  profile(mace, steel, 1, [[0.36, 0.035], [0.398, 0.049], [0.418, 0.049]]);
  mace.add(smooth(T, 0.103, 0.108, 0.103, steel, V(0, 0.478, 0)));
  for (const y of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = (i * 2 + (y > 0 ? 1 : 0)) * Math.PI / 5;
    const dir = V(Math.cos(a), y * 0.47, Math.sin(a)).normalize();
    mace.add(spike(T, V(0, 0.478, 0).addScaledVector(dir, 0.081), V(0, 0.478, 0).addScaledVector(dir, 0.17), 0.032, steel));
  }
  mace.add(spike(T, V(0, 0.56, 0), V(0, 0.665, 0), 0.037, steel));

  const shield = arms[1].item;
  shield.rotation.set(0, 0.79, -0.16);
  const panel = new T.Shape();
  panel.moveTo(-0.18, -0.39);
  panel.lineTo(0.18, -0.39);
  panel.lineTo(0.19, 0.22);
  panel.absarc(0, 0.22, 0.19, 0, Math.PI);
  panel.closePath();
  const board = new T.Mesh(new T.ExtrudeGeometry(panel, { depth: 0.025, bevelSize: 0.009, bevelThickness: 0.008, bevelSegments: 3 }), steel);
  board.position.z = 0.082;
  shield.add(board);
  const inset = board.clone();
  inset.material = mat(0x773a22).userData.plain;
  inset.scale.set(0.89, 0.945, 1);
  inset.position.z += 0.008;
  shield.add(inset);
  for (const x of [-0.105, -0.035, 0.035, 0.105]) {
    const seam = new T.Mesh(new T.BoxGeometry(0.004, 0.707, 0.003), hide);
    seam.position.set(x, -0.016, 0.123);
    shield.add(seam);
  }
  shield.add(tapered(T, [V(0, -0.12, 0.087), V(0, -0.114, 0.025), V(0, -0.079, 0),
    V(0, 0.079, 0), V(0, 0.114, 0.025), V(0, 0.12, 0.087)], [0.019, 0.018, 0.018, 0.018, 0.018, 0.019], hide));
  shield.add(smooth(T, 0.104, 0.104, 0.061, steel, V(0, 0, 0.117)));
  for (const x of [-0.139, 0.139]) for (const y of [-0.33, 0, 0.24])
    shield.add(smooth(T, 0.015, 0.015, 0.009, brass, V(x, y, 0.124)));
  const phase = Math.random() * Math.PI * 2;
  g.userData.tick = time => {
    const t = time + phase;
    body.rotation.x = 0.155 + 0.016 * Math.sin(t * 3);
    body.position.z = -0.61 * Math.sin(body.rotation.x);
    body.position.y = 0.01 * Math.sin(t * 3);
    head.rotation.x = -body.rotation.x;
    head.rotation.y = 0.09 * Math.sin(t * 1.7);
    arms[0].arm.rotation.x = 0.11 * Math.sin(t * 2.2);
    arms[1].arm.rotation.x = 0.066 * Math.cos(t * 2.2);
  };
  return g;
}

export function buildLemure({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), face = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.48, bumpScale: 0.24 });
  const pale = mat(0xd2bfa5, 'skin', { roughness: 0.44, bumpScale: 0.18 });
  const hollow = flat(0x211618), eye = flat(0x382e2c, { roughness: 0.16 });
  const { sin, cos, PI } = Math;
  // Each skirt of flesh rolls under itself. Keep the bottom edge planted as the folds heave.
  const folds = [
    [0, 0.698, 0.19, 0.51], [0.105, 0.555, 0.22, 0.395],
    [0.25, 0.426, 0.32, 0.352], [0.454, 0.381, 0.36, 0.338],
    [0.673, 0.367, 0.365, 0.36], [0.895, 0.411, 0.38, 0.315],
    [1.105, 0.412, 0.316, 0.156]
  ].map(([base, radius, height, top], i) => {
    const profile = [[0, 0.07], [0.81, 0], [0.94, 0.01], [0.99, 0.075], [1, 0.17],
      [0.992, 0.28], [0.965, 0.44], [0.93, 0.63], [0.84, 0.84], [0.63, 0.96], [0, 1]];
    const geo = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 112);
    const p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const a = geo.attributes.uv.getX(j) * 2 * PI;
      const [r, h] = profile[j % profile.length];
      const lobe = sin((7 + i % 3) * a + 3.7 * i + 0.83 * cos(3 * a + i));
      const wave = lobe - 0.32 * lobe * lobe + 0.47 * cos(4 * a + i);
      const sag = (i < 2 ? 0.016 : 0.083) * wave * r;
      const width = r * (radius + 0.044 * wave + 0.019 * sin(3 * a + i) + (top - radius) * h);
      const y = height * h - sag * (i === 0 ? h : 1 - h);
      p.setXYZ(j, width * sin(a) + 0.021 * sin(1.2 * i), y, width * cos(a) * (i < 2 ? 0.87 : 0.79));
    }
    geo.computeVertexNormals();
    const layer = new T.Mesh(geo, skin);
    layer.position.y = base;
    g.add(layer);
    return layer;
  });

  g.add(face);
  face.position.set(0, 1.4, 0.159);
  face.add(smooth(T, 0.225, 0.195, 0.219, skin, V(0, 0.001, -0.065)));
  face.add(smooth(T, 0.158, 0.224, 0.121, pale, V(0, -0.126, 0.078)));
  face.add(smooth(T, 0.111, 0.148, 0.047, hollow, V(0, -0.173, 0.18)));
  for (const s of [-1, 1]) {
    face.add(smooth(T, 0.117, 0.118, 0.096, pale, V(s * 0.105, 0.042, 0.087)));
    face.add(smooth(T, 0.099, 0.092, 0.046, hollow, V(s * 0.103, 0.042, 0.151)));
    face.add(smooth(T, 0.078, 0.073, 0.055, eye, V(s * 0.1, 0.039, 0.155)));
    face.add(smooth(T, 0.007, 0.009, 0.005, pale, V(s * 0.1 + 0.023, 0.065, 0.204)));
    face.add(tapered(T, [V(0, 0.087, 0.159), V(s * 0.102, 0.146, 0.129), V(s * 0.21, 0.081, 0.065),
      V(s * 0.222, -0.073, 0.051), V(s * 0.217, -0.123, 0.07)], [0.019, 0.037, 0.042, 0.035, 0.002], pale, 16));
    face.add(tapered(T, [V(s * 0.195, 0, 0.128), V(s * 0.131, -0.058, 0.163),
      V(s * 0.102, -0.216, 0.183), V(s * 0.071, -0.297, 0.175), V(0, -0.327, 0.153)],
      [0.018, 0.029, 0.023, 0.021, 0.018], pale, 14));
    face.add(tapered(T, [V(s * 0.044, -0.039, 0.2), V(s * 0.046, -0.16, 0.224),
      V(s * 0.04, -0.266, 0.216), V(s * 0.032, -0.319, 0.164)], [0.021, 0.013, 0.011, 0.014], pale, 12));
  }
  face.add(tapered(T, [V(0, 0.111, 0.146), V(0, 0.023, 0.19), V(0, -0.049, 0.225),
    V(0, -0.131, 0.248)], [0.026, 0.042, 0.037, 0.002], pale, 18));

  const arms = [-1, 1].map(s => {
    const arm = new T.Group(), hand = new T.Group();
    g.add(arm);
    arm.position.set(s * 0.34, 1.186, 0);
    const wrist = V(s * 0.019, s < 0 ? -0.69 : -0.468, 0.392);
    arm.add(tapered(T, [V(-s * 0.134, 0.05, 0), V(s * 0.039, -0.015, 0.019),
      V(s * 0.132, -0.181, 0.035), V(s * 0.146, -0.35, 0.133), wrist.clone().add(V(s * 0.052, 0.094, -0.064)), wrist],
      [0.129, 0.155, 0.114, 0.098, 0.094, 0.066], skin, 20));
    for (let j = 0; j < 3; j++) {
      arm.add(smooth(T, 0.137 - j * 0.018, 0.18, 0.13 - j * 0.014, skin,
        V(s * (0.089 + 0.03 * j), -0.074 - 0.127 * j, 0.043 + 0.041 * j), { z: s * (0.46 - 0.18 * j) }));
    }
    arm.add(hand);
    hand.position.copy(wrist);
    hand.rotation.z = -s * 0.46;
    hand.add(smooth(T, 0.106, 0.105, 0.061, pale, V(0, -0.049, 0.018)));
    for (let j = 0; j < 4; j++) {
      const x = s * (j - 1.5) * 0.046, tip = -0.252 + 0.016 * (j - 1) ** 2;
      hand.add(tapered(T, [V(x, -0.093, 0.025), V(x * 1.18, -0.157, 0.057),
        V(x * 1.34, tip + 0.024, 0.035), V(x * 1.31, tip, -0.009)], [0.029, 0.025, 0.018, 0.003], pale, 12));
    }
    hand.add(tapered(T, [V(-s * 0.068, -0.027, 0), V(-s * 0.139, -0.089, 0.051),
      V(-s * 0.14, -0.148, 0.057)], [0.044, 0.031, 0.004], pale, 12));
    return { arm, hand };
  });
  const phase = Math.random() * PI * 2;
  g.userData.tick = time => {
    const t = time * 1.54 + phase;
    folds.forEach((layer, i) => {
      layer.rotation.y = 0.041 * sin(t - i * 0.47);
      layer.scale.y = 1 + 0.037 * cos(t - i * 0.47);
    });
    face.position.y = 1.4 + 0.018 * sin(t);
    face.rotation.set(-0.058 + 0.04 * cos(t), 0.117 * sin(t * 0.73), 0.046 * cos(t));
    arms.forEach(({ arm, hand }, i) => {
      arm.rotation.x = 0.091 * sin(t + i * PI);
      hand.rotation.x = 0.19 * cos(t + i * PI);
    });
  };
  return g;
}

// ---- Manes: pot-bellied lesser demon with a receding hairline and hooked claws ----
export function buildManes(ctx) {
  const { THREE: T, spec, mat, flat, V, ellipsoid, limb } = ctx;
  const g = new T.Group();
  const skin = mat(spec.color, 'skin', { roughness: 0.72 });
  const dark = mat(0x52372e, 'skin', { roughness: 0.86 });
  const hairMat = flat(0x17150f);
  const clawMat = flat(0xe4dcc0);
  const teeth = flat(0xe8e2c8);

  const body = new T.Group();
  g.add(body);
  body.position.y = 0.68;
  const profile = new T.SplineCurve([[0, -0.124], [0.193, -0.061], [0.262, 0.072], [0.287, 0.243],
    [0.254, 0.468], [0.339, 0.67], [0.271, 0.786], [0.154, 0.854], [0.12, 0.987]].map(([r, y]) => new T.Vector2(r, y)));
  const torso = new T.Mesh(new T.LatheGeometry(profile.getPoints(40), 36), skin);
  const verts = torso.geometry.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i), y = verts.getY(i), z = verts.getZ(i);
    const belly = Math.exp(-(((y - 0.245) / 0.203) ** 2));
    const chest = Math.exp(-(((y - 0.65) / 0.092) ** 2) - ((Math.abs(x) - 0.134) / 0.12) ** 2);
    const navel = Math.exp(-(((y - 0.193) / 0.018) ** 2) - (x / 0.024) ** 2);
    const front = T.MathUtils.smoothstep(z, 0, 0.14);
    verts.setZ(i, z * (0.69 + 0.27 * belly) + 0.089 * belly + 0.11 * T.MathUtils.smoothstep(y, 0.76, 0.97)
      + front * (0.041 * chest - 0.019 * navel));
  }
  torso.geometry.computeVertexNormals();
  body.add(torso);
  for (const s of [-1, 1]) {
    const foot = V(s * 0.34, 0.06, 0.107 + s * 0.052);
    g.add(tapered(T, [V(s * 0.12, 0.72, 0), V(s * 0.24, 0.59, 0.055), V(s * 0.36, 0.4, 0.16),
      V(s * 0.35, 0.29, 0.08), foot], [0.127, 0.131, 0.081, 0.088, 0.045], skin, 18));
    g.add(ellipsoid(0.073, 0.085, 0.065, skin, V(s * 0.36, 0.4, 0.191)));
    g.add(ellipsoid(0.094, 0.06, 0.16, skin, foot));
    for (let t = -1; t <= 1; t++) g.add(spike(T, foot.clone().add(V(t * 0.049, 0, 0.1)), foot.clone().add(V(t * 0.065, -0.052, 0.235)), 0.026, clawMat));
  }

  // One hand spreads its talons while the other curls forward.
  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new T.Group();
    shoulder.position.set(s * 0.303, 0.71, 0);
    const raised = s === -1;
    const elbow = V(s * 0.204, -0.265, 0.078);
    const palm = raised ? V(-0.28, 0.083, 0.29) : V(0.036, -0.034, 0.451);
    shoulder.add(ellipsoid(0.123, 0.119, 0.131, skin));
    shoulder.add(tapered(T, [V(0, 0, 0), elbow.clone().multiplyScalar(0.5), elbow,
      elbow.clone().lerp(palm, 0.37), palm], [0.105, 0.094, 0.065, 0.087, 0.048], skin));
    shoulder.add(ellipsoid(0.091, 0.093, 0.053, skin, palm));
    for (let f = -1.5; f <= 1.5; f++) {
      const base = palm.clone().add(V(f * 0.04, 0.046, 0));
      const knuckle = base.clone().add(V(f * 0.024, raised ? 0.107 : 0.036, raised ? 0.014 : 0.083));
      const tip = knuckle.clone().add(V(f * 0.01, raised ? 0.061 : -0.044, 0.062));
      shoulder.add(tapered(T, [base, knuckle, tip], [0.022, 0.019, 0.013], skin));
      shoulder.add(tapered(T, [tip, tip.clone().add(V(0, raised ? 0.012 : -0.052, 0.042)),
        tip.clone().add(V(0, raised ? -0.024 : -0.112, raised ? 0.086 : 0.031))], [0.016, 0.011, 0], clawMat));
    }
    shoulder.add(limb(palm, palm.clone().add(V(-s * 0.117, 0.017, 0.069)), 0.038, 0.016, skin));
    body.add(shoulder);
    arms.push({ shoulder, raised });
  }

  const head = new T.Group();
  head.position.set(0, 0.975, 0.17);
  body.add(head);
  head.add(ellipsoid(0.17, 0.2, 0.17, skin));
  head.add(ellipsoid(0.11, 0.08, 0.089, skin, V(0, -0.12, 0.06)));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.074, 0.052, 0.032, dark, V(s * 0.069, 0.027, 0.143)));
    head.add(smooth(T, 0.038, 0.022, 0.023, flat(0xe5d5af, { roughness: 0.2 }), V(s * 0.068, 0.029, 0.166), { z: s * 0.29 }));
    head.add(smooth(T, 0.01, 0.017, 0.006, hairMat, V(s * 0.063, 0.028, 0.188)));
    head.add(smooth(T, 0.083, 0.031, 0.045, skin, V(s * 0.069, 0.069, 0.149), { z: s * 0.31 }));
    head.add(ellipsoid(0.061, 0.044, 0.042, skin, V(s * 0.097, -0.019, 0.137)));
  }
  head.add(ellipsoid(0.035, 0.046, 0.034, skin, V(0, 0, 0.17)));
  for (const s of [-1, 1]) head.add(smooth(T, 0.009, 0.014, 0.008, dark, V(s * 0.014, -0.018, 0.197)));
  head.add(smooth(T, 0.093, 0.033, 0.019, flat(0x100907), V(0, -0.092, 0.145)));
  for (let i = -4; i <= 4; i++) {
    const z = 0.162 - i * i * 0.001;
    head.add(spike(T, V(i * 0.02, -0.064, z), V(i * 0.019, Math.abs(i) === 3 ? -0.127 : -0.098, z + 0.005), 0.011, teeth));
  }
  for (const s of [-1, 1]) head.add(smooth(T, 0.03, 0.05, 0.02, skin, V(s * 0.17, 0.0, 0)));   // ears
  for (let i = 0; i < 24; i++) {
    const a = (i / 23 - 0.5) * 4;
    const root = V(Math.sin(a) * 0.099, 0.116 + 0.012 * Math.cos(i * 5), -Math.cos(a) * 0.097);
    head.add(tapered(T, [root, V(Math.sin(a) * 0.176, 0.038 + 0.027 * Math.cos(i * 2), -Math.cos(a) * 0.18),
      V(Math.sin(a + 0.095 * Math.sin(i * 4)) * 0.221, -0.09, -Math.cos(a) * 0.186 - 0.034),
      V(Math.sin(a) * 0.294, -0.137 - (i % 4) * 0.039, -0.29 + 0.068 * a * a)], [0.012, 0.016, 0.01, 0], hairMat));
  }
  head.rotation.x = -0.09;

  g.userData.tick = t => {
    body.rotation.x = 0.1 + Math.sin(t * 1.4) * 0.02;
    for (const a of arms) a.shoulder.rotation.z = a.raised ? Math.sin(t * 2.2) * 0.12 : Math.sin(t * 1.5) * 0.05;
    head.rotation.y = Math.sin(t * 0.9) * 0.12;
  };
  return g;
}

// ---- Rust monster: armoured, plated shell, thin legs, two long feelers and a ribbed tail ending in a propeller ---------
export function buildRustMonster(ctx) {
  const { THREE: T, mat, flat, V } = ctx;
  const g = new T.Group();
  const shell = mat(0xab6238, 'skin', { roughness: 0.51, vertexColors: true });
  const plate = mat(0x944721, 'skin', { roughness: 0.51 });
  const rust = mat(0x462015, 'skin', { roughness: 0.8 });
  const bone = mat(0xc08a58, 'skin', { roughness: 0.62 });
  const dark = flat(0x160d09, { roughness: 0.24 });
  const body = new T.Group();
  g.add(body);
  body.add(smooth(T, 0.437, 0.197, 0.695, rust, V(0, 0.422, 0)));

  // Wrap staggered, bevelled hexagons around the dome in one mesh. The front slopes down to the mouth.
  const dome = (a, b, h) => {
    const r = Math.cos(b);
    return V((0.435 + h) * r * Math.sin(a), 0.425 + (0.512 + h) * r * Math.cos(a) - 0.135 * Math.sin(b),
      (0.692 + h) * Math.sin(b));
  };
  const backing = new T.SphereGeometry(1, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const base = backing.attributes.position;
  for (let i = 0; i < base.count; i++) {
    base.setXYZ(i, 0.433 * base.getX(i), 0.425 + 0.51 * base.getY(i) - 0.135 * base.getZ(i), 0.69 * base.getZ(i));
  }
  backing.computeVertexNormals();
  body.add(new T.Mesh(backing, rust));
  const positions = [], colors = [], uv = [], indices = [];
  const da = Math.PI / 8, db = Math.PI / 10;
  for (let row = -4; row <= 4; row++) {
    const b = row * db;
    for (let col = -4; col <= 4; col++) {
      const a = (col + (row % 2) * 0.5) * da;
      if (Math.abs(a) > Math.PI / 2) continue;
      const shade = 0.88 + 0.19 * Math.sin(row * 73 + col * 34);
      const start = positions.length / 3;
      for (const [radius, height, light] of [[1.035, -0.012, 0.26], [0.94, 0.026, 0.69], [0.72, 0.049, 1], [0.035, 0.059, 1.06]]) {
        for (let i = 0; i < 6; i++) {
          const angle = Math.PI * i / 3;
          const x = Math.sin(angle) * radius, y = Math.cos(angle) * radius;
          const p = dome(a + x * da / Math.sqrt(3), b + y * db * 2 / 3, height);
          positions.push(p.x, p.y, p.z);
          colors.push(shade * light, shade * light ** 1.3, shade * light ** 1.5);
          uv.push(0.5 + x * 0.43, 0.5 + y * 0.43);
        }
      }
      for (let ring = 0; ring < 3; ring++) {
        for (let i = 0; i < 6; i++) {
          const k = start + ring * 6, u = k + i, v = k + (i + 1) % 6;
          indices.push(u, v, u + 6, v, v + 6, u + 6);
        }
      }
      for (let i = 1; i < 5; i++) indices.push(start + 18, start + 18 + i, start + 19 + i);
    }
  }
  const armor = new T.BufferGeometry();
  armor.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  armor.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  armor.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  armor.setIndex(indices);
  armor.computeVertexNormals();
  body.add(new T.Mesh(armor, shell));

  for (const s of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      const b = i * 0.19;
      body.add(smooth(T, 0.058, 0.107, 0.075, plate, dome(s * 1.69, b, -0.024), { x: -0.22, y: -s * b }));
    }
    for (const front of [true, false]) {
      const z = front ? 0.383 : -0.36;
      const hip = V(s * 0.34, front ? 0.385 : 0.47, z);
      const knee = V(s * 0.542, front ? 0.276 : 0.427, z - (front ? 0.109 : 0.192));
      const foot = V(s * 0.552, 0.047, z - (front ? 0.022 : 0.142));
      g.add(smooth(T, 0.119, 0.115, 0.121, bone, hip));
      g.add(tapered(T, [hip, hip.clone().lerp(knee, 0.55), knee, knee.clone().lerp(foot, 0.53), foot],
        [0.089, 0.082, 0.068, 0.044, 0.049], bone, 16));
      g.add(smooth(T, 0.069, 0.069, 0.07, bone, knee), smooth(T, 0.069, 0.046, 0.096, bone, foot));
      for (const toe of [-1, 0, 1]) {
        const tip = foot.clone().add(V(toe * 0.094 + s * 0.036, -0.025, 0.273 - Math.abs(toe) * 0.032));
        g.add(tapered(T, [foot, foot.clone().lerp(tip, 0.46), tip], [0.034, 0.027, 0.018], bone));
        g.add(smooth(T, 0.024, 0.021, 0.034, bone, tip));
      }
    }
  }

  const head = new T.Group();
  head.position.set(0, 0.314, 0.588);
  body.add(head);
  head.add(smooth(T, 0.218, 0.136, 0.166, plate), smooth(T, 0.128, 0.074, 0.166, dark, V(0, -0.044, 0.151)));
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.057, 0.046, 0.053, dark, V(s * 0.121, 0.036, 0.126)));
    head.add(tapered(T, [V(s * 0.075, -0.055, 0.17), V(s * 0.091, -0.07, 0.29), V(s * 0.052, -0.093, 0.413)], [0.044, 0.041, 0], dark));
  }

  const feelers = [];
  for (const s of [-1, 1]) {
    const f = new T.Group();
    f.position.set(s * 0.154, -0.018, 0.102);
    const pts = [V(0, 0, 0), V(s * 0.059, -0.099, 0.229), V(s * 0.092, -0.042, 0.355),
      V(s * 0.118, 0.219, 0.343), V(s * 0.125, 0.672, -0.021), V(s * 0.152, 0.96 + s * 0.055, -0.203)];
    f.add(tapered(T, pts, [0.045, 0.036, 0.032, 0.029, 0.023, 0.012], bone));
    f.add(smooth(T, 0.014, 0.019, 0.014, plate, pts.at(-1)));
    head.add(f);
    feelers.push({ f, s });
  }

  // Ribbed tail curling up behind the shell and ending in a two-bladed propeller.
  const tail = new T.Group();
  tail.position.set(0, 0.42, -0.519);
  body.add(tail);
  const path = new T.CatmullRomCurve3([V(0, 0, 0), V(0, 0.021, -0.334), V(0, 0.184, -0.594),
    V(0, 0.548, -0.626), V(0, 0.856, -0.341), V(0, 1.176, 0.241), V(0, 1.433, 0.413)]);
  const rings = 46;
  tail.add(profiledTube(T, path, rings * 6, 18, plate, u => {
    const radius = 0.039 + 0.122 * (1 - u) ** 2;
    return radius * (1 - 0.15 * Math.cos(u * Math.PI * rings) ** 6);
  }));
  const prop = new T.Group();
  prop.position.copy(path.getPointAt(1));
  prop.add(smooth(T, 0.055, 0.062, 0.053, plate));
  for (const s of [-1, 1]) {
    prop.add(tapered(T, [V(0, 0, 0), V(s * 0.093, 0, 0), V(s * 0.233, 0, 0), V(s * 0.278, 0, 0), V(s * 0.298, 0, 0)],
      [0.023, 0.029, 0.066, 0.056, 0], bone, 16));
  }
  prop.scale.z = 0.42;
  tail.add(prop);

  g.userData.tick = t => {
    tail.rotation.y = Math.sin(t * 1.3) * 0.12;
    prop.rotation.y = 0.57 + Math.sin(t * 1.7) * 0.26;
    prop.rotation.z = -0.46;
    for (const { f, s } of feelers) { f.rotation.y = Math.sin(t * 1.8 + s) * 0.08; f.rotation.z = Math.sin(t * 1.4 + s) * 0.05; }
    head.rotation.y = Math.sin(t * 0.9) * 0.1;
    body.position.y = Math.sin(t * 2) * 0.01;
  };
  return g;
}

// ---- Shadow: a ragged mass of darkness with two glaring white eyes and long, clawed hands -------------------------
export function buildShadow(ctx) {
  const { THREE: T, V, limb } = ctx;
  const g = new T.Group();
  const dark = new T.MeshStandardMaterial({ color: 0x0b0b10, roughness: 1, metalness: 0 });
  const dim = new T.MeshStandardMaterial({ color: 0x15151c, roughness: 1, metalness: 0 });
  const eyeMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const claw = new T.MeshStandardMaterial({ color: 0xcfcab8, roughness: 0.5 });

  const body = new T.Group();
  g.add(body);
  body.add(smooth(T, 0.55, 0.7, 0.4, dark, V(0, 0.95, 0)));        // hunched torso of shadow
  body.add(smooth(T, 0.75, 0.35, 0.6, dim, V(0, 0.4, -0.1)));      // low trailing mass
  const head = new T.Group();
  head.position.set(0, 1.62, 0.12);
  body.add(head);
  head.add(smooth(T, 0.3, 0.36, 0.28, dark));
  for (const s of [-1, 1]) {
    const e = smooth(T, 0.07, 0.035, 0.02, eyeMat, V(s * 0.11, 0.04, 0.26), { z: -s * 0.35 });
    head.add(e);
  }
  // Wispy hair-like tatters rising off the head.
  const wisps = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14 - 0.5) * 3.2;
    const root = V(Math.sin(a) * 0.2, 0.28, -0.04 - Math.abs(a) * 0.02);
    const tip = root.clone().add(V(Math.sin(a) * 0.22, 0.12 + (i % 3) * 0.08, -0.3 - (i % 4) * 0.06));
    const w = limb(root, tip, 0.02, 0.004, dark);
    head.add(w);
    wisps.push(w);
  }

  // Ragged hanging tatters all round the body and trailing behind.
  const tatters = [];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const r = 0.45 + (i % 3) * 0.12;
    const top = V(Math.cos(a) * r * 0.8, 1.0 + (i % 4) * 0.1, Math.sin(a) * r * 0.55);
    const bot = V(Math.cos(a) * (r + 0.2), 0.0 + (i % 5) * 0.06, Math.sin(a) * (r + 0.2) * 0.75 - 0.15);
    const t = new T.Group();
    t.add(limb(top, bot, 0.05, 0.008, i % 2 ? dark : dim));
    body.add(t);
    tatters.push({ t, p: i });
  }

  // Arms reaching forward, each ending in a big hand with long hooked claws.
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.45, 1.3, 0.05);
    const elbow = V(s * 0.3, -0.25, 0.35), hand = V(s * 0.15, -0.55, 0.75);
    arm.add(limb(V(0, 0, 0), elbow, 0.12, 0.09, dark), limb(elbow, hand, 0.09, 0.07, dark));
    arm.add(smooth(T, 0.1, 0.07, 0.12, dark, hand.clone().add(V(0, 0, 0.05))));
    for (let f = -2; f <= 2; f++) {
      const b = hand.clone().add(V(f * 0.045, -0.02, 0.1));
      const tip = b.clone().add(V(f * 0.06 + s * 0.02, -0.2, 0.34));
      arm.add(spike(T, b, tip, 0.026, claw));
    }
    body.add(arm);
    arms.push({ arm, s });
  }

  g.userData.tick = t => {
    body.position.y = Math.sin(t * 1.3) * 0.04;
    head.rotation.y = Math.sin(t * 0.7) * 0.15;
    for (const { arm, s } of arms) { arm.rotation.x = Math.sin(t * 1.6 + s) * 0.1; arm.rotation.z = s * (0.05 + Math.sin(t * 1.1) * 0.05); }
    for (const { t: tt, p } of tatters) tt.rotation.z = Math.sin(t * 1.8 + p) * 0.06;
    for (const w of wisps) w.rotation.z = Math.sin(t * 2.4 + w.position.x * 9) * 0.1;
  };
  return g;
}

// ---- Willowisp: a glowing orb with a soft halo and orbiting sparks; no body, no background ------------------------
export function buildWisp(ctx) {
  const { THREE: T } = ctx;
  const g = new T.Group();
  const glow = (r, color, opacity) => new T.Mesh(new T.SphereGeometry(r, 20, 14), new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  const core = glow(0.16, 0xf4fff0, 1);
  const mid = glow(0.26, 0x9af0c8, 0.45);
  const halo = glow(0.45, 0x4ad0b0, 0.16);
  const orb = new T.Group();
  orb.position.y = 0.5;
  orb.add(core, mid, halo);
  const sparks = [];
  for (let i = 0; i < 6; i++) {
    const s = glow(0.035, 0xd8fff0, 0.9);
    orb.add(s);
    sparks.push(s);
  }
  const light = new T.PointLight(0x7af0c8, 0.9, 6);
  orb.add(light);
  g.add(orb);
  g.userData.tick = t => {
    const f = 1 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 3.1) * 0.06;
    mid.scale.setScalar(f);
    halo.scale.setScalar(1 + Math.sin(t * 2.2) * 0.15);
    light.intensity = 0.8 + Math.sin(t * 6.1) * 0.2;
    orb.position.y = 0.5 + Math.sin(t * 1.4) * 0.08;
    sparks.forEach((s, i) => {
      const a = t * (1.2 + i * 0.25) + i * 1.05;
      s.position.set(Math.cos(a) * 0.4, Math.sin(a * 1.7) * 0.18, Math.sin(a) * 0.4);
    });
  };
  return g;
}

// ---- Stirge: round feathered body, spiky crest, drooping lids, a long proboscis and bat wings -------------------
export function buildStirge(ctx) {
  const { THREE: T, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const fur = mat(0x9a5a38, 'skin', { roughness: 0.9 });
  const belly = mat(0xc89a6a, 'skin', { roughness: 0.9 });
  const lid = mat(0x7a4a30, 'skin', { roughness: 0.8 });
  const beakMat = flat(0xd6b46a, { roughness: 0.5 });
  const clawMat = flat(0x2a2018);
  const membrane = new T.MeshStandardMaterial({ color: 0x2c2028, side: T.DoubleSide, roughness: 0.85 });
  const bone = flat(0x1c1418);

  const body = new T.Group();
  body.rotation.x = 0.35; // chest forward, tail low
  g.add(body);
  body.add(smooth(T, 0.3, 0.36, 0.3, fur, V(0, 0, 0)));
  body.add(smooth(T, 0.22, 0.26, 0.2, belly, V(0, -0.05, 0.14)));
  // Feather tufts speckling the chest and flanks.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, y = -0.25 + (i % 5) * 0.12;
    const p = V(Math.sin(a) * 0.27, y, Math.cos(a) * 0.27 + 0.04);
    body.add(spike(T, p, p.clone().add(V(Math.sin(a) * 0.08, -0.07, Math.cos(a) * 0.08)), 0.03, i % 2 ? fur : belly));
  }
  // Short fanned tail feathers.
  for (let i = -1; i <= 1; i++) body.add(spike(T, V(i * 0.04, -0.3, -0.18), V(i * 0.14, -0.55, -0.4), 0.04, fur));

  const head = new T.Group();
  head.position.set(0, 0.34, 0.2);
  body.add(head);
  head.add(smooth(T, 0.2, 0.19, 0.2, fur));
  // Big round eyes under heavy, drooping lids.
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.075, 0.075, 0.07, flat(0xe6e070, { roughness: 0.2 }), V(s * 0.12, 0.02, 0.14)));
    head.add(smooth(T, 0.03, 0.035, 0.02, flat(0x101010), V(s * 0.14, 0.0, 0.2)));
    head.add(smooth(T, 0.09, 0.05, 0.085, lid, V(s * 0.12, 0.06, 0.145)));
  }
  // Crest: a spiky fan of feathers swept back from the crown.
  for (let i = 0; i < 15; i++) {
    const a = (i / 14 - 0.5) * 2.6;
    const base = V(Math.sin(a) * 0.12, 0.15, -0.02 - Math.abs(a) * 0.03);
    head.add(spike(T, base, base.clone().add(V(Math.sin(a) * 0.2, 0.5 - Math.abs(a) * 0.1, -0.2)), 0.034, i % 2 ? fur : lid));
  }
  // The long thin proboscis.
  head.add(spike(T, V(0, -0.04, 0.17), V(0, -0.2, 1.1), 0.05, beakMat));
  head.add(smooth(T, 0.07, 0.06, 0.08, beakMat, V(0, -0.03, 0.2)));

  // Dangling legs with three hooked claws each.
  for (const s of [-1, 1]) {
    const hip = V(s * 0.13, -0.3, 0.05), knee = V(s * 0.17, -0.5, 0.0), foot = V(s * 0.15, -0.68, 0.14);
    body.add(limb(hip, knee, 0.04, 0.03, belly), limb(knee, foot, 0.03, 0.02, belly));
    for (const d of [-0.07, 0, 0.07]) body.add(spike(T, foot, foot.clone().add(V(d, -0.14, 0.1)), 0.014, clawMat));
  }

  // Bat wings: a scalloped membrane stretched between finger bones.
  const rim = [[1.6, 0], [1.2, 0.55], [0.95, 0.35], [0.8, 0.75], [0.5, 0.5], [0.3, 0.8]];
  const shape = new T.Shape();
  shape.moveTo(0, -0.15); shape.quadraticCurveTo(0.8, -0.38, 1.6, 0);
  for (const [x, y] of rim.slice(1)) shape.lineTo(x, y);
  shape.lineTo(0, 0.5); shape.closePath();
  const wingGeo = new T.ShapeGeometry(shape);
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(s * 0.22, 0.12, 0.02);
    const w = new T.Mesh(wingGeo, membrane);
    w.rotation.x = -Math.PI / 2;
    w.scale.x = s;
    pivot.add(w);
    // Arm and finger bones: shape (x, y) lies at (x, 0, -y) in the pivot.
    pivot.add(limb(V(0, 0, 0.1), V(s * 0.8, 0.02, 0.2), 0.03, 0.02, bone));
    pivot.add(limb(V(s * 0.8, 0.02, 0.2), V(s * 1.6, 0, 0), 0.02, 0.01, bone));
    for (const [x, y] of rim.slice(1)) pivot.add(limb(V(s * 0.8, 0.02, 0.2), V(s * x, 0, -y), 0.012, 0.006, bone));
    pivot.userData = { s };
    g.add(pivot);
    wings.push(pivot);
  }
  g.userData.tick = t => {
    for (const w of wings) w.rotation.z = w.userData.s * Math.sin(t * 9) * 0.5;
    g.rotation.x = Math.sin(t * 1.5) * 0.05;
  };
  return g;
}

export function buildHarpy({ THREE: T, spec, mat, flat, V }) {
  const g = new T.Group(), head = new T.Group(), tail = new T.Group();
  const { sin, cos, PI } = Math;
  const skin = mat(0xc89172, 'skin', { bumpScale: 0.12 });
  const hair = mat(0x39251e), down = mat(spec.color), dark = flat(0x1c1111);
  const streak = mat(0x92664d);
  const ivory = flat(0xeee1bc), gold = flat(0xe8b750), leg = mat(0xaa733f, 'scale');
  const wood = mat(0x754828, 'skin'), lip = flat(0x763632);

  // One curved vane with a raised shaft, scaled and tinted for each feather.
  const vane = new T.PlaneGeometry(1, 1, 6, 24);
  const pos = vane.attributes.position, colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)*2, t = pos.getY(i)+0.5;
    const width = Math.pow(sin(PI*t), 0.56) * (0.74+0.43*t);
    pos.setXYZ(i, x*width, t, width*(0.19*(1-x*x) + (x === 0 ? 0.085 : 0)) - 0.21*t*t);
    const bar = Math.exp(-90*(t-0.723)**2);
    const shade = (x === 0 ? 1.52 : 1-0.37*Math.abs(x)) * (1 + 1.18*bar - 0.57*t*t);
    colors.push(shade, shade, shade);
  }
  vane.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  vane.computeVertexNormals();
  const plume = flat(0xffffff, { side: T.DoubleSide, vertexColors: true, roughness: 0.84 });
  const feathers = (parent, count, place) => {
    const batch = new T.InstancedMesh(vane, plume, count), f = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const [start, end, width, color] = place(i);
      const d = end.sub(start);
      f.position.copy(start);
      f.rotation.set(Math.asin(d.z/d.length()), 0, -Math.atan2(d.x,d.y), 'ZXY');
      f.scale.set(width, d.length(), width);
      f.updateMatrix();
      batch.setMatrixAt(i,f.matrix);
      batch.setColorAt(i,new T.Color(color).multiplyScalar(0.94+0.12*cos(i*7)));
    }
    parent.add(batch);
  };
  g.add(head, tail);
  tail.position.set(0,0.74,-0.157);
  feathers(tail, 11, i => {
    const f = (i-5)/5;
    return [V(f*0.11,0,0), V(f*0.364,-1.28+0.31*f*f,-0.38-0.08*f*f), 0.082, i%2 ? 0x473737 : 0x65504b];
  });
  g.add(smooth(T,0.281,0.399,0.236,down,V(0,0.821,0)));
  g.add(smooth(T,0.289,0.239,0.177,skin,V(0,1.166,0.044)));
  g.add(smooth(T,0.098,0.144,0.096,skin,V(0,1.362,0.113)));
  for (let row = 0; row < 5; row++) {
    feathers(g, 15, i => {
      const a = (i+row*0.5)*2*PI/15, r = 0.189+0.091*sin(row*0.667), y = 0.719+row*0.134;
      return [V(r*sin(a),y,0.044+r*0.76*cos(a)), V((r+0.046)*sin(a),y-0.219+0.023*sin(i*4),
        0.044+(r+0.069)*0.76*cos(a)), 0.087, row === 4 ? 0xb29877 : i%2 ? 0x715448 : 0x503d37];
    });
  }
  head.position.set(0,1.49,0.242);
  head.scale.setScalar(1.09);
  head.add(smooth(T,0.174,0.215,0.162,hair,V(0,0.042,-0.046)));
  head.add(smooth(T,0.145,0.187,0.139,skin,V(0,0,0.026)));
  head.add(smooth(T,0.087,0.076,0.071,skin,V(0,-0.134,0.071)));
  head.add(smooth(T,0.063,0.048,0.021,lip,V(0,-0.108,0.136)));
  head.add(smooth(T,0.051,0.037,0.017,dark,V(0,-0.108,0.144)));
  head.add(tapered(T,[V(0,0.056,0.146),V(0,-0.015,0.174),V(0,-0.05,0.191),V(0,-0.065,0.18)],
    [0.014,0.02,0.027,0.009],skin,14));
  const wings = [], arms = [];
  for (const s of [-1,1]) {
    head.add(smooth(T,0.043,0.022,0.018,dark,V(s*0.063,0.017,0.149),{ z:s*0.23 }));
    head.add(smooth(T,0.031,0.015,0.012,gold,V(s*0.061,0.016,0.16)));
    head.add(smooth(T,0.011,0.014,0.005,dark,V(s*0.058,0.016,0.17)));
    head.add(tapered(T,[V(s*0.009,0.033,0.163),V(s*0.067,0.064,0.142),V(s*0.122,0.049,0.092)],
      [0.009,0.019,0.004],hair));
    head.add(smooth(T,0.047,0.034,0.028,skin,V(s*0.083,-0.029,0.104),{ z:s*0.45 }));
    for (const x of [0.011,0.032]) head.add(spike(T,V(s*x,-0.08,0.154),V(s*x,-0.098,0.161),0.011,ivory));
    for (let i = 0; i < 10; i++) {
      const f = i/9;
      head.add(tapered(T,[V(s*0.014,0.133,0.114-f*0.21),V(s*0.099,0.216-f*0.036,0.08-f*0.24),
        V(s*(0.197+0.041*sin(i*4)),0.172-f*0.1,-0.017-f*0.193),
        V(s*(0.306+0.038*cos(i*4)),0.123-f*0.291,-0.074-f*0.239)],
        [0.032,0.049,0.033,0.002],i%3 ? hair : streak,10));
    }
    const wing = new T.Group();
    wing.position.set(s*0.204,1.224,-0.092);
    g.add(wing);
    wings.push({wing,s});
    wing.add(tapered(T,[V(0,0,0),V(s*0.057,0.345,-0.069),V(s*0.107,0.86,-0.127),
      V(s*0.217,1.351,-0.191)], [0.111,0.074,0.043,0.009],down,16));
    for (let row = 0; row < 3; row++) {
      const n = 14+row*3;
      feathers(wing,n,i => {
        const f = i/(n-1), a = f*3.16-0.27, reach = [0.956,0.64,0.365][row];
        const root = V(s*(0.155-0.132*f),1.013-f*1.08,-0.15+0.042*row+0.068*f);
        const end = V(s*(0.45+0.415*sin(a)),2.118-2.386*f,-0.27+0.19*f);
        end.lerp(root,1-reach);
        end.z += row*0.028;
        return [root,end,0.116-row*0.021,row === 0 ? 0x392f31 : row === 1 ? 0x846953 : 0xd3b78b];
      });
    }
    const arm = new T.Group();
    g.add(arm);
    arms.push({arm,s});
    arm.position.set(s*0.249,1.242,0.054);
    const elbow = V(s*0.195,-0.321,0.031);
    const hand = s < 0 ? V(-0.542,-0.46,0.304) : V(0.263,-0.681,0.249);
    arm.add(tapered(T,[V(-s*0.057,0,0),V(s*0.051,-0.054,0),elbow,elbow.clone().lerp(hand,0.31),hand],
      [0.082,0.091,0.051,0.064,0.036],skin,18));
    arm.add(smooth(T,0.068,0.066,0.054,skin,hand));
    arm.add(smooth(T,0.022,0.052,0.023,skin,hand.clone().add(V(-s*0.042,0.009,0.043)),{z:-s*0.71}));
    for (let i = 0; i < 4; i++) {
      const p = hand.clone().add(V((i-1.5)*0.029,0,0.027));
      arm.add(tapered(T,[p,p.clone().add(V(-0.008,-0.052,0.031)),p.clone().add(V(-0.047,-0.087,0))],
        [0.017,0.014,0.008],skin));
    }
    if (s < 0) {
      const club = new T.Group();
      arm.add(club);
      club.position.copy(hand);
      club.rotation.set(0.4,0,-0.414);
      club.add(tapered(T,[V(0,-0.183,0),V(0,-0.146,0),V(0,0,0),V(0,0.318,0),
        V(0,0.576,0),V(0,0.672,0),V(0,0.694,0)], [0.002,0.047,0.031,0.052,0.093,0.061,0.002],wood,18));
    }
    const foot = V(s*0.288,0.231,0.248);
    g.add(smooth(T,0.134,0.174,0.128,down,V(s*0.182,0.596,0.042)));
    g.add(tapered(T,[V(s*0.174,0.591,0.033),V(s*0.203,0.417,-0.042),foot],[0.068,0.044,0.039],leg,14));
    for (const toe of [-1,0,1]) {
      const tip = foot.clone().add(V(toe*0.113,-0.031,0.156-0.021*Math.abs(toe)));
      g.add(tapered(T,[foot,foot.clone().lerp(tip,0.6).add(V(0,0.021,0)),tip],[0.034,0.031,0.021],leg));
      g.add(tapered(T,[tip,tip.clone().add(V(0,-0.042,0.029)),tip.clone().add(V(0,-0.111,-0.013))],
        [0.023,0.018,0.001],dark));
    }
  }
  const phase = Math.random()*2*PI;
  g.userData.tick = time => {
    const t = time*3.1+phase;
    for (const {wing,s} of wings) {
      wing.rotation.z = -s*(0.47-0.47*cos(t));
      wing.rotation.x = 0.14*sin(t);
    }
    for (const {arm,s} of arms) arm.rotation.x = 0.089*sin(t+s);
    head.rotation.set(0.063*sin(t),0.116*sin(t*0.48),0);
    tail.rotation.x = 0.17*cos(t);
  };
  return g;
}

// ---- Aviak: an upright bird-man with a hooked beak, layered feathers, folded wing-arms and taloned bird legs --------
export function buildAviak(ctx) {
  const { THREE: T, spec, mat, flat, V, limb } = ctx;
  const g = new T.Group();
  const main = spec.color ?? 0x3a3f58;
  const plume = mat(main, 'skin', { roughness: 0.9 });
  const dark = mat(lighten(T, main, 0.6), 'skin', { roughness: 0.9 });
  const pale = mat(lighten(T, main, 1.7), 'skin', { roughness: 0.9 });
  const skin = flat(0xb89a78, { roughness: 0.8 });
  const beakMat = flat(0xd8b24a, { roughness: 0.4 });
  const clawMat = flat(0x1c1814, { roughness: 0.5 });
  const leather = flat(0x5a3e28, { roughness: 0.85 });

  const body = new T.Group();
  body.rotation.x = 0.18; // hunched, chest forward
  g.add(body);
  const hipY = 0.95;
  body.add(smooth(T, 0.3, 0.42, 0.26, plume, V(0, hipY + 0.5, 0)));
  body.add(smooth(T, 0.22, 0.34, 0.2, pale, V(0, hipY + 0.45, 0.12)));
  body.add(smooth(T, 0.27, 0.2, 0.24, dark, V(0, hipY + 0.05, -0.02)));
  // Belt and a pouch.
  const belt = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.07, 18), leather);
  belt.position.set(0, hipY + 0.18, 0);
  body.add(belt);
  body.add(smooth(T, 0.08, 0.1, 0.06, leather, V(0.24, hipY + 0.05, 0.1)));
  // Rows of chest and shoulder feathers.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, row = i % 3, y = hipY + 0.3 + row * 0.18;
    const r = 0.27 - row * 0.02;
    const p = V(Math.sin(a) * r, y, Math.cos(a) * r * 0.85);
    body.add(spike(T, p, p.clone().add(V(Math.sin(a) * 0.08, -0.14, Math.cos(a) * 0.07)), 0.035, i % 2 ? plume : dark));
  }
  // Ruffed neck collar.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const p = V(Math.sin(a) * 0.14, hipY + 0.9, Math.cos(a) * 0.12);
    body.add(spike(T, p, p.clone().add(V(Math.sin(a) * 0.12, -0.14, Math.cos(a) * 0.1)), 0.035, pale));
  }

  // Head: round skull, big hooked beak, ringed yellow eyes and a swept-back crest.
  const head = new T.Group();
  head.position.set(0, hipY + 1.08, 0.1);
  body.add(head);
  head.add(smooth(T, 0.17, 0.19, 0.19, plume));
  head.add(smooth(T, 0.12, 0.1, 0.1, pale, V(0, -0.1, 0.08)));
  const upper = new T.Mesh(new T.ConeGeometry(0.1, 0.34, 14), beakMat);
  upper.rotation.x = Math.PI / 2 + 0.25;
  upper.position.set(0, -0.02, 0.3);
  head.add(upper);
  head.add(spike(T, V(0, 0.0, 0.42), V(0, -0.12, 0.5), 0.045, beakMat)); // hooked tip
  const lower = new T.Mesh(new T.ConeGeometry(0.07, 0.22, 12), beakMat);
  lower.rotation.x = Math.PI / 2 - 0.1;
  lower.position.set(0, -0.1, 0.25);
  head.add(lower);
  for (const s of [-1, 1]) {
    head.add(smooth(T, 0.055, 0.055, 0.04, flat(0xf0d040, { emissive: 0xf0d040, emissiveIntensity: 0.5, roughness: 0.2 }), V(s * 0.115, 0.04, 0.13)));
    head.add(smooth(T, 0.025, 0.03, 0.02, flat(0x050505), V(s * 0.125, 0.04, 0.165)));
    head.add(smooth(T, 0.07, 0.03, 0.06, dark, V(s * 0.115, 0.1, 0.12))); // brow
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 1.6;
    const base = V(Math.sin(a) * 0.08, 0.16, 0.0);
    head.add(spike(T, base, base.clone().add(V(Math.sin(a) * 0.1, 0.18 - Math.abs(a) * 0.05, -0.26)), 0.03, i % 2 ? dark : plume));
  }

  // Wing-arms hang at the sides: a bare forearm with a hand below a feathered wing that folds back and flaps.
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(s * 0.33, hipY + 0.85, 0);
    pivot.userData = { s };
    const elbow = V(s * 0.12, -0.38, -0.05), hand = V(s * 0.1, -0.72, 0.14);
    pivot.add(smooth(T, 0.1, 0.1, 0.1, plume, V(0, 0, 0)));
    pivot.add(limb(V(0, 0, 0), elbow, 0.08, 0.06, plume));
    pivot.add(limb(elbow, hand, 0.06, 0.04, skin));
    pivot.add(smooth(T, 0.06, 0.07, 0.05, skin, hand));
    for (const d of [-0.04, 0, 0.04]) pivot.add(spike(T, hand, hand.clone().add(V(d, -0.1, 0.06)), 0.014, clawMat));
    // Layered primaries and coverts fanning back from the forearm.
    for (let i = 0; i < 9; i++) {
      const f = i / 8;
      const from = V(s * 0.1, -0.1 - f * 0.45, -0.08);
      const to = V(s * (0.5 + 0.3 * Math.sin(f * 2.4)), -0.3 - f * 0.75, -0.42 - f * 0.12);
      pivot.add(spike(T, from, to, 0.055 - f * 0.012, i % 2 ? dark : plume));
    }
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const from = V(s * 0.08, -0.05 - f * 0.35, -0.04);
      const to = V(s * (0.3 + 0.1 * f), -0.2 - f * 0.55, -0.22);
      pivot.add(spike(T, from, to, 0.06, pale));
    }
    body.add(pivot);
    wings.push(pivot);
  }

  // Tail: a fan of long feathers behind the hips.
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 1.1;
    const from = V(0, hipY + 0.05, -0.2);
    body.add(spike(T, from, V(Math.sin(a) * 0.38, hipY - 0.55, -0.6 - Math.cos(a) * 0.3), 0.06, i % 2 ? dark : plume));
  }

  // Digitigrade bird legs: feathered thigh, long scaled shank, backward knee, three toes and a rear spur.
  const scaly = flat(0xc8a040, { roughness: 0.6 });
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new T.Group();
    leg.userData = { s };
    const hip = V(s * 0.15, hipY, 0), knee = V(s * 0.17, hipY - 0.35, 0.18), ankle = V(s * 0.17, 0.2, -0.05), foot = V(s * 0.17, 0.04, 0.1);
    leg.add(smooth(T, 0.12, 0.2, 0.12, plume, V(s * 0.16, hipY - 0.16, 0.08)));
    leg.add(limb(hip, knee, 0.1, 0.07, plume));
    leg.add(limb(knee, ankle, 0.055, 0.035, scaly));
    leg.add(limb(ankle, foot, 0.035, 0.03, scaly));
    for (const d of [-0.1, 0, 0.1]) leg.add(spike(T, foot, V(s * 0.17 + d, 0.02, 0.4), 0.028, scaly), spike(T, V(s * 0.17 + d, 0.02, 0.36), V(s * 0.17 + d, -0.02, 0.5), 0.02, clawMat));
    leg.add(spike(T, ankle, V(s * 0.17, 0.05, -0.28), 0.025, clawMat));
    g.add(leg);
    legs.push(leg);
  }

  g.userData.tick = t => {
    const breath = Math.sin(t * 1.8);
    body.position.y = breath * 0.012;
    head.rotation.y = Math.sin(t * 0.9) * 0.35;
    head.rotation.x = Math.sin(t * 2.3) * 0.05;
    for (const w of wings) w.rotation.z = w.userData.s * (0.06 + Math.max(0, Math.sin(t * 0.7)) ** 6 * 0.4);
  };
  return g;
}


// ---- Elephant: massive barrel body, pillar legs, fan ears, a curling trunk and curved ivory tusks --------------------
export function buildElephant(ctx) {
  const { THREE: T, spec, mat, flat, V, ellipsoid, limb } = ctx;
  const g = new T.Group();
  const hide = mat(spec.color, 'skin', { roughness: 0.95 });
  const inner = flat(lighten(T, spec.color, 1.25), { roughness: 0.9 });
  const ivory = flat(0xf0e8d0, { roughness: 0.35 });
  const nail = flat(0xcfc6b0, { roughness: 0.6 });
  const body = new T.Group();
  g.add(body);
  body.add(ellipsoid(0.62, 0.62, 0.95, hide, V(0, 1.35, -0.05)));
  body.add(ellipsoid(0.5, 0.5, 0.55, hide, V(0, 1.5, 0.55)));
  body.add(ellipsoid(0.4, 0.38, 0.4, hide, V(0, 1.4, -0.6)));
  for (const [sx, z] of [[-1, 0.5], [1, 0.5], [-1, -0.55], [1, -0.55]]) {
    const top = V(sx * 0.4, 1.1, z), foot = V(sx * 0.4, 0.1, z + 0.02);
    body.add(limb(top, foot, 0.25, 0.2, hide));
    body.add(ellipsoid(0.24, 0.1, 0.28, hide, V(sx * 0.4, 0.07, z + 0.04)));
    for (const d of [-0.1, 0, 0.1]) body.add(ellipsoid(0.045, 0.04, 0.04, nail, V(sx * 0.4 + d, 0.07, z + 0.3)));
  }
  const head = new T.Group();
  head.position.set(0, 1.75, 1.05);
  body.add(head);
  head.add(ellipsoid(0.38, 0.42, 0.42, hide, V(0, 0, 0)));
  head.add(ellipsoid(0.3, 0.3, 0.22, hide, V(0, 0.12, 0.12)));
  for (const s of [-1, 1]) {
    const ear = ellipsoid(0.05, 0.5, 0.42, hide, V(s * 0.45, 0.02, -0.12));
    ear.rotation.y = -s * 0.5;
    head.add(ear);
    const lining = ellipsoid(0.03, 0.4, 0.33, inner, V(s * 0.43, 0.0, -0.1));
    lining.rotation.y = -s * 0.5;
    head.add(lining);
    head.add(ellipsoid(0.05, 0.05, 0.04, flat(0x120e0c), V(s * 0.3, 0.12, 0.32)));
    // Tusks sweep down, out and forward.
    const pts = [V(s * 0.2, -0.18, 0.3), V(s * 0.3, -0.5, 0.45), V(s * 0.34, -0.72, 0.8), V(s * 0.3, -0.62, 1.15)];
    for (let i = 0; i < 3; i++) head.add(limb(pts[i], pts[i + 1], 0.07 - i * 0.015, 0.06 - i * 0.015, ivory));
  }
  // Trunk: a tapering chain of segments that hangs and curls up at the tip.
  const trunkPts = [V(0, -0.05, 0.42), V(0, -0.35, 0.6), V(0, -0.85, 0.72), V(0, -1.3, 0.78), V(0, -1.5, 0.95), V(0, -1.45, 1.2)];
  const trunk = new T.Group();
  head.add(trunk);
  for (let i = 0; i < trunkPts.length - 1; i++) trunk.add(limb(trunkPts[i], trunkPts[i + 1], 0.17 - i * 0.025, 0.145 - i * 0.025, hide));
  // Tail with a tuft.
  const tail = new T.Group();
  tail.position.set(0, 1.45, -1.0);
  body.add(tail);
  tail.add(limb(V(0, 0, 0), V(0, -0.65, -0.12), 0.04, 0.025, hide));
  tail.add(ellipsoid(0.05, 0.13, 0.05, flat(0x2a2420), V(0, -0.72, -0.13)));
  g.userData.tick = t => {
    trunk.rotation.x = Math.sin(t * 0.9) * 0.12;
    head.rotation.y = Math.sin(t * 0.5) * 0.12;
    tail.rotation.x = Math.sin(t * 1.7) * 0.2;
  };
  return g;
}
