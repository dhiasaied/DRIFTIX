import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { frame, HALF } from '../game/track.js';
import { Builder, box, cut, cyl } from '../lib/builder.js';
import { C, FOAM } from '../data/palette.js';
import { rng } from '../lib/util.js';
import { bulb, paper } from './materials.js';
import { stands } from './Track.jsx';
import { blobTex } from '../lib/textures.js';

const GREENS = ['#4f8f3a', '#3c7a35', '#6aa043', '#2f6d47'];

function blob(r, n, rough, rand, squash = 1) {
  const pts = [];
  const ph = rand() * 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = r * (1 + rough * Math.sin(a * 5 + ph) + rough * 0.5 * Math.sin(a * 9 + ph * 2));
    pts.push([Math.cos(a) * k, Math.sin(a) * k * squash]);
  }
  return pts;
}
const grow = (pts, k) => pts.map(([x, y]) => [x + Math.sign(x) * k, y + Math.sign(y) * k * 0.9]);

/** Flat cardboard tree: painted face on a cream cut-out, on a slotted trunk. */
function tree(b, x, z, r, tall) {
  const h = tall * (0.8 + r() * 0.45);
  const crown = blob(h * 0.33, 22, 0.075, r, 0.92);
  const g = GREENS[Math.floor(r() * GREENS.length)];
  b.group({ pos: [x, 0, z], rot: [0, r() * Math.PI, 0] }, () => {
    const trunk = [[-0.5, 0], [0.5, 0], [0.34, h * 0.5], [h * 0.12, h * 0.7], [0, h * 0.58], [-h * 0.12, h * 0.7], [-0.34, h * 0.5]];
    b.add(cut(trunk, 0.36), C.kraftDark, {}, C.kraftLight);
    b.add(cut(trunk, 0.36), C.kraftDark, { rot: [0, Math.PI / 2, 0], scale: [1, 0.72, 1] }, C.kraftLight);
    b.add(cut(grow(crown, 0.34), 0.26), C.cream, { pos: [0, h * 0.68, 0] }, C.kraftLight);
    b.add(cut(crown, 0.5), g, { pos: [0, h * 0.68, 0] }, C.kraftLight);
    if (r() > 0.4) {
      b.add(cut(crown, 0.4), g, { pos: [0, h * 0.62, 0], rot: [0, Math.PI / 2, 0], scale: 0.82 }, C.kraftLight);
    }
    b.add(cyl(1.5, 1.7, 0.3, 12), C.kraft, { pos: [0, 0.15, 0] });
  });
}

function bush(b, x, z, r) {
  const p = blob(1.8 + r() * 1.2, 16, 0.1, r, 0.8);
  for (const a of [0, Math.PI / 2])
    b.add(cut(p, 0.4), GREENS[Math.floor(r() * 4)], { pos: [x, 1.2, z], rot: [0, a + 0.4, 0] }, C.kraftLight);
}

function house(b, x, z, rot, r, lit) {
  const c = [C.cream, C.kraftLight, C.kraft][Math.floor(r() * 3)];
  const roof = [C.red, C.blue, C.teal, C.orange][Math.floor(r() * 4)];
  const pane = lit ? '#ffcf70' : '#4a3524';
  const w = 11;
  const h = 9;
  b.group({ pos: [x, 0, z], rot: [0, rot, 0] }, () => {
    const end = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + 6], [-w / 2, h]];
    const win = (a, y) => [[a - 1.2, y], [a + 1.2, y], [a + 1.2, y + 2.8], [a - 1.2, y + 2.8]];
    for (const s of [-1, 1]) b.add(cut(end, 0.4, [win(-2.6, 4.6), win(2.6, 4.6), win(0, 9)]), c, { pos: [0, 0, s * 7] }, C.kraftDark);
    for (const s of [-1, 1]) b.add(box(0.4, h, 14), c, { pos: [s * (w / 2 - 0.2), h / 2, 0] });
    b.add(box(w - 1, h + 1, 13.4), pane, { pos: [0, h / 2, 0] });
    for (const s of [-1, 1]) b.add(box(9, 0.4, 16.4), roof, { pos: [s * 3.05, h + 3.1, 0], rot: [0, 0, -s * 0.83] });
    b.add(box(2.4, 4.4, 0.3), C.kraftDark, { pos: [0, 2.2, 7.25] });
    b.add(box(1.8, 5, 1.8), C.kraft, { pos: [3, h + 5, -3] });
    b.add(box(0.3, 0.5, 14.4), C.cream, { pos: [0, h + 6.2, 0] });
  });
}

function shoeboxes(b, x, z, rot, r) {
  const n = 1 + Math.floor(r() * 4);
  let y = 0;
  b.group({ pos: [x, 0, z], rot: [0, rot, 0] }, () => {
    for (let i = 0; i < n; i++) {
      const w = 15 - i * 0.8 + r() * 2;
      const d = 10 + r() * 1.5;
      const h = 5.4 + r() * 1.6;
      const lid = [C.red, C.blue, C.cream, C.orange, C.teal][Math.floor(r() * 5)];
      const base = r() > 0.4 ? C.kraft : C.kraftLight;
      b.group({ pos: [(r() - 0.5) * 2, y, (r() - 0.5) * 1.5], rot: [0, (r() - 0.5) * 0.3, 0] }, () => {
        b.add(box(w, h, d), base, { pos: [0, h / 2, 0] });
        b.add(box(w + 0.7, 1.9, d + 0.7), lid, { pos: [0, h - 0.5, 0] });
        for (const s of [-1, 1]) {
          b.add(box(4.4, 2.2, 0.1), C.cream, { pos: [w * 0.22, h * 0.36, s * (d / 2 + 0.05)] });
          for (let k = 0; k < 3; k++) b.add(box(3.2 - k * 0.7, 0.26, 0.14), C.ink, { pos: [w * 0.22 - k * 0.3, h * 0.36 + 0.6 - k * 0.6, s * (d / 2 + 0.07)] });
        }
      });
      y += h + 0.4;
    }
  });
}

function build(track, lit) {
  const { def } = track;
  const r = rng(def.seed * 13);
  const b = new Builder();
  const used = [{ x: track.garage.x, z: track.garage.z, r: 22 }];
  const spot = (size, clearance, x0 = 158, z0 = 122) => {
    for (let i = 0; i < 90; i++) {
      const x = (r() * 2 - 1) * x0;
      const z = (r() * 2 - 1) * z0;
      if (track.distance(x, z) < HALF + clearance + size) continue;
      if (used.some((u) => Math.hypot(u.x - x, u.z - z) < u.r + size)) continue;
      used.push({ x, z, r: size });
      return [x, z];
    }
    return null;
  };
  const near = (x, z) => {
    let best = 0;
    let d = Infinity;
    for (let i = 0; i < track.N; i += 6) {
      const q = Math.hypot(track.pos[i].x - x, track.pos[i].z - z);
      if (q < d) [d, best] = [q, i];
    }
    return Math.atan2(track.tan[best].x, track.tan[best].z);
  };
  for (let i = 0; i < def.props.houses; i++) {
    const p = spot(10, 5);
    if (p) house(b, ...p, near(...p) + Math.PI / 2, r, lit);
  }
  for (let i = 0; i < def.props.stacks; i++) {
    const p = spot(8.6, 4.5);
    if (p) shoeboxes(b, ...p, near(...p) + Math.PI / 2, r);
  }
  for (let i = 0; i < def.props.trees; i++) {
    const p = spot(3.6, 4.5);
    if (p) tree(b, ...p, r, 13);
  }
  for (let i = 0; i < 30; i++) {
    const p = spot(2.4, 4.2);
    if (p) bush(b, ...p, r);
  }

  // Tape roll the showroom kart stands on.
  const { x, z } = track.garage;
  b.add(cyl(5.2, 5.2, 2.2, 48), C.kraft, { pos: [x, 1.1, z] });
  b.add(cyl(5.24, 5.24, 0.5, 48, true), C.red, { pos: [x, 1.1, z] });
  b.add(cyl(4.7, 4.7, 0.1, 48), C.kraftLight, { pos: [x, 2.24, z] });
  for (const q of [3.9, 3.1]) b.add(new THREE.TorusGeometry(q, 0.05, 4, 48), C.kraftDark, { pos: [x, 2.3, z], rot: [Math.PI / 2, 0, 0] });

  // Bulbs on straws light the night track.
  const bulbs = [];
  if (lit) {
    const f = frame();
    for (let s = 6; s < track.length; s += 17) {
      track.sample(s, f);
      if (track.loopAt(s, 8)) continue;
      const side = Math.round(s / 17) % 2 ? 1 : -1;
      const p = f.pos.clone().addScaledVector(f.right, side * (HALF + 0.75));
      if (track.distance(p.x, p.z, Math.round(s / track.ds), 24) < HALF + 1) continue;
      b.add(cyl(0.1, 0.1, 5, 6), C.cream, { pos: [p.x, p.y + 1.9, p.z] });
      bulbs.push(p.setY(p.y + 4.6));
    }
  }
  return { geo: b.build(), bulbs };
}

function Crowd({ track, count }) {
  const ref = useRef();
  const geo = useMemo(() => {
    const b = new Builder();
    b.add(cyl(0.5, 0.56, 1.5, 10), '#ffffff', { pos: [0, 0.75, 0] });
    b.add(new THREE.SphereGeometry(0.55, 10, 8), '#e2b27c', { pos: [0, 1.8, 0] });
    b.add(new THREE.SphereGeometry(0.6, 10, 5, 0, 7, 0, 1.5), '#ffffff', { pos: [0, 1.88, 0] });
    return b.build();
  }, []);
  const seats = useMemo(() => {
    const r = rng(3);
    const f = frame();
    const side = stands(track);
    return Array.from({ length: count }, (_, i) => {
      track.sample((r() - 0.5) * 116, f);
      const row = 1 + (i % 2);
      const p = f.pos.clone().addScaledVector(f.right, side * (HALF + 2.5 + row * 2.7));
      return { x: p.x, z: p.z, y: 2 + row * 1.5, ph: r() * 6, rot: Math.atan2(-f.right.x * side, -f.right.z * side), color: FOAM[i % 6] };
    });
  }, [track, count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    seats.forEach((s, i) => {
      o.position.set(s.x, s.y + Math.max(0, Math.sin(t * 5 + s.ph)) * 0.55, s.z);
      o.rotation.set(0, s.rot, Math.sin(t * 3 + s.ph) * 0.13);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  const colors = useMemo(() => {
    const c = new THREE.Color();
    return new Float32Array(seats.flatMap((s) => c.set(s.color).toArray()));
  }, [seats]);
  return (
    <instancedMesh key={count + track.def.id} ref={ref} args={[geo, paper(), count]} frustumCulled={false} castShadow>
      <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
    </instancedMesh>
  );
}

function Bulbs({ points }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(points);
    return g;
  }, [points]);
  const o = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), bulb(), points.length);
    const x = new THREE.Matrix4();
    points.forEach((p, i) => m.setMatrixAt(i, x.makeTranslation(p.x, p.y, p.z)));
    m.computeBoundingSphere();
    return m;
  }, [points]);
  return (
    <>
      <primitive object={o} />
      <points geometry={geo}>
        <pointsMaterial map={blobTex()} color="#ffb454" size={9} transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

export function Dust({ count }) {
  const ref = useRef();
  const geo = useMemo(() => {
    const r = rng(8);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: count * 3 }, () => (r() - 0.5) * 70), 3));
    return g;
  }, [count]);
  useFrame(({ camera, clock }) => {
    // The cloud snaps to a grid around the camera, so it is always in view.
    const g = 35;
    ref.current.position.set(Math.round(camera.position.x / g) * g, Math.max(18, camera.position.y), Math.round(camera.position.z / g) * g);
    ref.current.rotation.y = clock.elapsedTime * 0.012;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial map={blobTex()} color="#ffe2b0" size={0.42} transparent opacity={0.6} depthWrite={false} />
    </points>
  );
}

export default function Scenery({ track, crowd }) {
  const lit = track.def.theme === 'night';
  const { geo, bulbs } = useMemo(() => build(track, lit), [track, lit]);
  return (
    <group>
      <mesh geometry={geo} material={paper()} castShadow receiveShadow />
      {bulbs.length > 0 && <Bulbs points={bulbs} />}
      <Crowd track={track} count={crowd} />
    </group>
  );
}
