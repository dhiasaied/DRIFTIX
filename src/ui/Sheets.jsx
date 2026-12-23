import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { formatTime, ordinal } from '../lib/util.js';
import { reducedMotion } from '../lib/quality.js';
import { nextRound, restart, startRace, toGarage, togglePause } from '../store/flow.js';
import { useStore } from '../store/useStore.js';
import { trackById } from '../data/tracks.js';

function Sheet({ label, children, className = '' }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.querySelector('.btn')?.focus({ preventScroll: true });
    if (!reducedMotion()) gsap.from(el, { y: -120, rotation: -7, opacity: 0, duration: 0.55, ease: 'back.out(1.5)' });
    // Keep Tab inside the sheet while it is open.
    const trap = (e) => {
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll('button')];
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? f[f.length - 1] : f[0]).focus();
      }
    };
    el.addEventListener('keydown', trap);
    return () => el.removeEventListener('keydown', trap);
  }, []);
  return (
    <div className="sheet-wrap">
      <div className={`card taped sheet ${className}`} ref={ref} role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>
  );
}

export function PauseSheet() {
  return (
    <Sheet label="Paused">
      <h2>Paused</h2>
      <div className="stack">
        <button className="btn" onClick={togglePause}>Keep racing</button>
        <button className="btn ghost" onClick={restart}>Restart race</button>
        <button className="btn ghost" onClick={toGarage}>Back to the garage</button>
      </div>
    </Sheet>
  );
}

const HEAD = { 1: 'You won!', 2: 'So close', 3: 'On the podium' };

export function ResultSheet() {
  const { results, mode, cup, track } = useStore();
  const { table, me, record, standings, rank } = results;
  const last = cup?.round === 2;
  const list = standings || table;
  const cupRank = standings ? standings.findIndex((r) => r.you) + 1 : 0;
  const title = mode === 'trial' ? (record.race ? 'New best time' : 'Time is in') : last ? (cupRank === 1 ? 'The cup is yours!' : `${cupRank}${ordinal(cupRank)} in the cup`) : HEAD[rank] || `${rank}${ordinal(rank)} place`;

  return (
    <Sheet label="Results" className="results">
      <h2>{title}</h2>
      <p className="kart-line">{trackById(track).name}{cup && `, race ${cup.round + 1} of 3`}</p>
      <dl className="totals">
        <div><dt>Time</dt><dd>{formatTime(me.time)}</dd>{record.race && <em>Best</em>}</div>
        <div><dt>Fastest lap</dt><dd>{formatTime(me.best)}</dd>{record.lap && <em>Best</em>}</div>
        <div><dt>Drift points</dt><dd>{me.points.toLocaleString('en')}</dd></div>
      </dl>
      {list.length > 1 && (
        <ol className="table">
          {list.map((r, i) => (
            <li key={r.name} className={r.you ? 'me' : ''}>
              <b>{i + 1}</b><i style={{ background: r.color }} />{r.name}<span>{standings ? `${r.total} pts` : formatTime(r.time)}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="stack row">
        {cup && !last ? <button className="btn" onClick={nextRound}>Next race</button> : <button className="btn" onClick={() => (cup ? startRace('cup') : restart())}>{cup ? 'New cup' : 'Race again'}</button>}
        <button className="btn ghost" onClick={toGarage}>Back to the garage</button>
      </div>
    </Sheet>
  );
}
