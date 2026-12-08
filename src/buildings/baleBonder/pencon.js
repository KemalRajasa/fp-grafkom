import { createVessel } from '../../shared/vessel.js';

/**
 * Profil [r, y] alat berpencon (gong, kempur, reyong, petuk) sepanjang sumbunya:
 * bibir, muka datar, lalu pencon membulat di tengah. Bagian y = 0 terbuka.
 * Titik bevel tipis di sudut bibir dan kaki pencon: LatheGeometry merata-ratakan normal titik yang dipakai dua
 * segmen, jadi tanpa bevel sudutnya tampak membulat seperti roti.
 */
const e = 0.002; // Bevel tipis agar sudut bibir dan pencon tetap tajam. Bukan ukuran desain.

export function penconProfile({ radius: R, depth, penconRadius: pr, penconHeight: ph }) {
  return [[R, 0], [R, depth - e], [R, depth], [R - e, depth], [pr + e, depth], [pr, depth], [0.8 * pr, depth + 0.7 * ph], [0, depth + ph]];
}

/** Alat berpencon berdiri di `item.base` (pusat bibir bawah), pencon menghadap +Y. */
export function buildPencon(item, material, userData, name) {
  const mesh = createVessel(penconProfile(item), material, userData);
  mesh.name = name;
  mesh.position.set(...item.base);
  return mesh;
}

/**
 * Profil [r, y] lempeng (kenceng, rincik) yang diletakkan mendatar: bibir di y = 0, muka landai naik `rise`
 * ke kaki tonjolan, lalu tonjolan membulat setinggi `bossHeight`. Bevel `e` sama dengan penconProfile.
 */
export function cymbalProfile({ radius: R, bossRadius: br, rise, bossHeight: bh }) {
  return [[R, 0], [br + e, rise], [br, rise], [0.7 * br, rise + 0.7 * bh], [0, rise + bh]];
}

/** Lempeng di `item.base` (pusat bibir, menempel di daun meja), tonjolan menghadap +Y. */
export function buildCymbal(item, material, userData, name) {
  const mesh = createVessel(cymbalProfile(item), material, userData);
  mesh.name = name;
  mesh.position.set(...item.base);
  return mesh;
}
