import { test, expect } from 'vitest';
import { defaultParams } from '../src/buildings/baleTani/params.js';
import { kitchenLayout } from '../src/buildings/baleTani/kitchenLayout.js';

const K = kitchenLayout(defaultParams);
const near = (a, b, d = 3) => b.forEach((v, i) => expect(a[i]).toBeCloseTo(v, d));

test('lantai dapur = lantai bale-dalem', () => {
  expect(K.floorY).toBeCloseTo(1.2, 3);
});

test('sempare: 4 tiang bambu (2 per sisi panjang), tinggi 1,15', () => {
  const r = 0.025;
  expect(K.sempare.posts).toHaveLength(4);
  K.sempare.posts.forEach((c) => {
    expect(c.length).toBeCloseTo(1.15, 3);
    expect(c.position[1]).toBeCloseTo(1.775, 3);
    expect(c.radius).toBeCloseTo(r, 3);
  });
  const xs = new Set(K.sempare.posts.map((c) => c.position[0].toFixed(3)));
  expect([...xs].sort()).toEqual([(-2.7 + r).toFixed(3), (-2.25 - r).toFixed(3)].sort());
  const zs = [...new Set(K.sempare.posts.map((c) => c.position[2].toFixed(3)))].sort();
  expect(zs).toEqual([(-2.2 + r).toFixed(3), (-1.05 - r).toFixed(3)].sort());
});

test('sempare: dua papan rak dan dua periuk di rak atas', () => {
  expect(K.sempare.shelves).toHaveLength(2);
  K.sempare.shelves.forEach((s) => near(s.size, [0.45, 0.03, 1.15]));
  expect(K.sempare.shelves[0].position[1] + 0.015).toBeCloseTo(1.82, 3);
  expect(K.sempare.shelves[1].position[1] + 0.015).toBeCloseTo(2.22, 3);
  K.sempare.shelves.forEach((s) => { expect(s.position[0]).toBeCloseTo(-2.475, 3); expect(s.position[2]).toBeCloseTo(-1.625, 3); });
  expect(K.sempare.pots).toHaveLength(2);
  near(K.sempare.pots[0], [-2.475, 2.22, -2.2 + 1.15 / 3]);
  near(K.sempare.pots[1], [-2.475, 2.22, -2.2 + (2 * 1.15) / 3]);
});

test('selau di bawah rak sempare, bersih dari tiang', () => {
  near(K.selau, [-2.475, 1.2, -1.625]);
});

test('jangkih: 2 tungku × 3 kotak di depan rak sempare (tidak bertabrakan), puncak 1,48', () => {
  expect(K.jangkih.boxes).toHaveLength(6);
  let top = 0;
  K.jangkih.boxes.forEach(({ position: p, size: s }) => {
    expect(p[0] - s[0] / 2).toBeGreaterThanOrEqual(-2.64 - 1e-6);
    expect(p[0] + s[0] / 2).toBeLessThanOrEqual(-2.31 + 1e-6);
    expect(p[2] - s[2] / 2).toBeGreaterThan(-1.05);
    top = Math.max(top, p[1] + s[1] / 2);
  });
  expect(top).toBeCloseTo(1.48, 3);
  near(K.jangkih.potBase, [-2.475, 1.48, -0.72]);
  near(K.jangkih.wajanBase, [-2.475, 1.48, -0.28]);
});

test('belanjaq: keranjang dan tali sampai balok belandar', () => {
  near(K.belanjaq.base, [-1.35, 2.35, -1.62]);
  const r = K.belanjaq.rope;
  expect(r.direction).toEqual([0, 1, 0]);
  expect(r.position[1] - r.length / 2).toBeCloseTo(2.65, 3);
  expect(r.position[1] + r.length / 2).toBeCloseTo(2.85, 2);
});

test('ampera: peti 5 papan menempel dinding belakang, 8 batang kayu bakar', () => {
  const A = K.ampera;
  expect(A.boards).toHaveLength(5);
  let minZ = Infinity, maxY = 0, minX = Infinity, maxX = -Infinity;
  A.boards.forEach(({ position: p, size: s }) => {
    minZ = Math.min(minZ, p[2] - s[2] / 2); maxY = Math.max(maxY, p[1] + s[1] / 2);
    minX = Math.min(minX, p[0] - s[0] / 2); maxX = Math.max(maxX, p[0] + s[0] / 2);
  });
  expect(minZ).toBeCloseTo(-2.2, 3);
  expect(maxY).toBeCloseTo(1.7, 3);
  expect((minX + maxX) / 2).toBeCloseTo(0.33, 3);
  expect(A.logs).toHaveLength(8);
  A.logs.forEach((l) => { expect(l.direction).toEqual([1, 0, 0]); expect(l.length).toBeCloseTo(0.65, 3); });
  const ys = A.logs.map((l) => l.position[1]);
  expect(ys.filter((y) => Math.abs(y - (1.2 + 0.03 + 0.04)) < 1e-6)).toHaveLength(3);
});

test('semua benda ikut lantai bila dalemRise diubah', () => {
  const p = structuredClone(defaultParams);
  p.interior.dalemRise = 0.3;
  const L = kitchenLayout(p);
  expect(L.floorY).toBeCloseTo(1.05, 3);
  expect(L.selau[1]).toBeCloseTo(1.05, 3);
  expect(L.jangkih.potBase[1]).toBeCloseTo(1.33, 3);
  expect(L.sempare.pots[0][1]).toBeCloseTo(1.05 + 1.02, 3);
  expect(L.belanjaq.base[1]).toBeCloseTo(1.05 + 1.15, 3);
  expect(Math.min(...L.ampera.boards.map((b) => b.position[1] - b.size[1] / 2))).toBeCloseTo(1.05, 3);
});

test('api tungku: satu bara per tungku di dasar lubang api; lampu di depan muka tungku', () => {
  expect(K.fire.embers).toHaveLength(2);
  near(K.fire.embers[0].position, [-2.475, 1.215, -0.72]);
  near(K.fire.embers[1].position, [-2.475, 1.215, -0.28]);
  near(K.fire.embers[0].size, [0.2, 0.03, 0.1]);
  near(K.fire.light, [-2.165, 1.265, -0.5]);
});
