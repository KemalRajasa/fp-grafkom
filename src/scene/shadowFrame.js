// Area kamera bayangan matahari dari kotak batas desa (fungsi murni).

/**
 * @param {{minX:number, maxX:number, minZ:number, maxZ:number}} area
 * @param {number} margin  ruang tambahan di tepi (m)
 * @returns {{ center: [number, number, number], extent: number }} extent = setengah sisi area bayangan
 */
export function shadowFrame({ minX, maxX, minZ, maxZ }, margin = 3) {
  return {
    center: [(minX + maxX) / 2, 0, (minZ + maxZ) / 2],
    // Paling sedikit setengah diagonal, agar sudut area tetap tercakup dari arah matahari mana pun.
    extent: Math.max(Math.max(maxX - minX, maxZ - minZ) / 2 + margin, Math.hypot(maxX - minX, maxZ - minZ) / 2),
  };
}
