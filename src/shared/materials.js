import * as THREE from 'three';

// Material bersama (dibuat sekali). Tahap ini: warna polos; tekstur CC0 ditambahkan oleh loadTextures (Task 12).
const COLORS = {
  thatch: 0xc9a25a,
  thatchUnder: 0x7a5a32,
  bamboo: 0xc8a46e,
  plaster: 0xe8e0cc,
  wood: 0x7a5230,
  woodDark: 0x3e2a18,
  ground: 0x6f7d45,
};

let materials = null;

/** @returns {{ thatch, thatchUnder, bamboo, plaster, wood, woodDark, ground }} MeshStandardMaterial bersama */
export function getMaterials() {
  if (!materials) {
    materials = {};
    for (const [name, color] of Object.entries(COLORS)) {
      materials[name] = new THREE.MeshStandardMaterial({ name, color, roughness: 0.9, metalness: 0 });
    }
  }
  return materials;
}
