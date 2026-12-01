// Tata letak kamar anak gadis Bale Tani (fungsi murni, tanpa three.js). Sumber ukuran: params.interior.bedroom
// (reference/README.md §C, Saputra dkk. 2024 gbr 6–7). Kamar = sisi kanan (+X) bale-dalem; z+ = depan (pintu).
import { interiorLayout } from './interiorLayout.js';

const UP = [0, 1, 0];

/**
 * @returns {{
 *   floorY: number, posts: Cyl[], slats: Cyl[], baskets: Vec3[], board: Box, mattress: Box }}
 *   Box = { position, size } (pusat); Cyl = { position, radius, length, direction } (pusat);
 *   Vec3 = titik dasar benda putar.
 */
export function bedroomLayout(p) {
  const { footprint: fp, wall, interior: iv } = p;
  const g = iv.bedroom.geguluq, ks = iv.bedroom.kasur;
  const floorY = interiorLayout(p).dalem.y;
  const innerW = fp.width - 2 * wall.thickness;

  // Geguluq menempel dinding kanan: x dari innerW/2 − width sampai innerW/2, z dari zFront − length sampai zFront.
  const x0 = innerW / 2 - g.width, x1 = innerW / 2;
  const z0 = g.zFront - g.length, z1 = g.zFront;
  const xMid = (x0 + x1) / 2, zMid = (z0 + z1) / 2;

  // Tiang di empat sudut (dibagi rata dari tepi + radius), dari lantai sampai puncak bilah.
  const postLen = g.height + 2 * g.slatRadius;
  const posts = [];
  for (const x of [x0 + g.postRadius, x1 - g.postRadius]) {
    for (const z of [z1 - g.postRadius, z0 + g.postRadius]) {
      posts.push({ position: [x, floorY + postLen / 2, z], radius: g.postRadius, length: postLen, direction: UP });
    }
  }

  // Bilah para-para sejajar sumbu z, dibagi rata dari tepi + radius sampai tepi − radius.
  const yTop = floorY + g.height + 2 * g.slatRadius;
  const span = g.width - 2 * g.slatRadius;
  const slats = Array.from({ length: g.slatCount }, (_, i) => ({
    position: [x0 + g.slatRadius + (i * span) / (g.slatCount - 1), floorY + g.height + g.slatRadius, zMid],
    radius: g.slatRadius, length: g.length, direction: [0, 0, 1],
  }));

  // Bakul di atas para-para, rata di sepanjang z (sepertiga untuk dua bakul).
  const baskets = Array.from({ length: g.baskets }, (_, i) => [xMid, yTop, z0 + (g.length * (i + 1)) / (g.baskets + 1)]);

  // Balai (papan) menempel lantai; kasur = papan dikecilkan inset tiap sisi, di atas papan.
  const board = {
    position: [xMid, floorY + ks.height - ks.board / 2, zMid],
    size: [g.width, ks.board, g.length],
  };
  const mattress = {
    position: [xMid, floorY + ks.height + ks.mattress / 2, zMid],
    size: [g.width - 2 * ks.inset, ks.mattress, g.length - 2 * ks.inset],
  };

  return { floorY, posts, slats, baskets, board, mattress };
}
