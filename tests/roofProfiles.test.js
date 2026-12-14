import { test, expect } from 'vitest';
import { makeProfiles, roofHeightAt } from '../src/shared/roofMath.js';
import { defaultParams } from '../src/buildings/baleTani/params.js';

const R = defaultParams.roof;
const P = makeProfiles(R, defaultParams.footprint);

test('xSide melewati titik tabel README dan gable', () => {
  expect(P.xSide(2.85)).toBeCloseTo(3.9, 6);
  expect(P.xSide(4.15)).toBeCloseTo(2.8, 6);
  expect(P.xSide(5.35)).toBeCloseTo(1.75, 6);
  expect(P.xSide(5.95)).toBeCloseTo(1.75, 6);
});

test('ujung-ujung z dan nilai turunan', () => {
  expect(P.zFront(2.85)).toBeCloseTo(2.75, 6);
  expect(P.zFront(5.95)).toBeCloseTo(-0.5, 6);
  expect(P.zBack(2.85)).toBeCloseTo(-2.75, 6);
  expect(P.zBack(5.95)).toBeCloseTo(-0.5, 6);
  expect(P.zBack(4.15)).toBeCloseTo(-1.2875, 6);
  expect(P.zRidge).toBe(-0.5);
  expect(P.zEaveFront).toBeCloseTo(2.75, 9);
  expect(P.zEaveBack).toBeCloseTo(-2.75, 9);
  expect(P.gableBase).toBeCloseTo(5.35, 9);
});

test('zFront melewati P1–P3', () => {
  for (const [d, yN] of [[0.19, 0.64], [0.43, 0.33], [0.70, 0.14]]) {
    expect(P.zFront(2.85 + yN * 3.1)).toBeCloseTo(-0.5 + d * 3.25, 6);
  }
});

test('profil monoton, tanpa overshoot', () => {
  let prev = { x: Infinity, zf: Infinity, zb: -Infinity };
  for (let i = 0; i <= 200; i++) {
    const y = 2.85 + (3.1 * i) / 200;
    const x = P.xSide(y), zf = P.zFront(y), zb = P.zBack(y);
    expect(x).toBeLessThanOrEqual(prev.x + 1e-9);
    expect(zf).toBeLessThanOrEqual(prev.zf + 1e-9);
    expect(zb).toBeGreaterThanOrEqual(prev.zb - 1e-9);
    expect(zf).toBeGreaterThanOrEqual(-0.5 - 1e-9);
    expect(zf).toBeLessThanOrEqual(2.75 + 1e-9);
    prev = { x, zf, zb };
  }
});

test('roofHeightAt', () => {
  expect(roofHeightAt(P, R, 0, -0.5)).toBeCloseTo(5.95, 3);
  expect(roofHeightAt(P, R, 3.9, 0)).toBeCloseTo(2.85, 3);
  expect(roofHeightAt(P, R, 0, 2.25)).toBeGreaterThan(2.85);
  expect(roofHeightAt(P, R, 5, 0)).toBeNull();
});
