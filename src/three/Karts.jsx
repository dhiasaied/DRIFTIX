import { useEffect, useMemo, useReducer, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game } from '../game/engine.js';
import { kartGeometry, wheelGeometry, WHEELS } from './kartModels.js';
import { paper } from './materials.js';
import { blobTex } from '../lib/textures.js';

const q = new THREE.Quaternion();
const e = new THREE.Euler();

export function KartModel({ model, color, wheelRefs }) {
  const body = useMemo(() => kartGeometry(model, color), [model, color]);
  return (
    <>
      <mesh geometry={body} material={paper()} castShadow receiveShadow />
      {WHEELS.map((p, i) => (
        <group key={i} position={p} ref={(el) => wheelRefs && (wheelRefs.current[i] = el)}>
          <mesh geometry={wheelGeometry()} material={paper()} castShadow />
        </group>
      ))}
    </>
  );
}

function Kart({ k }) {
  const root = useRef();
  const body = useRef();
  const wheels = useRef([]);
  const bubble = useRef();
  const squash = useRef(1);

  useFrame(({ camera }, dt) => {
    const g = root.current;
    // Rivals right in front of the lens step out of the picture.
    g.visible = !game.player || k === game.player || k.pos.distanceToSquared(camera.position) > 56;
    g.position.copy(k.pos);
    const twirl = k.spin > 0 ? (1 - k.spin / 1.15) * Math.PI * 4 : 0;
    q.setFromEuler(e.set(0, -(k.th + k.lean) - twirl, 0));
    g.quaternion.copy(k.quat).multiply(q);
    const b = body.current;
    const want = k.hop > 0 ? 1.12 : 1;
    squash.current += (want - squash.current) * Math.min(1, dt * 16);
    b.scale.set(2 - squash.current, squash.current, 2 - squash.current);
    b.rotation.z = k.lean * 0.16 + Math.sin(k.wheel * 1.7) * 0.008;
    b.rotation.x = k.boost > 0 ? 0.05 : 0;
    b.position.y = Math.abs(Math.sin(k.wheel * 0.9)) * 0.02;
    wheels.current.forEach((w, i) => {
      if (!w) return;
      if (i < 2) w.rotation.y = -k.steer * 0.42 + k.lean * 0.5;
      w.children[0].rotation.x = -k.wheel;
    });
    const s = bubble.current;
    s.visible = k.bubble > 0;
    if (s.visible) {
      s.scale.setScalar((k.bubble < 1.2 && Math.sin(k.bubble * 26) > 0 ? 0.94 : 1) * 2.35);
      s.rotation.y += dt;
    }
  });

  return (
    <group ref={root}>
      <group ref={body}>
        <KartModel model={k.model} color={k.color} wheelRefs={wheels} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05} scale={[3.3, 5, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={blobTex()} color="#1d0f04" transparent opacity={0.5} depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      <mesh ref={bubble} visible={false} position-y={1.1}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial color="#dff3ff" transparent opacity={0.3} roughness={0.08} metalness={0.1} flatShading depthWrite={false} />
      </mesh>
    </group>
  );
}

/** The field. Remounts when the engine sets up a new grid. */
export default function Karts() {
  const [version, bump] = useReducer((n) => n + 1, 0);
  useEffect(() => game.on((type) => type === 'reset' && bump()), []);
  return game.karts.map((k) => <Kart key={`${version}-${k.id}`} k={k} />);
}

