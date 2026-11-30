import { test, expect } from 'vitest';
import { clampOrbitTarget } from '../src/interaction/orbitLimits.js';

const LIMITS = { center: [0, 2, 0], maxOffset: 1, minY: 1, maxY: 3 };

test('target di dalam batas tidak berubah', () => {
  expect(clampOrbitTarget({ x: 0.5, y: 2, z: -0.5 }, LIMITS)).toEqual({ x: 0.5, y: 2, z: -0.5 });
});

test('geser horizontal dibatasi radius dari pusat', () => {
  const t = clampOrbitTarget({ x: 5, y: 2, z: 0 }, LIMITS);
  expect(Math.hypot(t.x, t.z)).toBeCloseTo(1, 9);
  expect(t.x).toBeGreaterThan(0);
});

test('radius dihitung dari pusat tampilan, bukan origin', () => {
  const t = clampOrbitTarget({ x: -3, y: 2, z: -9 }, { ...LIMITS, center: [-9, 2, -9] });
  expect(t).toEqual({ x: -8, y: 2, z: -9 });
});

test('geser vertikal dibatasi (tidak ke bawah tanah, tidak ke langit)', () => {
  expect(clampOrbitTarget({ x: 0, y: -3, z: 0 }, LIMITS).y).toBe(1);
  expect(clampOrbitTarget({ x: 0, y: 30, z: 0 }, LIMITS).y).toBe(3);
});
