import * as THREE from 'three';

/**
 * Benda putar (periuk, wajan, tempayan, keranjang) dari profil radius-tinggi.
 * @param {Array<[number, number]>} profile  [radius, y] dalam meter, dari dasar (y = 0) ke bibir.
 */
export function createVessel(profile, material, userData = {}) {
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { ...userData };
  return mesh;
}
