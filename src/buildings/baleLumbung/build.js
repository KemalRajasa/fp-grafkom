import * as THREE from 'three';
import { defaultParams } from './params.js';
import { validateParams } from './validate.js';
import { makeArchProfile, buildLumbungRoofData, buildGableWallData } from './roofMath.js';
import { getMaterials } from '../../shared/materials.js';
import { namedGroup, box, meshFromPart } from '../../shared/parts.js';
import { createInstancedBoxes, createInstancedCylinders } from '../../shared/post.js';
import { buildFrustumData } from '../../shared/roofMath.js';
import { boxWithWorldUV } from '../../shared/wallPanel.js';
import { createVessel } from '../../shared/vessel.js';
import { getPartInfo } from '../../content/konten.js';

const NAMA = 'Bale Lumbung';
const info = (id) => getPartInfo(NAMA, id);

const COPLANAR_EPS = 0.004;

/** Pondasi batu/bata (batur), undakan depan kecil, dan 4 umpak batu di bawah tiang. */
function buildFoundation(p, mats) {
  const g = namedGroup('Foundation');
  const { plinth, structure } = p;

  const base = box(
    plinth.width, plinth.height, plinth.depth, mats.stone,
    [0, plinth.height / 2, 0], { ...info('pondasi'), walkable: true },
  );
  base.name = 'Batur';
  g.add(base);

  // Undakan kecil di sisi depan (+Z) untuk naik ke batur (terlihat di ref-3).
  const step = box(
    plinth.stepWidth, plinth.stepHeight, plinth.stepDepth, mats.stone,
    [0, plinth.stepHeight / 2, plinth.depth / 2 + plinth.stepDepth / 2 - COPLANAR_EPS],
    { ...info('pondasi'), walkable: true },
  );
  step.name = 'Undakan';
  g.add(step);

  // 4 umpak (batu sendi) limas terpancung menopang pangkal tiap tiang (ref-4).
  const umpakData = buildFrustumData({
    bottomHalf: plinth.umpakBottomHalf,
    topHalf: plinth.umpakTopHalf,
    bottomY: 0,
    topY: plinth.umpakHeight,
  });
  const hx = structure.postSpanX / 2;
  const hz = structure.postSpanZ / 2;
  const umpakGroup = namedGroup('Umpak');
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const u = namedGroup('UmpakTiang');
    u.position.set(sx * hx, plinth.height, sz * hz);
    u.add(
      meshFromPart(umpakData.sides, mats.stone, info('pondasi')),
      meshFromPart(umpakData.cap, mats.stone, info('pondasi')),
    );
    umpakGroup.add(u);
  }
  g.add(umpakGroup);
  return g;
}

/** 4 tiang kayu silindris, 4 jelepeng (anti-tikus), balok atas + gelagar lantai, dan balai duduk (berugaq). */
function buildStructure(p, mats) {
  const g = namedGroup('Structure');
  const { plinth, structure: st, berugaq: bg, chamber } = p;
  const hx = st.postSpanX / 2;
  const hz = st.postSpanZ / 2;
  const postBottom = plinth.height + plinth.umpakHeight;
  const beamBottom = st.chamberFloorY - chamber.floorThickness - st.beamSize;
  const postTop = beamBottom + st.beamSize * 0.5;
  const postLen = postTop - postBottom;

  // 1. Empat tiang utama silindris (saka).
  const corners = [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]];
  const posts = createInstancedCylinders(
    corners.map(([x, z]) => ({ position: [x, postBottom + postLen / 2, z], radius: st.postRadius, length: postLen })),
    mats.wood,
    info('tiang'),
  );
  posts.name = 'TiangUtama';
  g.add(posts);

  // 2. Empat piringan kayu anti-tikus (jelepeng) di puncak tiang tepat di bawah balok.
  const jelepengY = beamBottom - st.jelepengDrop - st.jelepengThickness / 2;
  const jelepeng = createInstancedCylinders(
    corners.map(([x, z]) => ({ position: [x, jelepengY, z], radius: st.jelepengRadius, length: st.jelepengThickness })),
    mats.woodDark,
    info('jelepeng'),
  );
  jelepeng.name = 'Jelepeng';
  g.add(jelepeng);

  // 3. Balok atas keliling + gelagar lantai ruang simpan padi.
  const bs = st.beamSize;
  const beamY = beamBottom + bs / 2;
  const overhang = 0.25;
  const beamItems = [
    // Balok keliling atas di atas 4 tiang
    { position: [0, beamY, hz], size: [st.postSpanX + bs + overhang * 2, bs, bs] },
    { position: [0, beamY, -hz], size: [st.postSpanX + bs + overhang * 2, bs, bs] },
    { position: [hx, beamY, 0], size: [bs, bs, st.postSpanZ + bs + overhang * 2] },
    { position: [-hx, beamY, 0], size: [bs, bs, st.postSpanZ + bs + overhang * 2] },
  ];
  // Gelagar melintang di bawah lantai ruang simpan
  const joistY = st.chamberFloorY - chamber.floorThickness - st.joistHeight / 2;
  const joistSpanX = st.postSpanX + overhang * 2 + 0.35;
  for (let i = 0; i < st.joistCount; i++) {
    const z = -chamber.depth / 2 + 0.15 + (i * (chamber.depth - 0.3)) / (st.joistCount - 1);
    beamItems.push({ position: [0, joistY, z], size: [joistSpanX, st.joistHeight, st.joistWidth] });
  }
  const upperFrame = createInstancedBoxes(beamItems, mats.wood, info('rangka'));
  upperFrame.name = 'RangkaAtas';
  g.add(upperFrame);

  // 4. Balai duduk di kolong (berugaq / bale-bale) di antara 4 tiang (ref-2, ref-3, ref-4).
  const bgGroup = namedGroup('Berugaq');
  const slatCenterY = bg.height - bg.slatRadius;
  const bgBeamY = slatCenterY - bg.slatRadius - bg.beamHeight / 2;
  const bgBeamItems = [
    // Balok memanjang kiri & kanan (menghubungkan tiang depan–belakang)
    { position: [-hx, bgBeamY, 0], size: [bg.beamWidth, bg.beamHeight, bg.depth - 0.1] },
    { position: [hx, bgBeamY, 0], size: [bg.beamWidth, bg.beamHeight, bg.depth - 0.1] },
    // Balok melintang depan, tengah, belakang
    { position: [0, bgBeamY, hz], size: [bg.width - 0.08, bg.beamHeight, bg.beamWidth] },
    { position: [0, bgBeamY, 0], size: [bg.width - 0.16, bg.beamHeight, bg.beamWidth] },
    { position: [0, bgBeamY, -hz], size: [bg.width - 0.08, bg.beamHeight, bg.beamWidth] },
  ];
  const bgBeams = createInstancedBoxes(bgBeamItems, mats.wood, info('berugaq'));
  bgBeams.name = 'BalokBerugaq';
  bgGroup.add(bgBeams);

  // Geladak bilah bambu berjajar + dua batang bambu besar pengapit tepi depan & belakang.
  const slats = [];
  const deckSpanZ = bg.depth - 2 * bg.railRadius * 2;
  for (let i = 0; i < bg.slatCount; i++) {
    const z = -deckSpanZ / 2 + (i * deckSpanZ) / (bg.slatCount - 1);
    slats.push({ position: [0, slatCenterY, z], radius: bg.slatRadius, length: bg.width - 0.06, direction: [1, 0, 0] });
  }
  // Bambu tepi besar (terlihat sangat jelas di ref-2, ref-3, ref-4)
  for (const sz of [1, -1]) {
    slats.push({
      position: [0, bg.height - bg.railRadius * 0.65, sz * (bg.depth / 2 - bg.railRadius)],
      radius: bg.railRadius,
      length: bg.width + 0.18,
      direction: [1, 0, 0],
    });
  }
  const deck = createInstancedCylinders(slats, mats.bamboo, info('berugaq'));
  deck.name = 'GeladakBerugaq';
  bgGroup.add(deck);

  g.add(bgGroup);

  // 5. Tangga bambu sandar di sisi depan (+Z) melewati bibir rok atap menuju pintu atas lumbung (klik / E untuk naik-turun).
  if (p.ladder) {
    const L = p.ladder;
    const footY = L.railRadius;
    const topY = st.chamberFloorY + p.door.sill + (L.topOverhang ?? 0.14);
    const dz = L.topZ - L.footZ;
    const dy = topY - footY;
    const len = Math.hypot(dz, dy);
    const items = [];
    for (const sx of [-1, 1]) {
      items.push({
        position: [sx * (L.width / 2), footY + dy / 2, (L.footZ + L.topZ) / 2],
        radius: L.railRadius,
        length: len,
        direction: [0, dy, dz],
      });
    }
    for (let i = 1; i <= L.rungCount; i++) {
      const t = (i / (L.rungCount + 1)) * 0.94;
      items.push({
        position: [0, footY + dy * t, L.footZ + dz * t],
        radius: L.rungRadius,
        length: L.width + L.railRadius * 1.4,
        direction: [1, 0, 0],
      });
    }
    const ladderMesh = createInstancedCylinders(items, mats.bamboo, {
      ...info('tangga-lumbung'),
      teleportTarget: 'baleLumbung',
      passable: true,
    });
    ladderMesh.name = 'TanggaLumbung';
    g.add(ladderMesh);
  }

  return g;
}

/** Dinding gable depan (+Z, berlubang pintu) & belakang (-Z), bambu penjepit horizontal, dan daun pintu bambu. */
function buildWalls(p, mats) {
  const g = namedGroup('Walls');
  const { roof, chamber, door, structure } = p;
  const floorY = structure.chamberFloorY;
  const P = makeArchProfile(roof, chamber.depth);

  // 1. Dinding gable depan (dengan bukaan pintu sungguhan) dan belakang (utuh).
  for (const [facing, name] of [['front', 'DindingDepan'], ['back', 'DindingBelakang']]) {
    const data = buildGableWallData(roof, chamber, facing === 'front' ? door : null, floorY, facing);
    const panel = namedGroup(name);
    const outerMesh = meshFromPart(data.outer, mats.thatch, info('dinding'));
    outerMesh.name = `${name}Luar`;
    const innerMesh = meshFromPart(data.inner, mats.bamboo, info('dinding'));
    innerMesh.name = `${name}Dalam`;
    panel.add(outerMesh, innerMesh);
    if (data.reveal) {
      const revealMesh = meshFromPart(data.reveal, mats.wood, info('dinding'));
      revealMesh.name = 'TepiBukaanPintu';
      panel.add(revealMesh);
    }
    g.add(panel);
  }

  // 2. Bambu penjepit horizontal melintang di muka luar dinding depan & belakang (ref-2, ref-3, ref-4, ref-5).
  const poles = [];
  const pr = chamber.poleRadius;
  for (const [sz, heights] of [[1, chamber.frontPoleHeights], [-1, chamber.backPoleHeights]]) {
    for (const y of heights) {
      const hw = P.innerXAt(y);
      if (hw <= 0.1) continue;
      poles.push({
        position: [0, y, sz * (P.wallHalfZ + pr * 0.85)],
        radius: pr,
        length: 2 * hw + 0.12,
        direction: [1, 0, 0],
      });
    }
  }
  const clampPoles = createInstancedCylinders(poles, mats.bamboo, info('dinding'));
  clampPoles.name = 'BambuPenjepit';
  g.add(clampPoles);

  // 3. Kusen pintu kayu/bambu di sekeliling bukaan pintu depan.
  const doorY0 = floorY + door.sill;
  const doorY1 = doorY0 + door.height;
  const fs = door.frameSize;
  const zFrame = P.wallHalfZ - chamber.wallThickness / 2 + 0.015;
  const frameDepth = chamber.wallThickness + 0.03;
  const frameItems = [
    { position: [-door.width / 2 - fs / 2, (doorY0 + doorY1) / 2, zFrame], size: [fs, door.height + 2 * fs, frameDepth] },
    { position: [door.width / 2 + fs / 2, (doorY0 + doorY1) / 2, zFrame], size: [fs, door.height + 2 * fs, frameDepth] },
    { position: [0, doorY0 - fs / 2, zFrame], size: [door.width, fs, frameDepth] },
    { position: [0, doorY1 + fs / 2, zFrame], size: [door.width, fs, frameDepth] },
  ];
  const doorFrame = createInstancedBoxes(frameItems, mats.bamboo, { ...info('pintu'), teleportTarget: 'baleLumbung' });
  doorFrame.name = 'KusenPintu';
  g.add(doorFrame);

  // 4. Daun pintu anyaman bambu berpalang silang (X-brace, ref-3 & ref-5), berengsel di kiri, terbuka ke dalam.
  const hinge = namedGroup('EngselPintu');
  hinge.position.set(-door.width / 2, doorY0, P.wallHalfZ - chamber.wallThickness / 2);
  hinge.rotation.y = THREE.MathUtils.degToRad(door.openAngleDeg);

  const leaf = new THREE.Mesh(boxWithWorldUV(door.width - 0.01, door.height - 0.01, door.thickness), mats.bamboo);
  leaf.name = 'DaunPintu';
  leaf.position.set(door.width / 2, door.height / 2, -door.thickness / 2);
  leaf.castShadow = leaf.receiveShadow = true;
  leaf.userData = { ...info('pintu'), passable: true };
  hinge.add(leaf);

  // Palang silang (X-brace) + bingkai tipis di muka depan daun pintu.
  const bs = door.braceSize;
  const diagLen = Math.hypot(door.width - 0.06, door.height - 0.06);
  const zBrace = 0.006;
  const braces = createInstancedBoxes(
    [
      { position: [door.width / 2, door.height / 2, zBrace], size: [0.018, bs, diagLen], direction: [door.width - 0.06, door.height - 0.06, 0] },
      { position: [door.width / 2, door.height / 2, zBrace], size: [0.018, bs, diagLen], direction: [-(door.width - 0.06), door.height - 0.06, 0] },
    ],
    mats.wood,
    { ...info('pintu'), passable: true },
  );
  braces.name = 'PalangPintu';
  hinge.add(braces);

  g.add(hinge);
  return g;
}

/** Atap alang-alang melengkung lancip dengan rok bawah mengembang 360°, rangka bambu tudung, dan bubungan. */
function buildRoof(p, mats) {
  const g = namedGroup('Roof');
  const data = buildLumbungRoofData(p.roof, p.chamber.depth);

  const shell = namedGroup('RoofShell');
  const top = meshFromPart(data.top, mats.thatch, info('atap'));
  top.name = 'top';
  const bottom = meshFromPart(data.bottom, mats.thatchUnder, info('atap'));
  bottom.name = 'bottom';
  const band = meshFromPart(data.band, mats.thatch, info('atap'));
  band.name = 'band';
  shell.add(top, bottom, band);
  g.add(shell);

  const ribs = createInstancedCylinders(data.hoodRibs, mats.bamboo, info('atap'));
  ribs.name = 'RangkaTudung';
  g.add(ribs);

  const purlins = createInstancedCylinders(data.purlins, mats.wood, info('atap'));
  purlins.name = 'GordingTudung';
  g.add(purlins);

  const ridge = createInstancedCylinders([data.ridgePole], mats.woodDark, info('atap'));
  ridge.name = 'Bubungan';
  g.add(ridge);

  return g;
}

/** Interior ruang penyimpanan padi di lantai atas: lantai walkable, bilik bambu, tumpukan padi, karung beras, bakul, guci. */
function buildInterior(p, mats) {
  const g = namedGroup('Interior');
  const { roof, chamber, structure, storage } = p;
  const floorY = structure.chamberFloorY;
  const P = makeArchProfile(roof, chamber.depth);

  // Lantai papan kayu di dalam ruang penyimpanan padi (menutup rapat sampai dinding gable & tepi pinggang atap).
  const floorWidth = 2 * P.innerXAt(floorY) + 0.04;
  const floorDepth = chamber.depth - chamber.wallThickness;
  const floor = box(
    floorWidth, chamber.floorThickness, floorDepth, mats.wood,
    [0, floorY - chamber.floorThickness / 2, 0],
    { ...info('lantai-lumbung'), walkable: true },
  );
  floor.name = 'LantaiLumbung';
  g.add(floor);

  // Dinding bilik anyaman bambu di sisi kiri & kanan bagian dalam (menahan tumpukan padi).
  const iwT = chamber.innerWallThickness;
  const iwH = chamber.innerWallHeight;
  const sideX = Math.min(P.innerXAt(floorY), P.innerXAt(floorY + iwH)) - iwT / 2 - 0.02;
  for (const [sx, name] of [[-1, 'BilikKiri'], [1, 'BilikKanan']]) {
    const panel = box(
      iwT, iwH, floorDepth, mats.bamboo,
      [sx * sideX, floorY + iwH / 2, 0],
      info('dinding'),
    );
    panel.name = name;
    g.add(panel);
  }

  if (storage) {
    // 1. Tumpukan ikatan padi (gabah) di sisi kiri & belakang-kiri ruang simpan (meninggalkan ruang berdiri di depan pintu).
    const r = storage.sheafRadius;
    const len = storage.sheafLength;
    const sheaves = [];
    const ties = [];
    // 2 tumpukan memanjang sepanjang sisi kiri (z = -0.95 dan z = -0.15), 3 lapis mengerucut.
    for (const baseZ of [-0.95, -0.15]) {
      const rows = [
        { y: floorY + r, xs: [-1.14, -0.91, -0.68] },
        { y: floorY + r * 2.75, xs: [-1.03, -0.8] },
        { y: floorY + r * 4.45, xs: [-0.92] },
      ];
      for (const row of rows) {
        for (const x of row.xs) {
          sheaves.push({ position: [x, row.y, baseZ], radius: r, length: len, direction: [0, 0, 1] });
          ties.push({ position: [x, row.y, baseZ], radius: r + 0.008, length: 0.04, direction: [0, 0, 1] });
        }
      }
    }
    const padiGroup = namedGroup('TumpukanPadi');
    const sheafMesh = createInstancedCylinders(sheaves, mats.thatch, info('ikatan-padi'));
    sheafMesh.name = 'IkatanPadi';
    const tieMesh = createInstancedCylinders(ties, mats.woodDark, info('ikatan-padi'));
    tieMesh.name = 'TaliPadi';
    padiGroup.add(sheafMesh, tieMesh);
    g.add(padiGroup);

    // 2. Karung beras/gabah tersusun di sisi belakang-kanan.
    const sackGroup = namedGroup('KarungBeras');
    const sackGeo = new THREE.SphereGeometry(storage.sackRadius, 12, 10);
    sackGeo.scale(1.0, storage.sackHeight / (2 * storage.sackRadius), 0.85);
    const sackSpecs = [
      [0.32, floorY + storage.sackHeight * 0.46, -1.04, 0.15],
      [0.82, floorY + storage.sackHeight * 0.46, -1.02, -0.2],
      [0.58, floorY + storage.sackHeight * 0.46, -0.64, 0.35],
      [0.56, floorY + storage.sackHeight * 1.18, -0.96, -0.1],
    ];
    const sackMesh = new THREE.InstancedMesh(sackGeo, mats.plaster, sackSpecs.length);
    sackMesh.name = 'Karung';
    const sm = new THREE.Matrix4();
    const sq = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const sp = new THREE.Vector3();
    const ss = new THREE.Vector3(1, 1, 1);
    const neckItems = [];
    sackSpecs.forEach(([sx, sy, sz, yaw], i) => {
      sq.setFromAxisAngle(up, yaw);
      sm.compose(sp.set(sx, sy, sz), sq, ss);
      sackMesh.setMatrixAt(i, sm);
      neckItems.push({ position: [sx, sy + storage.sackHeight * 0.48, sz], radius: 0.065, length: 0.07 });
    });
    sackMesh.instanceMatrix.needsUpdate = true;
    sackMesh.castShadow = sackMesh.receiveShadow = true;
    sackMesh.userData = { ...info('karung-beras') };
    const necks = createInstancedCylinders(neckItems, mats.leather, info('karung-beras'));
    necks.name = 'IkatanKarung';
    sackGroup.add(sackMesh, necks);
    g.add(sackGroup);

    // 3. Dua bakul anyaman bambu berisi gabah di sisi kanan.
    const bakulGroup = namedGroup('BakulPadi');
    const grainFill = [];
    for (const [bx, bz, idx] of [[0.92, 0.02, 1], [0.92, 0.52, 2]]) {
      const b = createVessel(storage.basketProfile, mats.bamboo, info('bakul-padi'));
      b.name = `Bakul${idx}`;
      b.position.set(bx, floorY, bz);
      bakulGroup.add(b);
      grainFill.push({ position: [bx, floorY + 0.26, bz], radius: 0.202, length: 0.06 });
    }
    const grains = createInstancedCylinders(grainFill, mats.thatch, info('bakul-padi'));
    grains.name = 'IsiBakul';
    bakulGroup.add(grains);
    g.add(bakulGroup);

    // 4. Guci tanah liat penyimpan benih & nyiru (tampah) bersandar di sudut kanan-depan.
    const guci = createVessel(storage.jarProfile, mats.clay, info('guci-benih'));
    guci.name = 'GuciBenih';
    guci.position.set(0.95, floorY, 0.98);
    g.add(guci);

    const nyiru = createInstancedCylinders(
      [{ position: [-1.18, floorY + storage.trayRadius + 0.02, 0.72], radius: storage.trayRadius, length: 0.03, direction: [0.95, 0.25, 0] }],
      mats.bamboo,
      info('bakul-padi'),
    );
    nyiru.name = 'Nyiru';
    g.add(nyiru);
  }

  return g;
}

/**
 * Bale Lumbung (module contract): origin = pusat denah di tanah, meter, +Y atas, pintu menghadap +Z.
 * @returns {THREE.Group}
 */
export function build(params = defaultParams) {
  const p = validateParams(params);
  const mats = getMaterials();
  const group = namedGroup('baleLumbung');
  group.userData = { id: 'baleLumbung', namaIndonesia: NAMA, namaSasak: 'Alang' };

  group.add(
    buildFoundation(p, mats),
    buildStructure(p, mats),
    buildWalls(p, mats),
    buildRoof(p, mats),
    buildInterior(p, mats),
  );
  return group;
}
