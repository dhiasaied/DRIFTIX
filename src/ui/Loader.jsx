import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useStore } from '../store/useStore.js';

export default function Loader() {
  const ready = useStore((s) => s.ready);
  const [gone, setGone] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!ready) return;
    const t = gsap.to(ref.current, { yPercent: -105, duration: 0.8, ease: 'power3.inOut', delay: 0.15, onComplete: () => setGone(true) });
    return () => t.kill();
  }, [ready]);
  if (gone) return null;
  return (
    <div className="loader" ref={ref} role="status">
      <Wordmark />
      <p>Cutting out the track</p>
      <i className="loader-bar" />
    </div>
  );
}

const TILT = [-5, 3, -2, 5, -4, 2, 6];
export function Wordmark({ as: Tag = 'div', className = '' }) {
  return (
    <Tag className={`wordmark ${className}`} aria-label="DRIFTIX">
      {[...'DRIFTIX'].map((l, i) => (
        <span key={i} aria-hidden="true" style={{ '--r': `${TILT[i]}deg` }} data-c={i % 4}>{l}</span>
      ))}
    </Tag>
  );
}
