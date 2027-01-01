// The carousel: it turns slowly by itself, and for a few coins Alicja rides one of its horses.
import * as THREE from './lib/three.module.js';
import * as deco from './decor.js';
import { has } from './models.js';

export const PRICE = 1;
const RIDE = 24;                                   // seconds
const ORBIT = 1.95;                                // how far from the middle the horses are

// builds into `g`; returns what the walk needs, or null where the models did not arrive
export function createCarousel(g, x, z, moving) {
  if (!has('carousel')) return null;
  deco.place(g, 'carouselbase', 0, 0, 0);
  const spin = new THREE.Group(); spin.userData.live = true; g.add(spin);
  deco.place(spin, 'carousel', 0, 0, 0);
  const horses = Array.from({ length: 6 }, (_, i) => {
    const a = i / 6 * Math.PI * 2, h = deco.place(spin, 'horse' + i % 3, Math.cos(a) * ORBIT, 1.15, Math.sin(a) * ORBIT, 1, -a);
    return { h, a };
  });
  let turned = 0, last = 0, speed = .25, rider = null;
  moving.push(t => {
    const dt = Math.max(0, Math.min(.05, t - last)); last = t;
    if (rider) rider.left -= dt;
    speed += ((rider && rider.left > 2.5 ? .9 : .25) - speed) * (1 - Math.exp(-dt * 1.2));
    turned += speed * dt; spin.rotation.y = -turned;
    horses.forEach(({ h }, i) => h.position.y = 1.15 + Math.sin(turned * 5 + i * Math.PI) * .17);
  });

  return {
    x, z, r: 3.15,
    get riding() { return !!rider; },
    // onto the horse that is nearest to her
    mount(p) {
      const where = s => Math.hypot(x + Math.cos(s.a + turned) * ORBIT - p.x, z + Math.sin(s.a + turned) * ORBIT - p.z);
      rider = { horse: [...horses].sort((a, b) => where(a) - where(b))[0], left: RIDE };
    },
    leave() { rider = null; },
    // where she sits this frame; null once the ride is over
    seat() {
      if (!rider || rider.left <= 0) return null;
      const { h, a } = rider.horse, angle = a + turned, facing = -angle;
      // a little behind the middle of the horse, on the saddle
      return { x: x + Math.cos(angle) * ORBIT - Math.sin(facing) * .06, z: z + Math.sin(angle) * ORBIT - Math.cos(facing) * .06, y: h.position.y - .4, facing, left: rider.left };
    },
  };
}
