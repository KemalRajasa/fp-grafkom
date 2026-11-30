import * as THREE from 'three';

const unitBox = new THREE.BoxGeometry(1, 1, 1);

/**
 * Banyak balok/tiang sekaligus dalam satu InstancedMesh (satu geometri kotak satuan bersama).
 * @param {Array<{position:[number,number,number], size:[number,number,number]}>} items  position = pusat kotak
 */
export function createInstancedBoxes(items, material, userData = {}) {
  const mesh = new THREE.InstancedMesh(unitBox, material, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  items.forEach((it, i) => {
    m.compose(p.set(...it.position), q, s.set(...it.size));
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
