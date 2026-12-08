import * as THREE from 'three';
import { namedGroup } from '../../shared/parts.js';
import { createInstancedCylinders } from '../../shared/post.js';

const SEGMENTS = 32; // Bukan ukuran desain.
const SKIN_LIFT = 0.002; // Kulit sedikit di luar muka badan agar tidak sebidang. Bukan ukuran desain.

function mesh(geometry, material, name, userData) {
  const m = new THREE.Mesh(geometry, material);
  m.name = name;
  m.castShadow = m.receiveShadow = true;
  m.userData = { ...userData };
  return m;
}

const alongX = (m) => { m.rotation.z = Math.PI / 2; return m; }; // sumbu silinder Y → X
const faceX = (m, sign) => { m.rotation.y = sign * Math.PI / 2; return m; }; // bidang +Z → ±X

/**
 * Satu gendang beleq berbaring, sumbu sejajar X, pusat di titik asal group (group ditaruh di drum.center).
 * @param drum  entri `drums` dari interiorLayout
 * @param g     params.interior.gendang
 */
export function buildGendang(drum, g, mats, userData) {
  const group = namedGroup(drum.name);
  const { radius, outerRadius, length, ring } = drum;
  group.position.set(...drum.center);

  group.add(alongX(mesh(new THREE.CylinderGeometry(radius, radius, length, SEGMENTS, 1, true), mats.wood, 'Bantang', userData)));

  const skins = namedGroup('Rampeng');
  const wangkis = namedGroup('Wangkis');
  for (const sign of [-1, 1]) {
    const skin = faceX(mesh(new THREE.CircleGeometry(radius, SEGMENTS), mats.skin, 'Rampeng', userData), sign);
    skin.position.x = sign * (length / 2 + SKIN_LIFT);
    skins.add(skin);

    // Cincin: dinding luar + cincin pada muka ujung (kulit tetap terlihat di tengahnya).
    const wall = alongX(mesh(new THREE.CylinderGeometry(outerRadius, outerRadius, ring, SEGMENTS, 1, true), mats.leather, 'Wangkis', userData));
    wall.position.x = sign * (length / 2 - ring / 2);
    const face = faceX(mesh(new THREE.RingGeometry(radius, outerRadius, SEGMENTS), mats.leather, 'Wangkis', userData), sign);
    face.position.x = sign * length / 2;
    wangkis.add(wall, face);
  }
  group.add(...skins.children, ...wangkis.children);

  const span = length - 2 * ring;
  const jangat = createInstancedCylinders(
    Array.from({ length: g.jangatCount }, (_, i) => {
      const a = (2 * Math.PI * i) / g.jangatCount;
      const r = radius + g.jangatRadius;
      return { position: [0, r * Math.sin(a), r * Math.cos(a)], radius: g.jangatRadius, length: span, direction: [1, 0, 0] };
    }),
    mats.leather,
    userData,
  );
  jangat.name = 'Jangat';
  group.add(jangat);
  return group;
}
