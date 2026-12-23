import * as THREE from 'three';
import { C, FOAM } from '../data/palette.js';
import { rng } from './util.js';

const cache = new Map();
let aniso = 4;
export const setAnisotropy = (n) => (aniso = n);

function make(key, w, h, draw, { repeat = true, srgb = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h, rng(key.length * 977 + w));
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  cache.set(key, t);
  return t;
}

function fibres(x, w, h, r, n, dark = '60,35,12', light = '255,240,215') {
  for (let i = 0; i < n; i++) {
    x.strokeStyle = `rgba(${r() > 0.5 ? dark : light},${0.04 + r() * 0.1})`;
    x.lineWidth = 0.6 + r();
    const a = r() * 6.3;
    const l = 3 + r() * 12;
    const px = r() * w;
    const py = r() * h;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
}

function flutes(x, w, h, step, alpha) {
  for (let y = 0; y < h; y += step) {
    const g = x.createLinearGradient(0, y, 0, y + step);
    g.addColorStop(0, `rgba(70,40,14,${alpha})`);
    g.addColorStop(0.45, `rgba(255,236,200,${alpha * 0.8})`);
    g.addColorStop(1, `rgba(70,40,14,${alpha})`);
    x.fillStyle = g;
    x.fillRect(0, y, w, step);
  }
}

/** Near-white corrugated grain, multiplied by vertex colours. */
export const paperTex = () =>
  make('paper', 512, 512, (x, w, h, r) => {
    x.fillStyle = '#f4efe6';
    x.fillRect(0, 0, w, h);
    flutes(x, w, h, 16, 0.09);
    fibres(x, w, h, r, 1700);
  });

export const roadTex = () =>
  make('road', 1024, 1024, (x, w, h, r) => {
    x.fillStyle = '#c99558';
    x.fillRect(0, 0, w, h);
    flutes(x, w, h, 16, 0.12);
    // Wear where the wheels go.
    for (const [c, s] of [[0.3, 0.13], [0.7, 0.13]]) {
      const g = x.createLinearGradient((c - s) * w, 0, (c + s) * w, 0);
      g.addColorStop(0, 'rgba(96,58,24,0)');
      g.addColorStop(0.5, 'rgba(96,58,24,.17)');
      g.addColorStop(1, 'rgba(96,58,24,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    }
    fibres(x, w, h, r, 5200);
    // Brush-painted lines.
    const line = (u, y0, y1, width) => {
      for (let y = y0; y < y1; y += 4) {
        x.fillStyle = `rgba(250,243,226,${0.82 + r() * 0.16})`;
        const j = Math.sin(y * 0.025) * 1.6 + r() * 1.6;
        x.fillRect(u * w - width / 2 + j, y, width + r() * 2, 4.5);
      }
    };
    line(0.105, 0, h, 15);
    line(0.895, 0, h, 15);
    line(0.5, h * 0.3, h * 0.66, 13);
    // Sheet joint with packing tape over it.
    x.fillStyle = 'rgba(150,98,44,.34)';
    x.fillRect(w * 0.12, h - 50, w * 0.76, 42);
    x.fillStyle = 'rgba(58,32,10,.6)';
    x.fillRect(0, h - 30, w, 3);
  });

export const kerbTex = () =>
  make('kerb', 128, 1024, (x, w, h, r) => {
    x.fillStyle = '#8d6236';
    x.fillRect(0, 0, w, h);
    const n = 8;
    const order = [0, 1, 5, 4, 2, 0, 3, 5];
    for (let i = 0; i < n; i++) {
      const y = (i * h) / n;
      const s = h / n;
      const j = () => r() * 7;
      x.fillStyle = 'rgba(40,22,8,.5)';
      x.fillRect(6, y + 8, w - 8, s - 8);
      x.fillStyle = FOAM[order[i]];
      x.beginPath();
      x.moveTo(3 + j(), y + 2 + j());
      x.lineTo(w - 5 - j(), y + 2 + j());
      x.lineTo(w - 5 - j(), y + s - 7 - j());
      x.lineTo(3 + j(), y + s - 7 - j());
      x.fill();
      x.strokeStyle = 'rgba(255,255,255,.35)';
      x.lineWidth = 2;
      x.stroke();
    }
    fibres(x, w, h, r, 700);
  });

export const edgeTex = () =>
  make('edge', 256, 64, (x, w, h) => {
    x.fillStyle = '#6e4720';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#d2a368';
    x.lineWidth = 7;
    x.beginPath();
    for (let i = -4; i <= w + 4; i += 2) x.lineTo(i, h / 2 + Math.sin((i / w) * Math.PI * 8) * (h / 2 - 11));
    x.stroke();
    x.fillStyle = '#deb27a';
    x.fillRect(0, 0, w, 9);
    x.fillRect(0, h - 9, w, 9);
  });

export const matTex = () =>
  make('mat', 1024, 1024, (x, w, h, r) => {
    x.fillStyle = '#3d7a45';
    x.fillRect(0, 0, w, h);
    fibres(x, w, h, r, 9000, '12,50,24', '190,235,170');
    const n = 16;
    for (let i = 0; i < n; i++) {
      x.fillStyle = `rgba(225,240,190,${i % 4 === 0 ? 0.42 : 0.15})`;
      const t = i % 4 === 0 ? 3 : 2;
      x.fillRect((i * w) / n, 0, t, h);
      x.fillRect(0, (i * h) / n, w, t);
    }
  });

export const woodTex = () =>
  make('wood', 1024, 1024, (x, w, h, r) => {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const y = (i * h) / n;
      x.fillStyle = ['#8a5a30', '#7c4f29', '#93623a', '#81532c', '#8d5d34', '#764a25'][i];
      x.fillRect(0, y, w, h / n);
      for (let k = 0; k < 46; k++) {
        x.strokeStyle = `rgba(${r() > 0.5 ? '45,24,8' : '205,155,100'},${0.06 + r() * 0.13})`;
        x.lineWidth = 0.8 + r() * 1.8;
        const yy = y + r() * (h / n);
        const a = r() * 5;
        x.beginPath();
        for (let px = 0; px <= w; px += 32) x.lineTo(px, yy + Math.sin((px / w) * Math.PI * 2 + a) * 3);
        x.stroke();
      }
      x.fillStyle = 'rgba(24,12,4,.75)';
      x.fillRect(0, y, w, 4);
    }
  });

export const pegTex = () =>
  make('peg', 256, 256, (x, w, h, r) => {
    x.fillStyle = '#c39a68';
    x.fillRect(0, 0, w, h);
    fibres(x, w, h, r, 900);
    x.fillStyle = 'rgba(50,28,10,.75)';
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 4; k++) {
        x.beginPath();
        x.arc(i * 64 + 32, k * 64 + 32, 6, 0, 7);
        x.fill();
      }
  });

export const checkerTex = () =>
  make('checker', 512, 128, (x, w, h, r) => {
    x.fillStyle = '#f5ecd8';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#241c16';
    const s = 32;
    for (let i = 0; i < w / s; i++) for (let k = 0; k < h / s; k++) if ((i + k) % 2) x.fillRect(i * s, k * s, s, s);
    fibres(x, w, h, r, 500);
  });

export const chevronTex = () =>
  make('chevron', 256, 256, (x, w, h, r) => {
    x.fillStyle = C.cream;
    x.fillRect(0, 0, w, h);
    [C.orange, C.yellow].forEach((c, i) => {
      const y = i * 128;
      for (const o of [0, -h, h]) {
        x.fillStyle = 'rgba(60,30,8,.35)';
        chevron(x, w, y + o + 7);
        x.fillStyle = c;
        chevron(x, w, y + o);
      }
    });
    fibres(x, w, h, r, 700);
  });

function chevron(x, w, y) {
  x.beginPath();
  x.moveTo(0, y + 92);
  x.lineTo(w / 2, y + 12);
  x.lineTo(w, y + 92);
  x.lineTo(w, y + 152);
  x.lineTo(w / 2, y + 72);
  x.lineTo(0, y + 152);
  x.fill();
}

function label(key, w, h, draw) {
  return make(key, w, h, draw, { repeat: false });
}

const FONT = '"Londrina Solid", "Arial Black", sans-serif';

export const bannerTex = () =>
  label('banner', 1024, 192, (x, w, h, r) => {
    x.fillStyle = C.red;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#241c16';
    for (let i = 0; i < 32; i++)
      for (let k = 0; k < 2; k++) {
        x.fillStyle = (i + k) % 2 ? '#241c16' : '#f5ecd8';
        x.fillRect(i * 32, k * 16, 32, 16);
        x.fillRect(i * 32, h - 32 + k * 16, 32, 16);
      }
    x.font = `900 124px ${FONT}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = 'rgba(60,8,4,.55)';
    x.fillText('DRIFTIX', w / 2 + 5, h / 2 + 11);
    x.fillStyle = '#f8efdb';
    x.fillText('DRIFTIX', w / 2, h / 2 + 6);
    fibres(x, w, h, r, 1600);
  });

export const crateTex = () =>
  label('crate', 256, 256, (x, w, h, r) => {
    x.fillStyle = '#d9a566';
    x.fillRect(0, 0, w, h);
    flutes(x, w, h, 16, 0.12);
    fibres(x, w, h, r, 600);
    x.fillStyle = 'rgba(243,191,59,.95)';
    x.fillRect(0, 0, w, 26);
    x.fillRect(0, h - 26, w, 26);
    x.fillRect(0, 0, 26, h);
    x.fillRect(w - 26, 0, 26, h);
    x.font = `900 190px ${FONT}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 16;
    x.strokeStyle = '#f8efdb';
    x.lineJoin = 'round';
    x.strokeText('?', w / 2, h / 2 + 10);
    x.fillStyle = C.red;
    x.fillText('?', w / 2, h / 2 + 10);
  });

export const windowTex = (top, bottom) =>
  label(`window${top}${bottom}`, 64, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });

export const shaftTex = () =>
  label('shaft', 256, 256, (x, w, h) => {
    const img = x.createImageData(w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const u = i / w;
        const v = j / h;
        const a = Math.sin(u * Math.PI) ** 1.5 * (1 - v) ** 1.4 * Math.min(1, v * 8) * (0.75 + 0.25 * Math.sin(u * 34));
        const k = (j * w + i) * 4;
        img.data[k] = 255;
        img.data[k + 1] = 226;
        img.data[k + 2] = 178;
        img.data[k + 3] = a * 255;
      }
    x.putImageData(img, 0, 0);
  });

export const blobTex = () =>
  label('blob', 128, 128, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, w);
  });

/** Pinned drawing of a track, for the cork board. */
export const planTex = (key, outline) =>
  label(`plan-${key}`, 512, 384, (x, w, h, r) => {
    x.fillStyle = '#f3e7cc';
    x.fillRect(0, 0, w, h);
    fibres(x, w, h, r, 900);
    x.lineJoin = 'round';
    for (const [c, l] of [['#2b2119', 26], ['#d8a867', 18]]) {
      x.strokeStyle = c;
      x.lineWidth = l;
      x.beginPath();
      outline.forEach(([a, b]) => x.lineTo(w / 2 + a * 1.35, h / 2 + b * 1.35));
      x.closePath();
      x.stroke();
    }
  });
