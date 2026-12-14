import { test, expect } from 'vitest';
import { buildRoofData } from '../src/shared/roofMath.js';
import { defaultParams } from '../src/buildings/baleTani/params.js';

const D = buildRoofData(defaultParams.roof, defaultParams.footprint);
const PARTS = ['top', 'bottom', 'band', 'gable'];

const vtx = (part, i) => [part.positions[3 * i], part.positions[3 * i + 1], part.positions[3 * i + 2]];
const tris = (part) => {
  const out = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    out.push([vtx(part, part.indices[i]), vtx(part, part.indices[i + 1]), vtx(part, part.indices[i + 2])]);
  }
  return out;
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normal = ([a, b, c]) => cross(sub(b, a), sub(c, a));
const centroid = ([a, b, c]) => [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3);
const len = (v) => Math.hypot(...v);
const component = (arr, k) => [...arr].filter((_, i) => i % 3 === k);

test('ringHeights memuat titik kunci, naik, sejumlah segmen + 1', () => {
  for (const h of [2.85, 4.15, 5.35, 5.95]) {
    expect(D.ringHeights.some((r) => Math.abs(r - h) < 1e-9)).toBe(true);
  }
  expect([...D.ringHeights].sort((a, b) => a - b)).toEqual(D.ringHeights);
  expect(D.ringHeights.length).toBe(defaultParams.roof.segmentsSlope + 1);
});

test('semua bagian: angka hingga, indeks valid', () => {
  for (const name of PARTS) {
    const p = D[name];
    expect(p.positions.every(Number.isFinite)).toBe(true);
    expect(p.uvs.every(Number.isFinite)).toBe(true);
    expect(p.uvs.length / 2).toBe(p.positions.length / 3);
    expect(p.indices.length % 3).toBe(0);
    expect(p.indices.length).toBeGreaterThan(0);
    expect(Math.max(...p.indices)).toBeLessThan(p.positions.length / 3);
  }
  const ys = component(D.top.positions, 1);
  expect(Math.max(...ys)).toBeCloseTo(5.95, 6);
  expect(Math.min(...ys)).toBeCloseTo(2.85, 6);
});

test('sudut tepi atap ada di (±3.9, 2.85, 2.75) dan (±3.9, 2.85, −2.75)', () => {
  const n = D.top.positions.length / 3;
  const has = (x, y, z) => {
    for (let i = 0; i < n; i++) {
      const v = vtx(D.top, i);
      if (Math.abs(v[0] - x) < 1e-6 && Math.abs(v[1] - y) < 1e-6 && Math.abs(v[2] - z) < 1e-6) return true;
    }
    return false;
  };
  for (const x of [-3.9, 3.9]) for (const z of [2.75, -2.75]) expect(has(x, 2.85, z)).toBe(true);
});

test('normal atas menghadap atas dan keluar, bawah menghadap bawah', () => {
  for (const t of tris(D.top)) {
    const n = normal(t), c = centroid(t);
    expect(n[1]).toBeGreaterThan(0);
    expect(n[0] * c[0] + n[2] * (c[2] - -0.5)).toBeGreaterThan(-1e-9);
  }
  for (const t of tris(D.bottom)) expect(normal(t)[1]).toBeLessThan(0);
});

test('tidak ada segitiga degenerat', () => {
  for (const name of PARTS) for (const t of tris(D[name])) expect(len(normal(t)) / 2).toBeGreaterThan(1e-8);
});

test('gable: segitiga tegak di x = ±1,75 dari y 5,35 sampai 5,95', () => {
  const xs = new Set(component(D.gable.positions, 0).map((v) => Math.abs(v).toFixed(6)));
  expect([...xs]).toEqual(['1.750000']);
  const ys = component(D.gable.positions, 1);
  expect(Math.min(...ys)).toBeCloseTo(5.35, 6);
  expect(Math.max(...ys)).toBeCloseTo(5.95, 6);
});

test('bawah = atas digeser −tebal', () => {
  const t = defaultParams.roof.thickness;
  expect(Math.min(...component(D.bottom.positions, 1))).toBeCloseTo(2.85 - t, 6);
  expect(Math.max(...component(D.bottom.positions, 1))).toBeCloseTo(5.95 - t, 6);
});
