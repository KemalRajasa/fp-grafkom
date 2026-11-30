import { test, expect } from 'vitest';
import * as THREE from 'three';
import { clampOrbitTarget, ORBIT_LIMITS } from '../src/interaction/orbitLimits.js';
import { build } from '../src/buildings/baleTani/build.js';

test('target di dalam batas tidak berubah', () => {
  expect(clampOrbitTarget({ x: 0.5, y: 2, z: -0.5 })).toEqual({ x: 0.5, y: 2, z: -0.5 });
});

test('geser horizontal dibatasi radius dari pusat', () => {
  const t = clampOrbitTarget({ x: 5, y: 2, z: 0 });
  expect(Math.hypot(t.x - ORBIT_LIMITS.center[0], t.z - ORBIT_LIMITS.center[2])).toBeCloseTo(ORBIT_LIMITS.maxOffset, 9);
  expect(t.x).toBeGreaterThan(0);
});

test('geser vertikal dibatasi (tidak ke bawah tanah, tidak ke langit)', () => {
  expect(clampOrbitTarget({ x: 0, y: -3, z: 0 }).y).toBe(ORBIT_LIMITS.minY);
  expect(clampOrbitTarget({ x: 0, y: 30, z: 0 }).y).toBe(ORBIT_LIMITS.maxY);
  expect(ORBIT_LIMITS.minY).toBeGreaterThan(0);
});

test('jaminan: kamera orbit selalu di luar Bale Tani, berapa pun digeser', () => {
  // Kamera berjarak ≥ minDistance dari target; target ≤ maxOffset (XZ) dari pusat, y di [minY, maxY].
  // Titik terjauh bangunan dari target terdekat yang mungkin harus < minDistance.
  const box = new THREE.Box3().setFromObject(build());
  const corners = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push([x, y, z]);
  const [cx, , cz] = ORBIT_LIMITS.center;
  const worst = Math.max(...corners.map(([x, y, z]) => {
    const dy = Math.max(0, Math.max(ORBIT_LIMITS.minY - y, y - ORBIT_LIMITS.maxY));
    return Math.hypot(Math.hypot(x - cx, z - cz) + ORBIT_LIMITS.maxOffset, dy);
  }));
  expect(ORBIT_LIMITS.minDistance).toBeGreaterThan(worst);
});
