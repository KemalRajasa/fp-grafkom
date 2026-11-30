import * as THREE from 'three';
import { build as buildBaleTani } from '../buildings/baleTani/build.js';
import { build as buildBaleBonter } from '../buildings/baleBonter/build.js';
import { getMaterials } from '../shared/materials.js';
import { namedGroup } from '../shared/parts.js';
import { createInstancedBoxes } from '../shared/post.js';

/**
 * Tata letak desa: bangunan mengelilingi halaman, fasad (+Z lokal) menghadap pusat. Rotasi hanya kelipatan 90°
 * agar kotak tabrakan tetap pas. Satu-satunya daftar bangunan; tampilan, tombol, tabrakan, dan bayangan diturunkan
 * dari sini.
 *
 * Memasang modul Bale Lumbung: impor `build`-nya, lalu ganti `placeholder` pada entri 'baleLumbung' dengan `build`.
 */
export const VILLAGE_LAYOUT = [
  { id: 'baleTani', build: buildBaleTani, position: [-9, 0, 0], rotationY: Math.PI / 2 },
  { id: 'baleBonter', build: buildBaleBonter, position: [0, 0, -9], rotationY: 0 },
  {
    id: 'baleLumbung',
    placeholder: { width: 4, depth: 4, lineWidth: 0.15, lineHeight: 0.04 },
    position: [9, 0, 0],
    rotationY: -Math.PI / 2,
  },
];

/** Penanda tempat bangunan yang belum ada: bingkai datar di tanah, bukan model, tidak bisa dipilih. */
function buildSlot(id, { width, depth, lineWidth, lineHeight }) {
  const g = namedGroup(`slot${id[0].toUpperCase()}${id.slice(1)}`);
  const y = lineHeight / 2;
  const x = (width - lineWidth) / 2, z = (depth - lineWidth) / 2;
  g.add(createInstancedBoxes(
    [
      { position: [0, y, z], size: [width, lineHeight, lineWidth] },
      { position: [0, y, -z], size: [width, lineHeight, lineWidth] },
      { position: [x, y, 0], size: [lineWidth, lineHeight, depth - 2 * lineWidth] },
      { position: [-x, y, 0], size: [lineWidth, lineHeight, depth - 2 * lineWidth] },
    ],
    getMaterials().stone,
  ));
  return g;
}

/**
 * @returns {{ group: THREE.Group, buildings: THREE.Group[], bounds: THREE.Box3 }}
 *   buildings = bangunan yang sudah ada (tanpa penanda); bounds = kotak batas seluruh desa.
 */
export function createVillage() {
  const group = namedGroup('Desa');
  const buildings = [];
  for (const entry of VILLAGE_LAYOUT) {
    const object = entry.build ? entry.build() : buildSlot(entry.id, entry.placeholder);
    object.position.set(...entry.position);
    object.rotation.y = entry.rotationY;
    group.add(object);
    if (entry.build) buildings.push(object);
  }
  group.updateMatrixWorld(true);
  return { group, buildings, bounds: new THREE.Box3().setFromObject(group) };
}
