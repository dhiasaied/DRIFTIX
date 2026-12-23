import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { game } from '../game/engine.js';
import { readInput } from '../game/input.js';
import { THEMES } from '../data/tracks.js';
import { TOP } from '../game/physics.js';
import { motor } from '../lib/audio.js';
import { tier } from '../lib/quality.js';
import { setAnisotropy } from '../lib/textures.js';
import { togglePause } from '../store/flow.js';
import { useStore } from '../store/useStore.js';
import { setPbr } from './materials.js';
import CameraRig from './CameraRig.jsx';
import Effects from './Effects.jsx';
import Karts from './Karts.jsx';
import Lights from './Lights.jsx';
import Pickups from './Pickups.jsx';
import Scenery, { Dust } from './Scenery.jsx';
import Showroom from './Showroom.jsx';
import Track from './Track.jsx';
import Workshop from './Workshop.jsx';

const Post = lazy(() => import('./Post.jsx'));

/** Advances the race before anything reads it. */
function Loop() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    game.control = () => readInput(togglePause);
    window.__r3f = get;
  }, [get]);
  useFrame((_, dt) => {
    const { paused, screen } = useStore.getState();
    if (!paused) game.update(Math.min(dt, 0.1));
    const driving = screen === 'race' && !paused && game.phase !== 'done';
    motor(driving ? game.player : null, TOP);
  }, -2);
  return null;
}

function Ready() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let live = true;
    const done = () => live && requestAnimationFrame(() => requestAnimationFrame(() => useStore.setState({ ready: true })));
    gl.compileAsync(scene, camera).then(done, done);
    return () => (live = false);
  }, [gl, scene, camera]);
  return null;
}

export default function Experience() {
  const trackId = useStore((s) => s.track);
  const quality = useStore((s) => s.quality);
  const q = tier(quality);
  const [scale, setScale] = useState(1);
  // The store switches the engine first, so this is always the matching track.
  const { track, pads } = useMemo(() => ({ track: game.track, pads: game.pads }), [trackId]);
  const theme = THEMES[track.def.theme];
  useMemo(() => {
    setAnisotropy(q.aniso);
    setPbr(q.post);
  }, [q]);

  return (
    <Canvas
      className="stage"
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={Math.min(window.devicePixelRatio || 1, q.dpr) * scale}
      camera={{ fov: 50, near: 0.5, far: 900, position: [0, 20, 60] }}
      gl={{ antialias: !q.post, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: theme.exposure }}
      eventSource={document.getElementById('root')}
      eventPrefix="client"
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setScale((v) => Math.max(0.6, v - 0.12))}
        onFallback={() => quality === 'high' && useStore.setState({ quality: 'medium' })}
      />
      <color attach="background" args={[theme.fog]} />
      <fog attach="fog" args={[theme.fog, theme.near, theme.far]} />
      <Loop />
      <CameraRig />
      <Lights theme={theme} shadow={q.shadow} pbr={q.post} />
      <Workshop theme={theme} />
      <Track track={track} pads={pads} />
      <Scenery track={track} crowd={q.crowd} />
      <Pickups key={track.def.id} track={track} />
      <Karts />
      <Showroom track={track} />
      <Effects />
      <Dust count={q.dust} />
      <Ready />
      {q.post && (
        <Suspense fallback={null}>
          <Post />
        </Suspense>
      )}
    </Canvas>
  );
}
