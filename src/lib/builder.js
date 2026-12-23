import * as THREE from 'three';

const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const p = new THREE.Vector3();
const s = new THREE.Vector3();
const col = new THREE.Color();
const col2 = new THREE.Color();

export function matrix({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1 } = {}) {
  p.set(...pos);
  q.setFromEuler(e.set(...rot));
  Array.isArray(scale) ? s.set(...scale) : s.setScalar(scale);
  return new THREE.Matrix4().compose(p, q, s);
}

/** Box whose UVs follow its real size, so the paper grain keeps one scale everywhere. */
export function box(w, h, d, unit = 4) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (uv.getX(k) * dims[f][0]) / unit, (uv.getY(k) * dims[f][1]) / unit);
    }
  return g;
}

export const cyl = (r0, r1, h, seg = 16, open = false) => new THREE.CylinderGeometry(r0, r1, h, seg, 1, open);

/** Flat piece cut from a sheet: `pts` is an outline, thickness goes along z and is centred. */
export function cut(pts, depth, holes = []) {
  const shape = Array.isArray(pts) ? new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))) : pts;
  holes.forEach((h) => shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  return g;
}

/** Collects coloured pieces and bakes them into a single geometry (one draw call). */
export class Builder {
  constructor() {
    this.parts = [];
    this.base = null;
  }

  /** `edge` colours the raw cut side of a `cut()` piece. */
  add(geo, color, at, edge) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    col.set(color);
    if (edge) col2.set(edge);
    const nor = g.attributes.normal;
    for (let i = 0; i < n; i++) (edge && Math.abs(nor.getZ(i)) < 0.5 ? col2 : col).toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (at) g.applyMatrix4(at.isMatrix4 ? at : matrix(at));
    if (this.base) g.applyMatrix4(this.base);
    this.parts.push(g);
    return this;
  }

  /** Everything added inside `fn` is placed relative to `at`. */
  group(at, fn) {
    const prev = this.base;
    const next = at.isMatrix4 ? at.clone() : matrix(at);
    this.base = prev ? m.copy(prev).multiply(next).clone() : next;
    fn(this);
    this.base = prev;
    return this;
  }

  build() {
    const total = this.parts.reduce((a, g) => a + g.attributes.position.count, 0);
    const out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const arr = new Float32Array(total * size);
      let o = 0;
      for (const g of this.parts) {
        arr.set(g.attributes[name].array, o);
        o += g.attributes[name].array.length;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    this.parts.forEach((g) => g.dispose());
    this.parts = [];
    out.computeBoundingSphere();
    return out;
  }
}
