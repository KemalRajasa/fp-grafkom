import * as THREE from 'three';
import { createWallPanel, boxWithWorldUV } from '../../shared/wallPanel.js';
import { createInstancedBoxes } from '../../shared/post.js';
import { getPartInfo } from '../../content/konten.js';

const NAMA = 'Bale Tani';
const info = (id) => getPartInfo(NAMA, id);

/**
 * Panel dinding yang diputar agar muka luarnya menghadap `facing` ('front' +Z, 'back' −Z, 'right' +X, 'left' −X).
 * center = pusat tepi bawah panel di muka luar (koordinat bangunan).
 */
function placedPanel(facing, center, opts) {
  const g = createWallPanel(opts);
  g.rotation.y = { front: 0, back: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 }[facing];
  g.position.set(...center);
  return g;
}

/** Isi group Walls: empat dinding anyaman bambu (depan dengan bukaan), daun pintu, jeruji. */
export function buildWalls(p, mats) {
  const group = new THREE.Group();
  const { footprint: fp, plinth, wall, door, window: win } = p;
  const halfW = fp.width / 2, halfD = fp.depth / 2;
  const t = wall.thickness;
  const y0 = plinth.height;
  const panel = (openings, width) => ({
    width, height: wall.height, thickness: t, material: mats.bamboo, userData: info('dinding'), openings,
  });

  // Depan: lubang pintu dan dua jendela, dilebarkan selebar rangka (f) di setiap sisi berkusen agar kusen kayu
  // mengisi pita itu (tanpa muka sebidang dengan dinding → tanpa z-fighting). Belakang: polos.
  const f = wall.frame;
  group.add(placedPanel('front', [0, y0, halfD], panel([
    { x: 0, y0: 0, w: door.width + 2 * f, h: door.height + f },
    { x: -win.offsetX, y0: win.sill - f, w: win.width + 2 * f, h: win.height + 2 * f },
    { x: win.offsetX, y0: win.sill - f, w: win.width + 2 * f, h: win.height + 2 * f },
  ], fp.width)));
  group.add(placedPanel('back', [0, y0, -halfD], panel([], fp.width)));

  // Samping: di antara dinding depan dan belakang (menghindari tumpang tindih di sudut).
  for (const [facing, x] of [['right', halfW], ['left', -halfW]]) {
    group.add(placedPanel(facing, [x, y0, 0], panel([], fp.depth - 2 * t)));
  }

  // Daun pintu kayu, berengsel di kusen kiri, terbuka ke dalam.
  const hinge = new THREE.Group();
  hinge.position.set(-door.width / 2, y0, halfD - t / 2);
  hinge.rotation.y = THREE.MathUtils.degToRad(door.openAngleDeg);
  const leaf = new THREE.Mesh(boxWithWorldUV(door.width, door.height, door.thickness), mats.wood);
  leaf.position.set(door.width / 2, door.height / 2, -door.thickness / 2);
  leaf.castShadow = leaf.receiveShadow = true;
  leaf.userData = info('pintu');
  hinge.add(leaf);
  group.add(hinge);

  // Jeruji jendela: satu InstancedMesh untuk kedua jendela.
  const bars = [];
  for (const cx of [-win.offsetX, win.offsetX]) {
    for (let i = 1; i <= win.bars; i++) {
      bars.push({
        position: [cx - win.width / 2 + (i * win.width) / (win.bars + 1), y0 + win.sill + win.height / 2, halfD - t / 2],
        size: [win.barSize, win.height, win.barSize],
      });
    }
  }
  group.add(createInstancedBoxes(bars, mats.wood, info('jendela')));

  return group;
}
