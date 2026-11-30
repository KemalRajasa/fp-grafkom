import { meshFromPart, namedGroup } from './parts.js';

/**
 * Mesh atap dari data bagian atap: top/cap/band (alang-alang), bottom (sisi bawah), gable (kayu gelap).
 * Hanya bagian yang ada pada `roofData` yang dibuat.
 * @returns {THREE.Group} bernama 'RoofShell'
 */
export function createRoofMesh(roofData, materials, userData = {}, gableUserData = {}) {
  const group = namedGroup('RoofShell');
  const parts = [
    ['top', materials.thatch, userData],
    ['cap', materials.thatch, userData],
    ['bottom', materials.thatchUnder, userData],
    ['band', materials.thatch, userData],
    ['gable', materials.woodDark, gableUserData],
  ];
  for (const [name, material, ud] of parts) {
    if (!roofData[name]) continue;
    const mesh = meshFromPart(roofData[name], material, ud);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
