import * as THREE from 'three';
import { isShown } from './pick.js';

// "Dunia jalan": tiga pertanyaan yang dijawab mode jalan tentang bangunan di sekitar kamera. Dijawab dengan raycast
// ke mesh yang terlihat, jadi rumah bisa dimasuki lewat pintu, lantai bertingkat dan anak tangga ikut terhitung.
// Permukaan yang boleh diinjak ditandai `userData.walkable === true` di modul bangunan; benda yang didorong saat lewat
// (daun pintu yang terbuka) ditandai `userData.passable === true` dan diabaikan semua sinar.
//
// Antarmuka WalkWorld:
//   obstacle(x, y, z, dirX, dirZ, dist) → boolean         sinar horizontal kena mesh terlihat yang tidak walkable
//   floorAt(x, z, fromY) → { y, walkable }                 permukaan terlihat pertama di bawah titik (tanah: y = 0)
//   ceilingAt(x, z, fromY) → number                        y permukaan terlihat pertama di atas titik, atau Infinity

const MARGIN = 1; // m: bangunan hanya diperiksa bila titik asal sinar dalam kotak batasnya + margin ini

/** Mesh yang diperhitungkan: terlihat dan bukan benda yang bisa dilewati (daun pintu). */
const counts = (object) => isShown(object) && object.userData.passable !== true;

/** Hasil sinar pertama yang mengenai mesh yang diperhitungkan (urut jarak), atau undefined. */
function firstShown(hits) {
  return hits.find((h) => counts(h.object));
}

/**
 * @param {THREE.Object3D[]} buildings  bangunan yang sudah diposisikan (matriks dunia dihitung sekali di sini)
 * @param {{ far?: number }} [options]  far = jangkauan sinar vertikal (m)
 * @returns {{ obstacle: Function, floorAt: Function, ceilingAt: Function }}
 */
export function createWalkWorld(buildings, { far = 50 } = {}) {
  const entries = buildings.map((object) => {
    object.updateWorldMatrix(true, true);
    return { object, box: new THREE.Box3().setFromObject(object).expandByScalar(MARGIN) };
  });
  const raycaster = new THREE.Raycaster();
  const origin = new THREE.Vector3();
  const direction = new THREE.Vector3();

  /** Bangunan yang kotaknya memuat titik; `skipY`: abaikan tinggi (sinar vertikal dari mana pun di atas/bawahnya). */
  const near = (x, y, z, skipY = false) => entries
    .filter(({ box }) => x >= box.min.x && x <= box.max.x && z >= box.min.z && z <= box.max.z
      && (skipY || (y >= box.min.y && y <= box.max.y)))
    .map((e) => e.object);

  function cast(candidates, ox, oy, oz, dx, dy, dz, length) {
    if (candidates.length === 0) return [];
    raycaster.set(origin.set(ox, oy, oz), direction.set(dx, dy, dz).normalize());
    raycaster.near = 0;
    raycaster.far = length;
    return raycaster.intersectObjects(candidates, true);
  }

  return {
    obstacle(x, y, z, dirX, dirZ, dist) {
      const hits = cast(near(x, y, z), x, y, z, dirX, 0, dirZ, dist);
      return hits.some((h) => counts(h.object) && h.object.userData.walkable !== true);
    },
    floorAt(x, z, fromY) {
      const hit = firstShown(cast(near(x, fromY, z, true), x, fromY, z, 0, -1, 0, far));
      return hit ? { y: hit.point.y, walkable: hit.object.userData.walkable === true } : { y: 0, walkable: true };
    },
    ceilingAt(x, z, fromY) {
      const hit = firstShown(cast(near(x, fromY, z), x, fromY, z, 0, 1, 0, far));
      return hit ? hit.point.y : Infinity;
    },
  };
}

/**
 * Dunia tiruan dari kotak 2D (dipakai tes): obstacle = sinar memotong kotak (tinggi diabaikan), lantai selalu tanah,
 * tanpa langit-langit.
 * @param {Array<{minX, maxX, minZ, maxZ}>} colliders
 */
export function boxWorld(colliders) {
  // Metode slab untuk ruas garis (x, z) → (x + dirX·dist, z + dirZ·dist) melawan satu kotak.
  const hitsBox = (x, z, dirX, dirZ, dist, b) => {
    let t0 = 0, t1 = dist;
    for (const [p, d, lo, hi] of [[x, dirX, b.minX, b.maxX], [z, dirZ, b.minZ, b.maxZ]]) {
      if (Math.abs(d) < 1e-12) {
        if (p < lo || p > hi) return false;
      } else {
        const a = (lo - p) / d, c = (hi - p) / d;
        t0 = Math.max(t0, Math.min(a, c));
        t1 = Math.min(t1, Math.max(a, c));
        if (t0 > t1) return false;
      }
    }
    return true;
  };
  return {
    obstacle: (x, y, z, dirX, dirZ, dist) => colliders.some((b) => hitsBox(x, z, dirX, dirZ, dist, b)),
    floorAt: () => ({ y: 0, walkable: true }),
    ceilingAt: () => Infinity,
  };
}
