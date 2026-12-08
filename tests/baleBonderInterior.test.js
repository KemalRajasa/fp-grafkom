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

  const G = L.gantungan;
  near(G.posts[0].position, [1.36, 1.54, -3.305]); near(G.posts[1].position, [3.17, 1.54, -3.305]);
  near(G.posts[0].size, [0.08, 0.99, 0.08]);
  near(G.beam.position, [2.265, 1.995, -3.305]); near(G.beam.size, [1.89, 0.08, 0.08]);
  near(G.feet[1].position, [3.17, 1.005, -3.13]); near(G.feet[0].size, [0.08, 0.08, 0.5]);
  expect(L.gongs.map((g) => [g.id, g.name])).toEqual([['gong-beleq', 'GongBeleq'], ['kempur', 'Kempur']]);
  near(L.gongs[0].back, [1.86, 1.475, -3.38]); near(L.gongs[1].back, [2.675, 1.47, -3.38]);
  expect(L.gongs[0].ropes[0].position[0]).toBeCloseTo(1.71, 6);
  expect(L.gongs[0].ropes[0].length).toBeCloseTo(0.15274, 4);
  near(L.pemantokGong[0].stick.position, [1.86, 1.005, -2.98]); near(L.pemantokGong[1].head, [2.875, 1.005, -2.98]);
});

describe.each([
  ['default', defaultParams],
  ['nine 0,5 dan clearance 0,2', (() => {
    const p = structuredClone(defaultParams);
    p.interior.gendang.diameter.nine = 0.5; p.interior.penyangga.clearance = 0.2;
    return p;
  })()],
  ['gong beleq 0,8 dan clearance 0,25', (() => {
    const p = structuredClone(defaultParams);
    p.interior.gong.beleq.diameter = 0.8; p.interior.gantungan.clearance = 0.25;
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
  test('gantungan tidak menabrak gendang nine dan dinding kanan', () => {
    const [kiri, kanan] = L.gantungan.posts;
    const ujungNine = L.drums[1].center[0] + length / 2;
    expect(kiri.position[0] - kiri.size[0] / 2).toBeGreaterThan(ujungNine);
    expect(kanan.position[0] + kanan.size[0] / 2).toBeLessThanOrEqual(L.innerHalf);
  });
  test('gong tidak bertumpuk dan berjarak gap dari tiang', () => {
    const { gap } = p.interior.gantungan;
    const [kiri, kanan] = L.gantungan.posts;
    const [a, b] = L.gongs;
    expect(a.back[0] - a.radius - (kiri.position[0] + kiri.size[0] / 2)).toBeCloseTo(gap, 6);
    expect(b.back[0] - b.radius - (a.back[0] + a.radius)).toBeCloseTo(gap, 6);
    expect(kanan.position[0] - kanan.size[0] / 2 - (b.back[0] + b.radius)).toBeCloseTo(gap, 6);
  });
  test('tali menyentuh bibir atas gong dan bawah balok; bawah gong berjarak clearance', () => {
    const { ropeOffset, clearance } = p.interior.gantungan;
    const beamBottom = L.gantungan.beam.position[1] - L.gantungan.beam.size[1] / 2;
    for (const g of L.gongs) {
      expect(g.back[1] - g.radius).toBeCloseTo(L.floorY + clearance, 6);
      const lip = g.back[1] + Math.sqrt(g.radius ** 2 - ropeOffset ** 2);
      g.ropes.forEach((r, i) => {
        expect(r.position[0]).toBeCloseTo(g.back[0] + (i ? 1 : -1) * ropeOffset, 6);
        expect(r.position[1] - r.length / 2).toBeCloseTo(lip, 6);
        expect(r.position[1] + r.length / 2).toBeCloseTo(beamBottom, 6);
      });
    }
  });
});
