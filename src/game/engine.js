import * as THREE from 'three';
import { TRACKS, trackById } from '../data/tracks.js';
import { KARTS, RIVALS, kartById } from '../data/karts.js';
import { rollItem } from '../data/items.js';
import { clamp, mod, rng } from '../lib/util.js';
import { buildTrack, frame, HALF } from './track.js';
import { boost, collide, spec, spin, step } from './physics.js';
import { drive, useItem } from './ai.js';

const STEP = 1 / 60;
const LANES = [-4.6, -1.55, 1.55, 4.6];
const m = new THREE.Matrix4();
const back = new THREE.Vector3();

/**
 * Race state lives here as plain mutable data. React never re-renders for it:
 * 3D components and the HUD read it once per frame.
 */
class Game {
  constructor() {
    this.handlers = new Set();
    this.rand = Math.random;
    this.emit = this.emit.bind(this);
    this.control = () => ({ steer: 0, gas: false, brake: false, drift: false, item: false });
    this.f = frame();
    this.tracks = {};
    this.hold = 0;
    this.phase = 'attract';
    this.load(TRACKS[0].id);
    this.attract();
  }

  on(fn) {
    this.handlers.add(fn);
    return () => this.handlers.delete(fn);
  }

  emit(type, a, b) {
    this.handlers.forEach((fn) => fn(type, a, b));
  }

  load(id) {
    if (this.track?.def.id === id) return;
    this.track = this.tracks[id] ||= buildTrack(trackById(id));
    const { def, length } = this.track;
    this.boxes = def.boxes.flatMap((at) => {
      const s = this.track.clear(at * length);
      return LANES.map((d) => ({ s, d, gone: 0 }));
    });
    this.buttons = def.buttons.flatMap(([at, d]) => {
      const s = this.track.clear(at * length);
      return [0, 1, 2, 3].map((i) => ({ s: mod(s + i * 5, length), d, gone: 0 }));
    });
    this.pads = def.pads.map(([at, d]) => ({ s: this.track.clear(at * length, 30), d }));
    this.track.loops.forEach(([from]) => this.pads.push({ s: from - 26, d: 0, wide: true }));
    this.hazards = def.hazard.at.map((at, i) => ({ kind: def.hazard.kind, s: this.track.clear(at * length), d: 0, t: i * 1.7, x: 0 }));
    this.tapes = [];
    this.planes = [];
  }

  makeKart(id, name, model, color, skill) {
    const def = kartById(model);
    return {
      id, name, model, color, skill, spec: spec(def.stats),
      dist: 0, s: 0, d: 0, v: 0, th: 0, yaw: 0, lean: 0, steer: 0, wheel: 0, hop: 0,
      drift: 0, driftHeld: false, charge: 0, level: 0, points: 0, best: 0,
      boost: 0, boostPower: 0, spin: 0, safe: 0, bubble: 0, buttons: 0, item: null, rolling: 0,
      rank: id + 1, lap: 0, lapStart: 0, laps: [], finish: null, auto: true, assist: 0.45,
      lane: [-3.4, 3.4, -1.2, 1.2, -4.2, 4.2, 0, 2.4][id % 8], mood: id * 3, care: 0.55 + (id % 4) * 0.12, patience: 2,
      c: { steer: 0, gas: false, brake: false, drift: false },
      pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fwd: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0),
    };
  }

  /** Karts lapping on their own behind the landing page. */
  attract() {
    this.phase = 'attract';
    this.player = null;
    this.laps = Infinity;
    this.time = 0;
    this.karts = [{ name: 'Demo', kart: 'flatpack', color: KARTS[0].color, skill: 0.97 }, ...RIVALS].map((r, i) => {
      const k = this.makeKart(i, r.name, r.kart, r.color, r.skill * 0.9);
      k.dist = this.track.length - 12 - i * 11;
      k.d = i % 2 ? 2.6 : -2.6;
      k.v = 30;
      return k;
    });
    this.reset();
  }

  /** mode: 'quick' | 'cup' | 'trial' */
  race({ mode, kart, color, laps = 3 }) {
    this.mode = mode;
    this.laps = laps;
    this.phase = 'intro';
    this.clock = 2.8;
    this.count = 4;
    this.time = 0;
    const rivals = mode === 'trial' ? [] : RIVALS.map((r) => (r.color === color ? { ...r, color: '#a9a29a' } : r));
    const field = [...rivals, { name: 'You', kart, color, skill: 1 }];
    this.karts = field.map((r, i) => {
      const k = this.makeKart(i, r.name, r.kart, r.color, r.skill);
      k.dist = -7 - i * 4.4;
      k.d = i % 2 ? 3.1 : -3.1;
      return k;
    });
    this.player = this.karts[this.karts.length - 1];
    this.player.auto = false;
    this.player.assist = 0.3;
    if (mode === 'trial') {
      this.player.dist = -8;
      this.player.d = 0;
      this.player.item = 'turbo';
    }
    this.early = false;
    this.reset();
  }

  reset() {
    this.tapes.length = 0;
    this.planes.length = 0;
    [...this.boxes, ...this.buttons].forEach((b) => (b.gone = 0));
    this.rand = rng(Date.now() % 1e6);
    this.hold = 0;
    this.karts.forEach((k) => this.place(k));
    this.rankAll();
    this.emit('reset');
  }

  update(dt) {
    this.hold = Math.min(this.hold + dt, STEP * 5);
    while (this.hold >= STEP) {
      this.tick(STEP);
      this.hold -= STEP;
    }
  }

  tick(dt) {
    const { track, karts, player } = this;
    const input = player && !player.auto ? this.control() : null;

    if (this.phase === 'intro' || this.phase === 'count') {
      this.clock -= dt;
      if (this.phase === 'intro' && this.clock <= 0) {
        this.phase = 'count';
        this.clock = 3;
      }
      if (this.phase === 'count') {
        const n = Math.ceil(this.clock);
        if (n !== this.count && n > 0) this.emit('count', (this.count = n));
        // Rocket start: press the gas during the final second, not before.
        if (input.gas && !this.gasDown) this.early = this.clock > 1 ? 'early' : 'rocket';
        if (this.clock <= 0) {
          this.phase = 'race';
          this.count = 0;
          this.emit('count', 0);
          karts.forEach((k) => k !== player && this.rand() > 0.6 && boost(k, 0.5, 0.3));
          if (this.early === 'rocket' && input.gas) {
            boost(player, 1.2, 0.8);
            this.emit('rocket', player);
          }
        }
      }
      this.gasDown = input.gas;
      karts.forEach((k) => (k.steer = k === player ? input.steer : 0));
      return;
    }

    this.time += dt;
    const demo = this.phase === 'attract';
    for (const k of karts) {
      if (k.auto) {
        k.pace = drive(k, this, dt);
        if (!demo && k !== player && useItem(k, this, dt)) this.use(k);
      } else {
        Object.assign(k.c, input);
        if (input.item) this.use(k);
      }
      const s0 = k.s;
      step(k, k.c, track, this.f, dt, this.emit);
      this.pickups(k, s0, dt, demo);
      if (!demo) this.lapping(k);
    }
    collide(karts, track.length, this.emit);
    this.moveHazards(dt);
    this.moveItems(dt);
    this.rankAll();
    karts.forEach((k) => this.place(k));
  }

  near(k, o, ds, dd) {
    const L = this.track.length;
    const g = mod(o.s - k.s + ds, L);
    return g < ds * 2 && Math.abs(o.d - k.d) < dd;
  }

  pickups(k, s0, dt, demo) {
    if (k.rolling > 0) {
      k.rolling -= dt;
      if (k.rolling <= 0) {
        k.item = rollItem(k.rank, this.karts.length, this.rand);
        this.emit('item', k);
      }
    }
    for (const b of this.boxes)
      if (b.gone <= 0 && this.near(k, b, 1.9, 1.8)) {
        b.gone = 5;
        this.emit('crate', k, b);
        if (!k.item && k.rolling <= 0 && !demo) k.rolling = 0.9;
      }
    for (const b of this.buttons)
      if (b.gone <= 0 && this.near(k, b, 1.7, 1.6)) {
        b.gone = 9;
        k.buttons = Math.min(10, k.buttons + 1);
        this.emit('button', k, b);
      }
    for (const p of this.pads)
      if (this.near(k, p, 4.6, p.wide ? 9 : 2.9) && k.boost < 0.5) {
        boost(k, 1, 0.7);
        this.emit('pad', k);
      }
  }

  lapping(k) {
    const lap = Math.floor(k.dist / this.track.length) + 1;
    if (lap <= k.lap || k.finish !== null) return;
    if (k.lap > 0) k.laps.push(this.time - k.lapStart);
    k.lapStart = this.time;
    k.lap = lap;
    if (lap > this.laps) {
      k.lap = this.laps;
      k.finish = this.time;
      if (k === this.player) {
        k.auto = true;
        k.item = null;
        this.phase = 'done';
        this.emit('finish', k);
      }
    } else if (lap > 1) this.emit('lap', k);
  }

  rankAll() {
    this.order = [...this.karts].sort((a, b) => {
      if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity);
      return b.dist - a.dist;
    });
    this.order.forEach((k, i) => (k.rank = i + 1));
  }

  use(k) {
    if (!k.item || k.spin > 0) return;
    const { item } = k;
    k.item = null;
    if (item === 'turbo') boost(k, 1.5, 1);
    if (item === 'bubble') k.bubble = 6;
    if (item === 'tape') this.tapes.push({ s: mod(k.s - 4.5, this.track.length), d: k.d, by: k, arm: 0.4, life: 45 });
    if (item === 'plane') {
      const target = this.order[k.rank - 2] || null;
      this.planes.push({ s: mod(k.s + 4, this.track.length), d: k.d, by: k, target, life: 6, roll: 0, warned: false });
    }
    this.emit('use', k, item);
  }

  moveHazards(dt) {
    for (const h of this.hazards) {
      h.t += dt;
      const d = Math.sin(h.t * 0.85) * (HALF - 1.6);
      h.x += (d - h.d) / 1.5;
      h.d = d;
      for (const k of this.karts) if (this.near(k, h, 1.9, 2.1)) spin(k, this.emit);
    }
  }

  moveItems(dt) {
    const L = this.track.length;
    for (const b of this.boxes) b.gone -= dt;
    for (const b of this.buttons) b.gone -= dt;
    for (const t of this.tapes) {
      t.arm -= dt;
      t.life -= dt;
      for (const k of this.karts)
        if (t.life > 0 && (t.arm <= 0 || k !== t.by) && this.near(k, t, 1.4, 1.7)) {
          spin(k, this.emit);
          t.life = 0;
        }
    }
    for (const p of this.planes) {
      p.life -= dt;
      p.s = mod(p.s + 76 * dt, L);
      const d = p.target ? clamp(p.target.d - p.d, -1, 1) : 0;
      p.roll += (d * 0.7 - p.roll) * dt * 6;
      const gap = p.target ? mod(p.target.s - p.s, L) : L;
      if (gap < 60) p.d += (p.target.d - p.d) * Math.min(1, dt * 5);
      if (p.target === this.player && gap < 90 && !p.warned) {
        p.warned = true;
        this.emit('warn', this.player);
      }
      for (const k of this.karts)
        if (k !== p.by && p.life > 0 && this.near(k, p, 2.2, 1.7)) {
          spin(k, this.emit);
          p.life = 0;
        }
    }
    this.tapes = this.tapes.filter((t) => t.life > 0);
    this.planes = this.planes.filter((p) => p.life > 0);
  }

  /** World transform from track space. */
  place(k) {
    const f = this.track.sample(k.dist, this.f);
    const hop = k.hop > 0 ? Math.sin((k.hop / 0.24) * Math.PI) * 0.7 : 0;
    k.pos.copy(f.pos).addScaledVector(f.right, k.d).addScaledVector(f.up, hop);
    m.makeBasis(f.right, f.up, back.copy(f.tan).negate());
    k.quat.setFromRotationMatrix(m);
    k.up.copy(f.up);
    k.fwd.copy(f.tan).multiplyScalar(Math.cos(k.th)).addScaledVector(f.right, Math.sin(k.th));
  }

  /** Final order, estimating anyone still on the road. */
  results() {
    const total = this.track.length * this.laps;
    return this.karts
      .map((k) => ({
        id: k.id, name: k.name, color: k.color, you: k === this.player, points: Math.round(k.points),
        time: k.finish ?? this.time + (total - k.dist) / (k.spec.top * 0.93),
        best: k.laps.length ? Math.min(...k.laps) : null,
      }))
      .sort((a, b) => a.time - b.time);
  }
}

export const game = new Game();
if (typeof window !== 'undefined') window.__driftix = game;
