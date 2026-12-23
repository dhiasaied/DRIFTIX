import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { game } from '../game/engine.js';
import { frame, HALF, ribbon, slab } from '../game/track.js';
import { Builder, box, cyl } from '../lib/builder.js';
import { C, FOAM } from '../data/palette.js';
import { rng } from '../lib/util.js';
import { bannerTex, chevronTex } from '../lib/textures.js';
import * as M from './materials.js';

const X = new THREE.Vector3();
const basis = new THREE.Matrix4();
const v = new THREE.Vector3();

function place(f, d, h, out, yaw = 0) {
  basis.makeBasis(f.right, f.up, X.copy(f.tan).negate());
  out.quaternion.setFromRotationMatrix(basis);
  if (yaw) out.rotateY(yaw);
  out.position.copy(f.pos).addScaledVector(f.right, d).addScaledVector(f.up, h);
}

export function Instances({ geometry, material, items, cast = true, receive = true }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const color = new THREE.Color();
    items.forEach((it, i) => {
      ref.current.setMatrixAt(i, it.matrix);
      if (it.color) ref.current.setColorAt(i, color.set(it.color));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} castShadow={cast} receiveShadow={receive} />;
}

/** One lattice panel: two chords and a zigzag, unit length along Z. */
const lattice = (() => {
  let g;
  return () => {
    if (g) return g;
    const b = new Builder();
    b.add(box(0.2, 0.16, 1), C.kraft, { pos: [0, 0.08, 0] });
    b.add(box(0.26, 0.16, 1), C.kraftLight, { pos: [0, 1.12, 0] });
    for (const s of [-1, 1]) b.add(box(0.12, 1.14, 0.028), s > 0 ? '#a87846' : '#94683a', { pos: [s * 0.03, 0.6, s * 0.25], rot: [s * 0.44, 0, 0] });
    return (g = b.build());
  };
})();

const foamBlock = (() => {
  let g;
  return () => {
    if (g) return g;
    g = new RoundedBoxGeometry(1, 1, 1, 1, 0.12);
    // Darker towards the mat: a cheap stand-in for ambient occlusion.
    const p = g.attributes.position;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(0.52 + 0.48 * Math.min(1, (p.getY(i) + 0.5) * 1.7), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
})();

function layout(track) {
  const r = rng(track.def.seed);
  const f = frame();
  const o = new THREE.Object3D();
  const rails = [];
  const blocks = [];
  const posts = [];
  const PANEL = 3.4;

  const n = Math.round(track.length / PANEL);
  const ends = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < n; i++)
    for (const side of [-1, 1]) {
      const d = side * (HALF + 0.15);
      [i, i + 1].forEach((k, j) => {
        track.sample((k * track.length) / n, f);
        ends[j].copy(f.pos).addScaledVector(f.right, d);
      });
      track.sample(((i + 0.5) * track.length) / n, f);
      v.copy(ends[1]).sub(ends[0]);
      const len = v.length();
      f.tan.copy(v).normalize();
      f.right.crossVectors(f.tan, f.up).normalize();
      basis.makeBasis(f.right, f.up, X.copy(f.tan).negate());
      o.quaternion.setFromRotationMatrix(basis);
      o.position.copy(ends[0]).add(ends[1]).multiplyScalar(0.5);
      o.scale.set(1, 1, len * 1.01);
      o.updateMatrix();
      rails.push({ matrix: o.matrix.clone() });
    }

  // Foam blocks: one row all round, terraces beside the start straight.
  let last = -1;
  const step = 3.1;
  for (let i = 0; i < Math.floor(track.length / step); i++) {
    const s = i * step;
    const idx = Math.round(s / track.ds) % track.N;
    if (track.loopAt(s, 10) || track.pos[idx].y > 3.2) continue;
    track.sample(s, f);
    const fromStart = Math.min(s, track.length - s);
    for (const side of [-1, 1]) {
      const out = side === (track.lineAt(s) >= 0 ? -1 : 1);
      const grand = fromStart < 62 && side === stands(track);
      const rows = grand ? 3 : out || r() > 0.42 ? 1 : 0;
      for (let row = 0; row < rows; row++) {
        const d = side * (HALF + 2.5 + row * 2.7);
        v.copy(f.pos).addScaledVector(f.right, d);
        if (track.distance(v.x, v.z, idx, 24) < HALF + 3) continue;
        const h = 2 + row * 1.5 + (grand ? 0 : r() * 0.25);
        let c;
        do c = Math.floor(r() * FOAM.length);
        while (c === last);
        last = c;
        o.position.set(v.x, h / 2 - 0.02, v.z);
        o.rotation.set(0, Math.atan2(-f.tan.x, -f.tan.z) + (r() - 0.5) * 0.07, 0);
        o.scale.set(2.6, h, 2.96);
        o.updateMatrix();
        blocks.push({ matrix: o.matrix.clone(), color: FOAM[c] });
      }
    }
  }

  // Paper tubes hold up anything that leaves the mat.
  for (let s = 0; s < track.length; s += 9) {
    const idx = Math.round(s / track.ds) % track.N;
    const p = track.pos[idx];
    if (p.y < 3.6 || track.inLoop[idx]) continue;
    track.sample(s, f);
    for (const side of [-1, 1]) {
      v.copy(f.pos).addScaledVector(f.right, side * (HALF - 1));
      if (track.distance(v.x, v.z, idx, 24, p.y - 4) < HALF + 1.6) continue;
      const h = v.y - 0.6;
      o.position.set(v.x, h / 2, v.z);
      o.rotation.set(0, r() * 6, 0);
      o.scale.set(0.85, h, 0.85);
      o.updateMatrix();
      posts.push({ matrix: o.matrix.clone(), color: r() > 0.7 ? C.kraftLight : C.kraft });
    }
  }
  return { rails, blocks, posts };
}

/** Which side of the start straight has room for the grandstand. */
export function stands(track) {
  if (track.standSide) return track.standSide;
  const f = track.sample(0, frame());
  const room = [-1, 1].map((s) => {
    v.copy(f.pos).addScaledVector(f.right, s * 22);
    return track.distance(v.x, v.z, 0, 60);
  });
  return (track.standSide = room[0] > room[1] ? -1 : 1);
}

function Arch({ track }) {
  const geo = useMemo(() => {
    const b = new Builder();
    for (const s of [-1, 1])
      b.group({ pos: [s * (HALF + 1.5), 0, 0] }, () => {
        for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) b.add(box(0.24, 13, 0.24), C.kraftDark, { pos: [x, 5.6, z] });
        for (let i = 0; i < 6; i++) {
          const y = 0.2 + i * 2;
          for (const z of [-0.6, 0.6]) b.add(box(0.16, 2.3, 0.1), C.kraft, { pos: [0, y + 1, z], rot: [0, 0, i % 2 ? 0.54 : -0.54] });
          for (const x of [-0.6, 0.6]) b.add(box(0.1, 2.3, 0.16), C.kraft, { pos: [x, y + 1, 0], rot: [i % 2 ? 0.54 : -0.54, 0, 0] });
        }
        b.add(cyl(0.9, 0.9, 0.8, 18), C.red, { pos: [0, 12.4, 0] });
        b.add(cyl(0.7, 0.7, 0.86, 18), C.cream, { pos: [0, 12.4, 0] });
      });
    b.add(box(4.6, 1.6, 0.5), C.kraftDark, { pos: [0, 7.4, 0] });
    for (const s of [-1, 1]) b.add(cyl(0.05, 0.05, 1.6, 6), C.cream, { pos: [s * 1.8, 8.8, 0] });
    return b.build();
  }, []);
  const ref = useRef();
  useLayoutEffect(() => place(track.sample(0, frame()), 0, -0.4, ref.current), [track]);
  return (
    <group ref={ref}>
      <mesh geometry={geo} material={M.paper()} castShadow receiveShadow />
      <mesh position={[0, 10.8, 0]} castShadow>
        <boxGeometry args={[HALF * 2 + 2.6, 3, 0.16]} />
        <meshStandardMaterial map={bannerTex()} roughness={0.85} />
      </mesh>
      <Lamps />
    </group>
  );
}

function Lamps() {
  const refs = useRef([]);
  const on = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const g = game;
    const lit = g.phase === 'count' ? 4 - g.count : g.phase === 'race' && g.time < 2 ? 4 : 0;
    refs.current.forEach((m, i) => m?.material.color.copy(on.set(lit === 4 ? '#7dff6a' : i < lit ? '#ff5a3c' : '#3a2415').multiplyScalar(lit > i ? 1.7 : 1)));
  });
  return [-1.4, 0, 1.4].map((x, i) => (
    <mesh key={x} position={[x, 7.4, 0]} ref={(el) => (refs.current[i] = el)}>
      <sphereGeometry args={[0.52, 16, 12]} />
      <meshBasicMaterial color="#3a2415" toneMapped={false} />
    </mesh>
  ));
}

function Pads({ track, pads }) {
  const tex = useMemo(() => {
    const t = chevronTex().clone();
    t.needsUpdate = true;
    return t;
  }, []);
  const geos = useMemo(
    () => pads.map((p) => ribbon(track, { s0: p.s - 4.6, s1: p.s + 4.6, d0: p.wide ? -5.4 : p.d - 2.1, d1: p.wide ? 5.4 : p.d + 2.1, lift: 0.1, vLen: 4.6 })),
    [track, pads],
  );
  useFrame((_, dt) => (tex.offset.y -= dt * 1.3));
  return geos.map((g, i) => (
    <mesh key={i} geometry={g} receiveShadow>
      <meshStandardMaterial map={tex} emissive="#ffb14a" emissiveMap={tex} emissiveIntensity={0.55} roughness={0.7} side={THREE.DoubleSide} />
    </mesh>
  ));
}

const post = (() => {
  let g;
  return () => (g ||= new Builder().add(cyl(1, 1, 1, 14), '#ffffff').build());
})();

export default function Track({ track, pads }) {
  const parts = useMemo(() => {
    const L = track.length;
    const lines = [];
    // Painted grid slots behind the start line.
    for (let i = 0; i < 8; i++) {
      const s = L - 7 - i * 4.4 + 2.4;
      const d = i % 2 ? 3.1 : -3.1;
      lines.push(ribbon(track, { s0: s, s1: s + 0.28, d0: d - 1.7, d1: d + 1.7, lift: 0.05 }));
      for (const e of [-1.7, 1.42]) lines.push(ribbon(track, { s0: s - 1.7, s1: s, d0: d + e, d1: d + e + 0.28, lift: 0.05 }));
    }
    const kerbs = [];
    let from = null;
    // Kerbs run everywhere except through the loop.
    for (let s = 0; s <= L; s += 1) {
      const ok = s < L && !track.loopAt(s, 4);
      if (ok && from === null) from = s;
      if (!ok && from !== null) {
        for (const [a, b] of [[-HALF, -HALF + 1.15], [HALF - 1.15, HALF]]) kerbs.push(ribbon(track, { s0: from, s1: Math.min(s, L), d0: a, d1: b, lift: 0.055, vLen: 22 }));
        from = null;
      }
    }
    return {
      road: ribbon(track, { d0: -HALF - 0.35, d1: HALF + 0.35, vLen: L / Math.round(L / 16), uCols: 2 }),
      slab: slab(track),
      finish: ribbon(track, { s0: 0, s1: 2.6, d0: -HALF + 1.15, d1: HALF - 1.15, lift: 0.06, vLen: 2.6 }),
      kerbs,
      lines,
      ...layout(track),
    };
  }, [track]);

  return (
    <group>
      <mesh geometry={parts.road} material={M.road()} receiveShadow castShadow />
      <mesh geometry={parts.slab} material={M.edge()} receiveShadow castShadow />
      {parts.kerbs.map((g, i) => <mesh key={i} geometry={g} material={M.kerb()} receiveShadow />)}
      {parts.lines.map((g, i) => <mesh key={i} geometry={g} material={M.paint()} receiveShadow />)}
      <mesh geometry={parts.finish} material={M.checker()} receiveShadow />
      <Instances geometry={lattice()} material={M.paper()} items={parts.rails} />
      <Instances geometry={foamBlock()} material={M.foam()} items={parts.blocks} />
      {parts.posts.length > 0 && <Instances geometry={post()} material={M.paper()} items={parts.posts} />}
      <Pads track={track} pads={pads} />
      <Arch track={track} />
    </group>
  );
}
