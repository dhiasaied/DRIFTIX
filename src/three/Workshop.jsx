import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Builder, box, cut, cyl } from '../lib/builder.js';
import { C, FOAM } from '../data/palette.js';
import { TRACKS } from '../data/tracks.js';
import { rng } from '../lib/util.js';
import { pegTex, planTex, shaftTex, windowTex, woodTex } from '../lib/textures.js';
import { flat, mat } from './materials.js';

/* The room, in kart scale: a table 380 wide inside a workshop 640 wide. */
const RX = 320;
const RZ = 250;
const FLOOR = -110;
const TOP = 230;

function shelf(b, r, x, y, z, w, rot = 0) {
  b.group({ pos: [x, y, z], rot: [0, rot, 0] }, () => {
    b.add(box(w, 3, 30, 20), '#7a5130', { pos: [0, 0, 0] });
    for (const s of [-1, 1]) b.add(box(3, 12, 22, 20), '#5d3c22', { pos: [s * (w / 2 - 12), -7, 0] });
    let at = -w / 2 + 4;
    while (at < w / 2 - 10) {
      const kind = r();
      const color = FOAM[Math.floor(r() * FOAM.length)];
      if (kind < 0.62) {
        const t = 3 + r() * 5;
        const h = 18 + r() * 14;
        b.add(box(t, h, 20, 20), new THREE.Color(color).multiplyScalar(0.75 + r() * 0.3), { pos: [at + t / 2, h / 2 + 1.5, 0], rot: [0, 0, r() > 0.9 ? 0.14 : 0] });
        if (r() > 0.5) b.add(box(t + 0.2, 2, 20.4, 20), C.cream, { pos: [at + t / 2, h * 0.75, 0] });
        at += t + 0.5;
      } else if (kind < 0.84) {
        const t = 18 + r() * 14;
        const h = 12 + r() * 10;
        b.add(box(t, h, 24, 20), C.kraft, { pos: [at + t / 2, h / 2 + 1.5, 0] });
        b.add(box(t + 1, 4, 25, 20), color, { pos: [at + t / 2, h + 1, 0] });
        at += t + 3;
      } else {
        const t = 5 + r() * 3;
        b.add(cyl(t, t, 16, 14), color, { pos: [at + t, 9.5, 0] });
        b.add(cyl(t * 0.8, t * 0.8, 3, 14), C.cream, { pos: [at + t, 19, 0] });
        at += t * 2 + 3;
      }
    }
  });
}

/** Hand tools as painted cut-outs, hung on the pegboard. */
function tool(b, kind, x, y, color) {
  b.group({ pos: [x, y, 2] }, () => {
    const wood = '#8a5a30';
    const steel = '#9aa0a3';
    if (kind === 'square') b.add(cut([[-18, -20], [20, -20], [-18, 24]], 2, [[[-11, -14], [6, -14], [-11, 6]]]), color);
    if (kind === 'hammer') b.add(box(4, 44, 3, 20), wood, { pos: [0, -8, 0] }).add(box(24, 9, 6, 20), steel, { pos: [0, 16, 0] });
    if (kind === 'ruler') {
      b.add(box(9, 62, 2, 20), C.yellow, { pos: [0, 0, 0] });
      for (let i = 0; i < 14; i++) b.add(box(i % 2 ? 3 : 5, 0.7, 2.4, 20), C.ink, { pos: [-2, -28 + i * 4.2, 0] });
    }
    if (kind === 'saw') b.add(cut([[-32, 2], [18, 10], [18, -10], [-32, -5]], 1.5), steel).add(cut([[18, 13], [36, 9], [34, -14], [18, -12]], 4, [[[23, 5], [30, 3], [29, -6], [23, -5]]]), color);
    if (kind === 'scissors') {
      for (const s of [-1, 1]) {
        b.add(cut([[-2, 0], [2, 0], [0.6, 34]], 1.5), steel, { rot: [0, 0, s * 0.2] });
        b.add(new THREE.TorusGeometry(7, 2, 6, 18), color, { pos: [s * 8, -11, 0], scale: [0.85, 1.25, 1] });
      }
    }
    if (kind === 'roll') b.add(new THREE.TorusGeometry(11, 4, 8, 24), color, { scale: [1, 1, 1.6] });
    if (kind === 'driver') b.add(cyl(3.4, 2.6, 18, 10), color, { pos: [0, 12, 0] }).add(cyl(1, 1, 28, 8), steel, { pos: [0, -10, 0] });
    if (kind === 'brush') b.add(cyl(1.4, 2.2, 34, 8), wood, { pos: [0, 8, 0] }).add(box(9, 7, 4, 20), steel, { pos: [0, -12, 0] }).add(box(9, 13, 3.4, 20), color, { pos: [0, -21, 0] });
  });
}

function room(theme) {
  const b = new Builder();
  const r = rng(5);
  const wall = new THREE.Color(theme.wall);
  // North wall: window between book shelves.
  const W = 62;
  b.add(box(RX - W, TOP - FLOOR, 4, 60), wall, { pos: [-(RX + W) / 2, (TOP + FLOOR) / 2, -RZ] });
  b.add(box(RX - W, TOP - FLOOR, 4, 60), wall, { pos: [(RX + W) / 2, (TOP + FLOOR) / 2, -RZ] });
  b.add(box(W * 2, 50 - FLOOR, 4, 60), wall, { pos: [0, (50 + FLOOR) / 2, -RZ] });
  b.add(box(W * 2, TOP - 172, 4, 60), wall, { pos: [0, (TOP + 172) / 2, -RZ] });
  b.add(box(RX * 2, 3, 6, 40), '#5d3c22', { pos: [0, 40, -RZ + 3] });
  b.add(box(RX * 2, 40 - FLOOR, 3, 60), theme.dado, { pos: [0, (40 + FLOOR) / 2, -RZ + 2.2] });
  const frameC = '#33261b';
  for (const x of [-W, 0, W]) b.add(box(x ? 6 : 3.4, 126, 8, 20), frameC, { pos: [x, 111, -RZ + 1] });
  for (const y of [50, 111, 172]) b.add(box(W * 2 + 6, y === 111 ? 3.4 : 6, 8, 20), frameC, { pos: [0, y, -RZ + 1] });
  b.add(box(W * 2 + 22, 4, 18, 20), '#6b4526', { pos: [0, 46, -RZ + 8] });
  for (const s of [-1, 1]) for (const y of [58, 104, 150]) shelf(b, r, s * 196, y, -RZ + 17, 216);

  // Side walls and the south wall.
  for (const s of [-1, 1]) {
    b.add(box(4, TOP - FLOOR, RZ * 2, 60), wall, { pos: [s * RX, (TOP + FLOOR) / 2, 0] });
    b.add(box(3, 40 - FLOOR, RZ * 2, 60), theme.dado, { pos: [s * (RX - 2.2), (40 + FLOOR) / 2, 0] });
    b.add(box(6, 3, RZ * 2, 40), '#5d3c22', { pos: [s * (RX - 3), 40, 0] });
  }
  b.add(box(RX * 2, TOP - FLOOR, 4, 60), wall, { pos: [0, (TOP + FLOOR) / 2, RZ] });
  b.add(box(RX * 2, 40 - FLOOR, 3, 60), theme.dado, { pos: [0, (40 + FLOOR) / 2, RZ - 2.2] });
  for (const y of [62, 112]) {
    shelf(b, r, -150, y, RZ - 17, 270, Math.PI);
    shelf(b, r, 150, y, RZ - 17, 270, Math.PI);
  }

  // Tools on both pegboards.
  const kinds = ['square', 'hammer', 'ruler', 'scissors', 'saw', 'roll', 'driver', 'brush', 'roll', 'square', 'hammer', 'brush'];
  for (const s of [-1, 1])
    b.group({ pos: [s * (RX - 8), 110, 0], rot: [0, -s * (Math.PI / 2), 0] }, () => {
      for (const e of [-1, 1]) b.add(box(3, 116, 5, 20), '#5d3c22', { pos: [e * 176, 0, 0] });
      for (const e of [-1, 1]) b.add(box(355, 3, 5, 20), '#5d3c22', { pos: [0, e * 58, 0] });
      kinds.forEach((k, i) => {
        const col = i % 6;
        if (s < 0 && (col === 2 || col === 3)) return; // the plan board hangs here
        tool(b, kinds[(i * 5 + (s > 0 ? 0 : 3)) % kinds.length], -146 + col * 58, i < 6 ? 27 : -28, FOAM[(i * 2 + (s > 0 ? 0 : 1)) % 5]);
      });
    });

  // Benches along the walls, and the legs of the race table.
  for (const s of [-1, 1]) b.add(box(46, 5, RZ * 1.7, 30), '#6b4526', { pos: [s * (RX - 26), 4, 0] });
  for (const x of [-170, 170]) for (const z of [-126, 126]) b.add(box(16, 104, 16, 30), '#5d3c22', { pos: [x, -61, z] });

  // Oversized supplies around the edge of the race table.
  const pencil = (x, z, rot, c, len = 58) =>
    b.group({ pos: [x, 1.9, z], rot: [0, rot, 0] }, () => {
      b.add(cyl(1.9, 1.9, len, 6), c, { rot: [0, 0, Math.PI / 2] });
      b.add(cyl(0.5, 1.9, 6, 6), C.kraftLight, { pos: [-len / 2 - 3, 0, 0], rot: [0, 0, Math.PI / 2] });
      b.add(cyl(0.05, 0.5, 1.6, 6), C.ink, { pos: [-len / 2 - 6.7, 0, 0], rot: [0, 0, Math.PI / 2] });
      b.add(cyl(2, 2, 4, 12), '#b9b4a8', { pos: [len / 2 + 2, 0, 0], rot: [0, 0, Math.PI / 2] });
      b.add(cyl(1.9, 1.9, 4, 12), C.pink, { pos: [len / 2 + 6, 0, 0], rot: [0, 0, Math.PI / 2] });
    });
  pencil(-60, 134, 0.06, C.yellow);
  pencil(-54, 141, -0.1, C.red);
  pencil(60, -139, 0.12, C.teal);
  pencil(170, -20, 1.5, C.blue, 50);
  const pot = (x, z, c, size = 12, h = 30) => {
    b.add(cyl(size, size * 0.92, h, 22), c, { pos: [x, h / 2, z] });
    b.add(cyl(size * 1.03, size * 1.03, 4, 22), C.cream, { pos: [x, h * 0.62, z] });
    b.add(cyl(size * 0.92, size * 0.92, 1, 22), '#24170d', { pos: [x, h + 0.1, z] });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      b.add(cyl(1.4, 1.4, h * 1.5, 6), FOAM[i], { pos: [x + Math.cos(a) * size * 0.45, h * 1.15, z + Math.sin(a) * size * 0.45], rot: [Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17] });
    }
  };
  pot(-171, -128, C.blue);
  pot(174, 116, C.red, 11, 26);
  const glue = (x, z, c) => {
    b.add(cyl(9, 9, 26, 20), C.cream, { pos: [x, 13, z] });
    b.add(cyl(9.15, 9.15, 13, 20), c, { pos: [x, 13, z] });
    b.add(cyl(4, 9, 6, 20), C.cream, { pos: [x, 29, z] });
    b.add(cyl(1.3, 4, 10, 16), C.orange, { pos: [x, 37, z] });
  };
  glue(172, -122, C.teal);
  glue(-174, 104, C.green);
  for (const [x, z, c, y] of [[150, 132, C.kraft, 0], [118, 137, C.orange, 0], [-130, 137, C.blue, 0], [-130, 137, C.kraft, 8]])
    b.add(new THREE.TorusGeometry(9.5, 3.4, 8, 28), c, { pos: [x, 3.8 + y, z], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.15] });
  return b.build();
}

export default function Workshop({ theme }) {
  const geo = useMemo(() => room(theme), [theme]);
  const tex = useMemo(() => {
    const of = (t, x, y) => {
      const c = t.clone();
      c.repeat.set(x, y);
      c.needsUpdate = true;
      return c;
    };
    return { wood: of(woodTex(), 4, 3), floor: of(woodTex(), 8, 6), peg: of(pegTex(), 14, 4.6) };
  }, []);
  const felt = useMemo(() => {
    const m = mat();
    m.map.repeat.set(332 / 40, 256 / 40);
    return m;
  }, []);
  const plan = useMemo(() => TRACKS.map((t) => planTex(t.id, t.points)), []);

  return (
    <group>
      <mesh geometry={geo} material={flat()} receiveShadow />
      <mesh position={[0, -3.1, 0]} receiveShadow>
        <boxGeometry args={[380, 6, 292]} />
        <meshLambertMaterial map={tex.wood} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0} receiveShadow>
        <planeGeometry args={[332, 256]} />
        <primitive object={felt} attach="material" color={theme.mat} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={FLOOR}>
        <planeGeometry args={[RX * 2, RZ * 2]} />
        <meshLambertMaterial map={tex.floor} color="#6d5a4a" />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={TOP}>
        <planeGeometry args={[RX * 2, RZ * 2]} />
        <meshLambertMaterial color={theme.wall} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (RX - 6), 110, 0]} rotation-y={-s * (Math.PI / 2)}>
          <planeGeometry args={[352, 116]} />
          <meshLambertMaterial map={tex.peg} />
        </mesh>
      ))}
      {plan.map((t, i) => (
        <mesh key={i} position={[-RX + 11, 112 + (i % 2) * 12, 56 - i * 56]} rotation={[0, Math.PI / 2, (i - 1) * 0.05]}>
          <planeGeometry args={[48, 36]} />
          <meshLambertMaterial map={t} />
        </mesh>
      ))}
      <mesh position={[0, 111, -RZ - 1]}>
        <planeGeometry args={[124, 122]} />
        <meshBasicMaterial map={windowTex(...theme.window)} fog={false} toneMapped={false} />
      </mesh>
      {theme.shaft > 0 && <Shafts strength={theme.shaft} />}
    </group>
  );
}

const BEAMS = [-46, -8, 34];

/** Window light. Fades out when the camera climbs above it, where flat planes would show. */
function Shafts({ strength }) {
  const ref = useRef();
  useFrame(({ camera }) => {
    const k = THREE.MathUtils.clamp(1 - (camera.position.y - 45) / 60, 0, 1);
    ref.current.visible = k > 0;
    ref.current.children.forEach((m) => (m.material.opacity = strength * k));
  });
  return (
    <group ref={ref}>
      {BEAMS.map((x, i) => (
        <mesh key={x} position={[x + 26, 58, -126]} rotation={[0.98, 0.1 + i * 0.05, 0.16]}>
          <planeGeometry args={[52, 270]} />
          <meshBasicMaterial map={shaftTex()} transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
    </group>
  );
}
