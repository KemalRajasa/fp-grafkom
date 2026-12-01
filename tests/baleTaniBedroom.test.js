import { test, expect } from 'vitest';
import { defaultParams } from '../src/buildings/baleTani/params.js';
import { bedroomLayout } from '../src/buildings/baleTani/bedroomLayout.js';

const B = bedroomLayout(defaultParams);
const near = (a, b, d = 3) => { expect(a).toHaveLength(b.length); b.forEach((v, i) => expect(a[i]).toBeCloseTo(v, d)); };

test('lantai kamar = lantai bale-dalem', () => {
  expect(B.floorY).toBeCloseTo(1.2, 3);
});

test('geguluq: 4 tiang tegak di sudut, dari lantai sampai puncak bilah', () => {
  expect(B.posts).toHaveLength(4);
  B.posts.forEach((c) => {
    expect(c.radius).toBeCloseTo(0.03, 3);
    expect(c.length).toBeCloseTo(1.34, 3);
    expect(c.position[1]).toBeCloseTo(1.87, 3);
    near(c.direction, [0, 1, 0]);
  });
  expect([...new Set(B.posts.map((c) => c.position[0].toFixed(3)))].sort()).toEqual(['1.780', '2.670']);
  expect([...new Set(B.posts.map((c) => c.position[2].toFixed(3)))].sort()).toEqual(['-1.320', '0.420']);
});

test('geguluq: 10 bilah para-para sejajar sumbu z', () => {
  expect(B.slats).toHaveLength(10);
  B.slats.forEach((c) => {
    near(c.direction, [0, 0, 1]);
    expect(c.length).toBeCloseTo(1.8, 3);
    expect(c.position[1]).toBeCloseTo(2.52, 3);
    expect(c.position[2]).toBeCloseTo(-0.45, 3);
  });
  expect(B.slats[0].position[0]).toBeCloseTo(1.77, 3);
  expect(B.slats.at(-1).position[0]).toBeCloseTo(2.68, 3);
});

test('geguluq: dua bakul di sepertiga panjang, di atas bilah', () => {
  expect(B.baskets).toHaveLength(2);
  near(B.baskets[0], [2.225, 2.54, -0.75]);
  near(B.baskets[1], [2.225, 2.54, -0.15]);
});

test('balai dan kasur: kasur duduk di atas balai, dikecilkan inset', () => {
  near(B.board.position, [2.225, 1.425, -0.45]);
  near(B.board.size, [0.95, 0.05, 1.8]);
  near(B.mattress.size, [0.89, 0.08, 1.74]);
  expect(B.mattress.position[1]).toBeCloseTo(1.49, 3);
  expect(B.mattress.position[0]).toBeCloseTo(2.225, 3);
  expect(B.mattress.position[2]).toBeCloseTo(-0.45, 3);
});

test('benda ikut lantai bila dalemRise diubah', () => {
  const p = structuredClone(defaultParams);
  p.interior.dalemRise = 0.3;
  const W = bedroomLayout(p);
  expect(W.floorY).toBeCloseTo(1.05, 3);
  expect(W.board.position[1]).toBeCloseTo(1.275, 3);
});
