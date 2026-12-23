import { clamp, damp, mod } from '../lib/util.js';
import { HALF } from './track.js';

export const TOP = 46;
const EDGE = HALF - 1.2;
const LEVELS = [0.6, 1.35, 2.3]; // seconds of charge for each spark colour
const BOOSTS = [0, 0.7, 1.25, 2];

export function spec(stats) {
  return {
    top: TOP * (0.955 + stats.speed * 0.015),
    accel: 15 + stats.accel * 3.2,
    charge: 0.76 + stats.drift * 0.08,
    grip: 1.34 + stats.drift * 0.05,
    weight: 0.6 + stats.weight * 0.13,
  };
}

export function boost(k, seconds, power = 1) {
  k.boost = Math.max(k.boost, seconds);
  k.boostPower = power;
  k.v = Math.max(k.v, k.spec.top * (0.9 + 0.2 * power));
}

export function spin(k, emit) {
  if (k.bubble > 0) {
    k.bubble = 0;
    emit('pop', k);
    return false;
  }
  if (k.spin > 0 || k.safe > 0) return false;
  k.spin = 1.15;
  k.safe = 2.8;
  k.boost = 0;
  k.drift = 0;
  k.charge = 0;
  const lost = Math.min(3, k.buttons);
  k.buttons -= lost;
  emit('spin', k);
  return true;
}

/** One fixed step for a kart, in track space. `c` is { steer, gas, brake, drift }. */
export function step(k, c, track, f, dt, emit) {
  track.sample(k.dist, f);
  const loop = track.loopAt(k.dist, 6);
  k.boost = Math.max(0, k.boost - dt);
  k.safe = Math.max(0, k.safe - dt);
  k.bubble = Math.max(0, k.bubble - dt);

  // Spun out: slide to a crawl and turn on the spot.
  if (k.spin > 0) {
    k.spin = Math.max(0, k.spin - dt);
    k.v = damp(k.v, loop ? 30 : 7, 3, dt);
    c = { steer: 0, gas: false, brake: false, drift: false };
  }

  // Speed.
  const top = k.spec.top * (1 + k.buttons * 0.006) * (k.boost > 0 ? 1.26 + 0.06 * k.boostPower : 1) * (k.pace || 1);
  if (k.boost > 0) k.v = damp(k.v, top, 5, dt);
  else if (c.gas) k.v += k.v < top ? k.spec.accel * (1.12 - k.v / top) * dt * 1.7 : (top - k.v) * 1.4 * dt;
  else k.v = damp(k.v, 0, 0.75, dt);
  if (c.brake) k.v = k.v > 0.5 ? k.v - 44 * dt : Math.max(-9, k.v - 12 * dt);
  if (loop) k.v = Math.max(k.v, 36); // the loop always carries you round

  // Drift: hop in, hold to charge, let go for the boost.
  const canDrift = k.v > 20 && !loop && k.spin <= 0;
  if (!k.drift && c.drift && !k.driftHeld && canDrift && Math.abs(c.steer) > 0.25) {
    k.drift = Math.sign(c.steer);
    k.charge = 0;
    k.level = 0;
    k.hop = 0.24;
    emit('hop', k);
  }
  k.driftHeld = c.drift;
  if (k.drift) {
    k.charge += dt * k.spec.charge * (1 + 0.35 * Math.max(0, c.steer * k.drift));
    const lv = LEVELS.filter((l) => k.charge > l).length;
    if (lv > k.level) {
      k.level = lv;
      emit('level', k);
    }
    k.points += k.v * dt * (1 + k.level * 0.5);
    if (!c.drift || !canDrift) {
      if (c.drift === false && k.level && k.spin <= 0) {
        boost(k, BOOSTS[k.level], k.level / 3);
        emit('mini', k);
      }
      k.drift = 0;
      k.charge = 0;
      k.level = 0;
    }
  }
  k.hop = Math.max(0, k.hop - dt);

  // Heading relative to the road.
  const grip = clamp(Math.abs(k.v) / 14, 0, 1) * Math.sign(k.v || 1);
  let yaw = c.steer * k.spec.grip * grip * (1 - clamp(k.v / 200, 0, 0.3));
  if (k.drift) yaw = (k.drift * 1.02 + c.steer * 0.86) * k.spec.grip;
  k.yaw = damp(k.yaw, yaw, k.drift ? 9 : 12, dt);
  const along = (k.v * Math.cos(k.th)) / (1 - clamp(f.k * k.d, -0.6, 0.6));
  const turn = f.k * along;
  k.th += (k.yaw - turn * (1 - k.assist)) * dt;
  // With hands off the wheel the kart settles along the road.
  if (Math.abs(c.steer) < 0.1 && !k.drift) k.th = damp(k.th, 0, 2.6, dt);
  if (loop) k.th = damp(k.th, 0, 5, dt);
  k.th = clamp(k.th, -1.15, 1.15);

  k.dist += along * dt;
  const side = k.v * Math.sin(k.th) - (k.drift ? k.drift * k.v * 0.1 : 0);
  k.d += side * dt;

  // Lattice rails.
  if (Math.abs(k.d) > EDGE) {
    const s = Math.sign(k.d);
    k.d = s * EDGE;
    if (side * s > 0) {
      const hit = clamp(Math.abs(side) / 24, 0, 1);
      if (hit > 0.12) {
        k.v *= 1 - hit * 0.42;
        emit('wall', k, hit);
        if (hit > 0.42) k.drift = 0;
      }
      k.th = -s * Math.min(0.16, Math.abs(k.th) * 0.35);
    }
  }

  k.s = mod(k.dist, track.length);
  k.lean = damp(k.lean, k.drift ? k.drift * (0.44 + 0.16 * c.steer * k.drift) : c.steer * 0.1, 9, dt);
  k.steer = damp(k.steer, c.steer, 12, dt);
  k.wheel += (k.v * dt) / 0.45;
}

/** Bumps between karts, heavier ones give way less. */
export function collide(karts, length, emit) {
  for (let i = 0; i < karts.length; i++)
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      let ds = mod(b.dist - a.dist, length);
      if (ds > length / 2) ds -= length;
      const dd = b.d - a.d;
      if (Math.abs(ds) > 3 || Math.abs(dd) > 1.9) continue;
      const wa = b.spec.weight / (a.spec.weight + b.spec.weight);
      const push = (1.9 - Math.abs(dd)) * (Math.sign(dd) || 1) * 0.35;
      a.d -= push * wa;
      b.d += push * (1 - wa);
      if (Math.abs(dd) < 1.1) {
        const back = ds > 0 ? a : b;
        const front = ds > 0 ? b : a;
        const gap = (3 - Math.abs(ds)) * 0.2;
        back.dist -= gap;
        front.dist += gap;
        if (back.v > front.v) {
          const dv = (back.v - front.v) * 0.5;
          back.v -= dv;
          front.v += dv * 0.8;
        }
      }
      emit('bump', a, b);
    }
}
