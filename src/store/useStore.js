import { create } from 'zustand';
import { game } from '../game/engine.js';
import { TRACKS } from '../data/tracks.js';
import { KARTS } from '../data/karts.js';
import { detectQuality } from '../lib/quality.js';

const KEY = 'driftix';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const saved = read();
const pick = (list, id) => (list.some((x) => x.id === id) ? id : list[0].id);

const kart = pick(KARTS, saved.kart);
const color = /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color : KARTS.find((k) => k.id === kart).color;

export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export const useStore = create((set, get) => ({
  screen: 'landing', // landing | race
  ready: false,
  paused: false,
  results: null,
  cup: null,
  mode: 'quick',
  track: TRACKS[0].id,
  kart,
  color,
  sound: saved.sound !== false,
  quality: detectQuality(),
  records: saved.records && typeof saved.records === 'object' ? saved.records : {},

  set,
  setTrack: (track) => {
    if (track === get().track) return;
    game.load(track);
    game.attract();
    set({ track });
  },
  setKart: (id) => set({ kart: id, color: KARTS.find((k) => k.id === id).color }),
  setColor: (color) => set({ color }),
  saveRecord: (track, race, lap) => {
    const old = get().records[track] || {};
    const next = {
      race: Math.min(race, Number(old.race) || Infinity),
      lap: Math.min(lap, Number(old.lap) || Infinity),
    };
    set({ records: { ...get().records, [track]: next } });
    return { race: next.race === race, lap: next.lap === lap };
  },
}));

useStore.subscribe(({ kart, color, sound, records }) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ kart, color, sound, records }));
  } catch {
    // Private mode: preferences simply are not kept.
  }
});
