import { test, expect, describe } from 'vitest';
import { defaultParams } from '../src/buildings/baleBonder/params.js';
import { interiorLayout } from '../src/buildings/baleBonder/interiorLayout.js';

const near = (a, b) => { expect(a).toHaveLength(b.length); b.forEach((v, i) => expect(a[i]).toBeCloseTo(v, 6)); };

test('nilai acuan (params default)', () => {
  const L = interiorLayout(defaultParams);
  expect(L.floorY).toBeCloseTo(0.965, 6); expect(L.innerHalf).toBeCloseTo(3.48, 6);
  expect(L.drums.map((d) => d.id)).toEqual(['gendang-mame', 'gendang-nine']);
  expect(L.drums.map((d) => d.name)).toEqual(['GendangMame', 'GendangNine']);
  near(L.drums[0].center, [-0.6, 1.325, -3.135]); near(L.drums[1].center, [0.6, 1.33, -3.135]);
  expect(L.drums[0].radius).toBeCloseTo(0.21, 6); expect(L.drums[1].outerRadius).toBeCloseTo(0.245, 6);
  L.saddles.map((s) => s.position[0]).forEach((x, i) => expect(x).toBeCloseTo([-0.92, -0.28, 0.28, 0.92][i], 6));
  L.saddles.forEach((s) => {
    near(s.size, [0.08, 0.15, 0.36]); expect(s.position[1]).toBeCloseTo(1.04, 6); expect(s.position[2]).toBeCloseTo(-3.135, 6);
  });
  near(L.pemantok[0].stick.position, [-0.6, 0.99, -2.74]); near(L.pemantok[1].ball, [0.775, 0.99, -2.74]);
});

describe.each([
  ['default', defaultParams],
  ['nine 0,5 dan clearance 0,2', (() => {
    const p = structuredClone(defaultParams);
    p.interior.gendang.diameter.nine = 0.5; p.interior.penyangga.clearance = 0.2;
    return p;
  })()],
])('sifat tata letak: %s', (_, p) => {
  const L = interiorLayout(p);
  const { length } = p.interior.gendang;
  test('penyangga menyentuh lantai dan badan', () => {
    L.drums.forEach((d, i) => {
      expect(d.center[1] - d.outerRadius).toBeCloseTo(L.floorY + p.interior.penyangga.clearance, 6);
      for (const s of L.saddles.slice(2 * i, 2 * i + 2)) {
        expect(s.position[1] - s.size[1] / 2).toBeCloseTo(L.floorY, 6);
        expect(s.position[1] + s.size[1] / 2).toBeCloseTo(d.center[1] - d.radius, 6);
      }
    });
  });
  test('di dalam ruangan dan tidak bertumpuk', () => {
    for (const d of L.drums) {
      expect(Math.abs(d.center[0]) + length / 2).toBeLessThan(L.innerHalf);
      expect(d.center[2] - d.outerRadius).toBeGreaterThan(-L.innerHalf);
    }
    expect(L.drums[0].center[0] + length / 2).toBeLessThan(L.drums[1].center[0] - length / 2);
  });
});
