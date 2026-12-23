import { clamp, lerp, mod } from '../lib/util.js';
import { HALF } from './track.js';

/** Fills `k.c` with controls and returns the pace multiplier for this rival. */
export function drive(k, game, dt) {
  const { track, player } = game;
  const look = 9 + k.v * 0.32;
  const bend = track.lineAt(k.dist + look);
  const here = track.lineAt(k.dist + 4);

  // Inside of the next bend, blended with a personal lane so the pack spreads.
  k.mood += dt * 0.4;
  let want = clamp(bend * 190, -4.6, 4.6) + k.lane * (1 - clamp(Math.abs(bend) * 30, 0, 0.7)) + Math.sin(k.mood + k.id * 2) * 1.1;

  for (const o of game.karts) {
    if (o === k) continue;
    const gap = mod(o.dist - k.dist, track.length);
    if (gap < 9 && Math.abs(o.d - k.d) < 2.1 && o.v < k.v + 2) want += (k.d >= o.d ? 1 : -1) * 2.8;
  }
  for (const h of game.tapes) {
    const gap = mod(h.s - k.s, track.length);
    if (gap < 24 && gap > 0 && Math.abs(h.d - k.d) < 2.4) want += (k.d >= h.d ? 1 : -1) * 3;
  }
  for (const h of game.hazards) {
    const gap = mod(h.s - k.s, track.length);
    if (gap < 26) want = lerp(want, h.d > 0 ? -4.6 : 4.6, k.care);
  }
  want = clamp(want, -HALF + 2, HALF - 2);

  const aim = Math.atan2(want - k.d, 11);
  const need = track.lineAt(k.dist) * k.v;
  const c = k.c;
  c.gas = true;
  c.brake = false;
  c.steer = clamp((aim - k.th) * 3.2 + need * 0.62, -1, 1);
  const tight = Math.abs(here) > 0.021 && k.v > 28;
  if (tight && !k.drift) c.drift = Math.sign(c.steer) === Math.sign(here) && Math.abs(c.steer) > 0.3;
  else if (k.drift) c.drift = Math.abs(here) > 0.009 && Math.abs(aim - k.th) < 0.7;
  else c.drift = false;

  // Gentle rubber band around the player.
  if (!player || player.auto) return k.skill;
  const lead = k.dist - player.dist;
  return k.skill * (1 + clamp(-lead / 900, -0.055, 0.05));
}

export function useItem(k, game, dt) {
  if (!k.item) return false;
  k.patience -= dt;
  if (k.patience > 0 || track(game, k)) return false;
  k.patience = 1.5 + game.rand() * 3.5;
  if (k.item === 'turbo') return Math.abs(game.track.lineAt(k.dist + 20)) < 0.016;
  if (k.item === 'plane') return k.rank > 1;
  return true;
}

const track = (game, k) => game.track.loopAt(k.dist, 14);
