import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game } from '../game/engine.js';
import { C, DRIFT, FOAM } from '../data/palette.js';

const MAX = 420;
const TRAIL = 46;
const o = new THREE.Object3D();
const v = new THREE.Vector3();
const w = new THREE.Vector3();
const right = new THREE.Vector3();
const color = new THREE.Color();
const levels = DRIFT.map((c) => new THREE.Color(c).multiplyScalar(1.6));
const PAPER = [...FOAM, C.yellow, C.pink];
const rand = (n) => (Math.random() - 0.5) * n;

/** Paper scraps, sparks and dust in one instanced mesh. */
function Scraps() {
  const ref = useRef();
  const pool = useMemo(() => Array.from({ length: MAX }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), size: 1, g: 0, drag: 1, c: new THREE.Color() })), []);
  const next = useRef(0);

  const emit = (pos, n, { spread = 1, up = 5, speed = 6, base, size = 0.3, life = 0.8, g = 16, drag = 1.2, colors }) => {
    for (let i = 0; i < n; i++) {
      const s = pool[(next.current = (next.current + 1) % MAX)];
      s.p.copy(pos).add(v.set(rand(spread), rand(spread) * 0.5, rand(spread)));
      s.v.set(rand(speed), up * (0.5 + Math.random() * 0.7), rand(speed));
      if (base) s.v.add(base);
      s.r.set(rand(6), rand(6), rand(6));
      s.size = size * (0.6 + Math.random() * 0.8);
      s.life = s.max = life * (0.7 + Math.random() * 0.6);
      s.g = g;
      s.drag = drag;
      const c = colors[Math.floor(Math.random() * colors.length)];
      s.c.copy(c.isColor ? c : color.set(c));
    }
  };

  useEffect(
    () =>
      game.on((type, k, b) => {
        if (!k?.pos) return type === 'count' && k === 0 && confetti();
        if (type === 'crate') emit(k.pos, 16, { spread: 2, up: 9, speed: 13, base: w.copy(k.fwd).multiplyScalar(k.v * 0.5), size: 0.5, life: 0.9, colors: [C.kraft, C.kraftLight, C.kraftDark, C.yellow] });
        if (type === 'button') emit(k.pos, 5, { up: 6, speed: 5, base: w.copy(k.fwd).multiplyScalar(k.v * 0.7), size: 0.22, life: 0.5, colors: [C.yellow] });
        if (type === 'wall') emit(v.copy(k.pos).clone(), Math.ceil(b * 14), { up: 5, speed: 9, size: 0.3, colors: [C.kraft, C.kraftDark, C.cream] });
        if (type === 'spin') emit(k.pos, 22, { up: 9, speed: 12, size: 0.42, colors: PAPER });
        if (type === 'pop') emit(k.pos, 22, { spread: 3, up: 7, speed: 15, size: 0.35, life: 0.6, colors: ['#dff3ff', '#ffffff'] });
        if (type === 'mini' || type === 'rocket') emit(k.pos, 12, { up: 4, speed: 9, size: 0.3, life: 0.5, colors: [levels[k.level || 2]] });
        if (type === 'finish') confetti();
      }),
    [],
  );

  function confetti() {
    const { track } = game;
    for (let i = 0; i < 9; i++) {
      const p = track.pos[2].clone().addScaledVector(track.right[0], (i - 4) * 1.9).addScaledVector(track.up[0], 9.5);
      emit(p, 20, { spread: 3, up: 5, speed: 14, base: w.copy(track.tan[0]).multiplyScalar(11), size: 0.55, life: 3.4, g: 5.5, drag: 1.1, colors: PAPER });
    }
  }

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    for (const k of game.karts) {
      const mine = k === game.player || (!game.player && k.id < 3);
      if (k.drift && Math.random() < (mine ? 0.9 : 0.25)) {
        right.crossVectors(k.fwd, k.up);
        for (const s of [-1, 1]) {
          const at = o.position.copy(k.pos).addScaledVector(k.fwd, -1.2).addScaledVector(right, s * 1.05 + k.drift * -0.5).addScaledVector(k.up, 0.2).clone();
          emit(at, 1, { spread: 0.3, up: 4, speed: 5, base: w.copy(k.fwd).multiplyScalar(k.v * 0.45), size: k.level ? 0.26 : 0.2, life: 0.35, colors: k.level ? [levels[k.level]] : [C.kraftLight, C.kraft] });
        }
      }
      if (k.boost > 0 && mine) {
        const at = o.position.copy(k.pos).addScaledVector(k.fwd, -2.1).addScaledVector(k.up, 0.75).clone();
        emit(at, 1, { spread: 0.7, up: 1, speed: 2, base: w.copy(k.fwd).multiplyScalar(k.v * 0.5), size: 0.42, life: 0.26, g: 0, colors: [levels[2], '#fff1c4'] });
      }
    }
    let n = 0;
    for (const s of pool) {
      if (s.life <= 0) continue;
      s.life -= dt;
      s.v.y -= s.g * dt;
      s.v.multiplyScalar(1 - s.drag * dt);
      s.p.addScaledVector(s.v, dt);
      o.position.copy(s.p);
      o.rotation.set(s.r.x * s.life * 2, s.r.y * s.life * 2, s.r.z * s.life * 2);
      o.scale.setScalar(s.size * Math.min(1, (s.life / s.max) * 2.5));
      o.updateMatrix();
      ref.current.setMatrixAt(n, o.matrix);
      ref.current.setColorAt(n, s.c);
      n++;
    }
    ref.current.count = n;
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, MAX]} frustumCulled={false}>
      <planeGeometry args={[1, 0.72]} />
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}

/** Two ribbons behind the rear wheels: chalk while drifting, bright while boosting. */
function Trails() {
  const data = useMemo(
    () =>
      [-1, 1].map((side) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3).setUsage(THREE.DynamicDrawUsage));
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 8), 4).setUsage(THREE.DynamicDrawUsage));
        const index = [];
        for (let i = 0; i < TRAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        g.setIndex(index);
        return { side, g, points: [] };
      }),
    [],
  );
  const who = useRef(null);
  useFrame(() => {
    const k = game.player || game.karts[0];
    if (who.current !== k) {
      who.current = k;
      data.forEach((d) => (d.points.length = 0));
    }
    right.crossVectors(k.fwd, k.up).normalize();
    const c = k.boost > 0 ? levels[0] : levels[k.level];
    const a = k.boost > 0 ? 0.95 : k.drift ? 0.8 : 0;
    for (const d of data) {
      const p = d.points;
      const here = v.copy(k.pos).addScaledVector(k.fwd, -1.25).addScaledVector(right, d.side * 1.02).addScaledVector(k.up, 0.09);
      if (!p.length || p[0].p.distanceTo(here) > 0.75) {
        p.unshift({ p: here.clone(), r: right.clone(), c: c.clone(), a });
        if (p.length > TRAIL) p.pop();
      }
      const pos = d.g.attributes.position;
      const col = d.g.attributes.color;
      for (let i = 0; i < TRAIL; i++) {
        const q = p[Math.min(i, p.length - 1)];
        const fade = 1 - i / (TRAIL - 1);
        const half = 0.17 * (0.35 + fade * 0.65);
        pos.setXYZ(i * 2, q.p.x - q.r.x * half, q.p.y - q.r.y * half, q.p.z - q.r.z * half);
        pos.setXYZ(i * 2 + 1, q.p.x + q.r.x * half, q.p.y + q.r.y * half, q.p.z + q.r.z * half);
        for (const j of [0, 1]) col.setXYZW(i * 2 + j, q.c.r, q.c.g, q.c.b, i >= p.length ? 0 : q.a * fade);
      }
      pos.needsUpdate = col.needsUpdate = true;
    }
  });
  return data.map((d) => (
    <mesh key={d.side} geometry={d.g} frustumCulled={false}>
      <meshBasicMaterial vertexColors transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  ));
}

export default function Effects() {
  return (
    <>
      <Scraps />
      <Trails />
    </>
  );
}
