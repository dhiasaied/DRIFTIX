import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { useStore } from '../store/useStore.js';
import { reducedMotion } from '../lib/quality.js';
import { sfx } from '../lib/audio.js';
import { KartModel } from './Karts.jsx';

/** Drag state shared with the garage section of the landing page. */
export const turntable = { yaw: 0.9, vel: 0, held: false };

export default function Showroom({ track }) {
  const { kart, color, screen } = useStore();
  const root = useRef();
  const body = useRef();

  useEffect(() => {
    if (reducedMotion()) return;
    const tl = gsap.timeline();
    tl.fromTo(body.current.position, { y: 3.4 }, { y: 0, duration: 0.55, ease: 'bounce.out' });
    tl.fromTo(body.current.scale, { x: 0.7, y: 1.25, z: 0.7 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'elastic.out(1, .5)' }, 0.1);
    return () => tl.kill();
  }, [kart]);

  useFrame((_, dt) => {
    if (!turntable.held) {
      turntable.vel += ((reducedMotion() ? 0 : 0.35) - turntable.vel) * Math.min(1, dt * 2);
      turntable.yaw += turntable.vel * dt;
    }
    root.current.rotation.y = turntable.yaw;
  });

  const hop = (e) => {
    if (useStore.getState().screen !== 'landing') return;
    e.stopPropagation();
    sfx('hop');
    gsap.timeline().to(body.current.position, { y: 1.5, duration: 0.2, ease: 'power2.out' }).to(body.current.position, { y: 0, duration: 0.4, ease: 'bounce.out' });
  };

  return (
    <group ref={root} position={[track.garage.x, 2.3, track.garage.z]} visible={screen === 'landing'}>
      <group ref={body} onClick={hop}>
        <KartModel model={kart} color={color} />
      </group>
    </group>
  );
}
