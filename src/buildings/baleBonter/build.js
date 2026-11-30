import * as THREE from 'three';
import { defaultParams } from './params.js';
import { validateParams } from './validate.js';
import { wallPostPositions, upperFramePositions, upperFrameBeams, upperEaveHeight } from './layout.js';
import { getMaterials } from '../../shared/materials.js';
import { namedGroup, box, meshFromPart } from '../../shared/parts.js';
import { placeWallPanel } from '../../shared/wallPanel.js';
import { createInstancedBoxes } from '../../shared/post.js';
import { createRoofMesh } from '../../shared/thatch.js';
import { buildFrustumData, buildPyramidRoofData, pyramidHeightAt, hipRafterTransforms } from '../../shared/roofMath.js';
import { getPartInfo } from '../../content/konten.js';

const NAMA = 'Bale Bonter';
const info = (id) => getPartInfo(NAMA, id);

// Jarak lantai di atas muka pondasi agar tidak sebidang (mencegah z-fighting). Bukan ukuran desain.
const FLOOR_LIFT = 0.005;

/** Pondasi batu: limas persegi terpancung, bawah lebih lebar dari atas. */
function buildFoundation({ footprint, plinth }, mats) {
  const g = namedGroup('Foundation');
  const half = footprint.side / 2;
  const data = buildFrustumData({ bottomHalf: half + plinth.batter, topHalf: half, bottomY: 0, topY: plinth.height });
  g.add(meshFromPart(data.sides, mats.stone, info('pondasi')), meshFromPart(data.cap, mats.stone, info('pondasi')));
  return g;
}

/** Tiang dinding (termasuk kusen pintu) dan ambang atas pintu di antara kedua kusen. */
function buildStructure(p, mats) {
  const g = namedGroup('Structure');
  const { footprint, plinth, wall, posts, door } = p;
  const s = posts.size;
  const items = wallPostPositions(p).map(([x, z]) => ({
    position: [x, plinth.height + wall.height / 2, z],
    size: [s, wall.height, s],
  }));
  g.add(createInstancedBoxes(items, mats.wood, info('tiang')));
  g.add(box(door.width, s, s, mats.wood, [0, plinth.height + door.height + s / 2, (footprint.side - s) / 2], info('tiang')));
  return g;
}

/** Empat panel anyaman bambu, muka luarnya mundur dari muka tiang. Depan berlubang selebar pintu + kusen. */
function buildWalls({ footprint, plinth, wall, posts, door }, mats) {
  const g = namedGroup('Walls');
  const face = footprint.side / 2 - wall.recess;
  const y0 = plinth.height;
  const panel = (width, openings = []) => ({
    width, height: wall.height, thickness: wall.thickness, openings, material: mats.bamboo, userData: info('dinding'),
  });
  const doorway = { x: 0, y0: 0, w: door.width + 2 * posts.size, h: door.height + posts.size };
  g.add(
    placeWallPanel('front', [0, y0, face], panel(2 * face, [doorway])),
    placeWallPanel('back', [0, y0, -face], panel(2 * face)),
    // Samping: di antara dinding depan dan belakang (menghindari tumpang tindih di sudut).
    placeWallPanel('right', [face, y0, 0], panel(2 * (face - wall.thickness))),
    placeWallPanel('left', [-face, y0, 0], panel(2 * (face - wall.thickness))),
  );
  return g;
}

/** Tiang pendek di puncak atap utama sampai sisi bawah atap atas, dengan balok kaki. */
function buildUpperFrame(p, upperShape, mats) {
  const { roof, upperRoof, upperFrame } = p;
  const s = upperFrame.size, y0 = roof.topHeight;
  const posts = upperFramePositions(p).map(([x, z]) => {
    const top = pyramidHeightAt(upperShape, Math.max(Math.abs(x), Math.abs(z))) - upperRoof.thickness;
    return { position: [x, (y0 + top) / 2, z], size: [s, top - y0, s] };
  });
  const beams = upperFrameBeams(p).map(({ x, z, length, axis }) => ({
    position: [x, y0 + s / 2, z],
    size: axis === 'x' ? [length, s, s] : [s, s, length],
  }));
  const mesh = createInstancedBoxes([...posts, ...beams], mats.wood, info('atap-atas'));
  mesh.name = 'RangkaAtapAtas';
  return mesh;
}

function buildRoof(p, mats) {
  const g = namedGroup('Roof');
  const { roof, upperRoof, hipRafter } = p;
  const main = {
    eaveHalf: roof.eaveHalfWidth, topHalf: roof.topHalfWidth,
    eaveY: roof.eaveHeight, topY: roof.topHeight, thickness: roof.thickness,
  };
  const upper = {
    eaveHalf: upperRoof.eaveHalfWidth, topHalf: upperRoof.topHalfWidth,
    eaveY: upperEaveHeight(p), topY: upperRoof.apexHeight, thickness: upperRoof.thickness,
  };

  const mainMesh = createRoofMesh(buildPyramidRoofData(main), mats, info('atap'));
  mainMesh.name = 'AtapUtama';
  const upperMesh = createRoofMesh(buildPyramidRoofData(upper), mats, info('atap-atas'));
  upperMesh.name = 'AtapAtas';

  const rafters = createInstancedBoxes(hipRafterTransforms({ ...main, ...hipRafter }), mats.wood, info('jurai'));
  rafters.name = 'Jurai';

  g.add(mainMesh, upperMesh, buildUpperFrame(p, upper, mats), rafters);
  return g;
}

/** Interior Tahap 1–3: hanya lantai (aturan interior di CLAUDE.md). */
function buildInterior({ footprint, plinth, wall }, mats) {
  const g = namedGroup('Interior');
  const width = footprint.side - 2 * (wall.recess + wall.thickness);
  const geometry = new THREE.PlaneGeometry(width, width);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * width); // UV dalam meter
  const floor = new THREE.Mesh(geometry, mats.stone);
  floor.name = 'Lantai';
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = plinth.height + FLOOR_LIFT;
  floor.receiveShadow = true;
  g.add(floor);
  return g;
}

/**
 * Bale Bonter (module contract): origin = pusat denah di tanah, meter, +Y atas, pintu menghadap +Z.
 * @returns {THREE.Group}
 */
export function build(params = defaultParams) {
  const p = validateParams(params);
  const mats = getMaterials();
  const group = namedGroup('baleBonter');
  group.userData = { id: 'baleBonter', namaIndonesia: NAMA, namaSasak: null };
  group.add(buildFoundation(p, mats), buildStructure(p, mats), buildWalls(p, mats), buildRoof(p, mats), buildInterior(p, mats));
  return group;
}
