// Validasi params Bale Bonter (fungsi murni). Melempar Error berbahasa Indonesia; mengembalikan params bila valid.
import { upperEaveHeight } from './layout.js';
import { pyramidHeightAt } from '../../shared/roofMath.js';

function fail(msg) {
  throw new Error(`Params Bale Bonter tidak valid: ${msg}`);
}

function checkPositive(obj, prefix = '') {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') checkPositive(v, path);
    else if (typeof v !== 'number' || !Number.isFinite(v)) fail(`"${path}" harus berupa angka`);
    else if (v <= 0) fail(`"${path}" harus positif (sekarang ${v})`);
  }
}

export function validateParams(p) {
  checkPositive(p);
  const { footprint: { side }, plinth, wall, posts, door, roof, upperRoof, upperFrame } = p;

  if (!Number.isInteger(posts.perSide) || posts.perSide % 2 !== 0) fail('jumlah tiang per sisi harus bilangan genap');
  if (posts.perSide < 4) fail('jumlah tiang per sisi minimal 4');

  const spacing = (side - posts.size) / (posts.perSide - 1);
  if (door.width / 2 + posts.size > 1.5 * spacing - posts.size / 2) fail('kusen pintu menumpuk tiang di sebelahnya');
  if (door.height + posts.size > wall.height) fail('pintu (dengan ambang atas) lebih tinggi dari dinding');

  if (roof.topHeight <= roof.eaveHeight) fail('atap: puncak harus lebih tinggi dari tepi');
  if (roof.topHalfWidth >= roof.eaveHalfWidth) fail('atap: lebar puncak harus lebih kecil dari lebar tepi');
  if (roof.eaveHalfWidth <= side / 2) fail('atap: jorokan harus lebih dari nol (tepi di luar dinding)');
  const main = { eaveHalf: roof.eaveHalfWidth, topHalf: roof.topHalfWidth, eaveY: roof.eaveHeight, topY: roof.topHeight };
  if (plinth.height + wall.height >= pyramidHeightAt(main, side / 2)) fail('atap: atas dinding menembus atap');

  if (upperEaveHeight(p) >= upperRoof.apexHeight) fail('atap atas: puncak harus lebih tinggi dari tepinya');
  if (upperRoof.topHalfWidth >= upperRoof.eaveHalfWidth) fail('atap atas: lebar puncak harus lebih kecil dari lebar tepi');

  if (!Number.isInteger(upperFrame.postsPerSide) || upperFrame.postsPerSide < 2) {
    fail('rangka atap atas: jumlah tiang per sisi minimal 2 (bilangan bulat)');
  }
  if (upperFrame.halfWidth > roof.topHalfWidth) fail('rangka atap atas: harus berdiri di dalam puncak atap utama');
  if (upperFrame.halfWidth >= upperRoof.eaveHalfWidth) fail('rangka atap atas: harus berada di dalam tepi atap atas');

  return p;
}
