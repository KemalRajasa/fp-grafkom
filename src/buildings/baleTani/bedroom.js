import { namedGroup, box } from '../../shared/parts.js';
import { createInstancedCylinders } from '../../shared/post.js';
import { createVessel } from '../../shared/vessel.js';
import { getPartInfo } from '../../content/konten.js';
import { bedroomLayout } from './bedroomLayout.js';

const NAMA = 'Bale Tani';
const info = (id) => getPartInfo(NAMA, id);

function named(mesh, name) {
  mesh.name = name;
  return mesh;
}

/** Kamar anak gadis di sisi kanan bale-dalem: balai + kasur, dan geguluq (para-para) dengan bakul di atasnya. */
export function buildBedroom(p, mats) {
  const g = namedGroup('KamarGadis');
  const L = bedroomLayout(p);

  g.add(named(createInstancedCylinders(L.posts, mats.bamboo, info('geguluq')), 'TiangGeguluq'));
  g.add(named(createInstancedCylinders(L.slats, mats.bamboo, info('geguluq')), 'ParaParaGeguluq'));

  const bakul = namedGroup('Bakul');
  for (const base of L.baskets) {
    const m = createVessel(p.interior.bedroom.geguluq.basketProfile, mats.bamboo, info('geguluq'));
    m.name = 'KeranjangBakul';
    m.position.set(...base);
    bakul.add(m);
  }
  g.add(bakul);

  g.add(named(box(...L.board.size, mats.bamboo, L.board.position, info('kasur')), 'Balai'));
  g.add(named(box(...L.mattress.size, mats.cloth, L.mattress.position, info('kasur')), 'Kasur'));
  return g;
}
