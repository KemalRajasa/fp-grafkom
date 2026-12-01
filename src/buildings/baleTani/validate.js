// Validasi params Bale Tani (fungsi murni). Melempar Error berbahasa Indonesia; mengembalikan params bila valid.

const MAY_BE_NON_POSITIVE = new Set(['roof.ridgeOffsetZ']);
const SKIP = new Set(['roof.frontProfile']);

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

  return p;
}
