import * as THREE from 'three';
import { namedGroup } from '../../shared/parts.js';
import { createInstancedBoxes, createInstancedCylinders } from '../../shared/post.js';
import { createVessel } from '../../shared/vessel.js';
import { getPartInfo } from '../../content/konten.js';
import { kitchenLayout } from './kitchenLayout.js';

const NAMA = 'Bale Tani';
const info = (id) => getPartInfo(NAMA, id);

function vessel(name, id, profile, material, base) {
  const m = createVessel(profile, material, info(id));
  m.name = name;
  m.position.set(...base);
  return m;
}

function named(mesh, name) {
  mesh.name = name;
  return mesh;
}

/** Dapur di sisi kiri bale-dalem: sempare, selau, jangkih (periuk, wajan), belanjaq, ampera. */
export function buildKitchen(p, mats) {
  const g = namedGroup('Dapur');
  const k = p.interior.kitchen;
  const L = kitchenLayout(p);

  const sempare = namedGroup('Sempare');
  sempare.add(named(createInstancedCylinders(L.sempare.posts, mats.bamboo, info('sempare')), 'TiangSempare'));
  sempare.add(named(createInstancedBoxes(L.sempare.shelves, mats.bamboo, info('sempare')), 'PapanSempare'));
  const periukRak = namedGroup('PeriukRak');
  for (const base of L.sempare.pots) periukRak.add(vessel('PeriukRak', 'periuk', k.periuk.profile, mats.sootClay, base));
  sempare.add(periukRak);
  g.add(sempare);

  g.add(vessel('Selau', 'selau', k.selau.profile, mats.clay, L.selau));
  g.add(named(createInstancedBoxes(L.jangkih.boxes, mats.clay, info('jangkih')), 'Jangkih'));
  g.add(vessel('PeriukTungku', 'periuk', k.periuk.profile, mats.sootClay, L.jangkih.potBase));
  g.add(vessel('WajanTungku', 'wajan', k.wajan.profile, mats.sootClay, L.jangkih.wajanBase));

  // Api tungku: bara menyala sendiri + satu lampu hangat tanpa bayangan (ringan).
  const api = namedGroup('ApiTungku');
  api.add(named(createInstancedBoxes(L.fire.embers, mats.ember, info('jangkih')), 'Bara'));
  const cahaya = new THREE.PointLight(k.fire.color, k.fire.intensity, k.fire.distance, k.fire.decay);
  cahaya.name = 'CahayaTungku';
  cahaya.position.set(...L.fire.light);
  cahaya.castShadow = false;
  api.add(cahaya);
  g.add(api);

  const belanjaq = namedGroup('Belanjaq');
  belanjaq.add(vessel('KeranjangBelanjaq', 'belanjaq', k.belanjaq.profile, mats.bamboo, L.belanjaq.base));
  belanjaq.add(named(createInstancedCylinders([L.belanjaq.rope], mats.woodDark, info('belanjaq')), 'TaliBelanjaq'));
  g.add(belanjaq);

  const ampera = namedGroup('Ampera');
  ampera.add(named(createInstancedBoxes(L.ampera.boards, mats.woodDark, info('ampera')), 'PetiAmpera'));
  ampera.add(named(createInstancedCylinders(L.ampera.logs, mats.wood, info('ampera')), 'KayuBakar'));
  g.add(ampera);

  return g;
}
