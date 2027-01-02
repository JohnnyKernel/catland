// The cat train: Alicja's kitten walks behind her, and every cat she walks up to joins the end,
// like in the snake game. The cats keep to the very path she took.
const GAP = .75, FIRST = 1.15;
const ease = (dt, k) => 1 - Math.exp(-dt * k);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createTail({ pet, strays, push, way, keep }) {
  const joined = [];                                 // in the order they came
  const line = () => [pet(), ...joined];
  let still = 0;

  // the point of her path that lies this far behind her
  function behind(trail, p, need) {
    let from = p;
    for (const point of trail) {
      const gap = Math.hypot(point.x - from.x, point.z - from.z);
      if (gap >= need && gap > 0) return { x: from.x + (point.x - from.x) / gap * need, z: from.z + (point.z - from.z) / gap * need };
      need -= gap; from = point;
    }
    // no path that long yet: they curl up in a ring behind her
    const a = need / 2.6, r = 2.4 + Math.max(0, need - 12) * .14;     // the ring opens out for a long train
    return { x: from.x + Math.sin(a) * r, z: from.z - 2.4 + Math.cos(a) * r };
  }

  function animate(c, i, v, sitting, dt, t) {
    const u = c.userData;
    u.walk = (u.walk ?? 0) + (Math.min(1, v / 1.4) - (u.walk ?? 0)) * ease(dt, 8);
    u.step = (u.step ?? i * 2) + Math.min(17, v * 6.5) * dt;          // the legs keep time with the ground
    u.sit = (u.sit ?? 0) + (sitting - (u.sit ?? 0)) * ease(dt, sitting ? 4 : 9);
    u.drink = (u.drink ?? 0) * (1 - ease(dt, 5));
    u.look = (1 - u.walk) * Math.sin(t * .55 + i * 1.7) * Math.sin(t * .23 + i) * .9;
    u.tick(t);
  }

  // returns the cat that has just joined, if any
  function update(dt, t, hero, pace, trail) {
    still = pace > .2 ? 0 : still + dt;
    let come = null;
    strays.forEach((c, i) => {
      if (joined.includes(c)) return;
      const p = c.position, near = Math.hypot(hero.x - p.x, hero.z - p.z);
      if (near < 1.1 && !come) { come = c; return; }
      if (c.userData.roams) return;                  // those by the river go about their own life
      if (near < 6) c.rotation.y += wrap(Math.atan2(hero.x - p.x, hero.z - p.z) - c.rotation.y) * ease(dt, 2.5);
      animate(c, i, 0, 1, dt, t);
    });
    if (come) { joined.push(come); come.userData.joined = true; if (come.userData.mark) come.userData.mark.visible = false; }

    line().forEach((c, i) => {
      const p = c.position, spot = behind(trail, hero, FIRST + i * GAP);
      keep(spot);
      const goal = way(p, spot), dx = goal.x - p.x, dz = goal.z - p.z, far = Math.hypot(dx, dz);
      const v = far < .06 ? 0 : Math.min(7.5, far * 6);
      if (v) { const k = Math.min(1, v * dt / far); p.x += dx * k; p.z += dz * k; }
      if (far > 1.5) push(p, .2);                    // one running to catch up goes round things
      // it looks where it goes; standing, at whoever is ahead of it
      const ahead = i ? line()[i - 1].position : hero;
      const face = v > .4 ? Math.atan2(dx, dz) : Math.atan2(ahead.x - p.x, ahead.z - p.z);
      c.rotation.y += wrap(face - c.rotation.y) * ease(dt, 10);
      animate(c, i, v, still > 2 + i * .15 && v < .15 ? 1 : 0, dt, t);
    });
    return come;
  }

  // after a jump across the map they are all there at once
  function settle(trail, hero) {
    line().forEach((c, i) => { const spot = behind(trail, hero, FIRST + i * GAP); keep(spot); c.position.set(spot.x, 0, spot.z); });
  }

  return { update, settle, line, get count() { return joined.length; }, total: strays.length };
}
