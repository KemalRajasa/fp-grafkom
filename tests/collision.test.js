import { test, expect } from 'vitest';
import { resolveMovement, computeColliders } from '../src/interaction/collision.js';
import { build } from '../src/buildings/baleTani/build.js';

const B = { minX: -1, maxX: 1, minZ: -1, maxZ: 1 };
const W = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
const r = 0.3;

test('gerak bebas', () => {
  expect(resolveMovement({ x: -5, z: 0 }, { x: 1, z: 0 }, [B], r, W)).toEqual({ x: -4, z: 0 });
});

test('tertahan di muka kotak dikurangi radius', () => {
  expect(resolveMovement({ x: -2, z: 0 }, { x: 2, z: 0 }, [B], r, W).x).toBeCloseTo(-1.3, 6);
});

test('menyusur dinding saat bergerak diagonal', () => {
  const p = resolveMovement({ x: -1.5, z: 0 }, { x: 1, z: 1 }, [B], r, W);
  expect(p.x).toBeCloseTo(-1.3, 6);
  expect(p.z).toBeCloseTo(1, 6);
});

test('delta besar tidak menembus', () => {
  expect(resolveMovement({ x: -2, z: 0 }, { x: 10, z: 0 }, [B], r, W).x).toBeCloseTo(-1.3, 6);
});

test('dibatasi tepi desa', () => {
  expect(resolveMovement({ x: 49, z: 0 }, { x: 5, z: 0 }, [], r, W).x).toBeCloseTo(49.7, 6);
});

test('mulai di dalam kotak → didorong keluar lewat muka terdekat', () => {
  expect(resolveMovement({ x: 0.9, z: 0 }, { x: 0, z: 0 }, [B], r, W).x).toBeCloseTo(1.3, 6);
});

test('computeColliders: satu kotak per bangunan dari Foundation + Walls', () => {
  const [c, ...rest] = computeColliders([build()]);
  expect(rest).toHaveLength(0);
  expect(c.minX).toBeCloseTo(-3.05, 2);
  expect(c.maxX).toBeCloseTo(3.05, 2);
  expect(c.minZ).toBeCloseTo(-2.25, 2);
  expect(c.maxZ).toBeCloseTo(2.55, 2);
});
