// Validasi params Bale Tani (fungsi murni). Melempar Error berbahasa Indonesia; mengembalikan params bila valid.
import { makeProfiles, roofHeightAt } from '../../shared/roofMath.js';

const MAY_BE_NON_POSITIVE = new Set([
  'roof.ridgeOffsetZ', 'interior.kitchen.selau.z', 'interior.kitchen.belanjaq.x', 'interior.kitchen.belanjaq.z',
  'interior.bedroom.geguluq.baskets', 'interior.bedroom.geguluq.zFront',
]);
// Profil benda putar berisi 0 (sumbu); jangkih.z berupa array koordinat negatif, divalidasi di validateKitchen.
const SKIP = new Set([
  'roof.frontProfile', 'interior.kitchen.jangkih.z', 'interior.kitchen.selau.profile', 'interior.kitchen.periuk.profile',
  'interior.kitchen.wajan.profile', 'interior.kitchen.belanjaq.profile',
  'interior.bedroom.geguluq.basketProfile', 'interior.keluquq.bearerX', // divalidasi di validateBedroom / validateKeluquq
]);

function fail(msg) {
  throw new Error(`Params Bale Tani tidak valid: ${msg}`);
}

// Sisi bawah atap di (x, z); −Infinity bila di luar atap.
function roofUnderside(p) {
  const profiles = makeProfiles(p.roof, p.footprint);
  return (x, z) => {
    const h = roofHeightAt(profiles, p.roof, x, z);
    return h === null ? -Infinity : h - p.roof.thickness;
  };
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
  const { footprint: fp, wall, plinth, interior: iv } = p;
  const k = iv.kitchen;
  const bad = (msg) => fail(`dapur: ${msg}`);
  const innerW = fp.width - 2 * wall.thickness, innerD = fp.depth - 2 * wall.thickness;
  const dalemDepth = innerD - iv.petaranDepth - iv.sesangkokDepth;
  const yD = plinth.height + iv.sesangkokRise + iv.dalemRise;
  const zBack = -innerD / 2, xLeft = -innerW / 2;
  const zEnd = zBack + k.sempare.length;
  const topOf = (profile) => profile.at(-1)[1];
  const maxR = (profile) => Math.max(...profile.map(([r]) => r));
  const under = roofUnderside(p);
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
  const fe = k.fire.ember;
  if (!Array.isArray(fe) || fe.length !== 3 || !fe.every(Number.isFinite)) bad('fire.ember harus berisi tiga ukuran [x, y, z]');
  else if (fe[0] > k.jangkih.sizeX || fe[1] >= k.jangkih.mouthHeight || fe[2] >= k.jangkih.mouthWidth) bad('bara tidak muat di lubang api tungku');
  if (!Number.isInteger(k.sempare.postsPerSide) || k.sempare.postsPerSide < 2) bad('tiang sempare per sisi harus bilangan bulat ≥ 2');
  if (!Number.isInteger(k.shelfPots) || !Number.isInteger(k.ampera.logCount)) bad('jumlah periuk rak dan kayu bakar harus bilangan bulat');

  const sh = k.sempare.shelfHeights;
  if (!Array.isArray(sh) || sh.length !== 2 || !(sh[0] < sh[1] && sh[1] < k.sempare.height)) {
    bad('tinggi dua rak harus naik dan di bawah tinggi sempare');
  }
  const lowest = topOf(k.selau.profile);
  if (sh[0] - k.sempare.shelfThickness <= lowest) bad('rak bawah menabrak tempayan di bawahnya');
  if (k.sempare.length > dalemDepth) bad('sempare lebih panjang dari bale-dalem');
  const zDalemFront = zBack + dalemDepth;
  for (const z of jz) {
    if (z - k.jangkih.sizeZ / 2 < zBack || z + k.jangkih.sizeZ / 2 > zDalemFront) bad('tungku keluar dari zona bale-dalem');
    if (z - k.jangkih.sizeZ / 2 < zEnd) bad('tungku bertabrakan dengan rak sempare');
  }
  if (k.selau.z - maxR(k.selau.profile) < zBack || k.selau.z + maxR(k.selau.profile) > zEnd) bad('tempayan keluar dari lajur sempare');

  const b = k.belanjaq;
  const belanjaqCeil = Math.min(plinth.height + wall.height, under(b.x, b.z));
  if (yD + b.bottom + topOf(b.profile) >= belanjaqCeil) bad('belanjaq menembus balok atas atau atap');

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

// Kamar anak gadis: geguluq dan balai + kasur harus di kanan sekat kamar, di belakang sekat depan, di bawah atap.
function validateBedroom(p) {
  const { footprint: fp, wall, plinth, interior: iv } = p;
  const g = iv.bedroom.geguluq, ks = iv.bedroom.kasur;
  const bad = (msg) => fail(`kamar: ${msg}`);
  const innerW = fp.width - 2 * wall.thickness, innerD = fp.depth - 2 * wall.thickness;
  const zDalem1 = innerD / 2 - iv.petaranDepth - iv.sesangkokDepth;
  const yD = plinth.height + iv.sesangkokRise + iv.dalemRise;
  const under = roofUnderside(p);
  const profile = g.basketProfile;
  if (!Array.isArray(profile) || profile.length < 2 || !profile.every((pt) => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite))) {
    bad('profil bakul tidak valid');
  }
  if (!Number.isInteger(g.slatCount) || g.slatCount < 2) bad('bilah geguluq harus bilangan bulat ≥ 2');
  if (!Number.isInteger(g.baskets) || g.baskets < 0) bad('jumlah bakul harus bilangan bulat ≥ 0');

  const x0 = innerW / 2 - g.width, x1 = innerW / 2;
  const z1 = g.zFront, z0 = g.zFront - g.length;
  if (x0 <= iv.divider.x) bad('geguluq menembus sekat kamar');
  if (z1 > zDalem1) bad('geguluq menembus sekat depan bale-dalem');
  if (z0 < -innerD / 2) bad('geguluq menembus dinding belakang');
  if (ks.height + ks.mattress >= g.height) bad('balai dan kasur menembus dasar para-para');
  const topY = yD + g.height + 2 * g.slatRadius;
  const basketTop = g.baskets > 0 ? topY + profile.at(-1)[1] : topY;
  for (const x of [x0, x1]) {
    for (const z of [z0, z1]) {
      if (basketTop >= under(x, z)) bad('geguluq (dengan bakul) menembus atap');
    }
  }
}

// Keluquq: rak gantung di sesangkok, di bawah atap depan, di atas kusen pintu, di dalam balok keliling.
function validateKeluquq(p) {
  const { footprint: fp, wall, plinth, door, interior: iv } = p;
  const q = iv.keluquq;
  const bad = (msg) => fail(`keluquq: ${msg}`);
  const innerW = fp.width - 2 * wall.thickness, innerD = fp.depth - 2 * wall.thickness;
  const zPetaran = innerD / 2 - iv.petaranDepth;
  const ySes = plinth.height + iv.sesangkokRise;
  const under = roofUnderside(p);
  if (!Number.isInteger(q.slatCount) || q.slatCount < 2) bad('bilah harus bilangan bulat ≥ 2');
  if (!Array.isArray(q.bearerX) || q.bearerX.length < 2 || !q.bearerX.every(Number.isFinite)) bad('bearerX harus berisi minimal dua koordinat x');
  if (q.depth >= iv.sesangkokDepth) bad('rak lebih dalam dari sesangkok');
  if (ySes + q.top >= under(0, zPetaran)) bad('puncak rak menembus atap depan');
  if (ySes + q.top - 2 * q.slatRadius - 2 * q.bearerRadius <= plinth.height + door.height + wall.frame) {
    bad('balok menghalangi pintu (di bawah kusen atas)');
  }
  for (const x of q.bearerX) {
    if (Math.abs(x) + q.bearerRadius > innerW / 2) bad('balok menembus dinding atau balok keliling');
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
  validateBedroom(p);
  validateKeluquq(p);

  return p;
}
