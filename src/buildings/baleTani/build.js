import * as THREE from 'three';
import { defaultParams } from './params.js';
import { validateParams } from './validate.js';
import { buildInterior } from './interior.js';
import { buildWalls } from './walls.js';
import { getMaterials } from '../../shared/materials.js';
import { namedGroup, box } from '../../shared/parts.js';
import { createInstancedBoxes } from '../../shared/post.js';
import { createRoofMesh } from '../../shared/thatch.js';
import { makeProfiles, roofHeightAt, buildRoofData } from '../../shared/roofMath.js';
import { getPartInfo } from '../../content/konten.js';

const NAMA = 'Bale Tani';
const info = (id) => getPartInfo(NAMA, id);

// Geser kecil agar muka yang seharusnya berimpit tidak sebidang persis (mencegah z-fighting). Bukan ukuran desain.
const COPLANAR_EPS = 0.005;

function buildFoundation(p, mats) {
  const g = namedGroup('Foundation');
  const { footprint: fp, plinth } = p;
  g.add(box(fp.width, plinth.height, fp.depth, mats.plaster, [0, plinth.height / 2, 0], { ...info('pondasi'), walkable: true }));
  // Undakan: tingkat bawah lebih lebar di sisi depan dan samping.
  g.add(box(
    fp.width + 2 * plinth.stepOut, plinth.stepHeight, fp.depth + plinth.stepOut - COPLANAR_EPS, mats.plaster,
    [0, plinth.stepHeight / 2, (plinth.stepOut + COPLANAR_EPS) / 2], { ...info('pondasi'), walkable: true },
  ));
  return g;
}

/** Rangka kayu di garis dinding: tiang sampai bawah atap, balok atas keliling, kusen pintu/jendela. */
function buildStructure(p, mats) {
  const g = namedGroup('Structure');
  const { footprint: fp, plinth, wall, door, window: win, roof } = p;
  const halfW = fp.width / 2, halfD = fp.depth / 2, f = wall.frame;
  const o = f / 2 - wall.thickness; // pusat tiang relatif muka luar: menutup tebal dinding, menonjol keluar
  const y0 = plinth.height, wallTop = plinth.height + wall.height;
  const profiles = makeProfiles(roof, fp);

  const postXZ = [
    [halfW + o, halfD + o], [-halfW - o, halfD + o], [halfW + o, -halfD - o], [-halfW - o, -halfD - o], // sudut
    [door.width / 2 + f / 2, halfD + o], [-door.width / 2 - f / 2, halfD + o], // kusen pintu
    [halfW + o, 0], [-halfW - o, 0], // tengah dinding samping
    [0, -halfD - o], // tengah dinding belakang
  ];
  for (const s of [-1, 1]) {
    postXZ.push([s * (win.offsetX - win.width / 2 - f / 2), halfD + o], [s * (win.offsetX + win.width / 2 + f / 2), halfD + o]);
  }

  const items = postXZ.map(([x, z]) => {
    const top = Math.max(wallTop, (roofHeightAt(profiles, roof, x, z) ?? wallTop) - roof.thickness);
    return { position: [x, (y0 + top) / 2, z], size: [f, top - y0, f] };
  });

  // Balok atas keliling, di atas dinding, plus belandar melintang untuk menopang keluquq & belanjaq (tidak melayang saat potong atap).
  const yb = wallTop + f / 2;
  const innerD = fp.depth - 2 * wall.thickness;
  const zPetaran = innerD / 2 - p.interior.petaranDepth;
  const q = p.interior.keluquq;
  const beamSpanX = fp.width + 2 * o + f;
  items.push(
    { position: [0, yb, halfD + o], size: [beamSpanX, f, f] },
    { position: [0, yb, -halfD - o], size: [beamSpanX, f, f] },
    { position: [halfW + o, yb, 0], size: [f, f, fp.depth + 2 * o + f] },
    { position: [-halfW - o, yb, 0], size: [f, f, fp.depth + 2 * o + f] },
    { position: [0, yb, zPetaran - q.bearerRadius], size: [beamSpanX, f, f * 0.8] },
    { position: [0, yb, zPetaran - q.depth + q.bearerRadius], size: [beamSpanX, f, f * 0.8] },
    { position: [0, yb, p.interior.kitchen.belanjaq.z], size: [beamSpanX, f, f * 0.8] },
  );

  // Kusen atas pintu; ambang dan kusen atas jendela.
  items.push({ position: [0, y0 + door.height + f / 2, halfD + o], size: [door.width + 2 * f, f, f] });
  for (const s of [-1, 1]) {
    const x = s * win.offsetX, w = win.width + 2 * f;
    items.push(
      { position: [x, y0 + win.sill - f / 2, halfD + o], size: [w, f, f] },
      { position: [x, y0 + win.sill + win.height + f / 2, halfD + o], size: [w, f, f] },
    );
  }

  g.add(createInstancedBoxes(items, mats.wood, info('rangka')));
  return g;
}

function buildRoof(p, mats) {
  const g = namedGroup('Roof');
  g.add(createRoofMesh(buildRoofData(p.roof, p.footprint), mats, info('atap'), info('gable')));
  return g;
}

/**
 * Bale Tani (module contract): origin = pusat denah di tanah, meter, +Y atas, pintu menghadap +Z.
 * @returns {THREE.Group}
 */
export function build(params = defaultParams) {
  const p = validateParams(params);
  const mats = getMaterials();
  const group = namedGroup('baleTani');
  group.userData = { id: 'baleTani', namaIndonesia: NAMA, namaSasak: null };

  const walls = namedGroup('Walls');
  walls.add(buildWalls(p, mats));

  group.add(buildFoundation(p, mats), buildStructure(p, mats), walls, buildRoof(p, mats), buildInterior(p, mats));
  return group;
}
