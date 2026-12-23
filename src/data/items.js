export const ITEMS = {
  turbo: { id: 'turbo', name: 'Rubber band', text: 'Snap forward for a second and a half.' },
  tape: { id: 'tape', name: 'Sticky tape', text: 'Drop a patch behind you. Whoever hits it spins.' },
  plane: { id: 'plane', name: 'Paper plane', text: 'Flies down the track to the kart in front.' },
  bubble: { id: 'bubble', name: 'Bubble wrap', text: 'Six seconds of cover. Pops on the first hit.' },
};

// Karts at the back get speed, karts at the front get defence.
export function rollItem(rank, count, rand) {
  const back = count > 1 ? (rank - 1) / (count - 1) : 0.5;
  const w = {
    turbo: 0.6 + back * 2.2,
    plane: rank === 1 ? 0 : 0.7 + back,
    tape: 1.7 - back * 1.3,
    bubble: 1.3 - back * 0.7,
  };
  let r = rand() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) if ((r -= w[k]) <= 0) return k;
  return 'turbo';
}
