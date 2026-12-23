import gsap from 'gsap';
import { game } from '../game/engine.js';
import { setLive } from '../game/input.js';
import { TRACKS } from '../data/tracks.js';
import { reducedMotion } from '../lib/quality.js';
import { sfx } from '../lib/audio.js';
import { CUP_POINTS, useStore } from './useStore.js';

const get = useStore.getState;
let busy = false;

/** Two cardboard flaps close, the scene changes behind them, they open again. */
function flaps(change) {
  if (busy) return;
  busy = true;
  const fast = reducedMotion();
  const [a, b] = document.querySelectorAll('.flap');
  gsap
    .timeline({ onComplete: () => (busy = false) })
    .set([a, b], { visibility: 'visible' })
    .call(() => sfx('flap'))
    .fromTo(a, { yPercent: -110, rotation: -3 }, { yPercent: 0, rotation: 0, duration: fast ? 0.01 : 0.5, ease: 'power3.in' })
    .fromTo(b, { yPercent: 110, rotation: 3 }, { yPercent: 0, rotation: 0, duration: fast ? 0.01 : 0.5, ease: 'power3.in' }, '<')
    .call(change)
    .to({}, { duration: 0.45 })
    .to(a, { yPercent: -110, rotation: 2, duration: fast ? 0.01 : 0.6, ease: 'power3.inOut' })
    .to(b, { yPercent: 110, rotation: -2, duration: fast ? 0.01 : 0.6, ease: 'power3.inOut' }, '<')
    .set([a, b], { visibility: 'hidden' });
}

function grid() {
  const { track, mode, kart, color } = get();
  game.load(track);
  game.race({ mode, kart, color });
  setLive(true);
  useStore.setState({ screen: 'race', paused: false, results: null });
}

export function startRace(mode = get().mode) {
  flaps(() => {
    const cup = mode === 'cup' ? { round: 0, points: {} } : null;
    useStore.setState({ mode, cup, ...(cup && { track: TRACKS[0].id }) });
    grid();
  });
}

export const restart = () => flaps(grid);

export function nextRound() {
  flaps(() => {
    const { cup } = get();
    const round = cup.round + 1;
    useStore.setState({ cup: { ...cup, round }, track: TRACKS[round].id });
    grid();
  });
}

export function toGarage() {
  flaps(() => {
    setLive(false);
    game.load(get().track);
    game.attract();
    useStore.setState({ screen: 'landing', paused: false, results: null, cup: null });
  });
}

export function togglePause() {
  const { screen, results, paused } = get();
  if (screen === 'race' && !results && !busy) useStore.setState({ paused: !paused });
}

export function finishRace() {
  const { track, mode, cup, saveRecord } = get();
  const table = game.results();
  const me = table.find((r) => r.you);
  const record = saveRecord(track, me.time, me.best);
  let standings = null;
  if (mode === 'cup') {
    const points = { ...cup.points };
    table.forEach((r, i) => (points[r.name] = (points[r.name] || 0) + CUP_POINTS[i]));
    standings = table.map((r) => ({ ...r, total: points[r.name] })).sort((a, b) => b.total - a.total);
    useStore.setState({ cup: { ...cup, points } });
  }
  useStore.setState({ results: { table, me, record, standings, rank: table.indexOf(me) + 1 } });
}
