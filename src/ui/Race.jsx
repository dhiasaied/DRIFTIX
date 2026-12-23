import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { game } from '../game/engine.js';
import { listen, pressItem, touch } from '../game/input.js';
import { sfx, startMusic, stopMusic, unlock } from '../lib/audio.js';
import { formatTime, ordinal } from '../lib/util.js';
import { reducedMotion } from '../lib/quality.js';
import { finishRace, togglePause } from '../store/flow.js';
import { useStore } from '../store/useStore.js';
import { SoundButton } from './Landing.jsx';
import { Button, ItemIcon, Pause, Unknown } from './icons.jsx';
import { PauseSheet, ResultSheet } from './Sheets.jsx';
import TrackPlan from './TrackPlan.jsx';

const DASH = 214; // length of the speedometer arc
const cupRound = (cup) => (cup ? `Race ${cup.round + 1} of 3` : null);

export default function Race() {
  const { paused, results, track, cup } = useStore();
  const hud = useRef();
  const [field, setField] = useState(game.karts);
  const [coarse] = useState(() => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);

  useEffect(() => listen(togglePause), []);
  useEffect(() => {
    unlock();
    startMusic();
    return stopMusic;
  }, []);

  // Leaving the tab pauses the race.
  useEffect(() => {
    const hide = () => document.hidden && !useStore.getState().paused && togglePause();
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  useEffect(
    () =>
      game.on((type, k, arg) => {
        if (type === 'reset') setField([...game.karts]);
        const me = k === game.player;
        if (type === 'count') return countdown(k);
        if (type === 'bump') return (me || arg === game.player) && Math.random() < 0.2 && sfx('bump');
        if (!me) return type === 'use' && arg === 'plane' && sfx('plane');
        const say = {
          level: () => sfx('level', k.level),
          mini: () => (sfx('boost'), toast(['', 'Mini-turbo', 'Super turbo', 'Mega turbo'][k.level], k.level)),
          rocket: () => (sfx('boost'), toast('Rocket start', 2)),
          pad: () => sfx('boost'),
          hop: () => sfx('hop'),
          wall: () => sfx('wall'),
          button: () => sfx('button'),
          crate: () => sfx('crate'),
          item: () => sfx('item'),
          use: () => sfx(arg === 'turbo' || arg === 'bubble' ? 'boost' : arg),
          spin: () => sfx('spin'),
          pop: () => sfx('pop'),
          warn: () => (sfx('warn'), toast('Paper plane behind you', 3)),
          lap: () => (sfx('lap'), toast(k.lap === game.laps ? 'Final lap' : `Lap ${k.lap}`, 1)),
          finish: () => {
            sfx('finish');
            countdown('Finish');
            setTimeout(() => useStore.getState().screen === 'race' && game.phase === 'done' && finishRace(), 2600);
          },
        };
        say[type]?.();
      }),
    [],
  );

  return (
    <div className="race" ref={hud}>
      <Hud field={field} track={track} label={cupRound(cup)} hidden={!!results} />
      <p className="count" id="count" role="status" />
      <p className="toast" id="toast" role="status" />
      {coarse && !results && !paused && <TouchPad />}
      {paused && <PauseSheet />}
      {results && <ResultSheet />}
    </div>
  );
}

function countdown(n) {
  const el = document.getElementById('count');
  if (!el) return;
  el.textContent = n === 0 ? 'Go!' : n;
  el.dataset.n = n;
  if (n === 0) sfx('go');
  else if (typeof n === 'number') sfx('count');
  gsap.killTweensOf(el);
  if (reducedMotion()) gsap.fromTo(el, { opacity: 1 }, { opacity: 0, duration: 0.2, delay: 0.7 });
  else
    gsap
      .timeline()
      .fromTo(el, { opacity: 1, scale: 2.4, rotation: -16 }, { scale: 1, rotation: -4, duration: 0.35, ease: 'back.out(2.2)' })
      .to(el, { opacity: 0, scale: 0.6, y: 0, duration: 0.25, ease: 'power2.in' }, typeof n === 'string' ? 1.6 : 0.68);
}

function toast(text, level) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.dataset.level = level;
  gsap.killTweensOf(el);
  gsap
    .timeline()
    .fromTo(el, { opacity: 0, y: 24, scale: 0.8, rotation: 3 }, { opacity: 1, y: 0, scale: 1, rotation: -2, duration: 0.25, ease: 'back.out(2)' })
    .to(el, { opacity: 0, y: -18, duration: 0.25 }, 1.1);
}

/** Writes straight to the DOM once per frame. React only draws the skeleton. */
function Hud({ field, track, label, hidden }) {
  const el = useRef({});
  const r = (name) => (node) => (el.current[name] = node);
  const [item, setItem] = useState(null);
  const L = game.track.length;

  useEffect(() => {
    let slow = 0;
    let shown = '';
    const set = (name, v) => {
      const n = el.current[name];
      if (n && n.textContent !== v) n.textContent = v;
    };
    const frame = () => {
      const k = game.player;
      const e = el.current;
      if (!k || !e.time) return;
      set('time', formatTime(k.finish ?? game.time));
      set('speed', String(Math.round(Math.abs(k.v) * 3.1)));
      e.arc.style.strokeDashoffset = DASH * (1 - Math.min(1, Math.abs(k.v) / 62));
      e.arc.style.stroke = k.boost > 0 ? '#ff4f8b' : '';
      e.charge.style.setProperty('--p', Math.min(1, k.charge / 2.3));
      e.charge.dataset.level = k.drift ? k.level : '';
      e.lines.style.opacity = k.boost > 0 ? 1 : 0;
      for (const o of game.karts) {
        const d = e[`dot${o.id}`];
        d?.setAttribute('transform', `translate(${o.pos.x.toFixed(1)} ${o.pos.z.toFixed(1)})`);
      }
      const now = k.rolling > 0 ? 'rolling' : k.item || '';
      if (now !== shown) setItem((shown = now) || null);
      if (++slow % 8) return;
      set('lap', String(Math.min(game.laps, Math.max(1, k.lap))));
      set('place', String(k.rank));
      set('suffix', ordinal(k.rank));
      set('buttons', String(k.buttons));
      set('points', `${Math.round(k.points).toLocaleString('en')}`);
      for (const o of game.karts) {
        const li = e[`row${o.id}`];
        if (li) li.style.transform = `translateY(${(o.rank - 1) * 100}%)`;
        const n = e[`num${o.id}`];
        if (n && n.textContent !== String(o.rank)) n.textContent = o.rank;
      }
    };
    gsap.ticker.add(frame);
    return () => gsap.ticker.remove(frame);
  }, [L]);

  const Icon = item === 'rolling' ? Unknown : ItemIcon[item];
  const solo = field.length === 1;
  return (
    <div className={`hud ${hidden ? 'is-hidden' : ''}`} aria-hidden={hidden}>
      <div className="speed-lines" ref={r('lines')} />
      <div className="hud-tl">
        <div className={`slot ${item ? 'full' : ''} ${item === 'rolling' ? 'rolling' : ''}`} aria-label={item ? `Item: ${item}` : 'No item'} role="img">
          {Icon && <Icon />}
        </div>
        <p className="chip"><Button width="20" height="20" /><b ref={r('buttons')}>0</b>/10<span className="sr"> buttons</span></p>
      </div>
      {!solo && (
        <ol className="order" style={{ '--n': field.length }} aria-label="Race order">
          {field.map((k) => (
            <li key={k.id} ref={r(`row${k.id}`)} className={k === game.player ? 'me' : ''}>
              <b ref={r(`num${k.id}`)}>{k.rank}</b><i style={{ background: k.color }} />{k.name}
            </li>
          ))}
        </ol>
      )}
      <div className="hud-tr">
        <div className="lapcard">
          {label && <em>{label}</em>}
          <p>Lap <b ref={r('lap')}>1</b>/{game.laps}</p>
          <strong ref={r('time')}>0:00.00</strong>
        </div>
        <button className="icon-btn" aria-label="Pause" onClick={togglePause}><Pause /></button>
        <SoundButton />
      </div>
      <div className="minimap">
        <TrackPlan id={track}>
          {[...field].reverse().map((k) => <circle key={k.id} ref={r(`dot${k.id}`)} r={k === game.player ? 13 : 9} fill={k.color} className={k === game.player ? 'dot me' : 'dot'} />)}
        </TrackPlan>
      </div>
      <div className="hud-br">
        <p className="points"><b ref={r('points')}>0</b> drift</p>
        <div className="speedo">
          <svg viewBox="0 0 120 100" aria-hidden="true">
            <path d="M22 88a48 48 0 1 1 76 0" className="arc-bg" />
            <path ref={r('arc')} d="M22 88a48 48 0 1 1 76 0" className="arc" strokeDasharray={DASH} strokeDashoffset={DASH} />
          </svg>
          <p><b ref={r('speed')}>0</b>km/h</p>
          <i className="charge" ref={r('charge')} />
        </div>
        {!solo && <p className="place"><b ref={r('place')}>8</b><span ref={r('suffix')}>th</span></p>}
      </div>
    </div>
  );
}

function TouchPad() {
  useEffect(() => {
    touch.active = true;
    return () => Object.assign(touch, { active: false, steer: 0, drift: false, brake: false });
  }, []);
  const pad = useRef();
  const steer = (e) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const b = pad.current.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1));
    touch.steer = Math.abs(x) < 0.12 ? 0 : Math.sign(x) * Math.min(1, Math.abs(x) * 1.5);
    pad.current.style.setProperty('--x', x);
  };
  const release = () => {
    touch.steer = 0;
    pad.current?.style.setProperty('--x', 0);
  };
  const hold = (name) => ({
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      touch[name] = true;
    },
    onPointerUp: () => (touch[name] = false),
    onPointerCancel: () => (touch[name] = false),
  });
  return (
    <div className="touch" onContextMenu={(e) => e.preventDefault()}>
      <div className="wheel" ref={pad} onPointerDown={steer} onPointerMove={steer} onPointerUp={release} onPointerCancel={release} role="img" aria-label="Slide to steer"><i /></div>
      <div className="pads">
        <button className="t-brake" {...hold('brake')}>Brake</button>
        <button className="t-item" onPointerDown={pressItem}>Item</button>
        <button className="t-drift" {...hold('drift')}>Drift</button>
      </div>
    </div>
  );
}
