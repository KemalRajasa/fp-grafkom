// Tata letak interior Bale Tani (fungsi murni, tanpa three.js). Sumber ukuran: params.interior (reference/README.md §C).
// Denah bersih: dinding tebal wall.thickness di dalam denah; z+ = depan (pintu).

/**
 * @returns {{
 *   petaran: Slab, sesangkok: Slab, dalem: Slab, stairs: Array<{position:number[], size:number[]}>,
 *   partition: Panel, divider: Panel }}
 *   Slab = { z0, z1, y, box: {position, size} | null }  (y = tinggi muka atas lantai dari tanah)
 *   Panel = { facing, center, width, height, openings }  (siap untuk placeWallPanel)
 */
export function interiorLayout(p) {
  const { footprint: fp, wall, plinth, interior: iv } = p;
  const innerW = fp.width - 2 * wall.thickness;
  const innerD = fp.depth - 2 * wall.thickness;
  const wallTop = plinth.height + wall.height;

  const yPetaran = plinth.height;
  const ySesangkok = yPetaran + iv.sesangkokRise;
  const yDalem = ySesangkok + iv.dalemRise;

  const zFront = innerD / 2;
  const zSesangkok1 = zFront - iv.petaranDepth;
  const zDalem1 = zSesangkok1 - iv.sesangkokDepth;
  const zBack = -innerD / 2;

  // Balok lantai: dari puncak pondasi sampai y, selebar denah bersih.
  const slab = (z0, z1, y) => ({
    z0, z1, y,
    box: { position: [0, (plinth.height + y) / 2, (z0 + z1) / 2], size: [innerW, y - plinth.height, z1 - z0] },
  });

  const petaran = { z0: zSesangkok1, z1: zFront, y: yPetaran, box: null };
  const sesangkok = slab(zDalem1, zSesangkok1, ySesangkok);
  const dalem = slab(zBack, zDalem1, yDalem);

  // Anak tangga: ke-i (1 = terbawah) setinggi i·rise di atas lantai sesangkok, menempel sekat.
  const partitionFaceZ = dalem.z1 + iv.partition.thickness;
  const rise = iv.dalemRise / iv.stairs.count;
  const stairs = Array.from({ length: iv.stairs.count }, (_, k) => {
    const i = k + 1, h = i * rise;
    return {
      position: [0, ySesangkok + h / 2, partitionFaceZ + (iv.stairs.count - i + 0.5) * iv.stairs.tread],
      size: [iv.stairs.width, h, iv.stairs.tread],
    };
  });

  const partition = {
    facing: 'front',
    center: [0, ySesangkok, partitionFaceZ],
    width: innerW,
    height: wallTop - ySesangkok,
    openings: [{ x: 0, y0: iv.dalemRise, w: iv.partition.doorWidth, h: iv.partition.doorHeight }],
  };

  const dividerH = wallTop - yDalem;
  const divider = {
    facing: 'right',
    center: [iv.divider.x, yDalem, (dalem.z0 + dalem.z1) / 2],
    width: dalem.z1 - dalem.z0,
    height: dividerH,
    openings: [{ x: 0, y0: 0, w: iv.divider.gap, h: dividerH }],
  };

  return { petaran, sesangkok, dalem, stairs, partition, divider };
}
