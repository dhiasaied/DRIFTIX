import * as THREE from 'three';
import { frame } from '../game/track.js';

/*
 * Landing-page camera positions, one per section. Each writes `pos`, `look`,
 * `fov`; `sx`/`sy` slide the picture sideways or up to leave room for the copy.
 */
const f = frame();
const v = new THREE.Vector3();
const on = (track, s, d, h, out) => {
  track.sample(s, f);
  return out.copy(f.pos).addScaledVector(f.right, d).addScaledVector(f.up, h);
};

export const SHOTS = [
  // Start line, looking down the straight.
  (o, { track, t }) => {
    on(track, -44 + Math.sin(t * 0.18) * 3, 2.5 * Math.sin(t * 0.13), 9.5, o.pos);
    on(track, 24, 0, 3.4, o.look);
    Object.assign(o, { fov: 48, sx: 0, sy: 0 });
  },
  // Showroom turntable.
  (o, { track, wide }) => {
    const { x, z } = track.garage;
    o.pos.set(x + 2, 6.4, z + (wide ? 15 : 16.5));
    o.look.set(x, 3.5, z);
    Object.assign(o, { fov: 38, sx: wide ? 0.17 : 0, sy: wide ? -0.02 : -0.21 });
  },
  // Whole table from above.
  (o, { t, wide }) => {
    o.pos.set(Math.sin(t * 0.08) * 26, wide ? 222 : 226, wide ? 168 : 205);
    o.look.set(0, 0, wide ? 10 : 0);
    Object.assign(o, { fov: wide ? 48 : 62, sx: 0, sy: wide ? -0.14 : -0.2 });
  },
  // Low chase of whoever leads.
  (o, { game, wide }) => {
    const k = game.karts[0];
    on(game.track, k.dist - 8.5, k.d + 3.4, 2.7, o.pos);
    on(game.track, k.dist + 3, k.d * 0.9, 1.3, o.look);
    Object.assign(o, { fov: 54, sx: wide ? -0.17 : 0, sy: wide ? 0 : -0.16, live: true });
  },
  // A row of crates.
  (o, { track, wide, game, t }) => {
    const s = game.boxes[0].s;
    on(track, s - (wide ? 14 : 19), Math.sin(t * 0.3) * 1.5, 3.4, o.pos);
    on(track, s + 6, 0, 1.6, o.look);
    Object.assign(o, { fov: 46, sx: 0, sy: wide ? -0.12 : -0.2 });
  },
  // Through the arch from the other side.
  (o, { track, t }) => {
    on(track, 27, -3 + Math.sin(t * 0.2), 2.6, o.pos);
    on(track, -14, 1.5, 5.4, o.look);
    Object.assign(o, { fov: 52, sx: 0, sy: 0 });
  },
];
