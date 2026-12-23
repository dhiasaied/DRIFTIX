import { clamp } from '../lib/util.js';

const held = new Set();
export const touch = { steer: 0, drift: false, brake: false, active: false };
const presses = { item: 0, pause: 0 };

const GAS = ['ArrowUp', 'KeyW'];
const BRAKE = ['ArrowDown', 'KeyS'];
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const DRIFT = ['Space'];
const ITEM = ['KeyE', 'ShiftLeft', 'ShiftRight', 'Enter'];
const any = (list) => list.some((c) => held.has(c));

let live = false;
let padItem = false;
let padPause = false;

export function listen(onPause) {
  const down = (e) => {
    if (!live) return;
    if (e.code === 'Escape' || e.code === 'KeyP') return !e.repeat && onPause();
    // Focused buttons keep their own Space and Enter.
    if (e.target.closest?.('button, a')) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (!e.repeat && ITEM.includes(e.code)) presses.item++;
    held.add(e.code);
  };
  const up = (e) => held.delete(e.code);
  const clear = () => held.clear();
  addEventListener('keydown', down);
  addEventListener('keyup', up);
  addEventListener('blur', clear);
  return () => {
    removeEventListener('keydown', down);
    removeEventListener('keyup', up);
    removeEventListener('blur', clear);
  };
}

export const setLive = (v) => {
  live = v;
  held.clear();
  presses.item = 0;
  Object.assign(touch, { steer: 0, drift: false, brake: false });
};

export const pressItem = () => presses.item++;

export function readInput(onPause) {
  let steer = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0) + touch.steer;
  let gas = any(GAS) || (touch.active && !touch.brake);
  let brake = any(BRAKE) || touch.brake;
  let drift = any(DRIFT) || touch.drift;

  const pad = navigator.getGamepads?.().find?.((p) => p?.connected);
  if (pad) {
    const x = pad.axes[0] || 0;
    if (Math.abs(x) > 0.15) steer += x;
    gas ||= pad.buttons[0]?.pressed || pad.buttons[7]?.value > 0.2;
    brake ||= pad.buttons[1]?.pressed || pad.buttons[6]?.value > 0.2;
    drift ||= pad.buttons[5]?.pressed;
    const it = !!(pad.buttons[2]?.pressed || pad.buttons[4]?.pressed);
    if (it && !padItem) presses.item++;
    padItem = it;
    const ps = !!pad.buttons[9]?.pressed;
    if (ps && !padPause) onPause?.();
    padPause = ps;
  }

  const item = presses.item > 0;
  presses.item = 0;
  return { steer: clamp(steer, -1, 1), gas, brake, drift, item };
}
