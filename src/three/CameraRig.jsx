import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game } from '../game/engine.js';
import { frame } from '../game/track.js';
import { SHOTS } from '../data/shots.js';
import { useStore } from '../store/useStore.js';
import { clamp, damp, lerp, smooth } from '../lib/util.js';
import { reducedMotion } from '../lib/quality.js';

/** Written by the landing page, read here every frame. */
export const view = { section: 0, px: 0, py: 0 };

const pose = () => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 50, sx: 0, sy: 0, live: false });
const Y = new THREE.Vector3(0, 1, 0);

export default function CameraRig() {
  const s = useMemo(() => ({ a: pose(), b: pose(), now: pose(), f: frame(), t: 0, shake: 0, cut: true, d: 0, dist: 0, loop: 0 }), []);
  const calm = useMemo(reducedMotion, []);

  useEffect(
    () =>
      game.on((type, k, power) => {
        if (type === 'reset') s.cut = true;
        if (calm || k !== game.player || !k) return;
        if (type === 'wall') s.shake = Math.max(s.shake, power * 0.7);
        if (type === 'spin') s.shake = 0.8;
        if (type === 'mini' || type === 'pad' || type === 'rocket') s.shake = Math.max(s.shake, 0.22);
      }),
    [s, calm],
  );

  useFrame(({ camera, size, pointer }, raw) => {
    const dt = Math.min(raw, 0.05);
    const wide = size.width / size.height > 1.05;
    const { now } = s;
    s.t += dt;

    if (useStore.getState().screen === 'landing') {
      const ctx = { track: game.track, game, t: calm ? 0 : s.t, wide };
      const i = clamp(Math.floor(view.section), 0, SHOTS.length - 1);
      const j = Math.min(i + 1, SHOTS.length - 1);
      // Rest on each shot, travel between them.
      const t = smooth(clamp((view.section - i - 0.22) / 0.62, 0, 1));
      SHOTS[i](s.a, ctx);
      SHOTS[j](s.b, ctx);
      const { a, b } = s;
      a.pos.lerp(b.pos, t);
      a.pos.y += Math.sin(t * Math.PI) * Math.min(46, a.pos.distanceTo(b.pos) * 0.2 + 8);
      a.look.lerp(b.look, t);
      if (!calm) {
        const reach = a.pos.distanceTo(a.look) * 0.035;
        a.pos.x += pointer.x * reach;
        a.pos.y += pointer.y * reach * 0.5;
      }
      const k = s.cut ? 1 : 1 - Math.exp(-9 * dt);
      now.pos.lerp(a.pos, k);
      now.look.lerp(a.look, k);
      now.up.lerp(Y, k);
      now.fov = lerp(now.fov, lerp(a.fov, b.fov, t) * (wide ? 1 : 1.12), k);
      now.sx = lerp(now.sx, lerp(a.sx, b.sx, t), k);
      now.sy = lerp(now.sy, lerp(a.sy, b.sy, t), k);
      s.cut = false;
    } else race(dt, wide);

    if (s.shake > 0.002) {
      now.pos.x += Math.sin(s.t * 71) * s.shake * 0.35;
      now.pos.y += Math.sin(s.t * 83) * s.shake * 0.35;
      s.shake = damp(s.shake, 0, 7, dt);
    }
    camera.position.copy(now.pos);
    camera.up.copy(now.up).normalize();
    camera.lookAt(now.look);
    camera.fov = now.fov;
    camera.setViewOffset(size.width, size.height, -now.sx * size.width, -now.sy * size.height, size.width, size.height);
  }, -1);

  function race(dt, wide) {
    const k = game.player;
    if (!k) return;
    const { now, f } = s;
    const { track } = game;
    now.sx = 0;
    now.sy = 0;
    const base = wide ? 58 : 74;

    if (game.phase === 'intro') {
      // Swing from the nose of the kart round to the chase position.
      const t = smooth(clamp(1 - game.clock / 2.8, 0, 1));
      const a = lerp(Math.PI * 0.86, 0, t);
      const r = lerp(6.5, 9.4, t);
      track.sample(k.dist, f);
      now.pos.copy(k.pos).addScaledVector(f.tan, -Math.cos(a) * r).addScaledVector(f.right, Math.sin(a) * r).addScaledVector(Y, lerp(1.6, 4.5, t));
      now.look.copy(k.pos).addScaledVector(f.tan, lerp(0, 7, t)).addScaledVector(Y, lerp(1, 1.6, t));
      now.up.copy(Y);
      now.fov = lerp(44, base, t);
      s.d = k.d;
      s.dist = k.dist;
      return;
    }

    if (game.phase === 'done') {
      const a = s.t * 0.45;
      now.pos.lerp(s.a.pos.copy(k.pos).add(s.a.look.set(Math.sin(a) * 9, 5.4, Math.cos(a) * 9)), 1 - Math.exp(-3 * dt));
      now.look.lerp(s.a.look.copy(k.pos).addScaledVector(k.up, 1.2), 1 - Math.exp(-10 * dt));
      now.up.lerp(Y, 0.05);
      now.fov = damp(now.fov, base - 8, 2, dt);
      now.sx = 0;
      return;
    }

    // Chase camera in track space, so it rides the loop behind the kart.
    const speed = clamp(k.v / 46, 0, 1.4);
    s.d = damp(s.d, k.d - k.th * 3.2 - k.lean * 2.1, 6, dt);
    // Inside the loop the road curls up, so the camera looks closer to the kart.
    s.loop = damp(s.loop, track.loopAt(k.dist, 10) ? 1 : 0, 5, dt);
    s.dist = k.dist - (wide ? 9.2 : 10.6) - speed * 0.9;
    s.cut = false;
    track.sample(s.dist, f);
    now.pos.copy(f.pos).addScaledVector(f.right, clamp(s.d, -6.6, 6.6)).addScaledVector(f.up, wide ? 4.5 : 5.4);
    now.up.copy(f.up);
    track.sample(k.dist + lerp(8, 0.5, s.loop), f);
    now.look.copy(f.pos).addScaledVector(f.right, lerp(k.d, 0, 0.25) + k.th * 4).addScaledVector(f.up, lerp(1.7, 2.2, s.loop));
    now.fov = damp(now.fov, base + speed * 7 + (k.boost > 0 && !calm ? 11 : 0), 5, dt);
  }

  return null;
}
