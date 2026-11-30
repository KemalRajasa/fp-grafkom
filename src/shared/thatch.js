import * as THREE from 'three';

function toGeometry(part) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(part.positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(part.uvs, 2));
  g.setIndex(new THREE.BufferAttribute(part.indices, 1));
  g.computeVertexNormals();
  return g;
}

/**
 * Mesh atap dari buildRoofData: top/band (alang-alang), bottom (sisi bawah), gable (kayu gelap).
 * @returns {THREE.Group} bernama 'RoofShell'
 */
export function createRoofMesh(roofData, materials, userData = {}, gableUserData = {}) {
  const group = new THREE.Group();
  group.name = 'RoofShell';
  const parts = [
    ['top', materials.thatch, userData],
    ['bottom', materials.thatchUnder, userData],
    ['band', materials.thatch, userData],
    ['gable', materials.woodDark, gableUserData],
  ];
  for (const [name, material, ud] of parts) {
    const mesh = new THREE.Mesh(toGeometry(roofData[name]), material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { ...ud };
    group.add(mesh);
  }
  return group;
}
