import { test, expect } from 'vitest';
import { defaultParams } from '../src/buildings/baleTani/params.js';
import { interiorLayout } from '../src/buildings/baleTani/interiorLayout.js';

const L = interiorLayout(defaultParams);
const close = (a, b) => expect(a).toBeCloseTo(b, 3);
const closeAll = (a, b) => { expect(a.length).toBe(b.length); a.forEach((v, i) => close(v, b[i])); };

test('zona lantai: kedalaman dan tinggi', () => {
  for (const [k, z0, z1, y] of [['petaran', 1.85, 2.2, 0.6], ['sesangkok', 0.5, 1.85, 0.75], ['dalem', -2.2, 0.5, 1.2]]) {
    close(L[k].z0, z0); close(L[k].z1, z1); close(L[k].y, y);
  }
  expect(L.petaran.box).toBeNull();
});

test('balok lantai sesangkok dan bale-dalem', () => {
  closeAll(L.sesangkok.box.size, [5.4, 0.15, 1.35]);
  closeAll(L.sesangkok.box.position, [0, 0.675, 1.175]);
  closeAll(L.dalem.box.size, [5.4, 0.6, 2.7]);
  closeAll(L.dalem.box.position, [0, 0.9, -0.85]);
});

test('tiga anak tangga naik ke lantai bale-dalem', () => {
  expect(L.stairs.length).toBe(3);
  closeAll(L.stairs.map((s) => s.size[1]), [0.15, 0.3, 0.45]);
  close(Math.max(...L.stairs.map((s) => s.position[1] + s.size[1] / 2)), 1.2);
  closeAll(L.stairs.map((s) => s.position[2]), [1.175, 0.925, 0.675]);
  for (const s of L.stairs) { close(s.size[0], 0.7); expect(s.position[0]).toBe(0); }
});

test('sekat depan bale-dalem dengan pintu rendah', () => {
  expect(L.partition.facing).toBe('front');
  closeAll(L.partition.center, [0, 0.75, 0.55]);
  close(L.partition.width, 5.4); close(L.partition.height, 1.35);
  expect(L.partition.openings).toHaveLength(1);
  const o = L.partition.openings[0];
  close(o.x, 0); close(o.y0, 0.45); close(o.w, 0.7); close(o.h, 0.8);
});

test('sekat dapur/kamar gadis dengan celah', () => {
  expect(L.divider.facing).toBe('right');
  closeAll(L.divider.center, [0.86, 1.2, -0.85]);
  close(L.divider.width, 2.7); close(L.divider.height, 0.9);
  const o = L.divider.openings[0];
  close(o.x, 0); close(o.y0, 0); close(o.w, 0.75); close(o.h, 0.9);
});

test('ukuran mengikuti params (denah dilebarkan)', () => {
  const p = structuredClone(defaultParams);
  p.footprint.width = 6;
  p.roof.eaveHalfWidth = 4.2;
  p.roof.breakHalfWidth = 3.0;
  const W = interiorLayout(p);
  close(W.dalem.box.size[0], 5.9);
  close(W.sesangkok.box.size[0], 5.9);
  close(W.partition.width, 5.9);
});
