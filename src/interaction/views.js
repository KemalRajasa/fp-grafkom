// Tampilan kamera: seluruh desa, lalu satu per bangunan (fungsi murni; tanpa DOM).
import * as THREE from 'three';

export const VIEW_CONFIG = {
  targetHeight: 2, // m: tinggi target di tampilan bangunan
  maxOffset: 1, // m: jarak horizontal maksimal target digeser
  roamOffset: 4, // m: jangkauan geser saat jelajah bebas (potong atap aktif)
  minY: 1, // m
  maxY: 3, // m
  margin: 0.5, // m: cadangan di luar kotak bangunan pada zoom terdekat
  maxDistance: 40, // m
  distanceFactor: 1.5, // jarak awal = minDistance × faktor ini
  cameraHeight: 4.5, // m: tinggi kamera awal di tampilan bangunan
  overview: { position: [0, 10.5, 24], target: [0, 2.0, -3.5], maxOffset: 4, roamOffset: 15, minDistance: 12, maxDistance: 56 },
};

function overviewView({ overview, minY, maxY }) {
  const { position, target, maxOffset, roamOffset, minDistance, maxDistance } = overview;
  return {
    id: 'desa',
    label: 'Desa',
    building: null,
    position: [...position],
    target: [...target],
    limits: { center: [...target], maxOffset, roamOffset, minY, maxY, minDistance, maxDistance },
  };
}

/** Kamera menghadap fasad (+Z lokal), cukup jauh agar zoom terdekat pun tetap di luar bangunan itu. */
function buildingView(building, config) {
  building.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(building);
  const center = box.getCenter(new THREE.Vector3());
  const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const { targetHeight, maxOffset, roamOffset, minY, maxY, margin, maxDistance, distanceFactor, cameraHeight } = config;

  // Titik kotak terjauh dari target mana pun yang diizinkan (target digeser maxOffset, tinggi minY..maxY).
  const horizontal = Math.hypot(half.x, half.z) + maxOffset;
  const vertical = Math.max(...[box.min.y, box.max.y].flatMap((y) => [Math.abs(y - minY), Math.abs(y - maxY)]));
  const minDistance = Math.hypot(horizontal, vertical) + margin;

  const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(building.getWorldQuaternion(new THREE.Quaternion()));
  facing.setY(0).normalize();
  const reach = minDistance * distanceFactor;
  const target = [center.x, targetHeight, center.z];
  const { id, namaIndonesia } = building.userData;
  return {
    id,
    label: namaIndonesia,
    building: namaIndonesia,
    position: [center.x + facing.x * reach, cameraHeight, center.z + facing.z * reach],
    target,
    limits: { center: [...target], maxOffset, roamOffset, minY, maxY, minDistance, maxDistance },
  };
}

/**
 * @param {THREE.Object3D[]} buildings  bangunan desa yang sudah diposisikan
 * @returns {Array<{ id, label, building: string|null, position: number[], target: number[], limits: object }>}
 */
export function createViews(buildings, config = VIEW_CONFIG) {
  return [overviewView(config), ...buildings.map((b) => buildingView(b, config))];
}
