import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { game } from '../game/engine.js';
import { useStore } from '../store/useStore.js';
import { view } from './CameraRig.jsx';

const at = new THREE.Vector3();

export default function Lights({ theme, shadow, pbr }) {
  const sun = useRef();
  const target = useMemo(() => new THREE.Object3D(), []);
  const from = useMemo(() => new THREE.Vector3(...theme.sunFrom), [theme]);
  const reach = useRef(0);

  // The shadow box follows whatever the camera is looking at.
  useFrame(({ camera }) => {
    const race = useStore.getState().screen === 'race';
    const high = !race && view.section > 1.5 && view.section < 2.6;
    if (race && game.player) at.copy(game.player.pos).addScaledVector(game.player.fwd, 18);
    else if (high) at.set(0, 0, 0);
    else {
      camera.getWorldDirection(at);
      const d = Math.min(60, Math.max(16, camera.position.y / Math.max(0.12, -at.y)));
      at.multiplyScalar(d).add(camera.position).setY(0);
    }
    const r = high ? 190 : 52;
    // Snapping to whole texels keeps shadow edges from crawling.
    const texel = (r * 2) / shadow;
    at.set(Math.round(at.x / texel) * texel, Math.round(at.y / texel) * texel, Math.round(at.z / texel) * texel);
    target.position.copy(at);
    sun.current.position.copy(at).add(from);
    if (reach.current !== r) {
      reach.current = r;
      Object.assign(sun.current.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 5, far: 420 });
      sun.current.shadow.camera.updateProjectionMatrix();
    }
  });

  return (
    <>
      <primitive object={target} />
      <hemisphereLight args={[theme.sky, theme.ground, theme.ambient + (pbr ? 0 : theme.env)]} />
      <directionalLight
        key={shadow}
        ref={sun}
        target={target}
        color={theme.sun}
        intensity={theme.sunPower}
        castShadow
        shadow-mapSize={[shadow, shadow]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.12}
      />
      <Environment resolution={64} frames={1} environmentIntensity={theme.env}>
        <color attach="background" args={[theme.ground]} />
        <Lightformer intensity={4} color={theme.window[0]} position={[0, 5, -9]} scale={[8, 7, 1]} />
        <Lightformer intensity={1.6} color={theme.sun} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer intensity={0.8} color={theme.wall} position={[9, 3, 0]} rotation-y={-Math.PI / 2} scale={[14, 6, 1]} />
      </Environment>
    </>
  );
}
