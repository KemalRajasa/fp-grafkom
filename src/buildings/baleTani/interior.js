import * as THREE from 'three';
import { namedGroup, box } from '../../shared/parts.js';
import { createInstancedBoxes, createInstancedCylinders } from '../../shared/post.js';
import { placeWallPanel } from '../../shared/wallPanel.js';
import { getPartInfo } from '../../content/konten.js';
import { interiorLayout } from './interiorLayout.js';
import { buildKitchen } from './kitchen.js';
import { buildBedroom } from './bedroom.js';

const NAMA = 'Bale Tani';
const info = (id) => getPartInfo(NAMA, id);

// Bidang lantai petaran dinaikkan sedikit di atas puncak pondasi. Bukan ukuran desain.
const FLOOR_LIFT = 0.001;

/** Lantai tiga tingkat (tanah liat), anak tangga, sekat, dapur, kamar gadis, dan keluquq (rak gantung di sesangkok). */
export function buildInterior(p, mats) {
  const g = namedGroup('Interior');
  const { footprint: fp, wall } = p;
  const L = interiorLayout(p);

  // Petaran: hanya bidang (pondasi sudah menjadi alasnya); UV dalam meter.
  const w = fp.width - 2 * wall.thickness, d = L.petaran.z1 - L.petaran.z0;
  const geometry = new THREE.PlaneGeometry(w, d);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
  const petaran = new THREE.Mesh(geometry, mats.earth);
  petaran.name = 'Lantai';
  petaran.rotation.x = -Math.PI / 2;
  petaran.position.set(0, L.petaran.y + FLOOR_LIFT, (L.petaran.z0 + L.petaran.z1) / 2);
  petaran.receiveShadow = true;
  petaran.userData = info('petaran');
  g.add(petaran);

  for (const [name, id, slab] of [['LantaiSesangkok', 'sesangkok', L.sesangkok], ['LantaiBaleDalem', 'bale-dalem', L.dalem]]) {
    const m = box(...slab.box.size, mats.earth, slab.box.position, info(id));
    m.name = name;
    g.add(m);
  }

  const stairs = createInstancedBoxes(L.stairs, mats.earth, info('anak-tangga'));
  stairs.name = 'AnakTangga';
  g.add(stairs);

  for (const [name, panel, thickness] of [
    ['SekatBaleDalem', L.partition, p.interior.partition.thickness],
    ['SekatKamar', L.divider, p.interior.divider.thickness],
  ]) {
    const s = placeWallPanel(panel.facing, panel.center, {
      width: panel.width, height: panel.height, thickness, openings: panel.openings,
      material: mats.bamboo, userData: info('sekat'),
    });
    s.name = name;
    g.add(s);
  }
  g.add(buildKitchen(p, mats));
  g.add(buildBedroom(p, mats));
  g.add(buildKeluquq(L.keluquq, mats));
  return g;
}

function buildKeluquq(K, mats) {
  const q = namedGroup('Keluquq');
  for (const [name, items, material] of [
    ['BilahKeluquq', K.slats, mats.bamboo], ['BalokKeluquq', K.bearers, mats.bamboo], ['TaliKeluquq', K.ropes, mats.woodDark],
  ]) {
    const m = createInstancedCylinders(items, material, info('keluquq'));
    m.name = name;
    q.add(m);
  }
  return q;
}
