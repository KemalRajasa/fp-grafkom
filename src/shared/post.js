import * as THREE from 'three';

const unitBox = new THREE.BoxGeometry(1, 1, 1);
// Silinder satuan (radius 1, tinggi 1, sumbu Y), dibagi semua instance.
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 12);
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Banyak balok/tiang sekaligus dalam satu InstancedMesh (satu geometri kotak satuan bersama).
 * @param {Array<{position:number[], size:number[], direction?:number[]}>} items  position = pusat kotak;
 *   direction (opsional) = arah sumbu +Z lokal, dengan +Y lokal sedekat mungkin ke atas (balok tidak terpuntir).
 */
export function createInstancedBoxes(items, material, userData = {}) {
  const mesh = new THREE.InstancedMesh(unitBox, material, items.length);
  const m = new THREE.Matrix4();
  const s = new THREE.Vector3();
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  items.forEach((it, i) => {
    if (it.direction) {
      z.set(...it.direction).normalize();
      x.crossVectors(UP, z);
      if (x.lengthSq() < 1e-12) x.set(1, 0, 0); // balok tegak lurus ke atas/bawah
      x.normalize();
      y.crossVectors(z, x);
      m.makeBasis(x, y, z);
    } else {
      m.identity();
    }
    m.scale(s.set(...it.size)).setPosition(...it.position);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { ...userData };
  return mesh;
}

/**
 * Banyak silinder sekaligus dalam satu InstancedMesh (tiang bambu, kayu bakar, tali).
 * @param {Array<{position:number[], radius:number, length:number, direction?:number[]}>} items
 *   position = pusat silinder; sumbu silinder = direction (default [0, 1, 0]).
 */
export function createInstancedCylinders(items, material, userData = {}) {
  const mesh = new THREE.InstancedMesh(unitCylinder, material, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  items.forEach((it, i) => {
    dir.set(...(it.direction ?? [0, 1, 0])).normalize();
    q.setFromUnitVectors(UP, dir);
    m.compose(p.set(...it.position), q, s.set(it.radius, it.length, it.radius));
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { ...userData };
  return mesh;
}
