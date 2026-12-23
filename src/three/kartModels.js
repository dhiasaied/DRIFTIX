import * as THREE from 'three';
import { Builder, box, cut, cyl } from '../lib/builder.js';
import { C } from '../data/palette.js';

/* Karts face -Z, wheels touch y = 0. Side profiles are drawn as [z, y] outlines. */
const RAW = C.kraftLight;
const TURN = [0, -Math.PI / 2, 0]; // lays a z/y outline onto the side of the kart

function side(b, pts, x, color, t = 0.1, holes) {
  // rotY(-90deg) maps local x to +z, so outlines read nose-left, tail-right.
  b.add(cut(pts, t, holes), color, { pos: [x, 0, 0], rot: TURN }, RAW);
}
const both = (b, pts, x, color, t, holes) => [-x, x].forEach((v) => side(b, pts, v, color, t, holes));

function driver(b, y, z, color) {
  b.group({ pos: [0, y, z] }, () => {
    b.add(cyl(0.27, 0.3, 0.62, 14), '#c08d5a', { pos: [0, 0.3, 0] });
    b.add(cyl(0.31, 0.31, 0.12, 14), color, { pos: [0, 0.5, 0] });
    b.add(new THREE.SphereGeometry(0.34, 16, 12), '#d3a06b', { pos: [0, 0.86, 0], scale: [1, 0.95, 0.95] });
    b.add(new THREE.SphereGeometry(0.385, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), color, { pos: [0, 0.9, 0.03] });
    b.add(box(0.13, 0.05, 0.74), C.cream, { pos: [0, 1.27, 0.03], scale: [1, 1, 0.55] });
    b.add(cyl(0.42, 0.42, 0.04, 14), color, { pos: [0, 0.93, -0.1] });
    for (const s of [-1, 1]) {
      b.add(new THREE.SphereGeometry(0.105, 10, 8), '#ffffff', { pos: [s * 0.13, 0.82, -0.29] });
      b.add(new THREE.SphereGeometry(0.055, 8, 6), '#17110c', { pos: [s * 0.125, 0.81, -0.375] });
      b.add(cyl(0.06, 0.05, 0.62, 8), '#c08d5a', { pos: [s * 0.31, 0.42, -0.28], rot: [-1.15, 0, s * 0.25] });
    }
    b.add(new THREE.TorusGeometry(0.2, 0.045, 6, 14), C.ink, { pos: [0, 0.52, -0.56], rot: [-0.5, 0, 0] });
  });
}

function flag(b, x, z, color, h = 2.5) {
  b.add(cyl(0.035, 0.035, h, 6), C.cream, { pos: [x, h / 2 + 0.4, z] });
  b.add(cut([[0, 0], [0.82, 0.05], [0.62, 0.27], [0.84, 0.52], [0, 0.56]], 0.04), color, { pos: [x, h - 0.18, z], rot: [0, -Math.PI / 2 + 0.25, 0] }, RAW);
}

function chassis(b, w, l, y = 0.5) {
  b.add(box(w, 0.16, l), C.kraft, { pos: [0, y, 0] });
  b.add(cyl(0.07, 0.07, 2.2, 8), C.kraftDark, { pos: [0, 0.45, -1.05], rot: [0, 0, Math.PI / 2] });
  b.add(cyl(0.07, 0.07, 2.2, 8), C.kraftDark, { pos: [0, 0.45, 1.1], rot: [0, 0, Math.PI / 2] });
}

function wing(b, y, z, w, color, post = 0.55) {
  for (const s of [-1, 1]) side(b, [[0, -post], [0.32, -post], [0.5, 0.06], [0.14, 0.06]], s * w * 0.32, C.kraft, 0.08);
  b.parts.slice(-2).forEach((g) => g.translate(0, y, z));
  b.add(box(w, 0.09, 0.62), color, { pos: [0, y + 0.08, z + 0.32], rot: [0.16, 0, 0] });
  for (const s of [-1, 1]) b.add(cut([[-0.4, -0.2], [0.42, -0.1], [0.42, 0.34], [-0.2, 0.26]], 0.07), color, { pos: [s * w * 0.5, y + 0.06, z + 0.32], rot: TURN }, RAW);
}

const pipes = (b, x, y, z) => {
  for (const s of [-1, 1]) {
    b.add(cyl(0.13, 0.13, 0.95, 12, true), C.kraftDark, { pos: [s * x, y, z], rot: [Math.PI / 2 - 0.2, 0, 0] });
    b.add(cyl(0.1, 0.1, 0.9, 10), '#2a1a0d', { pos: [s * x, y, z], rot: [Math.PI / 2 - 0.2, 0, 0] });
  }
};

const lights = (b, x, y, z) => {
  for (const s of [-1, 1]) {
    b.add(cyl(0.17, 0.17, 0.08, 14), C.ink, { pos: [s * x, y, z], rot: [Math.PI / 2, 0, 0] });
    b.add(cyl(0.13, 0.13, 0.12, 14), C.cream, { pos: [s * x, y, z - 0.02], rot: [Math.PI / 2, 0, 0] });
  }
};

const MODELS = {
  flatpack(b, c) {
    chassis(b, 1.5, 3.3);
    both(b, [[-1.85, 0.42], [-1.72, 0.78], [-0.75, 1.0], [-0.5, 1.22], [0.25, 0.98], [0.75, 1.3], [1.62, 1.36], [1.72, 0.5]], 0.78, c);
    both(b, [[-1.5, 0.6], [1.45, 0.86], [1.45, 1.0], [-1.5, 0.72]], 0.845, C.cream, 0.03);
    b.add(box(1.46, 0.09, 1.22), c, { pos: [0, 0.93, -1.18], rot: [0.21, 0, 0] });
    b.add(box(0.3, 0.03, 1.2), C.cream, { pos: [0, 0.99, -1.18], rot: [0.21, 0, 0] });
    b.add(box(1.46, 0.4, 0.1), c, { pos: [0, 0.62, -1.8], rot: [-0.3, 0, 0] });
    b.add(cyl(0.14, 0.14, 1.9, 12), C.kraftDark, { pos: [0, 0.5, -1.98], rot: [0, 0, Math.PI / 2] });
    b.add(box(1.2, 0.85, 0.16), C.kraft, { pos: [0, 1.12, 0.66], rot: [0.16, 0, 0] });
    b.add(box(1.1, 0.72, 0.9), C.kraft, { pos: [0, 0.98, 1.2] });
    b.add(box(1.14, 0.09, 0.3), C.cream, { pos: [0, 1.33, 1.2] });
    b.add(box(0.2, 0.05, 0.94), '#a97a43', { pos: [0, 1.36, 1.2] });
    pipes(b, 0.36, 0.74, 1.75);
    wing(b, 1.86, 1.1, 1.86, c);
    lights(b, 0.5, 0.72, -1.88);
    flag(b, 0.86, 1.45, c);
    driver(b, 0.6, 0.2, c);
  },
  courier(b, c) {
    chassis(b, 1.7, 3.4);
    both(b, [[-1.75, 0.36], [-1.8, 1.0], [-1.0, 1.12], [-0.62, 1.12], [-0.3, 0.98], [0.42, 0.98], [0.42, 1.95], [1.78, 1.95], [1.78, 0.36]], 0.88, c);
    both(b, [[0.62, 1.1], [1.6, 1.1], [1.6, 1.76], [0.62, 1.76]], 0.945, C.cream, 0.03);
    both(b, [[0.98, 1.2], [1.24, 1.2], [1.24, 1.42], [1.42, 1.42], [1.11, 1.7], [0.8, 1.42], [0.98, 1.42]], 0.968, C.red, 0.03);
    b.add(box(1.7, 0.1, 1.42), C.kraft, { pos: [0, 1.96, 1.1] });
    b.add(box(0.26, 0.04, 1.46), '#a97a43', { pos: [0, 2.03, 1.1] });
    b.add(box(1.7, 1.42, 0.1), C.kraft, { pos: [0, 1.24, 1.76] });
    b.add(box(1.7, 0.98, 0.1), C.kraft, { pos: [0, 1.46, 0.42] });
    b.add(box(1.68, 0.1, 0.9), c, { pos: [0, 1.06, -1.36], rot: [0.11, 0, 0] });
    b.add(box(1.72, 0.66, 0.1), c, { pos: [0, 0.68, -1.8] });
    for (let i = 0; i < 4; i++) b.add(box(0.9, 0.05, 0.05), C.cream, { pos: [0, 0.52 + i * 0.12, -1.87] });
    lights(b, 0.64, 0.74, -1.88);
    b.add(box(1.9, 0.18, 0.22), C.kraftDark, { pos: [0, 0.36, -1.94] });
    b.add(box(1.9, 0.18, 0.22), C.kraftDark, { pos: [0, 0.36, 1.92] });
    pipes(b, 0.55, 0.62, 1.85);
    // A parcel strapped on top.
    b.add(box(0.92, 0.5, 0.78), C.kraftLight, { pos: [0.08, 2.28, 1.12], rot: [0, 0.22, 0] });
    b.add(box(0.95, 0.52, 0.12), C.red, { pos: [0.08, 2.28, 1.12], rot: [0, 0.22, 0] });
    flag(b, -0.95, 1.6, c, 2.9);
    driver(b, 0.6, -0.16, c);
  },
  foldwing(b, c) {
    chassis(b, 1.0, 3.1);
    // Folded sheet: flat facets meeting at a sharp nose.
    const facet = (pts, color) => {
      const g = new THREE.BufferGeometry();
      const tri = [pts[0], pts[1], pts[2], pts[0], pts[2], pts[1]].flat();
      g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0.6, 0, 0.6, 0.6, 0, 0, 0.6, 0.6, 0.6, 0], 2));
      g.computeVertexNormals();
      b.add(g, color);
    };
    const nose = [0, 0.62, -2.45];
    for (const s of [-1, 1]) {
      const A = [s * 0.62, 1.12, 0.5];
      const B = [s * 1.42, 0.62, 1.65];
      const D = [s * 0.5, 0.42, 1.5];
      const E = [0, 1.2, -0.62];
      facet([nose, E, A], c);
      facet([nose, A, B], C.cream);
      facet([nose, B, D], c);
      facet([A, B, [s * 0.5, 1.02, 1.75]], c);
      b.add(cut([[-0.2, 0], [0.98, 0], [1.22, 1.12], [0.72, 1.0]], 0.07), c, { pos: [s * 0.78, 0.92, 0.72], rot: [0, -Math.PI / 2, s * -0.3] }, RAW);
      b.add(cut([[0.34, 0.24], [0.9, 0.24], [1.02, 0.82], [0.72, 0.76]], 0.09), C.cream, { pos: [s * 0.78, 0.92, 0.72], rot: [0, -Math.PI / 2, s * -0.3] }, RAW);
    }
    b.add(box(0.98, 0.62, 0.95), C.kraft, { pos: [0, 0.86, 1.22] });
    b.add(cyl(0.32, 0.4, 0.62, 18, true), C.kraftDark, { pos: [0, 0.98, 1.92], rot: [Math.PI / 2, 0, 0] });
    b.add(cyl(0.29, 0.3, 0.3, 18), '#ffb257', { pos: [0, 0.98, 1.9], rot: [Math.PI / 2, 0, 0] });
    b.add(box(1.0, 0.7, 0.12), C.kraft, { pos: [0, 1.16, 0.66], rot: [0.2, 0, 0] });
    flag(b, 0.5, 1.6, c, 2.3);
    driver(b, 0.62, 0.16, c);
  },
  rollo(b, c) {
    chassis(b, 1.1, 2.9);
    const lay = [Math.PI / 2, 0, 0];
    b.add(cyl(0.68, 0.68, 1.5, 26, true), c, { pos: [0, 0.98, -1.0], rot: lay });
    b.add(cyl(0.62, 0.62, 1.42, 24), '#5b3a1c', { pos: [0, 0.98, -1.0], rot: lay });
    b.add(new THREE.TorusGeometry(0.65, 0.06, 8, 28), RAW, { pos: [0, 0.98, -1.75] });
    b.add(new THREE.TorusGeometry(0.66, 0.05, 8, 28), RAW, { pos: [0, 0.98, -0.25] });
    for (const z of [-1.4, -0.65]) b.add(cyl(0.695, 0.695, 0.14, 26, true), C.cream, { pos: [0, 0.98, z], rot: lay });
    // Rolled-paper spiral showing in the mouth of the tube.
    for (const r of [0.5, 0.34, 0.18]) b.add(new THREE.TorusGeometry(r, 0.045, 6, 22), C.kraftLight, { pos: [0, 0.98, -1.71] });
    b.add(cyl(0.62, 0.62, 1.1, 26, true), c, { pos: [0, 0.94, 1.14], rot: lay });
    b.add(cyl(0.58, 0.58, 1.06, 24), C.kraftDark, { pos: [0, 0.94, 1.14], rot: lay });
    b.add(new THREE.TorusGeometry(0.6, 0.055, 8, 26), RAW, { pos: [0, 0.94, 1.7] });
    both(b, [[-0.5, 0.42], [0.72, 0.42], [0.72, 1.0], [0.1, 0.78], [-0.5, 1.0]], 0.62, c);
    b.add(box(0.9, 0.6, 0.12), C.kraft, { pos: [0, 1.3, 0.62], rot: [0.2, 0, 0] });
    for (const s of [-1, 1]) {
      b.add(cyl(0.05, 0.05, 1.4, 8), C.cream, { pos: [s * 0.4, 1.72, 1.32], rot: [0.5, 0, 0] });
      b.add(cyl(0.056, 0.056, 0.2, 8), C.red, { pos: [s * 0.4, 1.95, 1.45], rot: [0.5, 0, 0] });
    }
    lights(b, 0.92, 0.9, -1.2);
    b.add(cyl(0.05, 0.05, 1.9, 8), C.kraftDark, { pos: [0, 0.9, -1.12], rot: [0, 0, Math.PI / 2] });
    flag(b, -0.6, 1.3, c, 2.3);
    driver(b, 0.62, 0.14, c);
  },
};

const cache = new Map();

export function kartGeometry(model, color) {
  const key = model + color;
  if (!cache.has(key)) {
    const b = new Builder();
    MODELS[model](b, color);
    cache.set(key, b.build());
  }
  return cache.get(key);
}

let wheel;
/** Cardboard disc wheel, axle along X. */
export function wheelGeometry() {
  if (wheel) return wheel;
  const b = new Builder();
  const lay = [0, 0, Math.PI / 2];
  b.add(cyl(0.46, 0.46, 0.34, 20), '#4a3220', { rot: lay });
  for (const [r, w, c] of [[0.4, 0.37, C.kraftLight], [0.31, 0.385, C.kraftDark], [0.25, 0.4, C.kraftLight], [0.1, 0.46, C.red]]) b.add(cyl(r, r, w, 16), c, { rot: lay });
  for (let i = 0; i < 4; i++) b.add(box(0.405, 0.05, 0.46), C.kraftDark, { rot: [(i * Math.PI) / 4, 0, 0] });
  return (wheel = b.build());
}

export const WHEELS = [
  [-0.98, 0.45, -1.08], [0.98, 0.45, -1.08], [-1.0, 0.45, 1.12], [1.0, 0.45, 1.12],
];
