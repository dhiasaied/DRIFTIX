import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game } from '../game/engine.js';
import { frame } from '../game/track.js';
import { Builder, box, cut, cyl } from '../lib/builder.js';
import { C } from '../data/palette.js';
import { crateTex } from '../lib/textures.js';
import { paper, plain } from './materials.js';

const o = new THREE.Object3D();
const f = frame();
const basis = new THREE.Matrix4();
const back = new THREE.Vector3();

function sit(s, d, h, track) {
  track.sample(s, f);
  basis.makeBasis(f.right, f.up, back.copy(f.tan).negate());
  o.quaternion.setFromRotationMatrix(basis);
  o.position.copy(f.pos).addScaledVector(f.right, d).addScaledVector(f.up, h);
}

/** Shrinks to nothing when taken, pops back when it returns. */
const popIn = (gone) => (gone > 0 ? 0 : Math.min(1, -gone * 4));

const buttonGeo = () => {
  const b = new Builder();
  const lay = [Math.PI / 2, 0, 0];
  b.add(cyl(0.62, 0.62, 0.18, 22), C.yellow, { rot: lay });
  b.add(new THREE.TorusGeometry(0.55, 0.11, 8, 24), '#e0a024');
  for (const x of [-0.17, 0.17]) for (const y of [-0.17, 0.17]) b.add(cyl(0.085, 0.085, 0.2, 8), C.ink, { pos: [x, y, 0], rot: lay });
  return b.build();
};

const planeGeo = () => {
  const b = new Builder();
  for (const s of [-1, 1]) {
    b.add(cut([[0, -1.9], [s * 1.35, 1.3], [0, 1.5]], 0.04), C.cream, { rot: [Math.PI / 2, 0, s * -0.16] }, C.kraft);
    b.add(cut([[0, -1.9], [0, 1.4], [s * 0.16, 1.4]], 0.04), C.red, { pos: [0, 0.06, 0], rot: [Math.PI / 2, 0, 0] });
  }
  b.add(cut([[-1.9, 0], [1.4, 0], [1.1, -0.62]], 0.05), C.cream, { rot: [0, -Math.PI / 2, 0] }, C.kraft);
  return b.build();
};

const tapeGeo = () => {
  const b = new Builder();
  b.add(cut([[-1.6, -0.5], [-1.4, 0], [-1.65, 0.5], [1.6, 0.6], [1.4, 0.1], [1.65, -0.45]], 0.05), '#d9b36c', { pos: [0, 0.08, 0], rot: [-Math.PI / 2, 0, 0.5] });
  b.add(cut([[-1.6, -0.5], [-1.4, 0], [-1.65, 0.5], [1.6, 0.6], [1.4, 0.1], [1.65, -0.45]], 0.05), '#e8c884', { pos: [0, 0.13, 0], rot: [-Math.PI / 2, 0, -0.6] });
  b.add(new THREE.TorusGeometry(0.55, 0.22, 8, 20), C.kraftDark, { pos: [0.2, 0.62, 0], rot: [0.2, 0.5, 0] });
  b.add(new THREE.TorusGeometry(0.72, 0.1, 8, 20), '#e8c884', { pos: [0.2, 0.62, 0], rot: [0.2, 0.5, 0] });
  return b.build();
};

const hazardGeo = {
  tape: () => {
    const b = new Builder();
    b.add(new THREE.TorusGeometry(1.35, 0.5, 10, 32), C.kraftLight, { scale: [1, 1, 1.9] });
    b.add(cyl(1.02, 1.02, 1.9, 28, true), C.red, { rot: [Math.PI / 2, 0, 0] });
    b.add(new THREE.TorusGeometry(1.0, 0.07, 6, 28), C.cream, { pos: [0, 0, 0.95] });
    b.add(new THREE.TorusGeometry(1.0, 0.07, 6, 28), C.cream, { pos: [0, 0, -0.95] });
    return b.build();
  },
  spool: () => {
    const b = new Builder();
    const lay = [Math.PI / 2, 0, 0];
    for (const s of [-1, 1]) b.add(cyl(1.75, 1.75, 0.35, 24), C.kraft, { pos: [0, 0, s * 1.1], rot: lay });
    for (let i = 0; i < 8; i++) b.add(new THREE.TorusGeometry(1.15, 0.16, 6, 22), i % 2 ? C.red : '#c23325', { pos: [0, 0, -0.84 + i * 0.24] });
    b.add(cyl(1.12, 1.12, 2, 20), C.red, { rot: lay });
    for (const s of [-1, 1]) b.add(cyl(0.4, 0.4, 0.4, 14), C.ink, { pos: [0, 0, s * 1.12], rot: lay });
    return b.build();
  },
  marble: () => {
    const b = new Builder();
    b.add(new THREE.SphereGeometry(1.75, 28, 20), '#2f7fc4');
    for (const [c, a] of [[C.yellow, 0.3], [C.cream, 1.4], [C.red, 2.5]]) b.add(new THREE.TorusGeometry(1.63, 0.17, 8, 36), c, { rot: [a, a * 1.7, 0] });
    return b.build();
  },
};

export default function Pickups({ track }) {
  const crates = useRef();
  const coins = useRef();
  const tapes = useRef([]);
  const planes = useRef([]);
  const hazards = useRef([]);
  const geo = useMemo(() => ({ button: buttonGeo(), plane: planeGeo(), tape: tapeGeo() }), []);
  const hazard = useMemo(() => hazardGeo[track.def.hazard.kind](), [track]);

  useFrame(({ clock }) => {
    if (game.track !== track) return;
    const t = clock.elapsedTime;
    game.boxes.forEach((b, i) => {
      sit(b.s, b.d, 1.75 + Math.sin(t * 2.4 + i) * 0.18, track);
      o.rotateY(t * 1.1 + i);
      o.rotateX(0.35);
      o.scale.setScalar(popIn(b.gone) || 0.0001);
      o.updateMatrix();
      crates.current.setMatrixAt(i, o.matrix);
    });
    crates.current.instanceMatrix.needsUpdate = true;
    game.buttons.forEach((b, i) => {
      sit(b.s, b.d, 1.15, track);
      o.rotateY(t * 2.6 + i * 0.5);
      o.scale.setScalar(popIn(b.gone) || 0.0001);
      o.updateMatrix();
      coins.current.setMatrixAt(i, o.matrix);
    });
    coins.current.instanceMatrix.needsUpdate = true;
    o.scale.setScalar(1);

    tapes.current.forEach((m, i) => {
      if (!m) return;
      const p = game.tapes[i];
      if (!(m.visible = !!p)) return;
      sit(p.s, p.d, 0, track);
      m.position.copy(o.position);
      m.quaternion.copy(o.quaternion);
    });
    planes.current.forEach((m, i) => {
      if (!m) return;
      const p = game.planes[i];
      if (!(m.visible = !!p)) return;
      sit(p.s, p.d, 1.9 + Math.sin(t * 9) * 0.12, track);
      o.rotateZ(-p.roll);
      m.position.copy(o.position);
      m.quaternion.copy(o.quaternion);
    });
    hazards.current.forEach((m, i) => {
      const h = game.hazards[i];
      if (!m || !h) return;
      sit(h.s, h.d, 1.8, track);
      o.rotateZ(-h.x * 0.85);
      m.position.copy(o.position);
      m.quaternion.copy(o.quaternion);
    });
  });

  return (
    <group>
      <instancedMesh ref={crates} args={[undefined, undefined, game.boxes.length]} castShadow frustumCulled={false}>
        <boxGeometry args={[1.75, 1.75, 1.75]} />
        <meshStandardMaterial map={crateTex()} roughness={0.8} emissive="#6a3a10" emissiveIntensity={0.5} />
      </instancedMesh>
      <instancedMesh ref={coins} args={[geo.button, plain(), game.buttons.length]} castShadow frustumCulled={false} />
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={`t${i}`} ref={(el) => (tapes.current[i] = el)} geometry={geo.tape} material={paper()} castShadow visible={false} />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={`p${i}`} ref={(el) => (planes.current[i] = el)} geometry={geo.plane} material={paper()} castShadow visible={false} />
      ))}
      {track.def.hazard.at.map((at, i) => (
        <mesh key={at} ref={(el) => (hazards.current[i] = el)} geometry={hazard} material={track.def.hazard.kind === 'marble' ? plain() : paper()} castShadow />
      ))}
    </group>
  );
}
