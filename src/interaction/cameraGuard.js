// Penjaga kamera: tinggi minimum kamera di sekitar tiap bangunan, agar kamera orbit dan luncuran tidak pernah
// menembus bangunan mana pun (jarak minimum orbit hanya melindungi bangunan yang dipilih).
import * as THREE from 'three';

export const GUARD_CONFIG = {
  margin: 0.3, // m: ruang di atas dan di sekeliling kotak bangunan
  skirt: 1.5, // m: lebar sabuk tempat tinggi minimum melandai turun
  ground: 0.3, // m: tinggi minimum jauh dari bangunan
};

const smoothstep = (t) => t * t * (3 - 2 * t);

/** Kotak batas penuh (termasuk atap) tiap bangunan. */
export function buildingBoxes(buildings) {
  return buildings.map((b) => {
    b.updateWorldMatrix(true, true);
    const { min, max } = new THREE.Box3().setFromObject(b);
    return { minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z, maxY: max.y };
  });
}

/** Tinggi minimum kamera di (x, z): di atas kotak + margin, melandai kontinu ke tinggi tanah di luar sabuk. */
export function minCameraHeight(x, z, boxes, { margin, skirt, ground } = GUARD_CONFIG) {
  let height = ground;
  for (const b of boxes) {
    const outside = Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
    const d = Math.max(0, outside - margin);
    if (d >= skirt) continue;
    const top = b.maxY + margin;
    height = Math.max(height, top - (top - ground) * smoothstep(d / skirt));
  }
  return height;
}

/**
 * Tinggi kamera setelah dijaga (tidak pernah menurunkan kamera).
 * @param {number} weight  0..1: seberapa penuh penjaga diterapkan (dipakai saat meluncur keluar dari bawah atap)
 */
export function guardCameraY(position, boxes, config = GUARD_CONFIG, weight = 1) {
  const lift = Math.max(0, minCameraHeight(position.x, position.z, boxes, config) - position.y);
  return position.y + weight * lift;
}
