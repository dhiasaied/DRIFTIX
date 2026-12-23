import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { KARTS, PAINTS } from '../data/karts.js';
import { ITEMS } from '../data/items.js';
import { TRACKS } from '../data/tracks.js';
import { reducedMotion } from '../lib/quality.js';
import { sfx } from '../lib/audio.js';
import { formatTime } from '../lib/util.js';
import { startRace } from '../store/flow.js';
import { useStore } from '../store/useStore.js';
import { view } from '../three/CameraRig.jsx';
import { turntable } from '../three/Showroom.jsx';
import { ItemIcon, Left, Right, SoundOff, SoundOn } from './icons.jsx';
import { Wordmark } from './Loader.jsx';
import TrackPlan from './TrackPlan.jsx';

gsap.registerPlugin(ScrollTrigger);

const NAV = [['garage', 'Garage'], ['tracks', 'Tracks'], ['drift', 'Drift'], ['items', 'Items']];
let lenis = null;

function go(e, id) {
  e.preventDefault();
  const el = document.getElementById(id);
  lenis ? lenis.scrollTo(el, { duration: 1.4 }) : el.scrollIntoView();
  el.focus({ preventScroll: true });
}

export function SoundButton() {
  const { sound, set } = useStore();
  return (
    <button className="icon-btn" aria-pressed={sound} aria-label="Sound" onClick={() => set({ sound: !sound })}>
      {sound ? <SoundOn /> : <SoundOff />}
    </button>
  );
}

export default function Landing() {
  const root = useRef();

  useEffect(() => {
    const still = reducedMotion();
    window.scrollTo(0, 0);
    view.section = 0;
    const sections = [...root.current.querySelectorAll('section')];

    // Section index with a fraction: this is what the 3D camera follows.
    const track = () => {
      const y = window.scrollY;
      const tops = sections.map((s) => s.offsetTop);
      let i = tops.findLastIndex((t) => y >= t - 1);
      if (i < 0) i = 0;
      const next = tops[i + 1];
      view.section = next === undefined ? i : i + (y - tops[i]) / (next - tops[i]);
    };
    let tick;
    if (!still) {
      lenis = new Lenis({ lerp: 0.1 });
      lenis.on('scroll', ScrollTrigger.update);
      tick = (t) => lenis?.raf(t * 1000);
      gsap.ticker.add(tick);
    }
    addEventListener('scroll', track, { passive: true });
    addEventListener('resize', track);

    const ctx = gsap.context(() => {
      if (still) return;
      gsap.from('.hero .wordmark span', { y: -90, rotation: 40, opacity: 0, duration: 0.8, ease: 'back.out(1.7)', stagger: 0.06, delay: 0.7 });
      gsap.from('.hero-copy > *:not(.wordmark)', { y: 30, opacity: 0, duration: 0.6, stagger: 0.1, delay: 1.2 });
      sections.slice(1).forEach((s) => {
        gsap.from(s.querySelectorAll('[data-in]'), {
          y: 70, rotation: (i) => (i % 2 ? 4 : -4), opacity: 0, duration: 0.7, ease: 'back.out(1.4)', stagger: 0.08,
          scrollTrigger: { trigger: s, start: 'top 55%', toggleActions: 'play none none reverse' },
        });
      });
    }, root);

    return () => {
      ctx.revert();
      removeEventListener('scroll', track);
      removeEventListener('resize', track);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  return (
    <div className="landing" ref={root}>
      <header className="nav">
        <a href="#top" className="nav-logo" onClick={(e) => go(e, 'top')}>DRIFTIX</a>
        <nav aria-label="Sections">
          {NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => go(e, id)}>{label}</a>)}
        </nav>
        <SoundButton />
        <button className="btn small" onClick={() => startRace('quick')}>Race</button>
      </header>
      <main>
        <Hero />
        <Garage />
        <Tracks />
        <Drift />
        <Items />
        <Grid />
      </main>
    </div>
  );
}

function Hero() {
  return (
    <section id="top" className="hero" tabIndex={-1}>
      <div className="hero-copy">
        <Wordmark as="h1" />
        <p className="lede">Cardboard karts. One workbench. Hold the drift or eat foam.</p>
        <div className="row">
          <button className="btn" onClick={() => startRace('quick')}>Start racing</button>
          <a className="btn ghost" href="#garage" onClick={(e) => go(e, 'garage')}>Pick a kart</a>
        </div>
      </div>
    </section>
  );
}

function Garage() {
  const { kart, color, setKart, setColor } = useStore();
  const i = KARTS.findIndex((k) => k.id === kart);
  const k = KARTS[i];
  const step = (n) => {
    sfx('tick');
    setKart(KARTS[(i + n + KARTS.length) % KARTS.length].id);
  };

  // Drag anywhere outside the card to spin the turntable.
  const drag = useRef(null);
  const down = (e) => {
    if (e.target.closest('.card')) return;
    drag.current = e.clientX;
    turntable.held = true;
    turntable.vel = 0;
  };
  const move = (e) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    drag.current = e.clientX;
    turntable.yaw += dx * 0.01;
    turntable.vel = dx * 0.35;
  };
  const up = () => {
    drag.current = null;
    turntable.held = false;
  };
  useEffect(() => up, []);

  return (
    <section id="garage" className="garage" tabIndex={-1} aria-labelledby="garage-h" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
      <div className="card taped" data-in>
        <h2 id="garage-h">Pick your kart</h2>
        <div className="picker">
          <button className="icon-btn" aria-label="Previous kart" onClick={() => step(-1)}><Left /></button>
          <strong aria-live="polite">{k.name}</strong>
          <button className="icon-btn" aria-label="Next kart" onClick={() => step(1)}><Right /></button>
        </div>
        <p className="kart-line">{k.line}</p>
        <dl className="stats">
          {Object.entries(k.stats).map(([name, v]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd aria-label={`${v} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= v ? 'on' : ''} />)}</dd>
            </div>
          ))}
        </dl>
        <div className="paints" role="group" aria-label="Paint">
          {PAINTS.map((c, n) => (
            <button key={c} style={{ '--c': c }} aria-pressed={c === color} aria-label={['Red', 'Blue', 'Green', 'Teal', 'Orange', 'Yellow', 'Purple', 'Cream'][n]} onClick={() => (sfx('tick'), setColor(c))} />
          ))}
        </div>
      </div>
      <p className="drag-hint">Drag to turn the table</p>
    </section>
  );
}

function Tracks() {
  const { track, setTrack, records } = useStore();
  return (
    <section id="tracks" className="tracks" tabIndex={-1} aria-labelledby="tracks-h">
      <h2 id="tracks-h" className="stamp" data-in>Three tracks, one table</h2>
      <div className="track-list" role="group" aria-label="Track">
        {TRACKS.map((t) => (
          <button key={t.id} data-in className="track-card" aria-pressed={t.id === track} onClick={() => (sfx('tick'), setTrack(t.id))}>
            <TrackPlan id={t.id} />
            <strong>{t.name}</strong>
            <span>{t.note}</span>
            <small><b>{t.level}</b>{records[t.id] && <> Best {formatTime(records[t.id].race)}</>}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function Drift() {
  return (
    <section id="drift" className="drift" tabIndex={-1} aria-labelledby="drift-h">
      <div className="card taped" data-in>
        <h2 id="drift-h">Hold it. Let go. Fly.</h2>
        <p>Steer into a corner and hold drift. The sparks change colour as the charge builds, and letting go turns it into speed.</p>
        <ul className="levels">
          <li style={{ '--c': '#49b7ff', '--w': '35%' }}><i />Blue, a nudge</li>
          <li style={{ '--c': '#ff9a2e', '--w': '62%' }}><i />Orange, a shove</li>
          <li style={{ '--c': '#ff4f8b', '--w': '100%' }}><i />Pink, two full seconds</li>
        </ul>
        <table className="keys">
          <tbody>
            <tr><th scope="row">Drive</th><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows</td></tr>
            <tr><th scope="row">Drift</th><td><kbd>Space</kbd></td></tr>
            <tr><th scope="row">Use item</th><td><kbd>E</kbd> or <kbd>Shift</kbd></td></tr>
            <tr><th scope="row">Pause</th><td><kbd>Esc</kbd></td></tr>
          </tbody>
        </table>
        <p className="fine">Gamepads work too. On a phone the gas is automatic and the buttons are on screen.</p>
      </div>
    </section>
  );
}

function Items() {
  return (
    <section id="items" className="items" tabIndex={-1} aria-labelledby="items-h">
      <h2 id="items-h" className="stamp" data-in>What's in the box</h2>
      <ul>
        {Object.values(ITEMS).map((it) => {
          const Icon = ItemIcon[it.id];
          return (
            <li key={it.id} data-in className="note">
              <Icon />
              <strong>{it.name}</strong>
              <span>{it.text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const MODES = [
  ['quick', 'Quick race', 'Eight karts, three laps, the track you picked.'],
  ['cup', 'Cardboard Cup', 'All three tracks back to back, points for every place.'],
  ['trial', 'Time trial', 'Just you, one rubber band and the clock.'],
];

function Grid() {
  return (
    <section id="grid" className="grid" tabIndex={-1} aria-labelledby="grid-h">
      <h2 id="grid-h" className="stamp" data-in>To the grid</h2>
      <div className="modes">
        {MODES.map(([id, name, text]) => (
          <button key={id} data-in className="mode" onClick={() => startRace(id)}>
            <strong>{name}</strong>
            <span>{text}</span>
          </button>
        ))}
      </div>
      <footer>
        <p>© Dhia Eddine Saied. Everything on this table was made in code.</p>
      </footer>
    </section>
  );
}
