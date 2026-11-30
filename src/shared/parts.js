// Pembantu kecil yang dipakai semua builder bangunan.
import * as THREE from 'three';
import { boxWithWorldUV } from './wallPanel.js';

export function namedGroup(name) {
  const g = new THREE.Group();
  g.name = name;
  return g;
}

/** Balok dengan UV dalam meter, melempar dan menerima bayangan. position = pusat balok. */
export function box(w, h, d, material, position, userData) {
  const m = new THREE.Mesh(boxWithWorldUV(w, h, d), material);
  m.position.set(...position);
  m.castShadow = m.receiveShadow = true;
  if (userData) m.userData = userData;
  return m;
}

/** Mesh dari data {positions, uvs, indices} (lihat roofMath.js); normal dihitung dari segitiga. */
export function meshFromPart(part, material, userData = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(part.positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(part.uvs, 2));
  g.setIndex(new THREE.BufferAttribute(part.indices, 1));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  m.userData = { ...userData };
  return m;
}
