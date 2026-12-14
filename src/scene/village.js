import * as THREE from 'three';
import { build as buildBaleTani } from '../buildings/baleTani/build.js';
import { build as buildBaleBonder } from '../buildings/baleBonder/build.js';
import { build as buildBaleLumbung } from '../buildings/baleLumbung/build.js';
import { namedGroup } from '../shared/parts.js';

/**
 * Tata letak desa: bangunan mengelilingi halaman, fasad (+Z lokal) menghadap pusat. Rotasi hanya kelipatan 90°
 * agar kotak tabrakan tetap pas. Skala tiap bangunan disesuaikan terhadap tinggi manusia rata-rata Indonesia (165 cm).
 * Satu-satunya daftar bangunan; tampilan, tombol, tabrakan, dan bayangan diturunkan dari sini.
 */
export const VILLAGE_LAYOUT = [
  { id: 'baleTani', build: buildBaleTani, position: [-11.5, 0, 0], rotationY: Math.PI / 2, scale: 1.08 },
  { id: 'baleBonder', build: buildBaleBonder, position: [0, 0, -11.5], rotationY: 0, scale: 1.15 },
  { id: 'baleLumbung', build: buildBaleLumbung, position: [11.5, 0, 0], rotationY: -Math.PI / 2, scale: 1.0 },
];

/**
 * @returns {{ group: THREE.Group, buildings: THREE.Group[], bounds: THREE.Box3 }}
 *   buildings = bangunan yang ada di desa; bounds = kotak batas seluruh desa.
 */
export function createVillage() {
  const group = namedGroup('Desa');
  const buildings = [];
  for (const entry of VILLAGE_LAYOUT) {
    const object = entry.build();
    object.position.set(...entry.position);
    object.rotation.y = entry.rotationY;
    if (entry.scale && entry.scale !== 1) object.scale.setScalar(entry.scale);
    group.add(object);
    buildings.push(object);
  }
  group.updateMatrixWorld(true);
  return { group, buildings, bounds: new THREE.Box3().setFromObject(group) };
}
