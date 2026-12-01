import { test, expect } from 'vitest';
import * as THREE from 'three';
import { createVillage } from '../src/scene/village.js';
import { createViews } from '../src/interaction/views.js';
import { clampOrbitTarget } from '../src/interaction/orbitLimits.js';

const v = createVillage();
const views = createViews(v.buildings);
const buildingViews = views.slice(1);
const distance = (a, b) => Math.hypot(...[0, 1, 2].map((k) => a[k] - b[k]));

test('urutan dan label', () => {
  expect(views.map((w) => w.id)).toEqual(['desa', 'baleTani', 'baleBonder', 'baleLumbung']);
  expect(views.map((w) => w.label)).toEqual(['Desa', 'Bale Tani', 'Bale Bonder', 'Bale Lumbung']);
  expect(views.map((w) => w.building)).toEqual([null, 'Bale Tani', 'Bale Bonder', 'Bale Lumbung']);
});

test('tampilan bangunan dari depan fasad', () => {
  buildingViews.forEach((w, i) => {
    const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(v.buildings[i].quaternion);
    const toCamera = new THREE.Vector3(w.position[0] - w.target[0], 0, w.position[2] - w.target[2]).normalize();
    expect(toCamera.dot(facing)).toBeGreaterThan(0.99);
  });
});

test('minDistance menjamin di luar bangunan sendiri, berapa pun target digeser', () => {
  buildingViews.forEach((w, i) => {
    const box = new THREE.Box3().setFromObject(v.buildings[i]);
    const { center, maxOffset, minY, maxY, minDistance } = w.limits;
    let worst = 0;
    for (let deg = 0; deg < 360; deg += 5) {
      const a = (deg * Math.PI) / 180;
      for (const ty of [minY, maxY]) {
        const target = [center[0] + maxOffset * Math.cos(a), ty, center[2] + maxOffset * Math.sin(a)];
        for (const x of [box.min.x, box.max.x]) {
          for (const y of [box.min.y, box.max.y]) {
            for (const z of [box.min.z, box.max.z]) worst = Math.max(worst, distance(target, [x, y, z]));
          }
        }
      }
    }
    expect(minDistance).toBeGreaterThan(worst);
  });
});

test('posisi awal di dalam batas', () => {
  for (const w of views) {
    const d = distance(w.position, w.target);
    expect(d).toBeGreaterThanOrEqual(w.limits.minDistance);
    expect(d).toBeLessThanOrEqual(w.limits.maxDistance);
    const t = { x: w.target[0], y: w.target[1], z: w.target[2] };
    expect(clampOrbitTarget(t, w.limits)).toEqual(t);
  }
});

test('bangunan tanpa Foundation/Walls: angka tetap hingga', () => {
  const b = new THREE.Group();
  b.userData = { id: 'baleLumbung', namaIndonesia: 'Bale Lumbung' };
  b.name = 'baleLumbung';
  const structure = new THREE.Group();
  structure.name = 'Structure';
  const m = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 2));
  m.position.y = 1.5;
  structure.add(m);
  b.add(structure);
  const [, w] = createViews([b]);
  expect(w.label).toBe('Bale Lumbung');
  const numbers = [...w.position, ...w.target, ...Object.values(w.limits).flat()];
  expect(numbers.every(Number.isFinite)).toBe(true);
});

test('jangkauan geser bebas (roamOffset): bangunan 4 m, Desa 15 m', () => {
  buildingViews.forEach((w) => expect(w.limits.roamOffset).toBe(4));
  expect(views[0].limits.roamOffset).toBe(15);
});
