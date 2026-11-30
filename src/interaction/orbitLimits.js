// Batas geser kamera orbit (fungsi murni). Tiap tampilan punya batasnya sendiri (lihat views.js); target dibatasi
// agar kamera, yang selalu ≥ minDistance dari target, tidak keluar dari daerah tampilan itu.

/**
 * @param {{x:number, y:number, z:number}} target
 * @param {{ center: number[], maxOffset: number, minY: number, maxY: number }} limits
 * @returns {{x:number, y:number, z:number}} target yang sudah dibatasi
 */
export function clampOrbitTarget(target, limits) {
  const [cx, , cz] = limits.center;
  let x = target.x, z = target.z;
  const d = Math.hypot(x - cx, z - cz);
  if (d > limits.maxOffset) {
    x = cx + ((x - cx) / d) * limits.maxOffset;
    z = cz + ((z - cz) / d) * limits.maxOffset;
  }
  const y = Math.min(limits.maxY, Math.max(limits.minY, target.y));
  return { x, y, z };
}
