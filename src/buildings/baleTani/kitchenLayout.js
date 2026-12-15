// Tata letak dapur Bale Tani (fungsi murni, tanpa three.js). Sumber ukuran: params.interior.kitchen
// (reference/README.md §C, Saputra dkk. 2024). Dapur = sisi kiri (−X) bale-dalem; z+ = depan (pintu).
import { makeProfiles, roofHeightAt } from '../../shared/roofMath.js';
import { interiorLayout } from './interiorLayout.js';

const UP = [0, 1, 0];

/**
 * @returns {{
 *   floorY: number,
 *   sempare: { posts: Cyl[], shelves: Box[], pots: Vec3[] },
 *   selau: Vec3,
 *   jangkih: { boxes: Box[], potBase: Vec3, wajanBase: Vec3 },
 *   belanjaq: { base: Vec3, rope: Cyl },
 *   fire: { embers: Box[], light: Vec3 },
 *   ampera: { boards: Box[], logs: Cyl[] } }}
 *   Box = { position, size } (pusat); Cyl = { position, radius, length, direction } (pusat);
 *   Vec3 = titik dasar benda putar.
 */
export function kitchenLayout(p) {
  const { footprint: fp, wall, roof, interior: iv } = p;
  const k = iv.kitchen;
  const floorY = interiorLayout(p).dalem.y;
  const innerW = fp.width - 2 * wall.thickness;
  const innerD = fp.depth - 2 * wall.thickness;
  const xLeft = -innerW / 2;
  const zBack = -innerD / 2;

  // Sempare: lajur sepanjang dinding kiri, dari dinding belakang.
  const s = k.sempare;
  const xMid = xLeft + s.depth / 2;
  const zMid = zBack + s.length / 2;
  const r = s.postRadius;
  const postXs = [xLeft + r, xLeft + s.depth - r];
  const posts = [];
  for (const x of postXs) {
    for (let i = 0; i < s.postsPerSide; i++) {
      const z = zBack + r + (i * (s.length - 2 * r)) / (s.postsPerSide - 1);
      posts.push({ position: [x, floorY + s.height / 2, z], radius: r, length: s.height, direction: UP });
    }
  }
  const shelves = s.shelfHeights.map((h) => ({
    position: [xMid, floorY + h - s.shelfThickness / 2, zMid],
    size: [s.depth, s.shelfThickness, s.length],
  }));
  const yShelfTop = floorY + s.shelfHeights.at(-1);
  const pots = Array.from({ length: k.shelfPots }, (_, i) => [xMid, yShelfTop, zBack + (s.length * (i + 1)) / (k.shelfPots + 1)]);

  // Jangkih: tiap tungku = dua dinding samping + jembatan di atas lubang api (menembus sepanjang x).
  const j = k.jangkih;
  const wallT = (j.sizeZ - j.mouthWidth) / 2;
  const boxes = [];
  for (const z of j.z) {
    for (const side of [-1, 1]) {
      boxes.push({
        position: [xMid, floorY + j.height / 2, z + side * (j.mouthWidth / 2 + wallT / 2)],
        size: [j.sizeX, j.height, wallT],
      });
    }
    boxes.push({
      position: [xMid, floorY + j.mouthHeight + (j.height - j.mouthHeight) / 2, z],
      size: [j.sizeX, j.height - j.mouthHeight, j.mouthWidth],
    });
  }
  const yJangkihTop = floorY + j.height;

  // Api: satu bara di dasar tiap lubang api; satu lampu di depan muka tungku (+X), setinggi tengah lubang api.
  const f = k.fire;
  const embers = j.z.map((z) => ({ position: [xMid, floorY + f.ember[1] / 2, z], size: [...f.ember] }));
  const light = [xMid + j.sizeX / 2 + f.lightOffset, floorY + j.mouthHeight / 2, (j.z[0] + j.z[1]) / 2];

  // Belanjaq: keranjang tergantung tali dari balok belandar setinggi puncak dinding (tetap tertambat saat potong atap).
  const b = k.belanjaq;
  const baseY = floorY + b.bottom;
  const ropeBottom = baseY + b.profile.at(-1)[1];
  const wallTop = p.plinth.height + wall.height;
  const ropeTop = Math.min(wallTop, roofHeightAt(makeProfiles(roof, fp), roof, b.x, b.z) - roof.thickness);
  const rope = {
    position: [b.x, (ropeBottom + ropeTop) / 2, b.z],
    radius: b.ropeRadius, length: ropeTop - ropeBottom, direction: UP,
  };

  // Ampera: peti kayu bakar menempel dinding belakang; kayu bakar berlapis, sejajar sumbu x.
  const a = k.ampera;
  const zC = zBack + a.depth / 2;
  const zFace = a.depth / 2 - a.board / 2;
  const boards = [
    { position: [a.x, floorY + a.board / 2, zC], size: [a.width - 2 * a.board, a.board, a.depth - 2 * a.board] },
    { position: [a.x, floorY + a.height / 2, zC - zFace], size: [a.width, a.height, a.board] },
    { position: [a.x, floorY + a.height / 2, zC + zFace], size: [a.width, a.height, a.board] },
    { position: [a.x - (a.width / 2 - a.board / 2), floorY + a.height / 2, zC], size: [a.board, a.height, a.depth - 2 * a.board] },
    { position: [a.x + (a.width / 2 - a.board / 2), floorY + a.height / 2, zC], size: [a.board, a.height, a.depth - 2 * a.board] },
  ];
  const perLayer = Math.floor((a.depth - 2 * a.board) / (2 * a.logRadius));
  const logs = [];
  for (let layer = 0; logs.length < a.logCount; layer++) {
    const n = Math.min(perLayer, a.logCount - logs.length);
    const y = floorY + a.board + a.logRadius + layer * 2 * a.logRadius;
    for (let i = 0; i < n; i++) {
      logs.push({
        position: [a.x, y, zC + (i - (n - 1) / 2) * 2 * a.logRadius],
        radius: a.logRadius, length: a.logLength, direction: [1, 0, 0],
      });
    }
  }

  return {
    floorY,
    sempare: { posts, shelves, pots },
    selau: [xMid, floorY, k.selau.z],
    jangkih: {
      boxes,
      potBase: [xMid, yJangkihTop, j.z[0]],
      wajanBase: [xMid, yJangkihTop, j.z[1]],
    },
    belanjaq: { base: [b.x, baseY, b.z], rope },
    fire: { embers, light },
    ampera: { boards, logs },
  };
}
