import * as THREE from 'three';

// Tabrakan 2D (bidang XZ) untuk mode jalan: lingkaran berjari-jari r melawan kotak sejajar sumbu.

const inside = (x, z, b, r) => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r;

/** Dorong posisi yang terjebak di dalam kotak keluar lewat muka terdekat. */
function pushOut(p, boxes, r) {
  for (const b of boxes) {
    if (!inside(p.x, p.z, b, r)) continue;
    const options = [
      [p.x - (b.minX - r), () => { p.x = b.minX - r; }],
      [b.maxX + r - p.x, () => { p.x = b.maxX + r; }],
      [p.z - (b.minZ - r), () => { p.z = b.minZ - r; }],
      [b.maxZ + r - p.z, () => { p.z = b.maxZ + r; }],
    ];
    options.sort((a, c) => a[0] - c[0])[0][1]();
  }
}

/**
 * Gerakkan pos sejauh delta dengan menyusur kotak (sumbu X lalu Z per sub-langkah ≤ r/2, jadi tidak menembus).
 * @param {{x:number, z:number}} pos
 * @param {{x:number, z:number}} delta
 * @param {Array<{minX, maxX, minZ, maxZ}>} boxes
 * @param {number} radius
 * @param {{minX, maxX, minZ, maxZ}} bounds  batas area jalan
 * @returns {{x:number, z:number}}
 */
export function resolveMovement(pos, delta, boxes, radius, bounds) {
  const p = { x: pos.x, z: pos.z };
  pushOut(p, boxes, radius);
  const start = { x: p.x, z: p.z };
  const n = Math.max(1, Math.ceil(Math.hypot(delta.x, delta.z) / (radius / 2)));
  let blockedX = false, blockedZ = false;

  for (let k = 1; k <= n; k++) {
    if (!blockedX) {
      // Dihitung dari titik awal (bukan diakumulasi) agar gerak tanpa tabrakan tepat sama dengan pos + delta.
      p.x = start.x + (delta.x * k) / n;
      for (const b of boxes) {
        if (inside(p.x, p.z, b, radius)) {
          p.x = delta.x > 0 ? b.minX - radius : b.maxX + radius;
          blockedX = true;
        }
      }
    }
    if (!blockedZ) {
      p.z = start.z + (delta.z * k) / n;
      for (const b of boxes) {
        if (inside(p.x, p.z, b, radius)) {
          p.z = delta.z > 0 ? b.minZ - radius : b.maxZ + radius;
          blockedZ = true;
        }
      }
    }
  }

  p.x = Math.min(bounds.maxX - radius, Math.max(bounds.minX + radius, p.x));
  p.z = Math.min(bounds.maxZ - radius, Math.max(bounds.minZ + radius, p.z));
  return p;
}

/** Box3 dunia gabungan dari child bernama `names`. */
function unionOf(building, names) {
  const box = new THREE.Box3();
  for (const name of names) {
    const part = building.getObjectByName(name);
    if (part) box.union(new THREE.Box3().setFromObject(part));
  }
  return box;
}

/**
 * Satu kotak per bangunan: gabungan Foundation dan Walls (pintu ikut tertutup). Bila keduanya kosong (misalnya
 * lumbung panggung), dipakai Structure; bangunan tanpa ketiganya dilewati.
 */
export function computeColliders(buildings) {
  return buildings.flatMap((b) => {
    b.updateWorldMatrix(true, true);
    let box = unionOf(b, ['Foundation', 'Walls']);
    if (box.isEmpty()) box = unionOf(b, ['Structure']);
    return box.isEmpty() ? [] : [{ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z }];
  });
}
