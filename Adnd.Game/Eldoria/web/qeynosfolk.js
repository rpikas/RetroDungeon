// The people of Surefall Glade and North Qeynos: decoration and conversation only. Each person either stands (swaying a little)
// or strolls around a home spot. Clicking one opens a dialog with a few lines that fit who they are.
import { buildFigure } from './figure.js';

const lerpAngle = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, k);
};

export function createQeynosFolk(T, world, list) {
  const group = new T.Group();
  const folk = [];
  const blockers = [];
  list.forEach((p, i) => {
    const info = { name: p.name, class: p.cls, race: p.race ?? 'Human', gender: p.gender ?? 'Male', equipment: p.equipment ?? { body: 'Tunic' } };
    const fig = buildFigure(T, info, i);
    fig.rotation.order = 'YXZ';
    const n = { fig, info, title: p.title, lines: p.lines, home: [p.x, p.z], x: p.x, z: p.z, y: world.heightAt(p.x, p.z),
      roam: p.roam ?? 0, heading: p.heading ?? 0, phase: Math.random() * 6, amt: 0, wait: Math.random() * 3, seed: Math.random() * 100,
      speed: 0.8 + Math.random() * 0.3, tx: p.x, tz: p.z };
    fig.userData.npc = n; fig.userData.npcInfo = info;
    fig.position.set(n.x, n.y, n.z);
    group.add(fig);
    folk.push(n);
    if (!n.roam) blockers.push({ x: p.x, z: p.z, r: 0.5 });
  });

  function pose(fig, phase, amt) {
    const { legs, arms, body, armed } = fig.userData;
    const swing = armed ? 0.2 : 0.5;
    legs.forEach((leg, i) => {
      const q = phase + i * Math.PI;
      leg.hip.rotation.x = -Math.sin(q) * 0.55 * amt;
      leg.knee.rotation.x = Math.max(0, Math.cos(q)) * 0.85 * amt;
    });
    arms.forEach((arm, i) => {
      const q = phase + (1 - i) * Math.PI;
      arm.shoulder.rotation.x = -Math.sin(q) * swing * amt;
      arm.elbow.rotation.x = -0.15 - Math.max(0, Math.sin(q)) * 0.5 * amt;
    });
    body.position.y = Math.abs(Math.cos(phase)) * 0.035 * amt;
  }

  function update(dt, party, t) {
    for (const n of folk) {
      const fig = n.fig;
      if (Math.hypot(n.x - party.x, n.z - party.z) > 140) { fig.visible = false; continue; }
      fig.visible = true;
      if (n.wait > 0) {
        n.wait -= dt;
        n.amt = Math.max(0, n.amt - dt * 5);
        if (n.wait <= 0 && n.roam) {
          const a = Math.random() * Math.PI * 2, r = Math.random() * n.roam;
          n.tx = n.home[0] + Math.cos(a) * r; n.tz = n.home[1] + Math.sin(a) * r;
        }
      } else if (n.roam) {
        const dx = n.tx - n.x, dz = n.tz - n.z, dist = Math.hypot(dx, dz);
        if (dist < 0.2) n.wait = 2 + Math.random() * 5;
        else {
          const s = Math.min(dist, n.speed * dt);
          n.x += dx / dist * s; n.z += dz / dist * s;
          n.heading = lerpAngle(n.heading, Math.atan2(dx, dz), dt * 6);
          n.phase += dt * 7 * n.speed;
          n.amt = Math.min(1, n.amt + dt * 5);
        }
      } else n.amt = 0;
      pose(fig, n.phase, n.amt);
      fig.userData.animateSecondary?.(dt, n.amt, n.phase);
      if (n.amt < 0.05) fig.userData.body.rotation.y = Math.sin(t * 0.5 + n.seed) * 0.05;
      else fig.userData.body.rotation.y = 0;
      fig.position.set(n.x, n.y, n.z);
      fig.rotation.y = n.heading;
    }
  }

  function talk(fig) {
    const n = fig.userData.npc;
    if (!n) return null;
    n.wait = Math.max(n.wait, 8);
    return { name: n.info.name, title: n.title, line: n.lines[Math.floor(Math.random() * n.lines.length)], lines: n.lines };
  }
  function pick(raycaster) {
    const hit = raycaster.intersectObject(group, true).find(h => h.object.isMesh);
    if (!hit) return null;
    for (let o = hit.object; o; o = o.parent) if (o.userData?.npc) return { fig: o, distance: hit.distance };
    return null;
  }

  return { group, blockers, update, pick, talk };
}
