import { useMemo } from 'react';
import { buildTrack, outline } from '../game/track.js';
import { game } from '../game/engine.js';
import { trackById } from '../data/tracks.js';

export function planPath(id) {
  const t = (game.tracks[id] ||= buildTrack(trackById(id)));
  return `M${outline(t).map(([x, z]) => `${x.toFixed(1)} ${z.toFixed(1)}`).join('L')}Z`;
}

/** Ink drawing of a track, straight from the same data the 3D road uses. */
export default function TrackPlan({ id, children, title }) {
  const d = useMemo(() => planPath(id), [id]);
  const [x, z] = trackById(id).start;
  return (
    <svg className="plan" viewBox="-172 -132 344 246" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d={d} className="plan-ink" />
      <path d={d} className="plan-road" />
      <circle cx={x} cy={z} r="7" className="plan-start" />
      {children}
    </svg>
  );
}
