// Validasi params Bale Tani (fungsi murni). Melempar Error berbahasa Indonesia; mengembalikan params bila valid.
import { makeProfiles, roofHeightAt } from '../../shared/roofMath.js';

const MAY_BE_NON_POSITIVE = new Set([
  'roof.ridgeOffsetZ', 'interior.kitchen.selau.z', 'interior.kitchen.belanjaq.x', 'interior.kitchen.belanjaq.z',
]);
// Profil benda putar berisi 0 (sumbu); jangkih.z berupa array koordinat negatif, divalidasi di validateKitchen.
const SKIP = new Set([
  'roof.frontProfile', 'interior.kitchen.jangkih.z', 'interior.kitchen.selau.profile', 'interior.kitchen.periuk.profile',
  'interior.kitchen.wajan.profile', 'interior.kitchen.belanjaq.profile',
]);

function fail(msg) {
  throw new Error(`Params Bale Tani tidak valid: ${msg}`);
}

function checkPositive(obj, prefix = '') {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (SKIP.has(path)) continue;
    if (v && typeof v === 'object') checkPositive(v, path);
    else if (typeof v !== 'number' || !Number.isFinite(v)) fail(`"${path}" harus berupa angka`);
    else if (!MAY_BE_NON_POSITIVE.has(path) && v <= 0) fail(`"${path}" harus positif (sekarang ${v})`);
  }
}

// Dapur: semua benda harus muat di lajur sempare / bale-dalem dan di bawah sisi bawah atap.
function validateKitchen(p) {
  const { footprint: fp, wall, plinth, roof, interior: iv } = p;
  const k = iv.kitchen;
  const bad = (msg) => fail(`dapur: ${msg}`);
  const innerW = fp.width - 2 * wall.thickness, innerD = fp.depth - 2 * wall.thickness;
  const dalemDepth = innerD - iv.petaranDepth - iv.sesangkokDepth;
  const yD = plinth.height + iv.sesangkokRise + iv.dalemRise;
  const zBack = -innerD / 2, xLeft = -innerW / 2;
  const zEnd = zBack + k.sempare.length;
  const topOf = (profile) => profile.at(-1)[1];
  const maxR = (profile) => Math.max(...profile.map(([r]) => r));
  const profiles = makeProfiles(roof, fp);
  const under = (x, z) => {
    const h = roofHeightAt(profiles, roof, x, z);
    return h === null ? -Infinity : h - roof.thickness; // sisi bawah atap
  };
  const profileOk = (name, pr) => {
    if (!Array.isArray(pr) || pr.length < 2 || !pr.every((pt) => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite))) {
      bad(`profil ${name} tidak valid`);
    }
  };
  for (const [name, pr] of [['selau', k.selau.profile], ['periuk', k.periuk.profile], ['wajan', k.wajan.profile], ['belanjaq', k.belanjaq.profile]]) {
    profileOk(name, pr);
  }
  const jz = k.jangkih.z;
  if (!Array.isArray(jz) || jz.length !== 2 || !jz.every(Number.isFinite)) bad('jangkih.z harus berisi dua koordinat z');
  if (!Number.isInteger(k.sempare.postsPerSide) || k.sempare.postsPerSide < 2) bad('tiang sempare per sisi harus bilangan bulat ≥ 2');
  if (!Number.isInteger(k.shelfPots) || !Number.isInteger(k.ampera.logCount)) bad('jumlah periuk rak dan kayu bakar harus bilangan bulat');

  const sh = k.sempare.shelfHeights;
  if (!Array.isArray(sh) || sh.length !== 2 || !(sh[0] < sh[1] && sh[1] < k.sempare.height)) {
    bad('tinggi dua rak harus naik dan di bawah tinggi sempare');
  }
  const lowest = Math.max(k.jangkih.height + topOf(k.periuk.profile), k.jangkih.height + topOf(k.wajan.profile), topOf(k.selau.profile));
  if (sh[0] <= lowest) bad('rak bawah menabrak tungku, periuk, atau tempayan di bawahnya');
  if (k.sempare.length > dalemDepth) bad('sempare lebih panjang dari bale-dalem');
  for (const z of jz) {
    if (z - k.jangkih.sizeZ / 2 < zBack || z + k.jangkih.sizeZ / 2 > zEnd) bad('tungku keluar dari lajur sempare');
  }
  if (k.selau.z - maxR(k.selau.profile) < zBack || k.selau.z + maxR(k.selau.profile) > zEnd) bad('tempayan keluar dari lajur sempare');

  const b = k.belanjaq;
  if (yD + b.bottom + topOf(b.profile) >= under(b.x, b.z)) bad('belanjaq menembus atap');

  const a = k.ampera;
  if (a.x + a.width / 2 >= iv.divider.x - iv.divider.thickness) bad('peti ampera menembus sekat kamar');
  if (a.x - a.width / 2 <= xLeft + k.sempare.depth) bad('peti ampera menabrak sempare');

  const potTop = yD + sh[1] + topOf(k.periuk.profile);
  for (const x of [xLeft, xLeft + k.sempare.depth]) {
    for (const z of [zBack, zEnd]) {
      const u = under(x, z);
      if (yD + k.sempare.height >= u) bad('sempare menembus atap');
      if (potTop >= u) bad('periuk di rak atas menembus atap');
    }
  }
}

export function validateParams(p) {
  checkPositive(p);
  const { footprint: fp, plinth, wall, door, window: win, roof } = p;
  const halfW = fp.width / 2;
  const wallTop = plinth.height + wall.height;

  if (plinth.stepHeight >= plinth.height) fail('undakan pondasi harus lebih rendah dari pondasi');

  if (door.width + 2 * wall.frame > fp.width) fail('pintu lebih lebar dari dinding depan');
  if (door.height + wall.frame > wall.height) fail('pintu (dengan kusen atas) lebih tinggi dari dinding');

  if (win.offsetX - win.width / 2 - wall.frame < door.width / 2 + wall.frame) fail('jendela menumpuk pintu');
  if (win.offsetX + win.width / 2 > halfW - wall.frame) fail('jendela keluar dari dinding depan');
  if (win.sill - wall.frame < 0 || win.sill + win.height + wall.frame > wall.height) {
    fail('jendela (dengan kusen) keluar dari tinggi dinding');
  }
  if (!Number.isInteger(win.bars)) fail('jumlah jeruji jendela harus bilangan bulat');
  if (win.bars * win.barSize >= win.width) fail('jeruji jendela tidak muat');


  if (!(roof.eaveHeight < roof.breakHeight && roof.breakHeight < roof.ridgeHeight)) {
    fail('atap: harus tepi < titik patah < bubungan');
  }
  if (roof.eaveHeight < wallTop) fail('atap: tepi atap lebih rendah dari atas dinding');
  if (!(roof.ridgeLength / 2 < roof.breakHalfWidth && roof.breakHalfWidth < roof.eaveHalfWidth)) {
    fail('atap: harus setengah bubungan < titik patah < tepi (kiri–kanan)');
  }
  if (roof.gableHeight >= roof.ridgeHeight - roof.breakHeight) fail('atap: gable lebih tinggi dari bagian atas atap');
  if (roof.backBreakD >= 1) fail('atap: backBreakD harus di antara 0 dan 1');
  if (!Number.isInteger(roof.segmentsSlope) || !Number.isInteger(roof.segmentsEdge) || roof.segmentsSlope < 3) {
    fail('atap: jumlah segmen harus bilangan bulat (kemiringan ≥ 3)');
  }

  const iv = p.interior;
  const bad = (msg) => fail(`interior: ${msg}`);
  const innerD = fp.depth - 2 * wall.thickness, innerW = fp.width - 2 * wall.thickness;
  const dalemDepth = innerD - iv.petaranDepth - iv.sesangkokDepth;
  const sekatH = wall.height - iv.sesangkokRise;
  if (dalemDepth <= 0) bad('zona petaran + sesangkok melebihi kedalaman denah');
  if (!Number.isInteger(iv.stairs.count)) bad('jumlah anak tangga harus bilangan bulat');
  if (iv.stairs.count * iv.stairs.tread + iv.partition.thickness > iv.sesangkokDepth) bad('tangga tidak muat di sesangkok');
  if (iv.stairs.width > innerW) bad('tangga lebih lebar dari denah');
  if (iv.dalemRise + iv.partition.doorHeight >= sekatH) bad('pintu sekat menembus puncak sekat');
  if (iv.partition.doorWidth >= innerW) bad('pintu sekat lebih lebar dari denah');
  if (Math.abs(iv.divider.x) >= innerW / 2 - iv.divider.thickness) bad('sekat kamar di luar denah');
  if (iv.divider.gap >= dalemDepth) bad('celah sekat kamar melebihi bale-dalem');
  if (iv.sesangkokRise + iv.dalemRise >= wall.height) bad('lantai bale-dalem melebihi tinggi dinding');

  const prof = roof.frontProfile;
  const ok =
    Array.isArray(prof) && prof.length >= 2 &&
    prof[0][0] === 0 && prof[0][1] === 1 && prof.at(-1)[0] === 1 && prof.at(-1)[1] === 0 &&
    prof.every((pt, i) => i === 0 || (pt[0] > prof[i - 1][0] && pt[1] < prof[i - 1][1]));
  if (!ok) fail('atap: profil depan harus dari [0,1] ke [1,0] dengan d naik dan y turun');

  if (Math.abs(roof.ridgeOffsetZ) >= fp.depth / 2) fail('bubungan berada di luar denah');

  validateKitchen(p);

  return p;
}
