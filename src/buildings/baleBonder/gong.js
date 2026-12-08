import * as THREE from 'three';
import { namedGroup } from '../../shared/parts.js';
import { createVessel } from '../../shared/vessel.js';
import { createInstancedCylinders } from '../../shared/post.js';

/**
 * Satu gong (gong beleq atau kempur) tergantung tegak, muka dan pencon menghadap +Z.
 * Group ditaruh di `gong.back` (pusat bibir sisi belakang); bagian belakang terbuka.
 * @param gong  entri `gongs` dari interiorLayout
 */
export function buildGong(gong, mats, userData) {
  const group = namedGroup(gong.name);
  const { radius: R, depth, penconRadius: pr, penconHeight: ph } = gong;
  group.position.set(...gong.back);

  // Profil [r, y] sepanjang sumbu gong: bibir, muka datar, lalu pencon membulat di tengah.
  const profile = [[R, 0], [R, depth], [pr, depth], [0.8 * pr, depth + 0.7 * ph], [0, depth + ph]];
  const body = createVessel(profile, mats.iron, userData);
  body.name = 'Badan';
  body.rotation.x = Math.PI / 2; // sumbu +Y → +Z (menghadap pintu)
  group.add(body);

  const local = gong.ropes.map((r) => ({ ...r, position: r.position.map((v, i) => v - gong.back[i]) }));
  const ropes = createInstancedCylinders(local, mats.leather, userData);
  ropes.name = 'Tali';
  group.add(ropes);
  return group;
}
