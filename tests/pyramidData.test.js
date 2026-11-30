import { test, expect } from 'vitest';
import { buildFrustumData, buildPyramidRoofData, pyramidHeightAt, hipRafterTransforms } from '../src/shared/roofMath.js';

const MAIN = { eaveHalf: 3.9, topHalf: 1.0, eaveY: 1.9, topY: 3.9, thickness: 0.2 };
const R = buildPyramidRoofData(MAIN);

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
const norm = (v) => v.map((x) => x / Math.hypot(...v));
const comp = (arr, k, stride) => [...arr].filter((_, i) => i % stride === k);

test('sudut tepi dan sudut atas tepat', () => {
  const pts = Array.from({ length: R.top.positions.length / 3 }, (_, i) => vtx(R.top, i));
  const has = (p) => pts.some((v) => v.every((c, k) => Math.abs(c - p[k]) < 1e-6));
  for (const sx of [1, -1]) {
    for (const sz of [1, -1]) {
      expect(has([sx * 3.9, 1.9, sz * 3.9])).toBe(true);
      expect(has([sx * 1.0, 3.9, sz * 1.0])).toBe(true);
    }
  }
});

test('jumlah segitiga, angka hingga, indeks valid, tak degenerat', () => {
  for (const [name, count] of [['top', 8], ['cap', 2], ['bottom', 10], ['band', 8]]) {
    const p = R[name];
    expect(p.indices.length / 3, name).toBe(count);
    expect(p.positions.every(Number.isFinite)).toBe(true);
    expect(p.uvs.every(Number.isFinite)).toBe(true);
    expect(p.uvs.length / 2).toBe(p.positions.length / 3);
    expect(Math.max(...p.indices)).toBeLessThan(p.positions.length / 3);
    for (const t of tris(p)) expect(Math.hypot(...normal(t)) / 2).toBeGreaterThan(1e-8);
  }
});

test('arah normal: atas dan tepi ke luar, tutup ke atas, bawah ke bawah', () => {
  for (const t of tris(R.top)) {
    const n = normal(t), c = centroid(t);
    expect(n[1]).toBeGreaterThan(0);
    expect(n[0] * c[0] + n[2] * c[2]).toBeGreaterThan(0);
  }
  for (const t of tris(R.cap)) {
    const n = normal(t);
    expect(n[1]).toBeGreaterThan(0);
    expect(Math.abs(n[0]) + Math.abs(n[2])).toBeCloseTo(0, 9);
  }
  for (const t of tris(R.bottom)) expect(normal(t)[1]).toBeLessThan(0);
  for (const t of tris(R.band)) {
    const n = normal(t), c = centroid(t);
    expect(n[0] * c[0] + n[2] * c[2]).toBeGreaterThan(0);
  }
});

test('UV dalam meter: u sepanjang tepi, v jarak kemiringan', () => {
  expect(Math.max(...comp(R.top.uvs, 1, 2))).toBeCloseTo(Math.hypot(2.9, 2.0), 5);
  expect(Math.min(...comp(R.top.uvs, 1, 2))).toBeCloseTo(0, 5);
  expect(Math.max(...comp(R.top.uvs, 0, 2))).toBeCloseTo(3.9, 5);
  expect(Math.min(...comp(R.top.uvs, 0, 2))).toBeCloseTo(-3.9, 5);
});

test('bawah digeser setebal atap', () => {
  const ys = comp(R.bottom.positions, 1, 3);
  expect(Math.min(...ys)).toBeCloseTo(1.7, 5);
  expect(Math.max(...ys)).toBeCloseTo(3.7, 5);
});

test('frustum tanpa tutup', () => {
  expect(buildFrustumData({ bottomHalf: 2, topHalf: 1, bottomY: 0, topY: 1, cap: false }).cap).toBeNull();
});

test('pyramidHeightAt', () => {
  expect(pyramidHeightAt(MAIN, 3.9)).toBeCloseTo(1.9, 9);
  expect(pyramidHeightAt(MAIN, 3.0)).toBeCloseTo(2.52069, 4);
  expect(pyramidHeightAt(MAIN, 0)).toBe(3.9);
  expect(pyramidHeightAt(MAIN, 4)).toBeNull();
});

test('jurai: ujung bawah menjulur, ujung atas di sudut atas', () => {
  const rs = hipRafterTransforms({ ...MAIN, size: 0.14, extend: 0.25 });
  expect(rs).toHaveLength(4);
  for (const r of rs) {
    const [dx, dy, dz] = r.direction, len = r.size[2];
    expect(r.size.slice(0, 2)).toEqual([0.14, 0.14]);
    expect(Math.hypot(dx, dy, dz)).toBeCloseTo(1, 9);
    expect(dy).toBeGreaterThan(0);
    expect(len).toBeCloseTo(Math.hypot(2.9, 2.9, 2.0) + 0.25, 6);
    const up = norm([-dy * dx, 1 - dy * dy, -dy * dz]);
    const end = [0, 1, 2].map((k) => r.position[k] - up[k] * 0.07 + (r.direction[k] * len) / 2);
    expect(Math.abs(end[0])).toBeCloseTo(1.0, 6);
    expect(end[1]).toBeCloseTo(3.9, 6);
    expect(Math.abs(end[2])).toBeCloseTo(1.0, 6);
  }
  expect(new Set(rs.map((r) => `${Math.sign(r.position[0])},${Math.sign(r.position[2])}`)).size).toBe(4);
});
