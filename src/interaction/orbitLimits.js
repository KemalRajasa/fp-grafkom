// Batas kamera orbit (fungsi murni). Geser (pan) memindahkan target; target dibatasi agar kamera, yang selalu
// ≥ minDistance dari target, tidak pernah masuk ke Bale Tani atau ke bawah tanah. Dijamin oleh tests/orbitLimits.test.js.

export const ORBIT_LIMITS = {
  center: [0, 2, 0], // target awal: tengah rumah
  maxOffset: 1, // m: jarak horizontal maksimal target dari pusat
  minY: 1, // m
  maxY: 3, // m
  minDistance: 7, // m
  maxDistance: 40, // m
};

/** @returns {{x:number, y:number, z:number}} target yang sudah dibatasi */
export function clampOrbitTarget(target, limits = ORBIT_LIMITS) {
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
