import * as THREE from 'three';
import { clamp, mod, lerp } from '../lib/util.js';

export const HALF = 7.5; // half the road width
export const LIFT = 0.9; // road height above the mat
export const THICK = 0.7;

const Y = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3();
const b = new THREE.Vector3();

/** Reusable frame: a point on the road plus its local axes. */
export const frame = () => ({
  pos: new THREE.Vector3(),
  tan: new THREE.Vector3(),
  up: new THREE.Vector3(),
  right: new THREE.Vector3(),
  k: 0,
});

/**
 * Turns a track definition into an evenly spaced ring of frames.
 * The whole game runs in (s, d): distance along the lap and offset from the
 * centre line. Bridges and loops therefore need no special physics.
 */
export function buildTrack(def) {
  const raw = [];
  const ups = [];
  let loopFrom = null;

  const pts = def.points.map(([x, z, y = 0]) => new THREE.Vector3(x, y + LIFT, z));
  let curve;
  if (def.loop) {
    const { x, z, dir, r, shift } = def.loop;
    const f = new THREE.Vector3(dir[0], 0, dir[1]).normalize();
    const side = new THREE.Vector3().crossVectors(f, Y).multiplyScalar(shift);
    const A = new THREE.Vector3(x, LIFT, z);
    const E = A.clone().add(side);
    const run = (o, d) => o.clone().addScaledVector(f, d);
    curve = new THREE.CatmullRomCurve3([E, run(E, 10), run(E, 20), ...pts, run(A, -24), run(A, -12), A], false, 'centripetal');
    sampleCurve(curve, raw, ups);
    loopFrom = raw.length;
    const n = Math.ceil((2 * Math.PI * r) / 0.25);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const th = t * Math.PI * 2;
      const slide = t * t * (3 - 2 * t);
      raw.push(A.clone().addScaledVector(f, Math.sin(th) * r).addScaledVector(Y, (1 - Math.cos(th)) * r).addScaledVector(side, slide));
      ups.push(new THREE.Vector3().addScaledVector(f, -Math.sin(th)).addScaledVector(Y, Math.cos(th)));
    }
  } else {
    curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    sampleCurve(curve, raw, ups);
    raw.pop();
    ups.pop();
  }

  // Even spacing.
  const cum = [0];
  for (let i = 0; i < raw.length; i++) cum.push(cum[i] + raw[i].distanceTo(raw[(i + 1) % raw.length]));
  const length = cum[raw.length];
  const N = Math.round(length);
  const ds = length / N;
  const P = [];
  const U = [];
  const L = [];
  for (let i = 0, j = 0; i < N; i++) {
    const s = i * ds;
    while (cum[j + 1] < s) j++;
    const t = (s - cum[j]) / (cum[j + 1] - cum[j]);
    const n = (j + 1) % raw.length;
    P.push(raw[j].clone().lerp(raw[n], t));
    U.push(ups[j].clone().lerp(ups[n], t).normalize());
    L.push(loopFrom !== null && j >= loopFrom);
  }

  // Start line becomes sample 0.
  let first = 0;
  let best = Infinity;
  P.forEach((p, i) => {
    const d = L[i] ? Infinity : Math.hypot(p.x - def.start[0], p.z - def.start[1]);
    if (d < best) [best, first] = [d, i];
  });
  const roll = (arr) => arr.slice(first).concat(arr.slice(0, first));
  const pos = roll(P);
  const up = roll(U);
  const inLoop = roll(L);
  const at = (arr, i) => arr[mod(i, N)];

  const tan = pos.map((_, i) => at(pos, i + 1).clone().sub(at(pos, i - 1)).normalize());
  const right = tan.map((t, i) => new THREE.Vector3().crossVectors(t, up[i]).normalize());
  const rawK = tan.map((_, i) => (inLoop[i] ? 0 : a.copy(at(tan, i + 1)).sub(at(tan, i - 1)).dot(right[i]) / (2 * ds)));
  const blur = (arr, w) => arr.map((_, i) => {
    let t = 0;
    for (let k = -w; k <= w; k++) t += at(arr, i + k);
    return t / (2 * w + 1);
  });
  const k = blur(rawK, 4);
  const line = blur(rawK, 14); // smoothed curvature drives banking and the AI line

  const nearLoop = blur(inLoop.map(Number), 14).map((v) => clamp(1 - v * 3, 0, 1));
  const bank = blur(line.map((c, i) => clamp(c * 8, -0.2, 0.2) * nearLoop[i]), 8);
  for (let i = 0; i < N; i++) {
    up[i].addScaledVector(tan[i], -up[i].dot(tan[i])).normalize();
    if (!inLoop[i]) {
      up[i].applyAxisAngle(tan[i], bank[i]);
      pos[i].y += Math.abs(Math.sin(bank[i])) * HALF;
    }
    right[i].crossVectors(tan[i], up[i]).normalize();
  }

  const loops = [];
  inLoop.forEach((v, i) => {
    if (v && !at(inLoop, i - 1)) loops.push([i * ds, 0]);
    if (v && !at(inLoop, i + 1)) loops[loops.length - 1][1] = i * ds;
  });

  const track = { def, length, N, ds, pos, tan, up, right, k, line, inLoop, loops };

  track.sample = (s, out) => {
    const f = mod(s, length) / ds;
    const i = Math.floor(f) % N;
    const j = (i + 1) % N;
    const t = f - Math.floor(f);
    out.pos.copy(pos[i]).lerp(pos[j], t);
    out.tan.copy(tan[i]).lerp(tan[j], t).normalize();
    out.up.copy(up[i]).lerp(up[j], t).normalize();
    out.right.crossVectors(out.tan, out.up).normalize();
    out.k = lerp(k[i], k[j], t);
    return out;
  };
  track.lineAt = (s) => line[Math.floor(mod(s, length) / ds) % N];
  track.loopAt = (s, pad = 0) => {
    const m = mod(s, length);
    return loops.some(([f, t]) => m > f - pad && m < t + pad);
  };
  /** Moves a lap position off the loop and its approach. */
  track.clear = (s, pad = 26) => {
    for (const [f, t] of loops) {
      const m = mod(s, length);
      if (m > f - pad && m < t + pad) return t + pad;
    }
    return mod(s, length);
  };
  /** Ground distance from a table point to the nearest road centre. */
  track.distance = (x, z, skipFrom = -1, skip = 0, maxY = Infinity) => {
    let d = Infinity;
    for (let i = 0; i < N; i += 2) {
      if (skip && Math.min(mod(i - skipFrom, N), mod(skipFrom - i, N)) < skip) continue;
      if (pos[i].y > maxY) continue;
      const q = (pos[i].x - x) ** 2 + (pos[i].z - z) ** 2;
      if (q < d) d = q;
    }
    return Math.sqrt(d);
  };

  track.garage = openSpot(track);
  return track;
}

function sampleCurve(curve, raw, ups) {
  const n = Math.ceil(curve.getLength() / 0.25);
  curve.arcLengthDivisions = n;
  curve.updateArcLengths();
  curve.getSpacedPoints(n).forEach((p) => {
    raw.push(p);
    ups.push(Y.clone());
  });
}

/** Largest empty circle inside the lap: that is where the showroom turntable goes. */
function openSpot(track) {
  let best = { x: 0, z: 0, r: 0 };
  for (let x = -110; x <= 110; x += 6)
    for (let z = -70; z <= 70; z += 6) {
      const r = track.distance(x, z);
      if (r > best.r) best = { x, z, r };
    }
  return best;
}

/** Strip of road surface between two lap positions and two offsets. */
export function ribbon(track, { s0 = 0, s1 = track.length, d0, d1, lift = 0, vLen = 16, uRep = 1, step = 1, uCols = 1 }) {
  const n = Math.max(2, Math.ceil((s1 - s0) / step));
  const f = frame();
  const position = [];
  const normal = [];
  const uv = [];
  const index = [];
  const cols = uCols + 1;
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    track.sample(s, f);
    for (let c = 0; c < cols; c++) {
      const u = c / uCols;
      a.copy(f.pos).addScaledVector(f.right, lerp(d0, d1, u)).addScaledVector(f.up, lift);
      position.push(a.x, a.y, a.z);
      normal.push(f.up.x, f.up.y, f.up.z);
      uv.push(u * uRep, (s - s0) / vLen);
    }
    if (i < n)
      for (let c = 0; c < uCols; c++) {
        const o = i * cols + c;
        index.push(o, o + 1, o + cols, o + 1, o + cols + 1, o + cols);
      }
  }
  return geometry(position, normal, uv, index);
}

/** Cut edges and underside of the slab. Low sections get a skirt down to the mat. */
export function slab(track) {
  const f = frame();
  const position = [];
  const normal = [];
  const uv = [];
  const index = [];
  const n = track.N;
  const W = HALF + 0.35;
  for (let i = 0; i <= n; i++) {
    track.sample(i * track.ds, f);
    const loop = track.inLoop[i % n];
    for (const side of [-1, 1]) {
      a.copy(f.pos).addScaledVector(f.right, side * W);
      const drop = loop ? THICK : a.y < 3.4 ? lerp(a.y, THICK, clamp((a.y - 2.4) / 1, 0, 1)) : THICK;
      b.copy(a).addScaledVector(f.up, -Math.max(THICK, drop));
      position.push(a.x, a.y, a.z, b.x, b.y, b.z);
      normal.push(...f.right.clone().multiplyScalar(side).toArray(), ...f.right.clone().multiplyScalar(side).toArray());
      uv.push((i * track.ds) / 5, 1, (i * track.ds) / 5, 0);
    }
    for (const side of [-1, 1]) {
      a.copy(f.pos).addScaledVector(f.right, side * W).addScaledVector(f.up, -THICK);
      position.push(a.x, a.y, a.z);
      normal.push(-f.up.x, -f.up.y, -f.up.z);
      uv.push((i * track.ds) / 5, 0.92 + side * 0.01);
    }
    if (i < n) {
      const o = i * 6;
      const t = o + 6;
      index.push(o, t, o + 1, o + 1, t, t + 1); // left
      index.push(o + 2, o + 3, t + 2, o + 3, t + 3, t + 2); // right
      index.push(o + 4, t + 4, o + 5, o + 5, t + 4, t + 5); // underside
    }
  }
  return geometry(position, normal, uv, index);
}

function geometry(position, normal, uv, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** Outline for the paper minimap, in table units. */
export function outline(track, step = 6) {
  const out = [];
  for (let i = 0; i < track.N; i += step) out.push([track.pos[i].x, track.pos[i].z]);
  return out;
}
