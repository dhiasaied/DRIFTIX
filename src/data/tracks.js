/*
 * Points are [x, z, y] along the direction of travel. `loop` splices a vertical
 * loop into the line: x/z is the entry, `dir` the travel heading as [x, z].
 * Fractions (`at`) are positions along the lap, 0 being the start line.
 */
export const TRACKS = [
  {
    id: 'matboard',
    name: 'Matboard Run',
    note: 'Bridge, loop, one fast straight',
    level: 'Easy',
    theme: 'day',
    seed: 11,
    start: [-46, -70],
    points: [
      [-30, 46], [-68, 45], [-98, 36], [-113, 12], [-98, -10], [-62, -15], [-22, -8], [16, -22, 2],
      [30, -46, 8], [16, -76, 11], [-18, -102, 8], [-66, -114, 2], [-108, -116], [-138, -111], [-151, -93], [-138, -75], [-108, -70], [-80, -70],
      [-46, -70], [10, -70], [70, -70], [118, -62], [142, -30], [138, 14], [112, 50], [78, 64],
    ],
    loop: { x: 22, z: 64, dir: [-1, 0], r: 14, shift: 18 },
    boxes: [0.16, 0.45, 0.8],
    pads: [[0.1, -3.2], [0.36, 2.5], [0.62, 0]],
    buttons: [[0.06, 3], [0.24, -3], [0.55, 0], [0.7, 3], [0.9, -2]],
    hazard: { kind: 'tape', at: [0.3, 0.86] },
    props: { trees: 58, houses: 4, stacks: 5 },
  },
  {
    id: 'parcel',
    name: 'Parcel Heights',
    note: 'Climb the shoeboxes, brave the ledge',
    level: 'Medium',
    theme: 'golden',
    seed: 29,
    start: [-26, 88],
    points: [
      [-100, 88], [-26, 88], [50, 88], [112, 84], [142, 56], [144, 8, 4], [140, -44, 12], [116, -84, 15],
      [76, -84, 14], [58, -46, 9], [42, -2, 3], [6, 20], [-32, 6], [-42, -40], [-62, -88], [-106, -96],
      [-142, -66], [-144, -10], [-142, 46], [-130, 78],
    ],
    boxes: [0.12, 0.5, 0.82],
    pads: [[0.07, 3], [0.26, 0], [0.6, -3], [0.9, 2.5]],
    buttons: [[0.18, 0], [0.33, 3], [0.46, -3], [0.7, 0], [0.95, 3]],
    hazard: { kind: 'spool', at: [0.56, 0.76] },
    props: { trees: 22, houses: 3, stacks: 30 },
  },
  {
    id: 'lamplight',
    name: 'Lamplight Eight',
    note: 'After hours. Bridge over the crossing, loop in the dark',
    level: 'Hard',
    theme: 'night',
    seed: 47,
    start: [146, 22],
    points: [
      [-120, -92], [-146, -72], [-154, -30], [-150, 28], [-130, 70], [-92, 84], [-54, 66], [-26, 32], [0, 0], [28, -34],
      [60, -72], [98, -88], [134, -72], [146, -34], [146, 22], [140, 62], [110, 88], [70, 86], [38, 52, 6], [2, 4, 11], [-16, -30, 8], [-28, -56, 4],
    ],
    loop: { x: -80, z: -76, dir: [-1, 0], r: 14, shift: 18 },
    boxes: [0.14, 0.48, 0.78],
    pads: [[0.08, 0], [0.3, -3], [0.66, 3]],
    buttons: [[0.12, 3], [0.25, 0], [0.55, -3], [0.72, 0], [0.92, 3]],
    hazard: { kind: 'marble', at: [0.2, 0.6, 0.84] },
    props: { trees: 46, houses: 7, stacks: 8 },
  },
];

export const trackById = (id) => TRACKS.find((t) => t.id === id) || TRACKS[0];

export const THEMES = {
  day: {
    fog: '#a98a63', near: 170, far: 720, sun: '#ffdca8', sunPower: 3.6, sunFrom: [-70, 120, -95],
    sky: '#ffeccb', ground: '#6b4a2c', ambient: 1.15, env: 0.35, window: ['#dcecf5', '#a9cbe0'], mat: '#ffffff', wall: '#d8bd92', dado: '#4f8f86', exposure: 1.0, shaft: 0.2,
  },
  golden: {
    fog: '#a4622f', near: 150, far: 660, sun: '#ffb467', sunPower: 4, sunFrom: [-110, 80, -70],
    sky: '#ffcf96', ground: '#6a3b22', ambient: 0.95, env: 0.3, window: ['#ffe2ad', '#f39a55'], mat: '#e0b98c', wall: '#cf9f6c', dado: '#7c5a48', exposure: 1.0, shaft: 0.3,
  },
  night: {
    fog: '#1b2140', near: 110, far: 600, sun: '#ffc987', sunPower: 2.7, sunFrom: [55, 110, 60],
    sky: '#8298e6', ground: '#6b4a4a', ambient: 1.5, env: 0.25, window: ['#27356b', '#101736'], mat: '#8fa3d8', wall: '#5a628f', dado: '#2f4468', exposure: 1.1, shaft: 0,
  },
};
