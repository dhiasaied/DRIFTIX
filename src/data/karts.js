import { C } from './palette.js';

// Stats run 1 to 5 and feed the physics directly (see game/physics.js).
export const KARTS = [
  {
    id: 'flatpack',
    name: 'Flatpack',
    line: 'Six panels, one tab in the wrong slot. Does everything well.',
    color: C.red,
    stats: { speed: 3, accel: 3, drift: 3, weight: 3 },
  },
  {
    id: 'courier',
    name: 'Courier',
    line: 'A parcel van that never slowed down. Heavy, quick, hard to push.',
    color: C.blue,
    stats: { speed: 5, accel: 2, drift: 2, weight: 5 },
  },
  {
    id: 'foldwing',
    name: 'Foldwing',
    line: 'One sheet, eleven folds. Charges a drift faster than anyone.',
    color: C.orange,
    stats: { speed: 3, accel: 3, drift: 5, weight: 2 },
  },
  {
    id: 'rollo',
    name: 'Rollo',
    line: 'Was a kitchen roll last week. Light, and gone before you blink.',
    color: C.teal,
    stats: { speed: 2, accel: 5, drift: 4, weight: 1 },
  },
];

export const kartById = (id) => KARTS.find((k) => k.id === id) || KARTS[0];

export const PAINTS = [C.red, C.blue, C.green, C.teal, C.orange, C.yellow, C.purple, C.cream];

export const RIVALS = [
  { name: 'Bobbin', kart: 'courier', color: C.blue, skill: 0.985 },
  { name: 'Dowel', kart: 'flatpack', color: C.green, skill: 0.965 },
  { name: 'Gummy', kart: 'rollo', color: C.pink, skill: 0.95 },
  { name: 'Twine', kart: 'foldwing', color: C.yellow, skill: 0.975 },
  { name: 'Corky', kart: 'flatpack', color: C.purple, skill: 0.93 },
  { name: 'Stencil', kart: 'courier', color: C.cream, skill: 0.915 },
  { name: 'Thimble', kart: 'rollo', color: C.teal, skill: 0.94 },
];
