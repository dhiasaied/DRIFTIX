import * as THREE from 'three';
import * as T from '../lib/textures.js';

const once = (fn) => {
  let v;
  return () => (v ||= fn());
};

/*
 * Cardboard is matte, so integrated and mobile GPUs get Lambert shading: it looks
 * almost the same and costs far less per pixel. The high tier keeps full PBR.
 */
let pbr = true;
export const setPbr = (v) => (pbr = v);
export const matte = ({ roughness, ...rest }) => (pbr ? new THREE.MeshStandardMaterial({ roughness, ...rest }) : new THREE.MeshLambertMaterial(rest));

/* Shared materials. Everything made of paper uses one map and vertex colours. */
export const paper = once(() => matte({ map: T.paperTex(), vertexColors: true, roughness: 0.88 }));
export const flat = once(() => new THREE.MeshLambertMaterial({ map: T.paperTex(), vertexColors: true }));
export const plain = once(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
export const road = once(() => matte({ map: T.roadTex(), roughness: 0.78 }));
export const kerb = once(() => matte({ map: T.kerbTex(), roughness: 0.8 }));
export const edge = once(() => new THREE.MeshLambertMaterial({ map: T.edgeTex(), side: THREE.DoubleSide }));
export const checker = once(() => matte({ map: T.checkerTex(), roughness: 0.8 }));
export const paint = once(() => new THREE.MeshLambertMaterial({ color: '#fbf4e2' }));
export const foam = once(() => matte({ vertexColors: true, roughness: 0.95, map: T.paperTex() }));
export const bulb = once(() => new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false }));
export const mat = once(() => matte({ map: T.matTex(), roughness: 0.92 }));
