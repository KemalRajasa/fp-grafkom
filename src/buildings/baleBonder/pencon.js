import { createVessel } from '../../shared/vessel.js';

/**
 * Profil [r, y] alat berpencon (gong, kempur, reyong, petuk) sepanjang sumbunya:
 * bibir, muka datar, lalu pencon membulat di tengah. Bagian y = 0 terbuka.
 * Titik bevel tipis di sudut bibir dan kaki pencon: LatheGeometry merata-ratakan normal titik yang dipakai dua
 * segmen, jadi tanpa bevel sudutnya tampak membulat seperti roti.
 */
export function penconProfile({ radius: R, depth, penconRadius: pr, penconHeight: ph }) {
  const e = 0.002; // Bevel tipis agar sudut bibir dan pencon tetap tajam. Bukan ukuran desain.
  return [[R, 0], [R, depth - e], [R, depth], [R - e, depth], [pr + e, depth], [pr, depth], [0.8 * pr, depth + 0.7 * ph], [0, depth + ph]];
}

/** Alat berpencon berdiri di `item.base` (pusat bibir bawah), pencon menghadap +Y. */
export function buildPencon(item, material, userData, name) {
  const mesh = createVessel(penconProfile(item), material, userData);
  mesh.name = name;
  mesh.position.set(...item.base);
  return mesh;
}
