// Validasi params Bale Lumbung (fungsi murni). Melempar Error berbahasa Indonesia; mengembalikan params bila valid.
import { makeArchProfile } from './roofMath.js';

function fail(msg) {
  throw new Error(`Params Bale Lumbung tidak valid: ${msg}`);
}

const ALLOW_ZERO = new Set(['door.openAngleDeg']);

function checkNumbers(obj, prefix = '') {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) continue;
    if (v && typeof v === 'object') checkNumbers(v, path);
    else if (typeof v !== 'number' || !Number.isFinite(v)) fail(`"${path}" harus berupa angka`);
    else if (ALLOW_ZERO.has(path) ? v < 0 : v <= 0) fail(`"${path}" harus positif (sekarang ${v})`);
  }
}

export function validateParams(p) {
  checkNumbers(p);
  const { plinth, structure, berugaq, chamber, door, roof } = p;

  if (!Array.isArray(roof.profile) || roof.profile.length < 4) fail('atap: profil minimal 4 titik [y, x]');
  for (let i = 1; i < roof.profile.length; i++) {
    if (roof.profile[i][0] <= roof.profile[i - 1][0]) fail('atap: ketinggian y pada profil harus naik monoton');
    if (roof.profile[i][1] < 0) fail('atap: setengah lebar x pada profil tidak boleh negatif');
  }
  if (Math.abs(roof.profile[0][0] - roof.eaveHeight) > 1e-6) fail('atap: titik pertama profil harus sama dengan eaveHeight');
  if (Math.abs(roof.profile.at(-1)[0] - roof.ridgeHeight) > 1e-6) fail('atap: titik terakhir profil harus sama dengan ridgeHeight');
  if (roof.waistHeight <= roof.eaveHeight || roof.waistHeight >= roof.ridgeHeight) {
    fail('atap: waistHeight harus berada di antara eaveHeight dan ridgeHeight');
  }
  if (roof.skirtOutZ < roof.hoodOverhangBase) fail('atap: skirtOutZ harus ≥ hoodOverhangBase');

  if (structure.postSpanX + 2 * plinth.umpakBottomHalf > plinth.width) fail('tiang & umpak melampaui lebar pondasi');
  if (structure.postSpanZ + 2 * plinth.umpakBottomHalf > plinth.depth) fail('tiang & umpak melampaui kedalaman pondasi');
  const postBaseY = plinth.height + plinth.umpakHeight;
  if (berugaq.height <= postBaseY) fail('berugaq: tinggi geladak harus di atas puncak umpak');
  if (berugaq.height >= structure.chamberFloorY - structure.beamSize - structure.jelepengThickness - structure.jelepengDrop) {
    fail('berugaq: tinggi geladak menabrak jelepeng/balok atas');
  }

  const P = makeArchProfile(roof, chamber.depth);
  const doorY0 = structure.chamberFloorY + door.sill;
  const doorY1 = doorY0 + door.height;
  if (doorY1 >= P.innerRidgeY - 0.15) fail('pintu: ambang atas pintu menembus puncak lengkung atap');
  if (door.width / 2 + door.frameSize >= P.innerXAt(doorY1)) fail('pintu: lebar pintu melebihi lengkung atap pada ambang atas');
  if (door.width / 2 + door.frameSize >= P.innerXAt(doorY0)) fail('pintu: lebar pintu melebihi lengkung atap pada ambang bawah');
  if (door.openAngleDeg > 135) fail('pintu: sudut buka maksimal 135°');

  if (!Number.isInteger(berugaq.slatCount) || berugaq.slatCount < 4) fail('berugaq: jumlah bilah minimal 4');
  if (!Number.isInteger(structure.joistCount) || structure.joistCount < 2) fail('rangka: jumlah gelagar minimal 2');
  if (p.ladder && (!Number.isInteger(p.ladder.rungCount) || p.ladder.rungCount < 3)) fail('tangga: jumlah anak tangga minimal 3');

  return p;
}
