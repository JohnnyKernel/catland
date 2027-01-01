// How the cats keep her company. Each has a mind of its own: it follows a little to one side, dawdles,
// overtakes, sits down, wanders off a few steps or chases its tail. They move on curves and never snap.
const rand = (a, b) => a + Math.random() * (b - a);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (dt, k) => 1 - Math.exp(-dt * k);

export function createHerd(cats, push, way = (p, to) => to, shore = () => null) {
  const minds = cats().map((_, i) => ({
    v: 0, heading: 0, mode: 'sit', until: rand(.5, 2), going: false, wait: rand(.1, .9), moved: 0,
    spot: { x: 0, z: 0 }, side: rand(0, 6), drift: rand(.25, .5), gap: 1.15 + i * .95 + rand(-.2, .3),
    quick: rand(.85, 1.15), whim: rand(3, 9), glance: rand(0, 6),
  }));

  // the point of her path that lies this far behind her, moved sideways
  function behind(trail, p, need, aside) {
    let from = p;
    for (const point of trail) {
      const gap = Math.hypot(point.x - from.x, point.z - from.z);
      if (gap >= need && gap > 0) {
        const dx = (point.x - from.x) / gap, dz = (point.z - from.z) / gap;
        return { x: from.x + dx * need - dz * aside, z: from.z + dz * need + dx * aside };
      }
      need -= gap; from = point;
    }
    return { x: from.x + aside, z: from.z + need * .5 };
  }

  // something to do while she stands still
  function choose(m, hero, calm, p) {
    const water = !calm && Math.random() < .45 && shore(hero, p);      // by the river one of them goes to drink
    if (water) { m.mode = 'drink'; m.until = rand(6, 10); m.spot = water; return; }
    const roll = Math.random(), a = calm ? rand(.5, 2.6) : rand(0, 6.283), r = rand(1.2, calm ? 2.2 : 3.2);
    const spot = { x: hero.x + Math.cos(a) * r, z: hero.z + Math.sin(a) * r };
    if (roll < .42) { m.mode = 'sit'; m.until = rand(3, 8); }
    else if (roll < .88 || calm) { m.mode = 'stroll'; m.until = rand(2.5, 5); m.spot = spot; }
    else { m.mode = 'spin'; m.until = rand(1, 2); }
  }

  function update(dt, t, hero, pace, trail, calm) {
    const list = cats();
    list.forEach((c, i) => {
      const m = minds[i], p = c.position, u = c.userData;
      m.moved = pace > .2 ? m.moved + dt : 0;
      let target = null, top = 0;
      if (m.moved > m.wait) {                              // she is off; after a moment this one notices
        if (m.mode === 'sit' || m.mode === 'stroll' || m.mode === 'spin' || m.mode === 'drink') { m.mode = 'follow'; m.whim = rand(3, 9); }
        if ((m.whim -= dt) <= 0) {
          if (m.mode !== 'follow') { m.mode = 'follow'; m.whim = rand(4, 11); }
          else if (Math.random() < .5 && !calm) { m.mode = 'ahead'; m.whim = rand(1.2, 2.6); }
          else { m.mode = 'look'; m.whim = rand(.6, 1.6); }
        }
        if (m.mode === 'ahead') {
          const a = trail[0], b = trail[Math.min(6, trail.length - 1)];
          const d = a && b ? Math.hypot(a.x - b.x, a.z - b.z) || 1 : 1;
          const fx = a && b ? (a.x - b.x) / d : 0, fz = a && b ? (a.z - b.z) / d : 1, s = Math.sin(m.side) > 0 ? 1 : -1;
          target = { x: hero.x + fx * 2 - fz * s * 1.1, z: hero.z + fz * 2 + fx * s * 1.1 }; top = 6.4;
        } else if (m.mode === 'follow' || Math.hypot(hero.x - p.x, hero.z - p.z) > 4.5) {
          const aside = Math.sin(t * m.drift + m.side) * .8 + Math.sin(t * m.drift * 2.7 + i) * .25;
          target = behind(trail, hero, m.gap + Math.sin(t * m.drift * 1.3 + i * 2) * .35, aside); top = 5.8 * m.quick;
        }
      } else {
        if (m.mode === 'follow' || m.mode === 'ahead' || m.mode === 'look') { m.mode = 'stroll'; m.spot = behind(trail, hero, m.gap, Math.sin(m.side) * .9); m.until = rand(1.5, 3); }
        const away = Math.hypot(hero.x - p.x, hero.z - p.z);
        if ((m.until -= dt) <= 0) choose(m, hero, calm, p);
        if (away > 4 && m.mode !== 'stroll' && (m.mode !== 'drink' || away > 11)) { m.mode = 'stroll'; m.until = rand(2, 4); const a = rand(0, 6.283); m.spot = { x: hero.x + Math.cos(a) * 1.8, z: hero.z + Math.sin(a) * 1.8 }; }
        if (m.mode === 'stroll') { target = m.spot; top = (away > 3.5 ? 4 : 1.6) * m.quick; }      // left far behind, it hurries
        if (m.mode === 'drink') { target = m.spot; top = 2.4 * m.quick; }
      }
      // at the water's edge: turn to the river and lap
      const lapping = m.mode === 'drink' && m.moved <= m.wait && Math.hypot(m.spot.x - p.x, m.spot.z - p.z) < .6;
      if (lapping) { target = null; m.going = false; m.heading += wrap(Math.atan2(p.x, p.z) - m.heading) * ease(dt, 5); }
      u.drink = (u.drink ?? 0) + ((lapping ? 1 : 0) - (u.drink ?? 0)) * ease(dt, 4);
      if (target) target = way(p, target);

      let want = 0;
      if (target) {
        const dx = target.x - p.x, dz = target.z - p.z, far = Math.hypot(dx, dz);
        if (far < .2) m.going = false; else if (far > .55) m.going = true;    // no fidgeting on the spot
        if (m.going) {
          const turn = wrap(Math.atan2(dx, dz) - m.heading);
          m.heading += Math.max(-7 * dt, Math.min(7 * dt, turn * ease(dt, 9)));      // a curve, not a jerk
          want = Math.min(top, .35 + far * 2.1) * Math.max(.12, Math.cos(turn));
        }
      } else if (m.mode === 'spin') { m.heading += dt * 5; want = .9; }
      else if (m.mode === 'sit' || m.mode === 'look') m.heading += wrap(Math.atan2(hero.x - p.x, hero.z - p.z) - m.heading) * ease(dt, 2.5);
      m.v += (want - m.v) * ease(dt, want > m.v ? 3.5 : 6);
      p.x += Math.sin(m.heading) * m.v * dt; p.z += Math.cos(m.heading) * m.v * dt;

      // nobody walks through anybody
      for (const [other, room] of [[hero, .7], ...list.map(o => [o.position, o === c ? 0 : .9])]) {
        const dx = p.x - other.x, dz = p.z - other.z, d = Math.hypot(dx, dz);
        if (room && d < room && d > .001) { const k = (room - d) / d * ease(dt, 8); p.x += dx * k; p.z += dz * k; }
      }
      push(p, .25);

      const lean = wrap(m.heading - c.rotation.y);
      c.rotation.y += lean * ease(dt, 10);
      u.walk += (Math.min(1, m.v / 1.4) - u.walk) * ease(dt, 8);
      u.step = (u.step ?? i * 2) + Math.min(17, m.v * 6.5) * dt;        // the legs keep time with the ground
      const sitting = m.mode === 'sit' && m.v < .15 && m.moved <= m.wait ? 1 : 0;
      u.sit = (u.sit ?? 0) + (sitting - (u.sit ?? 0)) * ease(dt, sitting ? 4 : 9);
      u.look = (1 - u.walk) * Math.sin(t * .55 + m.glance) * Math.sin(t * .23 + i) * .9;
      u.tick(t);
    });
  }

  // after a jump across the map
  const settle = () => minds.forEach(m => { m.v = 0; m.going = false; m.mode = 'sit'; m.until = rand(.6, 2); });
  return { update, settle };
}
