import * as THREE from 'three';
import { build as buildBaleTani } from '../buildings/baleTani/build.js';

/**
 * Tata letak desa. Tahap 1: hanya Bale Tani di origin. (Bale Bonter & Bale Lumbung menyusul di tahap 2.)
 * @returns {{ group: THREE.Group, buildings: THREE.Group[] }}
 */
export function createVillage() {
  const group = new THREE.Group();
  group.name = 'Desa';
  const baleTani = buildBaleTani();
  group.add(baleTani);
  return { group, buildings: [baleTani] };
}
